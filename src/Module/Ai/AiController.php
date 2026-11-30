<?php

declare(strict_types=1);

namespace Unicorn\Module\Ai;

use Windwalker\Cache\CachePool;
use Windwalker\Core\Application\AppContext;
use Windwalker\Core\Attributes\Controller;
use Windwalker\Core\Attributes\Request\Input;
use Windwalker\Core\Auth\UserAuthAdapterInterface;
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
        AppContext $app,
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

        $allowGuest = $app->getMatchedRoute()?->getExtraValue('allow_guest');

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

        $cache = $app->retrieve(CachePool::class, tag: env('UNICORN_AI_COMPLETE_CACHE_PROFILE') ?: null);
        $ttl = (int) (env('UNICORN_AI_COMPLETE_CACHE_TTL') ?: 600);
        $cacheKey = 'unicorn.ai.complete.' . sha1(
            json_encode([$driver::class, $mode, $language, $prompt])
        );

        return new CallbackResponse(
            function (Output $output) use ($driver, $prompt, $mode, $language, $cache, $ttl, $cacheKey) {
                while (ob_get_level() > 0) {
                    ob_end_flush();
                }

                $emit = static function (array $data) use ($output) {
                    $output->write(json_encode($data, JSON_UNESCAPED_UNICODE) . "\n");
                    flush();
                };

                try {
                    if ($ttl > 0) {
                        $cached = $cache->get($cacheKey);

                        if (is_string($cached) && $cached !== '') {
                            $emit(['text' => $cached]);

                            return;
                        }
                    }

                    $full = '';

                    $driver->stream(
                        $prompt,
                        static function (string $text) use ($emit, &$full) {
                            $full .= $text;
                            $emit(['text' => $text]);
                        },
                        $mode,
                        $language
                    );

                    if ($ttl > 0 && trim($full) !== '') {
                        $cache->set($cacheKey, $full, $ttl);
                    }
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
