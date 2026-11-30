import { MarkdownManager } from '@tiptap/markdown';
import { Fragment, Slice } from '@tiptap/pm/model';
import { Selection, TextSelection } from '@tiptap/pm/state';
import type { Editor } from '../../vue/components/NuxtEditor/types';

export type AiMode = 'continue' | 'fix' | 'extend' | 'reduce' | 'simplify' | 'summarize' | 'translate';

type Deps = { Extension: any, Plugin: any, PluginKey: any, Decoration: any, DecorationSet: any };

interface CompletionOptions {
  debounce: number;
  triggerCharacters: string[];
  onTrigger: (editor: Editor) => void;
  onDismiss: () => void;
}

const MAX_CONTEXT = 2000;
// Ghost-text only needs the tail of the text; a shorter prompt means a faster first token.
const SUGGEST_CONTEXT = 500;
const TRANSFORM_MODES: AiMode[] = ['fix', 'extend', 'reduce', 'simplify', 'summarize', 'translate'];

// Inline "ghost text" completion (Tab to accept, Escape to dismiss), ported from the Nuxt UI "AI completion" example.
export function createCompletion(deps: Deps, options: Partial<CompletionOptions> & Pick<CompletionOptions, 'onTrigger'>) {
  const { Extension, Plugin, PluginKey, Decoration, DecorationSet } = deps;
  const key = new PluginKey('aiCompletion');
  const opts: CompletionOptions = { debounce: 400, triggerCharacters: ['/', ':', '@'], onDismiss: () => {}, ...options };

  return Extension.create({
    name: 'completion',

    addStorage() {
      return { suggestion: '', position: null as number | null, timer: null as any };
    },

    addProseMirrorPlugins() {
      const storage = this.storage;

      return [
        new Plugin({
          key,
          props: {
            decorations: (state: any) => {
              if (!storage.suggestion || storage.position == null || storage.position > state.doc.content.size) {
                return DecorationSet.empty;
              }

              const widget = () => {
                const span = document.createElement('span');
                span.textContent = storage.suggestion;
                span.style.color = 'var(--ui-text-dimmed, #9ca3af)';
                span.style.pointerEvents = 'none';
                span.setAttribute('data-ai-suggestion', '');

                return span;
              };

              return DecorationSet.create(state.doc, [Decoration.widget(storage.position, widget, { side: 1 })]);
            },
          },
        }),
      ];
    },

    addKeyboardShortcuts() {
      const clear = () => {
        const had = !!this.storage.suggestion;
        this.storage.suggestion = '';
        this.storage.position = null;
        this.editor.view.dispatch(this.editor.state.tr.setMeta(key, true));

        return had;
      };

      return {
        Tab: ({ editor }: any) => {
          const text = this.storage.suggestion;

          if (!text) {
            return false;
          }

          clear();
          editor.commands.insertContent(text);

          return true;
        },
        Escape: () => {
          if (!clear()) {
            return false;
          }

          opts.onDismiss();

          return true;
        },
      };
    },

    onUpdate() {
      this.storage.suggestion = '';
      this.storage.position = null;
      clearTimeout(this.storage.timer);

      const { state } = this.editor;
      const { $from, empty } = state.selection;

      if (!empty || $from.parentOffset !== $from.parent.content.size) {
        return;
      }

      const text = $from.parent.textContent;

      if (text.length < 4 || /[.!?。！？]\s*$/.test(text) || opts.triggerCharacters.some((c) => text.endsWith(c))) {
        return;
      }

      this.storage.timer = setTimeout(() => opts.onTrigger(this.editor), opts.debounce);
    },

    onSelectionUpdate() {
      if (this.storage.suggestion && this.storage.position !== this.editor.state.selection.from) {
        this.storage.suggestion = '';
        this.storage.position = null;
        this.editor.view.dispatch(this.editor.state.tr.setMeta(key, true));
      }
    },
  });
}

export interface CompletionController {
  extension: any;
  handlers: Record<string, any>;
  isLoading: { value: boolean };
}

// Calls the backend completion endpoint and wires results to the editor (ghost text or in-place replacement).
export function createEditorCompletion(
  deps: Deps,
  request: (data: { prompt: string, mode: AiMode, language?: string }, onDelta: (delta: string) => void, signal?: AbortSignal) => Promise<void>,
  isLoading: { value: boolean },
): CompletionController {
  let seq = 0;
  let current: { mode: AiMode, language?: string } | null = null;
  let suggestAbort: AbortController | null = null;

  // Streams the reply; `onUpdate` receives the whole text received so far.
  const run = async (
    ed: Editor,
    prompt: string,
    mode: AiMode,
    language?: string,
    onUpdate?: (text: string, id: number) => void,
    signal?: AbortSignal,
  ) => {
    const id = ++seq;
    current = { mode, language };
    isLoading.value = true;

    try {
      let acc = '';

      await request({ prompt, mode, language }, (delta) => {
        acc += delta;
        onUpdate?.(acc, id);
      }, signal);

      return { id, text: acc.trim() };
    } finally {
      if (id === seq) {
        isLoading.value = false;
        current = null;
      }
    }
  };

  const extension = createCompletion(deps, {
    onTrigger: async (ed) => {
      // A transform in progress owns the loading state; an older suggestion request is simply superseded.
      if (isLoading.value && !suggestAbort) {
        return;
      }

      const { selection, doc } = ed.state;
      const prompt = doc.textBetween(Math.max(0, selection.from - SUGGEST_CONTEXT), selection.from, '\n');
      const pos = selection.from;

      if (!selection.empty || !prompt.trim()) {
        return;
      }

      if (!prompt.trim()) {
        return;
      }

      suggestAbort?.abort();
      const controller = suggestAbort = new AbortController();

      try {
        const storage = (ed.storage as any).completion;
        const show = (text: string) => {
          text = text.trimEnd();

          if (!text || ed.state.selection.from !== pos) {
            return;
          }

          storage.suggestion = /^[\s,.;:!?)]/.test(text) ? text : ' ' + text;
          storage.position = pos;
          ed.view.dispatch(ed.state.tr);
        };

        // No progressive update: show the suggestion once, when the full reply has arrived.
        const { id, text } = await run(ed, prompt, 'continue', undefined, undefined, controller.signal);

        if (id === seq) {
          show(text);
        }
      } catch (e) {
        if ((e as Error).name !== 'AbortError') {
          console.error(e);
        }
      } finally {
        if (suggestAbort === controller) {
          suggestAbort = null;
        }
      }
    },
  });

  const transform = (mode: AiMode) => ({
    canExecute: (ed: Editor) => !ed.state.selection.empty && !isLoading.value,
    isDisabled: () => isLoading.value,
    isActive: (_ed: Editor, cmd?: { language?: string }) =>
      isLoading.value && current?.mode === mode && (mode !== 'translate' || current.language === cmd?.language),
    execute: (ed: Editor, cmd?: { language?: string }) => {
      const { from, to } = ed.state.selection;
      let range = { from, to };

      // Keep the target range valid while the request is running.
      const track = ({ transaction }: any) => {
        range = { from: transaction.mapping.map(range.from), to: transaction.mapping.map(range.to, -1) };
      };
      ed.on('transaction', track);

      let last = 0;

      // Replace the original selection, then keep replacing our own inserted content as more text arrives.
      const apply = (text: string) => {
        if (!text) {
          return;
        }

        range = insertMarkdown(ed, range, text);
      };

      run(ed, ed.state.doc.textBetween(from, to, '\n'), mode, cmd?.language, (acc) => {
        if (Date.now() - last > 100) {
          last = Date.now();
          apply(acc.trim());
        }
      })
        .then(({ text }) => apply(text))
        .catch(console.error)
        .finally(() => ed.off('transaction', track));

      return ed.chain();
    },
  });

  const handlers: Record<string, any> = {
    aiContinue: {
      canExecute: () => !isLoading.value,
      isDisabled: () => isLoading.value,
      isActive: () => false,
      execute: (ed: Editor) => {
        const { selection, doc } = ed.state;
        const prompt = doc.textBetween(Math.max(0, selection.from - MAX_CONTEXT), selection.from, '\n');

        if (!prompt.trim()) {
          return ed.chain();
        }

        let range = { from: selection.from, to: selection.from };
        let last = 0;

        const track = ({ transaction }: any) => {
          range = { from: transaction.mapping.map(range.from), to: transaction.mapping.map(range.to, -1) };
        };
        ed.on('transaction', track);

        const apply = (text: string) => {
          if (!text) {
            return;
          }

          range = insertMarkdown(ed, range, /^[\s,.;:!?)]/.test(text) ? text : ' ' + text);
        };

        run(ed, prompt, 'continue', undefined, (acc) => {
          if (Date.now() - last > 100) {
            last = Date.now();
            apply(acc.trim());
          }
        })
          .then(({ text }) => apply(text))
          .catch(console.error)
          .finally(() => ed.off('transaction', track));

        return ed.chain();
      },
    },
  };

  for (const mode of TRANSFORM_MODES) {
    handlers['ai' + mode[0].toUpperCase() + mode.slice(1)] = transform(mode);
  }

  return { extension, handlers, isLoading };
}

// AI replies are markdown; parse them with the editor's own extensions so blocks and marks are kept.
// The first block is joined into the paragraph at `range.from` instead of starting a new one.
function insertMarkdown(ed: Editor, range: { from: number, to: number }, text: string): { from: number, to: number } {
  let blocks: any[] = [];

  try {
    const manager = new MarkdownManager({ extensions: (ed as any).extensionManager.extensions });
    blocks = manager.parse(text).content ?? [];
  } catch (e) {
    console.error(e);
  }

  const view = (ed as any).view;
  const schema = (ed as any).schema;

  if (!blocks.length) {
    ed.chain().focus().insertContentAt(range, text).run();

    return { from: range.from, to: ed.state.selection.to };
  }

  try {
    const nodes = blocks.map((b) => schema.nodeFromJSON(b));
    // Open both ends so the first/last textblocks merge with the surrounding paragraphs.
    const textblocks = nodes[0].isTextblock && nodes[nodes.length - 1].isTextblock;
    const slice = new Slice(Fragment.fromArray(nodes), textblocks ? 1 : 0, textblocks ? 1 : 0);
    const tr = view.state.tr.replace(range.from, range.to, slice);
    const end = range.from + slice.size;

    tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(end, tr.doc.content.size))));
    view.dispatch(tr.scrollIntoView());

    return { from: range.from, to: end };
  } catch (e) {
    console.error(e);
    ed.chain().focus().insertContentAt(range, text).run();

    return { from: range.from, to: ed.state.selection.to };
  }
}

export interface InsertOptions {
  format?: 'markdown' | 'html' | 'text';
  position?: 'cursor' | 'start' | 'end' | 'replace-selection' | 'replace-all';
}

// Public insert API for external code. Defaults: markdown at the cursor (replacing any selection).
export function insertContent(ed: Editor, content: string, options: InsertOptions = {}) {
  const { format = 'markdown', position = 'replace-selection' } = options;
  const doc = ed.state.doc;
  let range: { from: number, to: number };

  switch (position) {
    case 'start':
      range = { from: Selection.atStart(doc).from, to: Selection.atStart(doc).from };
      break;
    case 'end':
      range = { from: Selection.atEnd(doc).to, to: Selection.atEnd(doc).to };
      break;
    case 'replace-all':
      range = { from: 0, to: doc.content.size };
      break;
    case 'cursor':
      range = { from: ed.state.selection.to, to: ed.state.selection.to };
      break;
    default:
      range = { from: ed.state.selection.from, to: ed.state.selection.to };
  }

  if (format === 'markdown') {
    insertMarkdown(ed, range, content);
    return;
  }

  ed.chain().focus().insertContentAt(range, content, { parseOptions: { preserveWhitespace: format === 'text' ? 'full' : false } }).run();
}
