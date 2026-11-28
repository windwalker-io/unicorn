<?php

declare(strict_types=1);

namespace Unicorn\Module\Ai;

use Windwalker\Core\Attributes\Controller;
use Windwalker\Core\Http\AppRequest;
use Windwalker\Core\Manager\Logger;
use Windwalker\Http\HttpClient;

/**
 * Text completion endpoint for the Nuxt editor AI features.
 *
 * Talks to any OpenAI compatible `chat/completions` API.
 * Environment: `AI_API_KEY` (required), `AI_API_BASE`, `AI_MODEL`.
 */
#[Controller]
class AiController
{
    private const int MAX_PROMPT_LENGTH = 10000;

    private const string PRESERVE_MARKDOWN = 'IMPORTANT: Preserve all markdown formatting (bold, italic, links, etc.) exactly as in the original.';

    public function complete(AppRequest $request): array
    {
        $prompt = trim((string) $request->input('prompt'));
        $mode = (string) ($request->input('mode') ?: 'continue');
        $language = (string) $request->input('language');

        if ($prompt === '') {
            throw new \InvalidArgumentException('Prompt is required', 400);
        }

        if (mb_strlen($prompt) > self::MAX_PROMPT_LENGTH) {
            throw new \InvalidArgumentException('Prompt is too long', 413);
        }

        $apiKey = env('AI_API_KEY');

        if (!$apiKey) {
            throw new \RuntimeException('AI_API_KEY is not configured', 500);
        }

        [$instructions, $maxTokens] = $this->getInstructions($mode, $language);

        $base = rtrim((string) (env('AI_API_BASE') ?: 'https://api.openai.com/v1'), '/');

        try {
            return $this->request($base, $apiKey, $mode, $instructions, $maxTokens, $prompt);
        } catch (\Throwable $e) {
            Logger::error('unicorn/ai', $e, ['mode' => $mode]);

            throw $e;
        }
    }

    private function request(
        string $base,
        string $apiKey,
        string $mode,
        string $instructions,
        int $maxTokens,
        string $prompt
    ): array {
        $response = new HttpClient()->post(
            $base . '/chat/completions',
            json_encode(
                [
                    'model' => env('AI_MODEL') ?: 'gpt-6-luna',
                    'max_completion_tokens' => $maxTokens,
                    // Reasoning models would spend the small token budget on thinking and return empty content
                    'reasoning_effort' => env('AI_REASONING_EFFORT') ?: 'none',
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
                    'Authorization' => 'Bearer ' . $apiKey,
                ],
                'timeout' => 60,
            ]
        );

        if ($response->getStatusCode() >= 400) {
            throw new \RuntimeException('AI service error: ' . $response->getStatusCode() . ' ' . substr((string) $response->getBody(), 0, 500), 502);
        }

        $json = $response->jsonDecode(true);

        if (($json['choices'][0]['message']['content'] ?? '') === '') {
            Logger::warning(
                'unicorn/ai',
                'AI returned empty content',
                ['mode' => $mode, 'finish_reason' => $json['choices'][0]['finish_reason'] ?? null]
            );
        }

        return [
            'text' => (string) ($json['choices'][0]['message']['content'] ?? ''),
        ];
    }

    /**
     * @return  array{ 0: string, 1: int }
     */
    private function getInstructions(string $mode, string $language): array
    {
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
