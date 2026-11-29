<?php

declare(strict_types=1);

namespace Unicorn\Module\Ai;

interface AiCompletionDriverInterface
{
    /**
     * @param  string  $prompt    Source text.
     * @param  string  $mode      continue|fix|extend|reduce|simplify|summarize|translate
     * @param  string  $language  Target language of the `translate` mode.
     *
     * @return  string  Completed text.
     */
    public function complete(string $prompt, string $mode = 'continue', string $language = ''): string;

    /**
     * Stream the completion.
     *
     * @param  callable(string): void  $onChunk  Called with every text delta.
     */
    public function stream(string $prompt, callable $onChunk, string $mode = 'continue', string $language = ''): void;

    /**
     * Throw an exception (status 400) if the mode is unknown or disabled.
     * Fail fast before the stream starts.
     */
    public function validateMode(string $mode): void;
}
