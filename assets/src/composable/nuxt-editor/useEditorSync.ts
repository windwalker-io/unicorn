import { ref } from 'vue';
import type { Content } from '@tiptap/core';

// Keep the editor content and the original textarea in sync (the textarea is what the form submits).
export function useEditorSync(
  element: HTMLTextAreaElement,
  format: string,
  parse: (value: string, format: string) => Content,
) {
  const content = ref<Content>(parse(element.value, format));

  function serialize(value: Content): string {
    if (format === 'json') {
      return JSON.stringify(value);
    }

    const html = (value as string) ?? '';

    return format === 'html' ? unwrapCellParagraphs(html) : html;
  }

  // Write editor content back to the textarea and fire input/change for form listeners.
  function update(value: Content) {
    content.value = value;
    element.value = serialize(value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function set(value: string) {
    content.value = parse(value, format);
    element.value = value;
  }

  return { content, update, set };
}

// Table cells are saved without <p>; multiple paragraphs in one cell are joined by <br>.
function unwrapCellParagraphs(html: string): string {
  if (!/<t[dh][\s>]/i.test(html)) {
    return html;
  }

  const doc = new DOMParser().parseFromString(html, 'text/html');

  doc.querySelectorAll('td > p, th > p').forEach((p) => {
    if (p.nextElementSibling?.tagName === 'P') {
      p.after(doc.createElement('br'));
    }

    p.replaceWith(...Array.from(p.childNodes));
  });

  return doc.body.innerHTML;
}
