<?php

declare(strict_types=1);

namespace Unicorn\Module\Ai;

use Windwalker\Core\Manager\Logger;
use Windwalker\Http\HttpClient;
use Windwalker\Http\HttpClientOptions;

/**
 * Driver of any OpenAI compatible `chat/completions` API.
 *
 * Environment: `UNICORN_AI_COMPLETE_API_KEY` (required), `UNICORN_AI_COMPLETE_API_BASE`, `UNICORN_AI_COMPLETE_MODEL`, `UNICORN_AI_COMPLETE_REASONING_EFFORT`.
 */
class OpenAICompletion implements AiCompletionDriverInterface
{
    public const array BUILT_IN_MODES = ['continue', 'fix', 'extend', 'reduce', 'simplify', 'summarize', 'translate'];

    private const string PRESERVE_MARKDOWN = 'IMPORTANT: Preserve all markdown formatting (bold, italic, links, etc.) exactly as in the original.';

    /** @var string[]|bool  True to disable all built-in modes. */
    protected array|bool $disabledBuiltInModes = false;

    /** @var array<string, array{ 0: string|\Closure, 1: int }> */
    public protected(set) array $modes = [];

    public function __construct(
        protected ?string $apiKey = null,
        protected ?string $apiBase = null,
        protected ?string $model = null,
        protected ?string $reasoningEffort = null,
    ) {
        $this->apiKey ??= env('UNICORN_AI_COMPLETE_API_KEY');
        $this->apiBase ??= env('UNICORN_AI_COMPLETE_API_BASE') ?: 'https://api.openai.com/v1';
        $this->model ??= env('UNICORN_AI_COMPLETE_MODEL') ?: 'gpt-6-luna';
        // Reasoning models would spend the small token budget on thinking and return empty content
        $this->reasoningEffort ??= env('UNICORN_AI_COMPLETE_REASONING_EFFORT') ?: 'none';
    }

    /**
     * Add or override a mode.
     *
     * @param  string                             $mode          Mode name sent by the client.
     * @param  string|(\Closure(string): string)  $instructions  System prompt, or a callback receiving the target language.
     * @param  int                                $maxTokens     Max output tokens.
     *
     * @return  static
     */
    public function addMode(string $mode, string|\Closure $instructions, int $maxTokens = 500): static
    {
        $this->modes[$mode] = [$instructions, $maxTokens];

        return $this;
    }

    /**
     * Disable built-in modes. Custom modes added by `addMode()` are not affected.
     *
     * @param  string[]|bool  $modes  Built-in modes to disable, true to disable all of them, false to enable all.
     *
     * @return  static
     */
    public function disableBuiltInModes(array|bool $modes = true): static
    {
        $this->disabledBuiltInModes = $modes;

        return $this;
    }

    public function complete(string $prompt, string $mode = 'continue', string $language = ''): string
    {
        if (!$this->apiKey) {
            throw new \RuntimeException('UNICORN_AI_COMPLETE_API_KEY is not configured', 500);
        }

        [$instructions, $maxTokens] = $this->getInstructions($mode, $language);

        $response = new HttpClient()->post(
            rtrim($this->apiBase, '/') . '/chat/completions',
            json_encode(
                [
                    'model' => $this->model,
                    'max_completion_tokens' => $maxTokens,
                    'reasoning_effort' => $this->reasoningEffort,
                    'messages' => [
                        ['role' => 'system', 'content' => $instructions],
                        ['role' => 'user', 'content' => $prompt],
                    ],
                ],
                JSON_THROW_ON_ERROR
            ),
            [
                'headers' => [
                    'Content-Type' => 'application/json',
                    'Authorization' => 'Bearer ' . $this->apiKey,
                ],
                'timeout' => 60,
            ]
        );

        if ($response->getStatusCode() >= 400) {
            throw new \RuntimeException(
                'AI service error: ' . $response->getStatusCode() . ' ' . substr((string) $response->getBody(), 0, 500),
                502
            );
        }

        $json = $response->jsonDecode(true);
        $content = (string) ($json['choices'][0]['message']['content'] ?? '');

        if ($content === '') {
            Logger::warning(
                'unicorn/ai-complete',
                'AI returned empty content',
                ['mode' => $mode, 'finish_reason' => $json['choices'][0]['finish_reason'] ?? null]
            );
        }

        return $content;
    }

    /**
     * Throw an exception (status 400) if the mode is unknown or disabled.
     * Fail fast before the stream starts.
     */
    public function validateMode(string $mode): void
    {
        $this->getInstructions($mode, '');
    }

    public function stream(string $prompt, callable $onChunk, string $mode = 'continue', string $language = ''): void
    {
        if (!$this->apiKey) {
            throw new \RuntimeException('UNICORN_AI_COMPLETE_API_KEY is not configured', 500);
        }

        [$instructions, $maxTokens] = $this->getInstructions($mode, $language);

        $buffer = '';
        $errorBody = '';
        $total = 0;
        $finishReason = null;

        $handleLine = static function (string $line) use (&$errorBody, &$total, &$finishReason, $onChunk): void {
            $line = trim($line);

            if ($line === '') {
                return;
            }

            if (!str_starts_with($line, 'data:')) {
                // Not an SSE event, probably an error body from the service.
                $errorBody .= $line;

                return;
            }

            $payload = trim(substr($line, 5));

            if ($payload === '' || $payload === '[DONE]') {
                return;
            }

            $json = json_decode($payload, true);
            $delta = (string) ($json['choices'][0]['delta']['content'] ?? '');
            $finishReason = $json['choices'][0]['finish_reason'] ?? $finishReason;

            if ($delta !== '') {
                $total += strlen($delta);
                $onChunk($delta);
            }
        };

        $response = new HttpClient()->post(
            rtrim($this->apiBase, '/') . '/chat/completions',
            json_encode(
                [
                    'model' => $this->model,
                    'max_completion_tokens' => $maxTokens,
                    'reasoning_effort' => $this->reasoningEffort,
                    'stream' => true,
                    'messages' => [
                        ['role' => 'system', 'content' => $instructions],
                        ['role' => 'user', 'content' => $prompt],
                    ],
                ],
                JSON_THROW_ON_ERROR
            ),
            new HttpClientOptions(
                headers: [
                    'Content-Type' => 'application/json',
                    'Accept' => 'text/event-stream',
                    'Authorization' => 'Bearer ' . $this->apiKey,
                ],
                timeout: 120,
                writeHandler: static function (string $chunk) use (&$buffer, $handleLine): void {
                    $buffer .= $chunk;

                    while (($pos = strpos($buffer, "\n")) !== false) {
                        $handleLine(substr($buffer, 0, $pos));
                        $buffer = substr($buffer, $pos + 1);
                    }
                },
            )
        );

        $handleLine($buffer);

        if ($response->getStatusCode() >= 400) {
            throw new \RuntimeException(
                'AI service error: ' . $response->getStatusCode() . ' ' . substr($errorBody, 0, 500),
                502
            );
        }

        if ($total === 0) {
            Logger::warning(
                'unicorn/ai-complete',
                'AI returned empty content',
                ['mode' => $mode, 'finish_reason' => $finishReason]
            );
        }
    }

    /**
     * @return  array{ 0: string, 1: int }
     */
    protected function getInstructions(string $mode, string $language): array
    {
        if (isset($this->modes[$mode])) {
            [$instructions, $maxTokens] = $this->modes[$mode];

            return [$instructions instanceof \Closure ? $instructions($language) : $instructions, $maxTokens];
        }

        if (
            $this->disabledBuiltInModes === true
            || (is_array($this->disabledBuiltInModes) && in_array($mode, $this->disabledBuiltInModes, true))
        ) {
            throw new \InvalidArgumentException("AI mode \"$mode\" is disabled", 400);
        }

        $md = self::PRESERVE_MARKDOWN;

        return match ($mode) {
            'fix' => [
                "You are a writing assistant. Fix all spelling and grammar errors in the given text. $md Only output the corrected text, nothing else.",
                500,
            ],
            'extend' => [
                "You are a writing assistant. Extend the given text with more details, examples, and explanations while maintaining the same style. $md Only output the extended text, nothing else.",
                500,
            ],
            'reduce' => [
                "You are a writing assistant. Make the given text more concise by removing unnecessary words while keeping the meaning. $md Only output the reduced text, nothing else.",
                300,
            ],
            'simplify' => [
                "You are a writing assistant. Simplify the given text to make it easier to understand, using simpler words and shorter sentences. $md Only output the simplified text, nothing else.",
                400,
            ],
            'summarize' => [
                'You are a writing assistant. Summarize the given text concisely while keeping the key points. Only output the summary, nothing else.',
                200,
            ],
            'translate' => [
                'You are a writing assistant. Translate the given text to ' . ($language ?: 'English')
                . ". $md Only output the translated text, nothing else.",
                500,
            ],
            default => [
                <<<'TXT'
                You are a writing assistant providing inline autocompletions.
                CRITICAL RULES:
                - Output ONLY the NEW text that comes AFTER the user's input
                - NEVER repeat any words from the end of the user's text
                - Keep completions short (1 sentence max)
                - Match the tone and style of the existing text
                - Output plain text only, never use markdown syntax
                TXT,
                40,
            ],
        };
    }
}
