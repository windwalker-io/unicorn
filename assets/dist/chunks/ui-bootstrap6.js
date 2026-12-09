import * as bootstrap from "bootstrap";
import { delegate, html, selectAll, selectOne, uid } from "../unicorn.js";
// src/module/ui-bootstrap6.ts
var UIBootstrap6 = class {
	static instance = null;
	bootstrap = bootstrap;
	static get() {
		return this.instance ??= new this();
	}
	renderMessage(messages, type = "info") {
		if (!Array.isArray(messages)) messages = [messages];
		let text = "";
		const id = "uni-msg-" + uid();
		messages.forEach((msg) => {
			text += `<div class="">${msg}</div>`;
		});
		const msgHtml = html(`<div id="${id}" class="alert theme-${type === "error" ? "danger" : type}" role="alert">
  <div>${text}</div>
  <button type="button" class="btn-close ms-auto" data-bs-dismiss="alert" aria-label="Close"></button>
</div>`);
		const container = selectOne(".c-messages-container");
		if (container) container.appendChild(msgHtml);
		return () => {
			const ele = document.getElementById(id);
			if (ele) ele.remove();
		};
	}
	clearMessages() {
		const container = selectOne(".c-messages-container");
		if (container) container.innerHTML = "";
	}
	modal = {
		show: async (selector, options) => {
			const modal = selectOne(selector);
			if (!modal) throw new Error("Modal element not found");
			this.bootstrap.Dialog.getOrCreateInstance(modal, options).show();
		},
		hide: async (selector) => {
			const modal = selectOne(selector);
			if (!modal) throw new Error("Modal element not found");
			const bsModal = this.bootstrap.Dialog.getOrCreateInstance(modal);
			if (bsModal) bsModal.hide();
		}
	};
	getMajorVersion(module) {
		return 6;
	}
	pushBootstrapToGlobal() {
		window.bootstrap = bootstrap;
	}
	adaptBs5() {
		selectAll("[data-bs-toggle=\"modal\"]", (el) => {
			this.bootstrap.Dialog.getOrCreateInstance(el);
		});
		delegate(document, "[data-bs-toggle=\"dropdown\"]:not(.disabled):not(:disabled)", "click", (e) => {
			e.preventDefault();
			this.bootstrap.Menu.getOrCreateInstance(e.currentTarget).toggle();
		});
	}
};
export { UIBootstrap6 };

//# sourceMappingURL=ui-bootstrap6.js.map