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
| `UNICORN_AI_COMPLETE_API_KEY`           | (required)                  | API key. A missing key makes the endpoint fail with a 500 error.           |
| `UNICORN_AI_COMPLETE_API_BASE`          | `https://api.openai.com/v1` | Base URL of any OpenAI compatible API.                                     |
| `UNICORN_AI_COMPLETE_MODEL`             | `gpt-6-luna`                | Model name.                                                                |
| `UNICORN_AI_COMPLETE_REASONING_EFFORT`  | `none`                      | Keep `none` for reasoning models, or they may spend the small token budget thinking and return an empty string. |

API errors and empty results are written to the `unicorn/ai` log channel.

### Customize the Improve menu

Use `aiActions` to choose which actions are shown and in what order. An entry is an action name, an
`'action' => 'Label'` pair, or an array with `action`, `label` and `icon`. Unknown names are ignored.
Available actions: `fix`, `extend`, `reduce`, `simplify`, `continue`, `summarize`, `translate`.

```php
$form->add('fulltext', NuxtEditorField::class)
    ->aiComplete(true)
    ->aiActions([
        'fix',
        'extend' => 'Make it longer',
        ['action' => 'reduce', 'label' => 'Shorter', 'icon' => 'i-lucide-scissors'],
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

### Limits

- The prompt must not be empty and is limited to 10000 characters (413 when exceeded).
- `continue` returns at most 40 tokens, plain text only; other built-in modes preserve markdown.

## 串流回應

`POST /ai/complete` 回傳 `CallbackResponse`，Content-Type 為 `application/x-ndjson`，每行一個 JSON：

```
{"text":"片段"}
{"error":"錯誤訊息"}   // 串流開始後才發生的錯誤
```

- 驗證失敗（未登入、空 prompt、過長、未知/停用模式）仍在串流前以一般 JSON 錯誤回應（4xx）。
- 前端使用 `fetch` + `ReadableStream` 讀取，編輯器會隨串流逐步更新內容。
- 自訂 `AiCompletionDriverInterface` 需實作 `stream(prompt, onChunk, mode, language)` 與 `validateMode(mode)`。
- 若使用 Nginx，需關閉 buffering（控制器已送出 `X-Accel-Buffering: no`）。
