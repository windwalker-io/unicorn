<?php

declare(strict_types=1);

namespace Unicorn\Field;

use Unicorn\Script\EditorScript;
use Windwalker\Core\Language\TranslatorTrait;
use Windwalker\DI\Attributes\Inject;
use Windwalker\DOM\HTMLElement;

/**
 * Bridge to Nuxt UI `UEditor` (Tiptap) running in a pure Vue environment.
 *
 * @method  $this  enableImageUpload(bool|string $value = null)
 * @method  mixed  getEnableImageUpload()
 * @method  $this  imageUploadUrl(string $value = null)
 * @method  $this  enableVideoUpload(bool|string $value = null)  true: `default` profile, string: profile name
 * @method  $this  videoUploadUrl(string $value = null)
 * @method  $this  enableFileUpload(bool|string $value = null)   true: `default` profile, string: profile name
 * @method  $this  fileUploadUrl(string $value = null)
 * @method  $this  aiComplete(bool|string $value = null)         true: default endpoint, string: custom URL
 * @method  $this  stackName(string $value)
 * @method  mixed  getStackName()
 * @method  $this  format(string $value)
 * @method  mixed  getFormat()
 */
class NuxtEditorField extends AbstractEditorField
{
    use TranslatorTrait;
    use FileUploadFieldTrait;

    #[Inject]
    protected EditorScript $editorScript;

    public protected(set) ?\Closure $configureOptionsCallback = null;

    /**
     * Built-in AI actions, keyed by action name. Edit entries to set `label` / `icon`, or remove entries to hide them.
     *
     * @var  array<string, array{action: string, label?: string, icon?: string}>
     */
    protected array $aiActions = [
        'fix' => ['action' => 'fix'],
        'extend' => ['action' => 'extend'],
        'reduce' => ['action' => 'reduce'],
        'simplify' => ['action' => 'simplify'],
        'continue' => ['action' => 'continue'],
        'summarize' => ['action' => 'summarize'],
        'translate' => ['action' => 'translate'],
    ];

    /**
     * Global defaults. Accepts an array or a NuxtFieldOptions (only the set values are applied).
     */
    public static array|NuxtFieldOptions $defaultOptions = [];

    public function compileFieldElement(HTMLElement $input, array $options = []): string|HTMLElement
    {
        $this->prepareEditorScript();

        return parent::compileFieldElement($input, $options);
    }

    public function prepareInput(HTMLElement $input): HTMLElement
    {
        $input = parent::prepareInput($input);

        $input->style->setProperty('visibility', 'hidden');

        return $input;
    }

    public function prepareEditorScript(): void
    {
        $options = new NuxtFieldOptions(
            format: $this->getFormat() ?: 'html',
            locale: $this->lang->getLocale() ?: $this->lang->getFallback(),
            readonly: (bool) ($this->isReadonly() || $this->isDisabled()),
            captionSyncAttrs: ['alt', 'title'],
            captionFigure: false,
        );

        if ($this->getEnableImageUpload() ?? true) {
            $profile = is_string($profile = $this->getEnableImageUpload()) ? $profile : null;
            $options->imageUploadUrl = $this->getImageUploadUrl($profile);
        }

        foreach (['video', 'file'] as $kind) {
            $enable = $this->get('enable' . ucfirst($kind) . 'Upload');
            $url = $this->get($kind . 'UploadUrl');

            if ($url) {
                $options->{$kind . 'UploadUrl'} = (string) $url;
            } elseif ($enable) {
                $options->{$kind . 'UploadUrl'} = (string) $this->getBuiltInUploadUrl(
                    is_string($enable) ? $enable : 'default'
                );
            }
        }

        $aiComplete = env('UNICORN_AI_COMPLETE_ENABLED') === '1' ? $this->get('aiComplete') : null;

        if (is_string($aiComplete) && $aiComplete !== '') {
            $options->aiCompleteUrl = $aiComplete;
        } elseif ($aiComplete) {
            $options->aiCompleteUrl = (string) $this->nav->to('ai_complete');
        }

        // Priority: field state < static defaults < editorOptions.
        if ($this->getToolbar() !== null) {
            $options->toolbars = $this->getToolbar();
        }

        $options->aiActions = array_values($this->aiActions);

        $options->merge(static::$defaultOptions, true)->merge($this->getEditorOptions() ?? [], true);
        $options->unicorn = [...($options->unicorn ?? []), 'stack_name' => $this->getStackName() ?: 'uploading'];

        if ($this->configureOptionsCallback) {
            $options = ($this->configureOptionsCallback)($options, $this) ?? $options;
        }

        if ($options instanceof NuxtFieldOptions) {
            $options = $options->toArray();
        }

        $this->editorScript->nuxtEditor('#' . $this->getId(), $options);
    }

    public function getImageUploadUrl(?string $profile = null): string
    {
        return $this->get('imageUploadUrl')
            ?? (string) $this->getBuiltInUploadUrl(
                $this->getUploadProfile() ?: $profile ?? 'image'
            );
    }

    /**
     * Replace the whole AI action list. An entry is an action name, an `'action' => 'Label'` pair,
     * or an array with `action`, `label` and `icon`.
     *
     * @param  array<string|array{action: string, label?: string, icon?: string}>  $actions
     */
    public function aiActions(array $actions): static
    {
        $this->aiActions = [];

        foreach ($actions as $key => $item) {
            match (true) {
                is_array($item) => $this->addAiAction($item['action'], $item['label'] ?? null, $item['icon'] ?? null),
                is_string($key) => $this->addAiAction($key, (string) $item),
                default => $this->addAiAction((string) $item),
            };
        }

        return $this;
    }

    /**
     * Add or replace an AI action. `$icon` is used as CSS classes (e.g. `fas fa-wrench`),
     * so load its CSS with the `extraStylesheets` option.
     */
    public function addAiAction(string $action, ?string $label = null, ?string $icon = null): static
    {
        $this->aiActions[$action] = array_filter(
            ['action' => $action, 'label' => $label, 'icon' => $icon],
            static fn($v) => $v !== null
        );

        return $this;
    }

    public function configureOptions(?\Closure $configureOptionsCallback): static
    {
        $this->configureOptionsCallback = $configureOptionsCallback;

        return $this;
    }

    protected function getAccessors(): array
    {
        return array_merge(
            parent::getAccessors(),
            [
                'enableImageUpload',
                'imageUploadUrl',
                'enableVideoUpload',
                'videoUploadUrl',
                'enableFileUpload',
                'fileUploadUrl',
                'aiComplete',
                'stackName',
                'format',
            ]
        );
    }
}
