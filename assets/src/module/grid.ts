import { __, delegate, deleteConfirm, h, loadAlpine, simpleAlert, simpleConfirm, slideDown, slideUp } from '../service';
import { Nullable } from '../types';
import type { UnicornFormElement } from './form';

export class UnicornGridElement {
  options: Record<string, any>;
  ordering = '';
  state = {};

  constructor(
    selector: string,
    public element: HTMLElement,
    public form: UnicornFormElement,
    options: Record<string, any> = {}
  ) {
    this.options = { ...options };

    this.bindEvents();
  }

  bindEvents() {
    const inputs = this.element.querySelectorAll<HTMLInputElement>('input[data-role=grid-checkbox]');

    for (const ch of inputs) {
      // No-longer need this since browsers will trigger change event when checkbox is checked/unchecked
      // ch.addEventListener('click', () => {
      //   ch.dispatchEvent(new CustomEvent('change'));
      // });

      ch.addEventListener('change', () => {
        const event = new CustomEvent('unicorn:checked', {
          detail: { grid: this }
        });

        this.form.element?.dispatchEvent(event);
      });
    }

    if (this.form.element) {
      this.bindMustCheckedEvent(this.form.element);
    }
  }

  private bindMustCheckedEvent(form: HTMLFormElement) {
    delegate(document, '[data-must-checked]', 'mousedown', (e) => {
      const target = e.currentTarget as HTMLElement;

      const selector = target.dataset.mustChecked!;

      if (!selector || !form.matches(selector)) {
        return;
      }
      
      // Prevent modal
      const toggle = target.dataset.bsToggle;

      if (toggle === 'modal') {
        const modalTarget = target.dataset.bsTarget;

        if (modalTarget) {
          this.preventBSModal(modalTarget, this.getMustCheckedMessage());
        }
      }
    });
  }

  preventBSModal(selector?: string | HTMLElement, msg?: string | boolean) {
    let modalElement: HTMLElement | null = null;

    if (typeof selector === 'string') {
      modalElement = document.querySelector(selector);
    } else if (selector instanceof HTMLElement) {
      const modalTarget = selector.dataset.bsTarget;

      if (modalTarget) {
        modalElement = document.querySelector(modalTarget);
      } else {
        modalElement = selector;
      }
    }

    if (modalElement) {
      modalElement?.addEventListener('show.bs.modal', (e) => {
        if (!this.hasChecked()) {
          e.preventDefault();
          e.stopPropagation();

          if (msg) {
            if (msg === true) {
              msg = this.getMustCheckedMessage();
            }

            simpleAlert(msg);
          }
        }
      }, { once: true });
    }
  }

  initComponent(store = 'grid', custom: Record<string, string> = {}) {
    this.ordering = this.element?.dataset?.ordering || '';

    if (this.ordering) {
      if (!this.ordering.toLowerCase().endsWith(' asc')
        && !this.ordering.toLowerCase().endsWith(' desc')) {
        this.ordering += ' ASC';
      }
    }

    return loadAlpine((Alpine) => {
      Alpine.store(store, this.useState(custom));
    });
  }

  useState(this: any, custom: Record<string, any> = {}) {
    const state: Partial<Record<string, any>> = {
      form: this.form.useState(custom),
    };

    Object.getOwnPropertyNames(Object.getPrototypeOf(this))
      .map(item => {
        const prop = this[item];

        if (typeof prop === 'function') {
          return state[item] = this[item].bind(this);
        }

        return item;
      });

    return Object.assign(
      state,
      custom
    );
  }

  getElement() {
    return this.element;
  }

  sendFilter($event?: Event, method?: string) {
    if ($event) {
      $event.preventDefault();
    }

    this.form.submit(null, null, method);
  }

  clearFilters(element: HTMLElement, method?: Nullable<string>): void {
    element.querySelectorAll('input, textarea, select').forEach((ele) => {
      (ele as HTMLInputElement).value = '';
    });

    this.form.submit(null, null, method);
  }

  async toggleFilters(open: boolean, filterForm: HTMLElement) {
    if (open) {
      await slideDown(filterForm);
    } else {
      await slideUp(filterForm);
    }
  }

  sort($el: HTMLElement): boolean {
    const dir = this.getDirection($el);

    const field = $el.dataset.field;
    let asc = $el.dataset.asc;
    let desc = $el.dataset.desc;

    if (field) {
      asc = field + ' ASC';
      desc = field + ' DESC';
    }

    if (dir === 'ASC') {
      return this.sortBy(desc);
    }

    return this.sortBy(asc);
  }

  /**
   * Sort two items.
   */
  sortBy(ordering: Nullable<string>): boolean {
    if (!ordering) {
      return false;
    }

    let orderingInput = this.element.querySelector<HTMLInputElement>('input[name=list_ordering]');

    if (!orderingInput) {
      orderingInput = h('input', { name: 'list_ordering', type: 'hidden', value: '' });

      this.element.appendChild(orderingInput);
    }

    orderingInput.value = ordering;

    return this.form.put();
  }

  isSortActive($el: HTMLElement): boolean {
    return this.getDirection($el) != null;
  }

  getDirection($el: HTMLElement): "ASC" | "DESC" | null {
    const field = $el.dataset.field;
    let asc = $el.dataset.asc;
    let desc = $el.dataset.desc;

    if (field) {
      asc = field + ' ASC';
      desc = field + ' DESC';
    }

    if (this.orderingEquals(asc, this.ordering)) {
      return 'ASC';
    } else if (this.orderingEquals(desc, this.ordering)) {
      return 'DESC';
    }

    return null;
  }

  orderingEquals(a: Nullable<string>, b: Nullable<string>): boolean {
    a = a || '';
    b = b || '';

    a = a.replace(/\s+/g, ' ').trim().toLowerCase();
    b = b.replace(/\s+/g, ' ').trim().toLowerCase();

    return a === b;
  }

  /**
   * Check a row's checkbox.
   */
  checkRow(row: number, value = true): void {
    const ch = this.getCheckboxByRow(row);

    if (!ch) {
      throw new Error('Checkbox of row: ' + row + ' not found.');
    }

    ch.checked = value;
    ch.dispatchEvent(new Event('input'));
    ch.dispatchEvent(new Event('change'));
  }

  getCheckboxByRow(row: number): Nullable<HTMLInputElement> {
    return this.form.element?.querySelector<HTMLInputElement>(
      `input[data-role=grid-checkbox][data-row-number="${row}"]`
    );
  }

  /**
   * Update a row.
   */
  updateRow(row: number, url?: Nullable<string>, data?: Nullable<Record<string, any>>) {
    const ch = this.getCheckboxByRow(row);

    if (!ch) {
      return false;
    }

    return this.updateItem(ch.value, url, data);
  }

  /**
   * Update an item by id.
   */
  updateItem(id: string | number, url?: Nullable<string>, data?: Nullable<Record<string, any>>): boolean {
    this.toggleAll(false);

    this.disableAllCheckboxes();

    this.form.injectInput('id[]', id);

    return this.form.patch(url, data);
  }

  /**
   * Update a item with batch task.
   */
  updateItemByTask(
    task: string,
    id: string | number,
    url?: Nullable<string>,
    data?: Nullable<Record<string, any>>
  ): boolean {
    data = data || {};
    data.task = task;

    return this.updateItem(id, url, data);
  }

  /**
   * @deprecated  Use updateItemByTask() instead.
   */
  doTask(task: string, id: number | string, url?: Nullable<string>, data?: Nullable<Record<string, any>>): boolean {
    return this.updateItemByTask(task, id, url, data);
  }

  /**
   * Update a row with batch task.
   */
  updateRowByTask(task: string, row: number, url?: Nullable<string>, data?: Nullable<Record<string, any>>): boolean {
    const ch = this.getCheckboxByRow(row);

    if (!ch) {
      return false;
    }

    return this.updateItemByTask(task, ch.value, url, data);
  }

  /**
   * Batch update items.
   */
  updateListByTask(task: string, url?: Nullable<string>, data?: Nullable<Record<string, any>>): boolean {
    data = data || {};
    data.task = task;

    return this.form.patch(url, data);
  }

  /**
   * @deprecated  Use updateListByTask() instead.
   */
  batch(task: string, url?: Nullable<string>, data?: Nullable<Record<string, any>>): boolean {
    return this.updateListByTask(task, url, data);
  }

  /**
   * @deprecated  Use updateListByTask() instead.
   */
  updateByTask(task: string, url?: Nullable<string>, data?: Nullable<Record<string, any>>): boolean {
    return this.updateListByTask(task, url, data);
  }

  /**
   * Copy a row.
   */
  copyItem(id: string | number, url?: Nullable<string>, data?: Nullable<Record<string, any>>): boolean {
    this.toggleAll(false);

    this.disableAllCheckboxes();

    this.form.injectInput('id[]', id);

    return this.form.post(url, data);
  }

  /**
   * Copy a row.
   */
  copyRow(row: number, url?: Nullable<string>, data?: Nullable<Record<string, any>>): boolean {
    const ch = this.getCheckboxByRow(row);

    if (!ch) {
      return false;
    }

    return this.copyItem(ch.value, url, data);
  }

  /**
   * Delete checked items.
   */
  deleteList(
    message?: Nullable<string> | false,
    url?: Nullable<string>,
    data?: Nullable<Record<string, any>>
  ): boolean {
    // validateChecked() always returns `this`, so check the state explicitly
    if (!this.hasChecked()) {
      this.validateChecked();
      return false;
    }

    message = message == null ? __('unicorn.message.delete.confirm') : message;

    if (message !== false) {
      simpleConfirm(message).then(isConfirm => {
        if (isConfirm) {
          this.form.delete(url, data);
        }
      });
    } else {
      this.form.delete(url, data);
    }

    return true;
  }

  /**
   * Delete an item by row.
   */
  async deleteRow(
    row: number,
    msg?: Nullable<string>,
    url?: Nullable<string>,
    data?: Nullable<Record<string, any>>
  ): Promise<boolean> {
    const ch = this.getCheckboxByRow(row);

    if (!ch) {
      return false;
    }

    return this.deleteItem(ch.value, msg, url, data);
  }

  /**
   * Delete an item.
   */
  async deleteItem(id: string,
                   msg?: Nullable<string>,
                   url?: Nullable<string>,
                   data?: Nullable<Record<string, any>>): Promise<boolean> {
    msg = msg || __('unicorn.message.delete.confirm');

    const isConfirm = await deleteConfirm(msg);

    if (isConfirm) {
      // this.toggleAll(false);
      // this.checkRow(row);
      data = data || {};

      data.id = id;

      this.form.delete(url, data);
    }

    return isConfirm;
  }

  /**
   * Toggle all checkboxes.
   */
  toggleAll(value: boolean) {
    Array.from(
      this.element.querySelectorAll<HTMLInputElement>('input[data-role=grid-checkbox][type=checkbox]')
    )
      .forEach((input) => {
        input.checked = value;

        input.dispatchEvent(new CustomEvent('input'));
        input.dispatchEvent(new CustomEvent('change'));
      });

    return this;
  }

  disableAllCheckboxes() {
    Array.from(
      this.element.querySelectorAll<HTMLInputElement>('input[data-role=grid-checkbox][type=checkbox]')
    )
      .forEach((input) => {
        input.disabled = true;
      });
  }

  /**
   * Count checked checkboxes.
   */
  countChecked(): number {
    return this.getChecked().length;
  }

  /**
   * Get Checked boxes.
   */
  getChecked(): HTMLInputElement[] {
    return Array.from(
      this.element.querySelectorAll<HTMLInputElement>('input[data-role=grid-checkbox][type=checkbox]:checked')
    );
  }

  getCheckedValues(): string[] {
    return this.getChecked().map(input => input.value);
  }

  /**
   * Validate there has one or more checked boxes.
   */
  validateChecked(
    event?: Event,
    callback?: (grid: UnicornGridElement) => any,
    errorMsg: string | boolean | null | ((grid: UnicornGridElement) => any) = true
  ): this {
    if (!this.hasChecked()) {
      if (errorMsg === true) {
        errorMsg = this.getMustCheckedMessage();
      }

      if (typeof errorMsg === 'string' && errorMsg !== '') {
        simpleAlert(errorMsg);
      } else if (typeof errorMsg === 'function') {
        errorMsg(this);
      }

      if (event) {
        event.stopPropagation();
        event.preventDefault();

        const target = event.currentTarget as HTMLElement;

        if (target.dataset.bsToggle === 'modal') {
          if (target.dataset.bsTarget) {
            this.preventBSModal(target.dataset.bsTarget);
          }
        }
      }

      return this;
    }

    if (callback) {
      callback(this);
    }

    return this;
  }

  async validateCheckedPromise() {
    if (!this.hasChecked()) {
      throw new Error('No items checked.');
    }

    return this;
  }

  getMustCheckedMessage(): string {
    return __('unicorn.message.grid.checked');
  }

  hasChecked(): boolean {
    return this.countChecked() > 0;
  }

  /**
   * Show a confirm dialog and resolve with the user's choice.
   */
  async confirmTrue(message?: Nullable<string>): Promise<boolean> {
    return simpleConfirm(message ?? __('unicorn.message.delete.confirm'));
  }

  /**
   * Require at least one checked row, then ask for confirmation.
   * Resolves false (with an alert) when nothing is checked.
   */
  async hasCheckedAndConfirmTrue(message?: Nullable<string>): Promise<boolean> {
    if (!this.hasChecked()) {
      this.validateChecked();
      return false;
    }

    return this.confirmTrue(message);
  }

  /**
   * Reorder all.
   */
  reorderAll(url?: Nullable<string>, data?: Nullable<Record<string, any>>) {
    return this.updateListByTask('reorder', url, data);
  }

  /**
   * Reorder items.
   */
  moveItem(id: number | string, delta: number, url?: Nullable<string>, data?: Nullable<Record<string, any>>): boolean {
    data = data || {};
    data.delta = delta;

    return this.updateItemByTask('move', id, url, data);
  }

  moveUp(id: string | number, url?: Nullable<string>, data?: Nullable<Record<string, any>>): boolean {
    return this.moveItem(id, -1, url, data);
  }

  moveDown(id: string | number, url?: Nullable<string>, data?: Nullable<Record<string, any>>): boolean {
    return this.moveItem(id, 1, url, data);
  }

  getId(suffix = '') {
    return this.form.element?.id + suffix;
  }
}
