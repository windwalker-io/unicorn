// Host + shadow root: isolate Tailwind from Bootstrap.
// `root` hosts the Vue app; `portal` receives popovers/menus so they also live inside the shadow root.
export interface ShadowExtraCss {
  /** Raw CSS texts injected into the shadow root. */
  styles?: string[];
  /** Stylesheet URLs loaded into the shadow root (and the document, so their `@font-face` works). */
  stylesheets?: string[];
}

export function createShadowHost(css: string, extra: ShadowExtraCss = {}) {
  const host = document.createElement('div');
  host.className = 'c-nuxt-editor';
  const shadow = host.attachShadow({ mode: 'open' });

  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  const sheets = [sheet];

  for (const text of extra.styles ?? []) {
    const extraSheet = new CSSStyleSheet();
    extraSheet.replaceSync(text);
    sheets.push(extraSheet);
  }

  shadow.adoptedStyleSheets = sheets;

  // `@property` and `@font-face` rules are ignored inside shadow roots, hoist them to document.
  const hoisted = sheets
    .flatMap((s) => Array.from(s.cssRules).flatMap((r) => collectHoisted(r)))
    .join('\n');

  if (hoisted) {
    const id = 'nuxt-editor-hoisted-' + hash(hoisted);

    if (!document.getElementById(id)) {
      const style = document.createElement('style');
      style.id = id;
      style.textContent = hoisted;
      document.head.appendChild(style);
    }
  }

  for (const href of extra.stylesheets ?? []) {
    const link = () => {
      const el = document.createElement('link');
      el.rel = 'stylesheet';
      el.href = href;
      return el;
    };

    shadow.appendChild(link());

    // Fonts declared by a stylesheet inside a shadow root are not registered, load it in the document too.
    if (!Array.from(document.querySelectorAll('link[rel=stylesheet]')).some((l) => (l as HTMLLinkElement).href === link().href)) {
      document.head.appendChild(link());
    }
  }

  const portal = document.createElement('div');
  // Keep menus/popovers above the editor's floating drag handle.
  portal.style.cssText = 'position: relative; z-index: 100;';
  const root = document.createElement('div');
  root.className = 'nuxt-ui-root';
  shadow.append(root, portal);

  // Page-level key listeners (e.g. the Evernote Web Clipper's "`" shortcut) see the shadow host as the event
  // target, which is not editable, so they would fire. Keep the backtick inside the editor.
  const stopBacktick = (e: KeyboardEvent) => {
    if (e.key === '`' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.stopPropagation();
    }
  };

  for (const target of [root, portal]) {
    for (const type of ['keydown', 'keypress', 'keyup'] as const) {
      target.addEventListener(type, stopBacktick);
    }
  }

  return { host, root, portal };
}

function hash(str: string): string {
  let h = 0;

  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }

  return (h >>> 0).toString(36);
}

// Recursively collect `@property` and `@font-face` rules (they must live in the document, not a shadow root).
function collectHoisted(rule: CSSRule): string[] {
  if (rule instanceof CSSPropertyRule || rule instanceof CSSFontFaceRule) {
    return [rule.cssText];
  }

  const children = (rule as any).cssRules as CSSRuleList | undefined;

  return children ? Array.from(children).flatMap(collectHoisted) : [];
}
