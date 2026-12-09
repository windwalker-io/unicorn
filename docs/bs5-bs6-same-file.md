# Supporting BS5 and BS6 in the same file

A single Blade / tpl file can support both Bootstrap 5 and 6: **keep the BS5 classes and append the BS6 classes after them**. The two sets do not conflict; each version's CSS only recognizes its own classes.

References: <https://getbootstrap.com/llms.txt>, <https://getbootstrap.com/docs/6.0/guides/migration/>

## Basic rules

- Write BS5 first, then BS6: `col-lg-5 lg:col-5`
- BS6 uses a prefix syntax for responsive classes, `bp:class` (BS5 uses the infix `class-bp`). Write the colon as-is in HTML; no escaping is needed.
- Breakpoint values differ: BS6 `lg` = 1024px (BS5: 992px), `xl` = 1280px, and `xxl` is renamed `2xl`.

## Mapping table

| Purpose | BS5 | BS6 | Same-file form |
|---------|-----|-----|----------------|
| Column width | `col-lg-5` | `lg:col-5` | `col-lg-5 lg:col-5` |
| Display | `d-none d-md-block` | `md:d-block` | `d-none d-md-block md:d-block` |
| Hide | `d-block d-lg-none` | `lg:d-none` | `d-block d-lg-none lg:d-none` |
| Spacing | `mb-lg-0` | `lg:mb-0` | `mb-lg-0 lg:mb-0` |
| Alignment | `ms-md-auto` | `md:ms-auto` | `ms-0 ms-md-auto md:ms-auto` |
| Navbar | `navbar-expand-lg` | `lg:navbar-expand` | `navbar-expand-lg lg:navbar-expand` |
| Solid button | `btn btn-primary` | `btn btn-solid theme-primary` | `btn btn-primary btn-solid theme-primary` |
| Outline button | `btn btn-outline-secondary` | `btn btn-outline theme-secondary` | `btn btn-outline-secondary btn-outline theme-secondary` |
| Text color | `text-secondary` / `text-muted` | `fg-secondary` | `text-muted fg-secondary` |
| Alert | `alert alert-danger` | `alert theme-danger` | `alert alert-danger theme-danger` |

`btn-sm` exists in both versions and can be shared as-is (BS6 also adds `btn-xs`).

## Notes

- **Always place the BS6 class after its BS5 counterpart**, so the pairs are easy to read and the BS5 part is easy to remove later.
- **Classes missing in BS6 silently do nothing**: `table-responsive-lg` (BS6 only has `.table-responsive`), `.form-select` (use `form-control`), `.text-*` colors (use `.fg-*`), and `.text-bg-*` (use `bg-x fg-contrast-x`).
- **BS5 does not know `theme-*`, `btn-solid` or `fg-*`**, so the appended classes are harmless extras under BS5.
- `.btn-default` does not exist in BS5 or BS6; do not use it.
- Navbar-expand, card-group and horizontal list-group use container queries in BS6; a parent needs to be a query container (e.g. `.contains-inline`).
- `.btn-close` color follows `data-bs-theme`; `.btn-close-white` is removed in BS6.
- `.navbar-dark` is removed in BS6; add `data-bs-theme="dark"` in the same file (also supported by BS 5.3+).

## Not shareable (needs separate markup)

| Item | BS5 | BS6 |
|------|-----|-----|
| Navbar collapse | `data-bs-toggle="collapse"` + `.navbar-collapse` | `data-bs-toggle="drawer"` + `<dialog class="drawer">` |
| Dropdown | `data-bs-toggle="dropdown"`, `.dropdown-menu`, `.dropdown-item` | `data-bs-toggle="menu"`, `.menu`, `.menu-item` |
| Modal | `.modal` / `.modal-dialog` / `data-bs-dismiss="modal"` | `<dialog class="dialog">` / `data-bs-dismiss="dialog"` |
| Dismissible alert | `.alert-dismissible` + `.fade show` | Drop `.alert-dismissible`; put `.btn-close` directly in the alert |
| Checkbox / switch | `.form-check` + `.form-check-input` | `<input class="check">` / `switch` / `radio` |
| Floating label | Label after the input | Label must come before the input |

Separate theme directories: `views/ui/bootstrap5/` and `views/ui/bootstrap6/` are maintained independently. `bootstrap6/` is BS6-only and **must not rely on `bs6-adapter`**; use native BS6 classes and do not keep BS5 classes there.

## JS notes

- BS6 JS has no `Modal`; use `Dialog` (`bootstrap.Dialog.getOrCreateInstance`). It also provides `Menu` and `Drawer`.
- `uni-iframe-modal` selects the BS6 `<dialog>` handler via the `bootstrap="6"` attribute; the default is BS5.
- Dialogs are opened and closed with `showModal()` / `close()`.
