<?php

declare(strict_types=1);

namespace Unicorn\Module\Ai;

use Windwalker\Core\Attributes\Controller;
use Windwalker\Core\Attributes\Request\Input;
use Windwalker\Core\Auth\UserAuthAdapterInterface;
use Windwalker\Core\Http\AppRequest;
use Windwalker\Core\Manager\Logger;
use Windwalker\Core\Router\Exception\RouteNotFoundException;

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
    ): array {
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

        try {
            return ['text' => $driver->complete($prompt, $mode, $language)];
        } catch (\Throwable $e) {
            Logger::error('unicorn/ai', $e, ['mode' => $mode]);

            throw $e;
        }
    }
}
