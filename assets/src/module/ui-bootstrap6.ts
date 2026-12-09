import * as bootstrap from 'bootstrap';
import { delegate, html, selectAll, selectOne, uid } from '../service';
import type { UIModalInterface, UIThemeInterface } from '../types';

// @types/bootstrap is v5 and lacks the BS6 renamed components (Modal -> Dialog, Dropdown -> Menu)
interface Bootstrap6Component {
  getOrCreateInstance(el: Element, options?: any): { show(): void; hide(): void; toggle(): void };
}

type Bootstrap6 = typeof bootstrap & {
  Dialog: Bootstrap6Component;
  Menu: Bootstrap6Component;
};

export class UIBootstrap6 implements UIThemeInterface {
  static instance: UIBootstrap6 | null = null;

  bootstrap = bootstrap as Bootstrap6;

  static get() {
    return this.instance ??= new this();
  }

  renderMessage(messages: string | string[], type: string = 'info'): () => void {
    if (!Array.isArray(messages)) {
      messages = [messages];
    }

    let text = '';
    const id = 'uni-msg-' + uid();

    messages.forEach((msg) => {
      text += `<div class="">${msg}</div>`;
    });

    const msgHtml = html(`<div id="${id}" class="alert theme-${type === 'error' ? 'danger' : type}" role="alert">
  <div>${text}</div>
  <button type="button" class="btn-close ms-auto" data-bs-dismiss="alert" aria-label="Close"></button>
</div>`);

    const container = selectOne('.c-messages-container');

    if (container) {
      container.appendChild(msgHtml);
    }

    return () => {
      const ele = document.getElementById(id);

      if (ele) {
        ele.remove();
      }
    };
  }

  clearMessages() {
    const container = selectOne('.c-messages-container');

    if (container) {
      container.innerHTML = '';
    }
  }

  modal: UIModalInterface = {
    show: async (selector: HTMLElement | string, options?: any) => {
      const modal = selectOne<HTMLElement>(selector);

      if (!modal) {
        throw new Error('Modal element not found');
      }

      const bsModal = this.bootstrap.Dialog.getOrCreateInstance(modal, options);

      bsModal.show();
    },
    hide: async (selector: HTMLElement | string) => {
      const modal = selectOne<HTMLElement>(selector);

      if (!modal) {
        throw new Error('Modal element not found');
      }

      const bsModal = this.bootstrap.Dialog.getOrCreateInstance(modal);

      if (bsModal) {
        bsModal.hide();
      }
    }
  };

  getMajorVersion(module: any) {
    return 6;
  }

  pushBootstrapToGlobal() {
    window.bootstrap = bootstrap;
  }

  adaptBs5() {
    selectAll('[data-bs-toggle="modal"]', (el) => {
      this.bootstrap.Dialog.getOrCreateInstance(el);
    });
    delegate(
      document,
      '[data-bs-toggle="dropdown"]:not(.disabled):not(:disabled)',
      'click',
      (e) => {
        e.preventDefault();
        this.bootstrap.Menu.getOrCreateInstance(e.currentTarget as HTMLElement).toggle();
      }
    );
  }
}

declare global {
  export interface Window {
    bootstrap: typeof bootstrap;
  }
}
