// Nuxt Editor E2E (jest + playwright-core).
// Run from the assets directory: yarn test -t "ordered list"
// Env: E2E_URL=http://127.0.0.1:5187 reuse a running Vite server, E2E_HEADED=1 show the browser.
const { spawn, spawnSync } = require('node:child_process');
const { resolve } = require('node:path');
const { chromium } = require('playwright-core');

const assetsDir = resolve(__dirname, '../..');
const PORT = process.env.E2E_PORT || '5187';
const BASE = process.env.E2E_URL || `http://127.0.0.1:${PORT}`;
const FIXTURE = `${BASE}/tests/e2e/nuxt-editor.fixture.html`;

jest.setTimeout(60000);
jest.retryTimes(2, { logErrorsBeforeRetry: false });

let server;
let browser;
let page;

async function waitHttp(url, ms = 60000) {
  const end = Date.now() + ms;

  while (Date.now() < end) {
    if (server && (server.exitCode !== null || server.signalCode !== null)) {
      throw new Error(`Vite exited before serving ${url} (${server.exitCode ?? server.signalCode})`);
    }

    try {
      if ((await fetch(url)).ok) return;
    } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 500));
  }

  throw new Error(`Timeout waiting for ${url}`);
}

beforeAll(async () => {
  if (!process.env.E2E_URL) {
    const viteCli = resolve(require.resolve('vite/package.json'), '../bin/vite.js');
    server = spawn(process.execPath, [viteCli, '--host', '127.0.0.1', '--port', PORT, '--strictPort'], {
      cwd: assetsDir, stdio: 'inherit',
    });
  }

  await waitHttp(FIXTURE);
  browser = await chromium.launch({ channel: 'chrome', headless: !process.env.E2E_HEADED });
  page = await (await browser.newContext({ viewport: { width: 1200, height: 900 } })).newPage();
  page.setDefaultTimeout(8000);
}, 120000);

afterAll(async () => {
  try {
    await browser?.close();
  } finally {
    if (server) {
      if (process.platform === 'win32') {
        spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
      } else {
        server.kill();
      }
    }
  }
});

beforeEach(async () => {
  await page.goto(FIXTURE);
  await page.waitForFunction(() => window.editorFixture?.editor, null, { timeout: 60000 });
});

// ---- helpers --------------------------------------------------------------
const ed = (fn, arg) => page.evaluate(fn, arg);
const html = () => ed(() => window.editorFixture.editor.getHTML());
const blocks = () => page.locator('.tiptap > *');
const count = (str, re) => (str.match(new RegExp(re.source, 'g')) || []).length;

async function load(content) {
  await ed((c) => window.editorFixture.setValue(c), content);
  await page.waitForTimeout(150);
}

// Select text across top-level blocks [from..to] (0-based).
async function selectBlocks(from, to = from) {
  await ed(([f, t]) => {
    const { editor } = window.editorFixture;
    let start; let end; let i = 0;

    editor.state.doc.forEach((node, offset) => {
      if (i === f) start = offset + 1;
      if (i === t) end = offset + node.nodeSize - 1;
      i++;
    });
    editor.commands.focus();
    editor.commands.setTextSelection({ from: start, to: end });
  }, [from, to]);
  await page.waitForTimeout(400);
}

const para = (n) => Array.from({ length: n }, (_, i) => `<p>Line ${i + 1}</p>`).join('');

// Fixed toolbar button, found by its (raw key) aria-label.
async function toolbarClick(label, menuItem) {
  const btn = page.locator(`button[aria-label*="${label}"]`).first();
  await btn.waitFor({ state: 'attached' });

  if (menuItem) {
    // Open by keyboard so a floating toolbar cannot intercept the pointer.
    await btn.press('ArrowDown');
    await page.getByRole('menuitem', { name: new RegExp(menuItem) }).first().click();
  } else {
    // Dispatch directly so overlapping bubble menus can't intercept the click.
    await btn.evaluate((el) => el.click());
  }

  await page.waitForTimeout(150);
}

async function blockMenu(index, itemRe, subRe) {
  const block = blocks().nth(index);
  await block.scrollIntoViewIfNeeded();
  await block.hover({ position: { x: 12, y: 6 } });
  await page.waitForTimeout(250);
  await page.locator('[draggable=true] button[aria-haspopup=menu]').first().click();

  if (subRe) {
    await page.getByRole('menuitem', { name: subRe }).first().hover();
    await page.waitForTimeout(200);
  }

  await page.getByRole('menuitem', { name: itemRe }).first().click();
  await page.waitForTimeout(200);
}

// ---- block types (toolbar + block menu "Turn into") ------------------------
const blockFeatures = [
  { name: 'heading 1', toolbar: ['action.headings', 'action.heading'], turn: /action\.heading/, expect: /<h1/, multi: (o) => count(o, /<h1/) === 3 },
  { name: 'bullet list', toolbar: ['action.lists', 'bullet.list'], turn: /bullet\.list/, expect: /<ul/, multi: (o) => count(o, /<li/) === 3 },
  { name: 'ordered list', toolbar: ['action.lists', 'ordered.list'], turn: /ordered\.list/, expect: /<ol/, multi: (o) => count(o, /<li/) === 3 },
  { name: 'blockquote', toolbar: ['action.blockquote'], turn: /blockquote/, expect: /<blockquote/, multi: (o) => /<blockquote/.test(o) },
  { name: 'code block', toolbar: ['action.code.block'], turn: /code\.block/, expect: /<pre/, multi: (o) => /Line 1[\s\S]*Line 3/.test(o) },
];

describe.each(blockFeatures)('block type: $name', (f) => {
  const act = () => toolbarClick(...f.toolbar);

  it('toolbar / first line', async () => {
    await load(para(3));
    await selectBlocks(0);
    await act();
    expect(await html()).toMatch(f.expect);
  });

  it('toolbar / single line', async () => {
    await load(para(3));
    await selectBlocks(1);
    await act();
    const out = await html();
    expect(out).toMatch(f.expect);
    expect(out).toMatch(/<p[^>]*>Line 1/);
  });

  it('toolbar / multi line', async () => {
    await load(para(4));
    await selectBlocks(0, 2);
    await act();
    const out = await html();
    expect(out).toMatch(f.expect);
    expect(f.multi(out)).toBe(true);
  });

  it('block menu turn into / first line', async () => {
    await load(para(3));
    await blockMenu(0, f.turn, /turn\.into/);
    expect(await html()).toMatch(f.expect);
  });

  it('block menu turn into / single line', async () => {
    await load(para(3));
    await blockMenu(1, f.turn, /turn\.into/);
    const out = await html();
    expect(out).toMatch(f.expect);
    expect(out).toMatch(/<p[^>]*>Line 1/);
  });
});

// ---- marks ----------------------------------------------------------------
const markFeatures = [
  { name: 'bold', label: 'bold', re: /<strong/ },
  { name: 'italic', label: 'italic', re: /<em/ },
  { name: 'underline', label: 'underline', re: /<u>/ },
  { name: 'strikethrough', label: 'strikethrough', re: /<s>/ },
  { name: 'code', label: 'action.code', re: /<code/ },
  { name: 'highlight', label: 'highlight', re: /<mark/ },
];

describe.each(markFeatures)('mark: $name', ({ label, re }) => {
  it('toolbar / first line', async () => {
    await load(para(3));
    await selectBlocks(0);
    await toolbarClick(label);
    expect(await html()).toMatch(re);
  });

  it('toolbar / single line', async () => {
    await load(para(3));
    await selectBlocks(1);
    await toolbarClick(label);
    const out = await html();
    expect(out).toMatch(re);
    expect(out).not.toMatch(/<p[^>]*>(<[a-z]+>)+Line 1/);
  });

  it('toolbar / multi line', async () => {
    await load(para(3));
    await selectBlocks(0, 2);
    await toolbarClick(label);
    expect(count(await html(), re)).toBeGreaterThanOrEqual(3);
  });
});

// ---- text align -----------------------------------------------------------
describe.each(['left', 'center', 'right', 'justify'])('align: %s', (a) => {
  const re = new RegExp(`text-align:\\s*${a}`);

  it('toolbar / first line', async () => {
    await load(para(3));
    await selectBlocks(0);
    await toolbarClick(`align.${a}`);
    expect(await html()).toMatch(re);
  });

  it('toolbar / single line', async () => {
    await load(para(3));
    await selectBlocks(1);
    await toolbarClick(`align.${a}`);
    const out = await html();
    expect(out).toMatch(re);
    expect(out).not.toMatch(/<p[^>]*text-align[^>]*>Line 1/);
  });

  it('toolbar / multi line', async () => {
    await load(para(3));
    await selectBlocks(0, 2);
    await toolbarClick(`align.${a}`);
    expect(count(await html(), re)).toBe(3);
  });
});

// ---- misc toolbar ---------------------------------------------------------
describe('toolbar misc', () => {
  it('horizontal rule', async () => {
    await load(para(2));
    await selectBlocks(0);
    await toolbarClick('horizontal.rule');
    expect(await html()).toMatch(/<hr/);
  });

  it('undo / redo', async () => {
    await load(para(2));
    await selectBlocks(0);
    await toolbarClick('action.bold');
    expect(await html()).toMatch(/<strong/);
    await toolbarClick('action.undo');
    expect(await html()).not.toMatch(/<strong/);
    await toolbarClick('action.redo');
    expect(await html()).toMatch(/<strong/);
  });
});

// ---- block menu actions ---------------------------------------------------
describe('block menu', () => {
  it('clear formatting / first line', async () => {
    await load('<p><strong>Line 1</strong></p><p>Line 2</p>');
    await blockMenu(0, /clear\.formatting/);
    expect(await html()).not.toMatch(/<strong/);
  });

  it('duplicate / first line', async () => {
    await load(para(2));
    await blockMenu(0, /duplicate/);
    expect(count(await html(), /Line 1/)).toBe(2);
  });

  it('move down / first line', async () => {
    await load(para(2));
    await blockMenu(0, /move\.down/);
    expect(await html()).toMatch(/Line 2[\s\S]*Line 1/);
  });

  it('move up / single line', async () => {
    await load(para(3));
    await blockMenu(1, /move\.up/);
    expect(await html()).toMatch(/Line 2[\s\S]*Line 1/);
  });

  it('delete / first line', async () => {
    await load(para(3));
    await blockMenu(0, /delete/);
    const out = await html();
    expect(out).not.toMatch(/Line 1/);
    expect(out).toMatch(/Line 2/);
  });

  it('delete / single line', async () => {
    await load(para(3));
    await blockMenu(1, /delete/);
    const out = await html();
    expect(out).not.toMatch(/Line 2/);
    expect(out).toMatch(/Line 1/);
    expect(out).toMatch(/Line 3/);
  });
});

// ---- slash menu -----------------------------------------------------------
describe('slash menu', () => {
  it('converts first line to heading', async () => {
    await load('<p></p><p>Line 2</p>');
    await selectBlocks(0);
    await page.keyboard.type('/');
    await page.getByRole('option', { name: /action\.heading/ }).first().click({ timeout: 5000 });
    expect(await html()).toMatch(/<h1/);
  });

  it('inserts table on a single line', async () => {
    await load('<p>Line 1</p><p></p>');
    await selectBlocks(1);
    await page.keyboard.type('/');
    await page.getByRole('option', { name: /action\.table/ }).first().click({ timeout: 5000 });
    expect(await html()).toMatch(/<table/);
  });
});

// ---- API ------------------------------------------------------------------
describe('api', () => {
  it('setValue / getValue', async () => {
    await load('<h1>Title</h1><p>Body</p>');
    const v = await ed(() => window.editorFixture.getValue());
    expect(v).toMatch(/Title/);
    expect(v).toMatch(/Body/);
  });

  it('setEditable(false) hides toolbars', async () => {
    await load(para(1));
    expect(await page.locator('button[aria-label*="action.bold"]').count()).toBeGreaterThan(0);
    await ed(() => window.editorFixture.setEditable(false));
    await page.waitForTimeout(300);
    expect(await page.locator('button[aria-label*="action.bold"]').count()).toBe(0);
  });
});
