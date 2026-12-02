# Nuxt Editor E2E (jest + playwright-core)

Item-by-item suite for the Nuxt Editor (`src/module/nuxt-editor.ts`).
Every toolbar/block-menu feature is checked on the **first line**, a **single line**, and a **multi-line selection** (toolbar).

## Run

From the `assets` directory with Node.js 24 (skip the Chrome install if it is already installed):

```sh
yarn install
yarn exec playwright-core install chrome
yarn test
yarn test -t "heading 1"
```

The Jest job in `.github/workflows/ci.yml` runs the suite on pushes and pull requests with `yarn test --ci`. Jest starts Vite on port 5187 unless an existing server is supplied.

Env vars: `E2E_PORT` (override the Vite port), `E2E_URL` (use an existing server), `E2E_HEADED=1` (show browser).
Jest retries failed tests twice because toolbar menu clicks can be flaky.

## Extend

Add entries to `blockFeatures` / `markFeatures` in `nuxt-editor.test.cjs`, or add new `*.test.cjs` files under `tests/`.

## Packaging

`tests/` and `jest.config.cjs` are excluded from npm via `.npmignore`; composer dist excludes `/assets` via `.gitattributes`.
