<?php

declare(strict_types=1);

namespace Unicorn\Module\Ai;

use Windwalker\Core\Attributes\Controller;
use Windwalker\Core\Attributes\Request\Input;
use Windwalker\Core\Auth\UserAuthAdapterInterface;
use Windwalker\Core\Http\AppRequest;
use Windwalker\Core\Manager\Logger;
use Windwalker\Core\Router\Exception\RouteNotFoundException;
use Windwalker\Http\Output\Output;
use Windwalker\Http\Response\CallbackResponse;

/**
 * Text completion endpoint for the Nuxt editor AI features.
 *
 * The actual API call is done by the bound {@see AiCompletionDriverInterface}.
 */
#[Controller]
class AiController
{
    private const int MAX_PROMPT_LENGTH = 10000;

    public function complete(
        AppRequest $appRequest,
        UserAuthAdapterInterface $userAuth,
        AiCompletionDriverInterface $driver,
        #[Input]
        string $prompt = '',
        #[Input]
        string $mode = 'continue',
        #[Input]
        string $language = '',
    ): CallbackResponse {
        if (env('UNICORN_AI_COMPLETE_ENABLED') !== '1') {
            throw new RouteNotFoundException();
        }

        $allowGuest = $appRequest->getMatchedRoute()?->getExtraValue('allow_guest');

        if (!$allowGuest && !$userAuth->isLogin()) {
            throw new RouteNotFoundException();
        }

        $prompt = trim($prompt);
        $mode = $mode ?: 'continue';

        if ($prompt === '') {
            throw new \InvalidArgumentException('Prompt is required', 400);
        }

        if (mb_strlen($prompt) > self::MAX_PROMPT_LENGTH) {
            throw new \InvalidArgumentException('Prompt is too long', 413);
        }

        // Fail fast (before the stream starts) on unknown or disabled modes.
        $driver->validateMode($mode);

        return new CallbackResponse(
            function (Output $output) use ($driver, $prompt, $mode, $language) {
                while (ob_get_level() > 0) {
                    ob_end_flush();
                }

                $emit = static function (array $data) use ($output) {
                    $output->write(json_encode($data, JSON_UNESCAPED_UNICODE) . "\n");
                    flush();
                };

                try {
                    $driver->stream($prompt, static fn(string $text) => $emit(['text' => $text]), $mode, $language);
                } catch (\Throwable $e) {
                    Logger::error('unicorn/ai', $e, ['mode' => $mode]);

                    $emit(['error' => $e->getMessage()]);
                }
            },
            200,
            [
                'Content-Type' => 'application/x-ndjson; charset=utf-8',
                'Cache-Control' => 'no-cache, no-transform',
                'X-Accel-Buffering' => 'no',
            ]
        );
    }
}
