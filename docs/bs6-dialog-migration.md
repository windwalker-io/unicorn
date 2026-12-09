> Draft: follow-up TODO for the TS side of the BS6 field templates.

## BS6 Dialog Migration (TS)

The `views/ui/bootstrap6/field/*` templates were converted from the BS5 `.modal` markup to the BS6 native
`<dialog class="dialog">` markup. The TS modules below still use the BS5 `Modal` API and must be updated before
these templates work.

### Markup changes

| BS5                                         | BS6                                   |
|---------------------------------------------|---------------------------------------|
| `div.modal.fade[tabindex][role=dialog]`     | `dialog.dialog` (+ `.dialog-lg`)      |
| `.modal-dialog.modal-lg > .modal-content`   | removed (header/body/footer are direct children) |
| `.modal-header` / `.modal-title`            | `.dialog-header` / `.dialog-title`    |
| `.modal-body` / `.modal-footer`             | `.dialog-body` / `.dialog-footer`     |
| `data-bs-dismiss="modal"`                   | `data-bs-dismiss="dialog"`            |
| `data-dismiss="modal"` (BS4 legacy)         | removed                               |

Templates changed:

- `field/multi-uploader.blade.php`
- `field/multi-uploader-next.blade.php`
- `field/single-image-drag/sid-modal.blade.php`

### TS to update

`assets/src/module/field-multi-uploader.ts`

- Line 1: `import { Modal } from 'bootstrap'` -> use the BS6 `Dialog` class.
- Line 73: `querySelector<HTMLDivElement>('.modal')` -> `querySelector<HTMLDialogElement>('.dialog')`
  (and the `modalElement` type).
- Line 188: `Modal.getOrCreateInstance(modal.value!).show()` -> `Dialog.getOrCreateInstance(...).show()`.
  `modal` ref is now an `HTMLDialogElement`.
- The `v-if="current"` dialog is rendered by Vue only when an item is selected; check that `show()` still runs
  after `nextTick()` and that closing via `data-bs-dismiss="dialog"` resets `current`.

`assets/src/module/field-single-image-drag.ts`

- Line 6: `Modal` import -> `Dialog`; `private modal!: Modal` -> `Dialog`.
- Lines 55 / 82: `HTMLDivElement` -> `HTMLDialogElement`.
- Line 83: `Modal.getOrCreateInstance` -> `Dialog.getOrCreateInstance`.
- Line 95: event `shown.bs.modal` -> `shown.bs.dialog` (verified: `Dialog.EVENT_KEY` is `.bs.dialog` and
  lifecycle events are built via `eventName('shown')` etc., so `show/shown/hide/hidden.bs.dialog`;
  `cancel.bs.dialog` is also fired on Esc).
- `this.modal.show()` / `hide()` should keep working, verify with the cropper `shown` flow.

Other TS that references modals but is not part of the `field/` templates (check separately):
`iframe-modal.ts`, `useBsModalAlert.ts`, `useIframeModal.ts`, `field-modal-select.ts`, `field-modal-tree.ts`,
`grid.ts` (batch modal).

### Open questions

- The `'bootstrap'` import in unicorn assets currently resolves to BS5. Decide whether to alias it (or add a
  separate `bootstrap6` import) per theme.
- `.dialog-lg` is 800px in BS6 (BS5 `.modal-lg` is 800px too); the sid cropper uses a fixed 400px container, so
  sizing should match.
- `field/modal/*` and `grid/batch-modal.blade.php` do not contain `.modal` markup themselves (they open modals via
  JS); verify when migrating the JS.
