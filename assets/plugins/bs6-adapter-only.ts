import type { Plugin } from 'vite';

// Selectors that only exist in BS6 output because the adapter `@extend`ed them.
const LEGACY_SELECTOR = new RegExp(
  '\\.('
  + [
    '(btn-(outline-)?|alert-)(primary|secondary|success|danger|warning|info|dark|light)',
    'btn-default|dropdown-menu|dropdown-item|dropdown-divider|dropdown-header|form-select|sr-only',
    'text-(muted|secondary|dark|white|body|primary|success|danger|warning|info)|bg-(light|dark)',
    'form-check-input|form-switch|spinner-border-sm',
  ].join('|')
  + ')(?![\\w-])'
);

/**
 * The adapter compiles with the whole BS6 CSS so `@extend` works. Strip everything before the
 * `bs6-adapter-start` marker except the rules/selectors added by `@extend`.
 */
function bs6AdapterOnlyPostcss() {
  return {
    postcssPlugin: 'bs6-adapter-only',
    Once(root: any, { result }: any) {
      if (!String(result.opts.from || '').endsWith('bs6-adapter.scss')) {
        return;
      }

      const marker = root.nodes.find((n: any) => n.type === 'comment' && n.text.includes('bs6-adapter-start'));

      if (!marker) {
        return;
      }

      const prune = (node: any) => {
        if (node.type === 'rule') {
          const selectors = node.selectors.filter((s: string) => LEGACY_SELECTOR.test(s));

          if (selectors.length) {
            node.selectors = selectors;
          } else {
            node.remove();
          }
        } else if (node.type === 'atrule' && node.nodes) {
          [...node.nodes].forEach(prune);

          if (node.nodes.length === 0) {
            node.remove();
          }
        } else {
          node.remove();
        }
      };

      for (const node of [...root.nodes]) {
        if (node === marker) {
          break;
        }

        prune(node);
      }

      marker.remove();

      // The prebuilt BS6 dist (CDN / npm `dist`) prefixes every custom property with `--bs-`,
      // while the SCSS source we compile against does not.
      root.walkDecls((decl: any) => {
        if (/^--(?!bs-)/.test(decl.prop)) {
          decl.prop = decl.prop.replace(/^--/, '--bs-');
        }

        if (decl.value.includes('var(--')) {
          decl.value = decl.value.replace(/var\(--(?!bs-)/g, 'var(--bs-');
        }
      });
    },
  };
}
bs6AdapterOnlyPostcss.postcss = true;

export function bs6AdapterOnly(): Plugin {
  return {
    name: 'bs6-adapter-only',
    config: () => ({
      css: { postcss: { plugins: [bs6AdapterOnlyPostcss()] } },
    }),
  };
}
