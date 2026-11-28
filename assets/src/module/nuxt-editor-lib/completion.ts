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
const TRANSFORM_MODES: AiMode[] = ['fix', 'extend', 'reduce', 'simplify', 'summarize', 'translate'];

// Inline "ghost text" completion (Tab to accept, Escape to dismiss), ported from the Nuxt UI "AI completion" example.
export function createCompletion(deps: Deps, options: Partial<CompletionOptions> & Pick<CompletionOptions, 'onTrigger'>) {
  const { Extension, Plugin, PluginKey, Decoration, DecorationSet } = deps;
  const key = new PluginKey('aiCompletion');
  const opts: CompletionOptions = { debounce: 800, triggerCharacters: ['/', ':', '@'], onDismiss: () => {}, ...options };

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
  request: (data: { prompt: string, mode: AiMode, language?: string }) => Promise<string>,
  isLoading: { value: boolean },
): CompletionController {
  let seq = 0;
  let current: { mode: AiMode, language?: string } | null = null;

  const run = async (ed: Editor, prompt: string, mode: AiMode, language?: string) => {
    const id = ++seq;
    current = { mode, language };
    isLoading.value = true;

    try {
      return { id, text: (await request({ prompt, mode, language })).trim() };
    } finally {
      if (id === seq) {
        isLoading.value = false;
        current = null;
      }
    }
  };

  const extension = createCompletion(deps, {
    onTrigger: async (ed) => {
      if (isLoading.value) {
        return;
      }

      const { selection, doc } = ed.state;
      const prompt = doc.textBetween(Math.max(0, selection.from - MAX_CONTEXT), selection.from, '\n');
      const pos = selection.from;

      if (!selection.empty || !prompt.trim()) {
        return;
      }

      if (!prompt.trim()) {
        return;
      }

      try {
        const { text } = await run(ed, prompt, 'continue');

        if (!text || ed.state.selection.from !== pos) {
          return;
        }

        const storage = (ed.storage as any).completion;
        storage.suggestion = /^[\s,.;:!?)]/.test(text) ? text : ' ' + text;
        storage.position = pos;
        ed.view.dispatch(ed.state.tr);
      } catch (e) {
        console.error(e);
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

      run(ed, ed.state.doc.textBetween(from, to, '\n'), mode, cmd?.language)
        .then(({ text }) => {
          if (text) {
            ed.chain().focus().insertContentAt(range, text).run();
          }
        })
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

        run(ed, prompt, 'continue')
          .then(({ text }) => {
            if (text) {
              ed.chain().focus().insertContent(/^[\s,.;:!?)]/.test(text) ? text : ' ' + text).run();
            }
          })
          .catch(console.error);

        return ed.chain();
      },
    },
  };

  for (const mode of TRANSFORM_MODES) {
    handlers['ai' + mode[0].toUpperCase() + mode.slice(1)] = transform(mode);
  }

  return { extension, handlers, isLoading };
}
