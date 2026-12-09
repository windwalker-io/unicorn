import { MaybePromise } from './base.ts';

export interface UIThemeInterface {
  renderMessage(messages: string | string[], type?: string): () => any;

  clearMessages(): void;

  modal: UIModalInterface;
}

export interface UIModalInterface {
  show(selector: HTMLElement | string, options?: any): MaybePromise<any>;

  hide(selector: HTMLElement | string): MaybePromise<any>;
}
