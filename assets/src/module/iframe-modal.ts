import { useUniDirective } from '../composable';
import { mergeDeep } from '../utilities';

interface IFrameModalOptions {
  id?: string;
  size?: string | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
  resize?: boolean;
  height?: string;
  minHeight?: number;
}

type ModalAdapter = {
  open: (instance: IFrameModalElement, options: IFrameModalOptions) => Promise<void> | void;
  close: (instance: IFrameModalElement) => Promise<void> | void;
  listen: (instance: IFrameModalElement) => void;
  template: (instance: IFrameModalElement) => string;
};

const BS6_DIALOG_SIZES = ['dialog-sm', 'dialog-lg', 'dialog-xl', 'dialog-2xl'];

export class IFrameModalElement extends HTMLElement {
  static is = 'uni-iframe-modal';

  options!: IFrameModalOptions;
  modalElement!: HTMLDivElement;
  iframe!: HTMLIFrameElement;

  static modalHandler: () => ModalAdapter = useBs5ModalHandler;

  static get observedAttributes() {
    return ['options'];
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (name === 'options' && oldValue !== newValue) {
      this.options = this.parseOptions(newValue);
    }
  }

  protected parseOptions(value: string | null): IFrameModalOptions {
    try {
      return JSON.parse(value || '{}');
    } catch {
      return {};
    }
  }

  get selector() {
    return this.getAttribute('selector') || '[data-iframe-modal]';
  }

  get bootstrap(): string | null {
    return this.getAttribute('bootstrap');
  }

  useModalHandler() {
    return this.bootstrap === '6' ? useBs6ModalHandler() : IFrameModalElement.modalHandler();
  }

  connectedCallback() {
    this.options = this.parseOptions(this.getAttribute('options'));

    if (!this.innerHTML.trim()) {
      const { template } = this.useModalHandler();

      this.innerHTML = template(this);
    }

    // Todo: Default use innerHTML as modal element in v5
    this.modalElement = this.querySelector<HTMLDivElement>(this.selector)!;
    this.iframe = this.modalElement.querySelector<HTMLIFrameElement>('iframe')!;

    // @ts-ignore
    this.iframe.modalLink = () => {
      return this;
    };

    this.bindEvents();
  }

  bindEvents() {
    const { listen } = this.useModalHandler();

    listen(this);
  }

  async open(href: string, options: IFrameModalOptions = {}) {
    options = mergeDeep(
      {
        height: undefined,
        resize: false,
        minHeight: 500,
      },
      this.options,
      options
    );

    if (options.resize) {
      const onload = () => {
        this.resize(this.iframe, options.minHeight);

        this.iframe.removeEventListener('load', onload);
      };

      // Collapse the iframe so the new page's height is not clamped by the previous page's height.
      this.iframe.style.height = '0px';
      this.iframe.addEventListener('load', onload);
    } else {
      this.iframe.style.height = options.height || '500px';
    }

    this.iframe.src = href;

    const { open } = this.useModalHandler();

    await open(this, options);
  }

  async close() {
    this.iframe.src = '';
    const { close } = this.useModalHandler();

    await close(this);
  }

  resize(iframe: HTMLIFrameElement, minHeight: number = 500) {
    setTimeout(() => {
      if (!iframe.contentWindow) {
        return;
      }

      const doc = iframe.contentWindow.document;
      let height = Math.max(doc.documentElement.scrollHeight, doc.body?.scrollHeight ?? 0);

      height += 30;

      if (height < minHeight) {
        height = minHeight;
      }

      iframe.style.height = height + 'px';
    }, 30);
  }

  getModalId() {
    return this.options?.id || this.id + '__modal';
  }
}

async function init() {
  customElements.define(IFrameModalElement.is, IFrameModalElement);

  return useUniDirective('modal-link', {
    mounted(el, binding) {
      let options: IFrameModalOptions = {};

      options.height = el.dataset.height;
      options.resize = el.dataset.resize === '1' || el.dataset.resize === 'true';
      options.size = el.dataset.size;

      const target = binding.value;

      el.style.pointerEvents = '';

      el.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const im = document.querySelector(target);

        if (!im) {
          return;
        }

        let href: string | undefined = el.dataset.href;

        if (!href) {
          if ('src' in el) {
            href = el.src as string;
          } else if ('href' in el) {
            href = el.href as string;
          }
        }

        if (!href) {
          return;
        }

        im.open(href, options);
      });
    }
  });
}

export const ready = init();

export interface IFrameModalModule {
  IFrameModalElement: typeof IFrameModalElement;
  ready: typeof ready;
  useBs5ModalHandler: typeof useBs5ModalHandler,
  useBs6ModalHandler: typeof useBs6ModalHandler,
}

// Modal Adapter
// -----------------------------

export function useBs5ModalHandler(): ModalAdapter {
  return {
    async open(instance: IFrameModalElement, options: IFrameModalOptions) {
      const size = options.size || 'xl';

      const sizeClassName = size.startsWith('modal-') ? size : `modal-${size}`;

      const dialog = instance.modalElement.querySelector<HTMLDivElement>('.modal-dialog')!;
      dialog.classList.remove('modal-xxl', 'modal-xl', 'modal-lg', 'modal-sm', 'modal-xs');
      dialog.classList.add(sizeClassName);

      const { Modal } = await import('bootstrap');

      const modal = Modal.getOrCreateInstance(instance.modalElement);
      modal.show();
    },
    async close(instance: IFrameModalElement) {
      const { Modal } = await import('bootstrap');

      const modal = Modal.getOrCreateInstance(instance.modalElement);
      modal.hide();
    },
    listen(instance: IFrameModalElement) {
      instance.modalElement.addEventListener('hidden.bs.modal', () => {
        instance.iframe.src = '';
      });
    },
    template: (instance: IFrameModalElement) => {
      return `
<div class="modal fade c-unicorn-iframe-modal" id="${instance.getModalId()}"
    data-iframe-modal>
    <div class="modal-dialog ${instance.options?.size || 'modal-xl'}">
        <div class="modal-content">
            <div class="modal-body">
                <iframe class="c-unicorn-iframe-modal__iframe" width="100%" src="" frameborder="0"></iframe>
            </div>
        </div>
    </div>
</div>`;
    }
  }
}

function toBs6DialogSize(size: string = 'xl'): string {
  const name = size.replace(/^(modal|dialog)-/, '');

  if (name === 'xxl') {
    return 'dialog-2xl';
  }

  if (name === 'xs') {
    return 'dialog-sm';
  }

  return BS6_DIALOG_SIZES.includes(`dialog-${name}`) ? `dialog-${name}` : '';
}

export function useBs6ModalHandler(): ModalAdapter {
  return {
    async open(instance: IFrameModalElement, options: IFrameModalOptions) {
      const { Dialog } = await import('bootstrap6');

      const dialog = Dialog.getOrCreateInstance(instance.modalElement);

      const sizeClassName = toBs6DialogSize(options.size);

      instance.modalElement.classList.remove(...BS6_DIALOG_SIZES);

      if (sizeClassName) {
        instance.modalElement.classList.add(sizeClassName);
      }

      await dialog.show();
    },
    async close(instance: IFrameModalElement) {
      const { Dialog } = await import('bootstrap6');

      const dialog = Dialog.getOrCreateInstance(instance.modalElement);

      await dialog.hide();
    },
    listen(instance: IFrameModalElement) {
      instance.modalElement.addEventListener('close', () => {
        instance.iframe.src = '';
      });
    },
    template: (instance: IFrameModalElement) => {
      const size = toBs6DialogSize(instance.options?.size || 'xl');

      return `
<dialog class="dialog ${size} c-unicorn-iframe-modal" id="${instance.getModalId()}"
    data-iframe-modal>
    <div class="dialog-body">
        <iframe class="c-unicorn-iframe-modal__iframe" width="100%" src="" frameborder="0"></iframe>
    </div>
</dialog>`;
    }
  };
}
