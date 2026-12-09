import { useUniDirective } from "../unicorn.js";
import { t as mergeDeep } from "./arr.js";
// src/module/iframe-modal.ts
var BS6_DIALOG_SIZES = [
	"dialog-sm",
	"dialog-lg",
	"dialog-xl",
	"dialog-2xl"
];
var IFrameModalElement = class IFrameModalElement extends HTMLElement {
	static is = "uni-iframe-modal";
	options;
	modalElement;
	iframe;
	static modalHandler = useBs5ModalHandler;
	static get observedAttributes() {
		return ["options"];
	}
	attributeChangedCallback(name, oldValue, newValue) {
		if (name === "options" && oldValue !== newValue) this.options = this.parseOptions(newValue);
	}
	parseOptions(value) {
		try {
			return JSON.parse(value || "{}");
		} catch {
			return {};
		}
	}
	get selector() {
		return this.getAttribute("selector") || "[data-iframe-modal]";
	}
	get bootstrap() {
		return this.getAttribute("bootstrap");
	}
	useModalHandler() {
		return this.bootstrap === "6" ? useBs6ModalHandler() : IFrameModalElement.modalHandler();
	}
	connectedCallback() {
		this.options = this.parseOptions(this.getAttribute("options"));
		if (!this.innerHTML.trim()) {
			const { template } = this.useModalHandler();
			this.innerHTML = template(this);
		}
		this.modalElement = this.querySelector(this.selector);
		this.iframe = this.modalElement.querySelector("iframe");
		this.iframe.modalLink = () => {
			return this;
		};
		this.bindEvents();
	}
	bindEvents() {
		const { listen } = this.useModalHandler();
		listen(this);
	}
	async open(href, options = {}) {
		options = mergeDeep({
			height: void 0,
			resize: false,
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
		this.iframe.src = href;
		const { open } = this.useModalHandler();
		await open(this, options);
	}
	async close() {
		this.iframe.src = "";
		const { close } = this.useModalHandler();
		await close(this);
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
function useBs5ModalHandler() {
	return {
		async open(instance, options) {
			const size = options.size || "xl";
			const sizeClassName = size.startsWith("modal-") ? size : `modal-${size}`;
			const dialog = instance.modalElement.querySelector(".modal-dialog");
			dialog.classList.remove("modal-xxl", "modal-xl", "modal-lg", "modal-sm", "modal-xs");
			dialog.classList.add(sizeClassName);
			const { Modal } = await import("bootstrap");
			Modal.getOrCreateInstance(instance.modalElement).show();
		},
		async close(instance) {
			const { Modal } = await import("bootstrap");
			Modal.getOrCreateInstance(instance.modalElement).hide();
		},
		listen(instance) {
			instance.modalElement.addEventListener("hidden.bs.modal", () => {
				instance.iframe.src = "";
			});
		},
		template: (instance) => {
			return `
<div class="modal fade c-unicorn-iframe-modal" id="${instance.getModalId()}"
    data-iframe-modal>
    <div class="modal-dialog ${instance.options?.size || "modal-xl"}">
        <div class="modal-content">
            <div class="modal-body">
                <iframe class="c-unicorn-iframe-modal__iframe" width="100%" src="" frameborder="0"></iframe>
            </div>
        </div>
    </div>
</div>`;
		}
	};
}
function toBs6DialogSize(size = "xl") {
	const name = size.replace(/^(modal|dialog)-/, "");
	if (name === "xxl") return "dialog-2xl";
	if (name === "xs") return "dialog-sm";
	return BS6_DIALOG_SIZES.includes(`dialog-${name}`) ? `dialog-${name}` : "";
}
function useBs6ModalHandler() {
	return {
		async open(instance, options) {
			const { Dialog } = await import("./dist10.js");
			const dialog = Dialog.getOrCreateInstance(instance.modalElement);
			const sizeClassName = toBs6DialogSize(options.size);
			instance.modalElement.classList.remove(...BS6_DIALOG_SIZES);
			if (sizeClassName) instance.modalElement.classList.add(sizeClassName);
			await dialog.show();
		},
		async close(instance) {
			const { Dialog } = await import("./dist10.js");
			await Dialog.getOrCreateInstance(instance.modalElement).hide();
		},
		listen(instance) {
			instance.modalElement.addEventListener("close", () => {
				instance.iframe.src = "";
			});
		},
		template: (instance) => {
			return `
<dialog class="dialog ${toBs6DialogSize(instance.options?.size || "xl")} c-unicorn-iframe-modal" id="${instance.getModalId()}"
    data-iframe-modal>
    <div class="dialog-body">
        <iframe class="c-unicorn-iframe-modal__iframe" width="100%" src="" frameborder="0"></iframe>
    </div>
</dialog>`;
		}
	};
}
export { IFrameModalElement, ready, useBs5ModalHandler, useBs6ModalHandler };

//# sourceMappingURL=iframe-modal.js.map