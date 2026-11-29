import { t as mergeDeep } from "./arr.js";
import { useUniDirective } from "../unicorn.js";
//#region src/module/iframe-modal.ts
var IFrameModalElement = class extends HTMLElement {
	static is = "uni-iframe-modal";
	options;
	modalElement;
	modal;
	iframe;
	template() {
		return `
<div class="modal fade c-unicorn-iframe-modal" id="${this.getModalId()}"
    data-iframe-modal>
    <div class="modal-dialog ${this.options?.size || "modal-xl"}">
        <div class="modal-content">
            <div class="modal-body">
                <iframe class="c-unicorn-iframe-modal__iframe" width="100%" src="" frameborder="0"></iframe>
            </div>
        </div>
    </div>
</div>`;
	}
	get selector() {
		return this.getAttribute("selector") || "[data-iframe-modal]";
	}
	async getBootstrapModal() {
		const { Modal } = await import("bootstrap");
		return this.modal ??= Modal.getOrCreateInstance(this.modalElement);
	}
	connectedCallback() {
		this.options = JSON.parse(this.getAttribute("options") || "{}");
		if (!this.innerHTML.trim()) this.innerHTML = this.template();
		this.modalElement = this.querySelector(this.selector);
		this.iframe = this.modalElement.querySelector("iframe");
		this.iframe.modalLink = () => {
			return this;
		};
		this.bindEvents();
		this.getBootstrapModal();
	}
	bindEvents() {
		this.modalElement.addEventListener("hidden.bs.modal", () => {
			this.iframe.src = "";
		});
	}
	async open(href, options = {}) {
		options = mergeDeep({
			height: void 0,
			resize: false,
			size: "modal-lg",
			minHeight: 500
		}, this.options, options);
		if (options.resize) {
			const onload = () => {
				this.resize(this.iframe, options.minHeight);
				this.iframe.removeEventListener("load", onload);
			};
			this.iframe.style.height = "0px";
			this.iframe.addEventListener("load", onload);
		} else this.iframe.style.height = options.height || "500px";
		if (options.size != null) {
			const dialog = this.modalElement.querySelector(".modal-dialog");
			dialog.classList.remove("modal-lg", "modal-xl", "modal-sm", "modal-xs");
			dialog.classList.add(options.size);
		}
		this.iframe.src = href;
		(await this.getBootstrapModal()).show();
	}
	async close() {
		this.iframe.src = "";
		(await this.getBootstrapModal()).hide();
	}
	resize(iframe, minHeight = 500) {
		setTimeout(() => {
			if (!iframe.contentWindow) return;
			const doc = iframe.contentWindow.document;
			let height = Math.max(doc.documentElement.scrollHeight, doc.body?.scrollHeight ?? 0);
			height += 30;
			if (height < minHeight) height = minHeight;
			iframe.style.height = height + "px";
		}, 30);
	}
	getModalId() {
		return this.options?.id || this.id + "__modal";
	}
};
async function init() {
	customElements.define(IFrameModalElement.is, IFrameModalElement);
	return useUniDirective("modal-link", { mounted(el, binding) {
		let options = {};
		options.height = el.dataset.height;
		options.resize = el.dataset.resize === "1" || el.dataset.resize === "true";
		options.size = el.dataset.size;
		const target = binding.value;
		el.style.pointerEvents = "";
		el.addEventListener("click", (e) => {
			e.preventDefault();
			e.stopPropagation();
			const im = document.querySelector(target);
			if (!im) return;
			let href = el.dataset.href;
			if (!href) {
				if ("src" in el) href = el.src;
				else if ("href" in el) href = el.href;
			}
			if (!href) return;
			im.open(href, options);
		});
	} });
}
var ready = /*@__PURE__*/ init();
//#endregion
export { IFrameModalElement, ready };

//# sourceMappingURL=iframe-modal.js.map