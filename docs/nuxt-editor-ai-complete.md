> Draft: to be merged into the official docs.

## Nuxt Editor AI Completion

`NuxtEditorField` can show AI helpers: inline "continue writing" ghost text and an **Improve** menu (fix spelling,
extend, reduce, simplify, summarize, translate) on selected text. The editor sends the text to a server endpoint, and
the endpoint asks an OpenAI compatible `chat/completions` API for the result. AI is off unless you enable it on the
field.

### Enable

```php
use Unicorn\Field\NuxtEditorField;

$form->add('fulltext', NuxtEditorField::class)
    ->aiComplete(true);
```

- `true`: use the built-in `ai_complete` route (`POST /ai/complete`, `AiController::complete`).
- a string: use your own URL instead. The endpoint must accept `prompt`, `mode` and `language`, and return
  `{ "data": { "text": "..." } }`.

### Configure the API

The default driver, `OpenAICompletion`, reads these environment variables:

| Variable                                | Default                     | Description                                                                |
|-----------------------------------------|-----------------------------|----------------------------------------------------------------------------|
| `UNICORN_AI_COMPLETE_ENABLED`           | (off)                       | Must be `1`. Otherwise `aiComplete` is ignored by the field and `/ai/complete` returns 404. |
| `UNICORN_AI_COMPLETE_API_KEY`           | (required)                  | API key. A missing key makes the endpoint fail with a 500 error.           |
| `UNICORN_AI_COMPLETE_API_BASE`          | `https://api.openai.com/v1` | Base URL of any OpenAI compatible API.                                     |
| `UNICORN_AI_COMPLETE_MODEL`             | `gpt-6-luna`                | Model name.                                                                |
| `UNICORN_AI_COMPLETE_REASONING_EFFORT`  | `none`                      | Keep `none` for reasoning models, or they may spend the small token budget thinking and return an empty string. |
| `UNICORN_AI_COMPLETE_CACHE_TTL`         | `3600`                      | Seconds to cache identical results (same model, mode, language and prompt) in the default `CachePool`. `0` disables it. |
| `UNICORN_AI_COMPLETE_CACHE_PROFILE`     | _(default profile)_         | Cache profile name from `etc/packages/cache.config.php` (e.g. `global`, `db`). Empty uses the default `CachePool`. |

API errors and empty results are written to the `unicorn/ai` log channel.

### Customize the Improve menu

Use `aiActions()` on the field to choose which actions are shown and in what order. An entry is an action name, an
`'action' => 'Label'` pair, or an array with `action`, `label` and `icon`. Unknown names are ignored.
`icon` is a string of CSS classes (see [Extra CSS and icon fonts](#extra-css-and-icon-fonts)).
Available actions: `fix`, `extend`, `reduce`, `simplify`, `continue`, `summarize`, `translate`.

```php
$form->add('fulltext', NuxtEditorField::class)
    ->aiComplete(true)
    ->aiActions([
        'fix',
        'extend' => 'Make it longer',
        ['action' => 'reduce', 'label' => 'Shorter', 'icon' => 'fas fa-scissors'],
        'translate',
    ])
    ->aiLanguages(['English', '正體中文']);
```

- Labels default to the language keys `unicorn.nuxt.editor.action.ai.*`. Custom labels are used as-is, so translate
  them yourself.
- `aiLanguages` sets the Translate sub-menu. The default is `English`, `繁體中文` and `日本語`. A given list
  replaces the default, and an empty list hides Translate.

### Customize the driver

The controller depends on `AiCompletionDriverInterface`, bound to `OpenAICompletion` by `UnicornPackage`:

```php
interface AiCompletionDriverInterface
{
    public function complete(string $prompt, string $mode = 'continue', string $language = ''): string;
}
```

To use another provider, bind your own implementation to the interface.

To change prompts while keeping `OpenAICompletion`, add modes. The instructions can be a string or a `Closure` that
receives the target language:

```php
$driver = $container->get(OpenAICompletion::class);

$driver->addMode('formal', 'Rewrite the text in a formal tone. Only output the result.', maxTokens: 500)
    ->addMode(
        'translate',
        fn(string $language) => "Translate to {$language} and keep markdown. Only output the result.",
    );
```

`addMode()` overrides a built-in mode of the same name. To remove built-in modes, call `disableBuiltInModes()`:

```php
$driver->disableBuiltInModes();                  // all built-in modes
$driver->disableBuiltInModes(['extend', 'reduce']); // only these
```

Custom modes are not affected. Requesting a disabled mode returns a 400 error.

### Extra CSS and icon fonts

The editor lives in a shadow root, so page CSS does not reach it. Use `extraStyles` (CSS text) and
`extraStylesheets` (URLs) to inject styles. `@font-face` rules are hoisted to the document automatically.

```php
$form->add('fulltext', NuxtEditorField::class)
    ->aiComplete(true)
    ->editorOptions(new NuxtFieldOptions(
        extraStylesheets: ['https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css'],
    ))
    ->addAiAction('fix', 'Fix it', 'fas fa-wrench');
```

An action `icon` is always treated as CSS classes and rendered as `<i class="...">`, so the icon font's CSS must be
loaded with the options above. Iconify names are not supported.

`addAiAction(string $action, ?string $label = null, ?string $icon = null)` adds or replaces an entry in the field's
built-in list `NuxtEditorField::$aiActions` (keyed by action name, all seven actions by default). To change the
defaults for every field, override that property in a subclass. `aiActions()` replaces the whole list, so call `addAiAction()` after it. An `aiActions` list given in `editorOptions`
still takes priority over both.

### Limits

- The prompt must not be empty and is limited to 10000 characters (413 when exceeded).
- `continue` returns at most 40 tokens, plain text only; other built-in modes preserve markdown.

### Streaming response

`POST /ai/complete` returns a `CallbackResponse` with `Content-Type: application/x-ndjson`, one JSON object per line:

```
{"text":"chunk"}
{"error":"message"}   // an error that happens after streaming has started
```

- Validation failures (not logged in, empty or oversized prompt, unknown or disabled mode) are still returned as a normal JSON error (4xx) before streaming starts.
- The client reads the body with `fetch` + `ReadableStream`, and the editor updates progressively.
- A custom `AiCompletionDriverInterface` must implement `stream(prompt, onChunk, mode, language)` and `validateMode(mode)`.
- With Nginx, disable buffering (the controller already sends `X-Accel-Buffering: no`).

### External insert API

The controller returned by `u.$ui.nuxtEditor.init(selector)` lets outside code write into the editor:

```js
const editor = await u.$ui.nuxtEditor.init('#input-item-fulltext');

editor.insert('# Title\n\nParagraph **bold**', { format: 'markdown', position: 'replace-all' });
editor.getSelection(); // selected plain text
editor.focus();
```

- `format`: `markdown` (default), `html`, `text`.
- `position`: `cursor`, `start`, `end`, `replace-selection` (default), `replace-all`.

## Table class

`tableClass` (default `table table-bordered`) is applied to every `<table>`. Table cells are serialized without `<p>` wrappers.

## Video and file upload

```php
$field->enableVideoUpload(true);   // or a profile name, e.g. 'video'
$field->enableFileUpload('default');
// or an explicit endpoint:
$field->videoUploadUrl('/my/video-upload');
```

Each enabled kind adds a toolbar button and a slash item, and handles paste/drop by mime type:
images → image, `video/*` → `videoEmbed` (`type: 'video'`), any other file → a link. Endpoints follow the image upload protocol (POST `file`, JSON `data.url`).

## Customizing the internal TipTap (JS only)

```js
u.nuxtEditor('#editor', {
  // array: appended; function: receives the defaults and returns the final list
  extensions: (defaults, { tiptap, options, uploadFile }) => [...defaults, MyNode(tiptap)],
  // object: merged over built-in handlers; function: receives the defaults
  handlers: { myAction: { canExecute: () => true, execute: (ed) => ({ run: () => true }), isActive: () => false } },
});
```

`context.tiptap` shares `Node, Extension, mergeAttributes, Plugin, PluginKey, Decoration, DecorationSet` so external code needn't bundle a second TipTap. Use a handler's `kind` in `toolbars` items to trigger it.

## Height and scrolling

```php
$field->options(new NuxtFieldOptions(height: 500));                          // fixed 500px, content scrolls inside
$field->options(new NuxtFieldOptions(height: '60vh'));                       // any CSS length
$field->options(new NuxtFieldOptions(autoHeight: true, height: 200));        // grows with content, min 200px
$field->options(new NuxtFieldOptions(autoHeight: true, maxHeight: '70vh'));  // grows, scrolls after 70vh
```

`height` defaults to `400px`. The fixed toolbar stays outside the scroll area. `maxHeight` only applies with `autoHeight`.
