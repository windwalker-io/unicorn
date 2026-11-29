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
}
