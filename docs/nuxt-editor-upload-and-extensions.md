> Draft: to be merged into the official docs.

## NuxtEditor Video/File Upload and Extensions

`NuxtEditorField` can accept video and arbitrary file uploads in addition to images, and the underlying TipTap editor
can be customized from JavaScript without forking the package.

### Table Class

Every `<table>` in the editor output receives a class, `table table-bordered` by default. Table cells are serialized
without `<p>` wrappers.

```php
$field->options(new NuxtFieldOptions(tableClass: 'table table-striped'));
```

### Video and File Upload

Both are opt-in. `true` uses the built-in `file_upload` route with the `default` profile; a string selects an upload
profile; an explicit URL overrides the built-in route.

```php
$field->enableVideoUpload(true);
$field->enableFileUpload('default');

// Or use your own endpoints
$field->videoUploadUrl('/my/video-upload');
$field->fileUploadUrl('/my/file-upload');
```

Each enabled kind adds a toolbar button and a slash-menu item (`uploadVideo` / `uploadFile`). Pasting or dropping files
is routed by mime type:

| Mime type  | Result                                      |
|------------|---------------------------------------------|
| `image/*`  | Image node (requires image upload URL)      |
| `video/*`  | `videoEmbed` node with `type: 'video'`      |
| other      | Link whose text is the file name           |

Custom endpoints follow the image upload protocol: POST a `file` field and return JSON containing `data.url`.
A kind that is not enabled is ignored on paste/drop.

### Customizing the Internal TipTap (JS)

Use the `extensions` and `handlers` options of `u.nuxtEditor()`.

```js
u.nuxtEditor('#editor', {
  // Array: appended to the defaults. Function: receives defaults and returns the final list.
  extensions: (defaults, { tiptap, options, uploadImage, uploadVideo, uploadFile }) => [
    ...defaults,
    MyNode(tiptap),
  ],

  // Object: merged over the built-in handlers. Function: receives defaults and returns the final map.
  handlers: {
    myAction: {
      canExecute: () => true,
      execute: (editor) => ({ run: () => true }),
      isActive: () => false,
    },
  },
});
```

`context.tiptap` exposes `Node`, `Extension`, `mergeAttributes`, `Plugin`, `PluginKey`, `Decoration` and
`DecorationSet`, so external code does not need to bundle a second copy of TipTap (which would break schema
identity). Reference a handler from toolbar, slash, or block-menu items by its `kind`.
In block-menu items, `to` is a navigation link. The built-in `blockTurnInto` handler uses `blockType` for the
target node type and `pos` for the block to convert. When the handle points to a list or quote, the command
converts the text inside that block, not the paragraph after it.

The editor element also fires a `nuxt-editor:create` `CustomEvent` whose `detail` is the TipTap editor instance.

### Limitations

- `extensions` / `handlers` are JS-only; there is no PHP option for them.
- Uploaded files are inserted as plain links; no file-card node is provided.
