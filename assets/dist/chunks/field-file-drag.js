import { t as mergeDeep } from "./arr.js";
import { o as html, s as injectCssToDocument } from "./dom.js";
import { m as simpleAlert } from "./ui.js";
import { t as __ } from "./lang.js";
import { uid, useUniDirective, watchAttributes } from "../unicorn.js";
//#region scss/field/file-drag.scss?inline
var file_drag_default = ".c-file-drag {\n  --bs-card-border-color: var(--bs-gray-400);\n  --fd-delete-color: var(--bs-danger);\n  --fd-btn-bg: var(--bs-success);\n  --fd-btn-color: var(--bs-white);\n  --fd-label-bg: var(--bs-body-bg);\n  --fd-label-color: var(--bs-body-color);\n  --fd-label-border-color: var(--bs-gray-400);\n  --fd-label-hover-bg: var(--bs-secondary-bg);\n  --fd-label-disabled-bg: var(--bs-tertiary-bg);\n  --fd-label-disabled-color: var(--bs-secondary-color);\n  overflow: hidden;\n  border: 1px solid var(--bs-card-border-color, #ddd);\n}\n.c-file-drag label {\n  border: none;\n}\n\n.c-file-drag-input {\n  position: relative;\n  display: inline-block;\n  width: 100%;\n  min-height: 100px;\n  cursor: pointer;\n}\n.c-file-drag-input input {\n  position: relative;\n  z-index: 2;\n  width: 100%;\n  margin: 0;\n  overflow: hidden;\n  opacity: 0;\n  height: 100%;\n  cursor: pointer;\n}\n.c-file-drag-input input.hover + label {\n  background-color: var(--fd-label-hover-bg);\n}\n.c-file-drag-input input.is-invalid ~ .c-file-drag-input__label {\n  border-color: var(--bs-danger);\n}\n.c-file-drag-input input:disabled {\n  opacity: 0;\n  cursor: no-drop;\n}\n.c-file-drag-input input:disabled + label {\n  background-color: var(--fd-label-disabled-bg);\n  color: var(--fd-label-disabled-color);\n}\n.c-file-drag-input input:disabled + label button {\n  display: none;\n}\n.c-file-drag-input__label {\n  position: absolute;\n  top: 0;\n  bottom: 0;\n  left: 0;\n  right: 0;\n  z-index: 1;\n  padding: 0.375rem 1rem;\n  color: var(--fd-label-color);\n  background-color: var(--fd-label-bg);\n  border: var(--bs-border-width, 1px) solid var(--fd-label-border-color);\n  border-radius: var(--bs-border-radius, 0.25rem);\n  height: 100%;\n  text-align: center;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  gap: 0.5rem;\n  transition: all 0.3s;\n  cursor: pointer;\n}\n.c-file-drag-input__label > span {\n  display: inline-block;\n  width: 100%;\n}\n.c-file-drag-input label::after {\n  content: none !important;\n}\n.c-file-drag-input__button {\n  font-size: var(--bs-btn-font-size, 0.875rem);\n  line-height: 1.5;\n  color: var(--fd-btn-color);\n  background-color: var(--fd-btn-bg);\n  border: var(--bs-border-width, 1px) solid var(--fd-btn-bg);\n  border-radius: var(--bs-border-radius-sm, 0.25rem);\n  cursor: pointer;\n}\n\n.c-file-drag-preview .c-file-drag-preview__delete {\n  --bs-link-color-rgb: var(--bs-dark-rgb);\n}\n.c-file-drag-preview .c-file-drag-preview__delete.active {\n  --bs-link-color-rgb: var(--bs-primary-rgb);\n}";
//#endregion
//#region src/module/field-file-drag.ts
var defaultOptions = {
	maxFiles: void 0,
	maxSize: void 0,
	placeholder: "",
	height: 125
};
var FileDragElement = class extends HTMLElement {
	static is = "uni-file-drag";
	element;
	overlayLabel;
	button;
	options;
	get inputSelector() {
		return this.getAttribute("selector") || "input[type=file]";
	}
	get multiple() {
		return this.element.multiple;
	}
	connectedCallback() {
		this.element = this.querySelector(this.inputSelector);
		this.prepareElements();
		const options = JSON.parse(this.getAttribute("options") || "{}") || {};
		watchAttributes(this.element).watch("readonly", (el) => {
			el.disabled = el.readOnly;
		});
		if (this.element.readOnly) this.element.disabled = true;
		this.options = mergeDeep({}, defaultOptions, options);
		this.bindEvent();
		this.style.visibility = "";
		this.style.height = (this.options.height || 100) + "px";
	}
	bindEvent() {
		this.element.addEventListener("dragover", () => {
			this.element.classList.add("hover");
		});
		this.element.addEventListener("dragleave", () => {
			this.element.classList.remove("hover");
		});
		this.element.addEventListener("drop", () => {
			this.element.classList.remove("hover");
		});
		this.onChange();
		this.element.addEventListener("change", (e) => {
			this.onChange(e);
		});
		this.element.addEventListener("input", (e) => {
			this.onChange(e);
		});
	}
	prepareElements() {
		if (this.children.length === 0) this.createElementsLayout();
		this.overlayLabel = this.querySelector("[data-overlay-label]");
		let button = this.overlayLabel.querySelector("button");
		if (!button) {
			button = document.createElement("button");
			button.type = "button";
			button.setAttribute("class", "c-file-drag-input__button px-2 py-1");
			button.innerText = __("unicorn.field.file.drag.button.text");
			this.overlayLabel.appendChild(button);
		}
		this.button = button;
	}
	createElementsLayout() {
		this.id ||= "c-file-drag-" + uid();
		const name = this.getAttribute("name") || "file";
		const inputId = this.id + "__input";
		const btnText = __("unicorn.field.file.drag.button.text");
		const accept = this.getAttribute("accept") || "";
		const input = html(`<input id="${inputId}" type="file" name="${name}" ${accept ? "accept=\"" + accept.replace(/"/g, "&quot;") + "\"" : ""} />`);
		const label = html(`<label class="px-3 c-file-drag-input__label"
        data-overlay-label
        for="${inputId}">
        <span class="label-text d-block">
            <span class="fa fa-upload"></span>
        </span>
        <button type="button" class="c-file-drag-input__button px-2 py-1">
            ${btnText}
        </button>
    </label>`);
		this.element = input;
		this.overlayLabel = label;
		this.appendChild(input);
		this.appendChild(label);
	}
	onChange(evt) {
		const files = this.element.files || [];
		const limit = this.options.maxFiles;
		const maxSize = this.options.maxSize;
		let placeholder = this.options.placeholder;
		const accepted = (this.element.getAttribute("accept") || this.element.getAttribute("data-accepted") || "").split(",").map((v) => v.trim()).filter((v) => v.length > 0).map((v) => {
			if (v.indexOf("/") === -1 && v[0] === ".") return v.substring(1);
			return v;
		});
		let text;
		if (!placeholder) if (this.multiple) placeholder = __("unicorn.field.file.drag.placeholder.multiple");
		else placeholder = __("unicorn.field.file.drag.placeholder.single");
		if (limit && files.length > limit) {
			this.alert(__("unicorn.field.file.drag.message.max.files", limit), "", "warning");
			this.element.value = "";
			evt?.preventDefault();
			return;
		}
		let fileSize = 0;
		Array.prototype.forEach.call(files, (file) => {
			this.checkFileType(accepted, file);
			fileSize += file.size;
		});
		if (maxSize && fileSize / 1024 / 1024 > maxSize) {
			this.alert(__("unicorn.field.file.drag.message.max.size", maxSize < 1 ? maxSize * 1024 + "KB" : maxSize + "MB"), "", "warning");
			this.element.value = "";
			evt?.preventDefault();
			return;
		}
		if (files.length > 1) text = `<span class="fa fa-files fa-copy"></span> ${__("unicorn.field.file.drag.selected", files.length)}`;
		else if (files.length === 1) text = `<span class="fa fa-file"></span> ${files[0].name}`;
		else text = `<span class="fa fa-upload"></span> ${placeholder}`;
		this.overlayLabel.querySelector("span").innerHTML = text;
	}
	checkFileType(accepted, file) {
		const fileExt = file.name.split(".").pop() || "";
		if (accepted.length) {
			let allow = false;
			accepted.forEach((type) => {
				if (allow) return;
				if (type.indexOf("/") !== -1) {
					if (this.compareMimeType(type, file.type)) allow = true;
				} else if (type.toLowerCase() === fileExt.toLowerCase()) allow = true;
			});
			if (!allow) {
				this.element.value = "";
				this.alert(__("unicorn.field.file.drag.message.unaccepted.files"), __("unicorn.field.file.drag.message.unaccepted.files.desc", accepted.join(", ")), "warning");
				throw new Error("Not accepted file ext");
			}
		}
	}
	compareMimeType(accepted, mime) {
		const accepted2 = accepted.split("/");
		const mime2 = mime.split("/");
		if (accepted2[1] === "*") return accepted2[0] === mime2[0];
		return accepted === mime;
	}
	async alert(title, text = "", type = "info") {
		await simpleAlert(title, text, type);
	}
};
async function init() {
	injectCssToDocument(document, file_drag_default);
	customElements.define(FileDragElement.is, FileDragElement);
	return useUniDirective("file-drag-field", { mounted(el) {
		const input = el.querySelector("input[type=file]");
		const placeholderInput = el.querySelector("[data-role=placeholder]");
		const preview = el.querySelector(".c-file-drag-preview");
		if (preview) {
			const previewLink = preview.querySelector(".c-file-drag-preview__link");
			const delButton = preview.querySelector(".c-file-drag-preview__delete");
			let inputValue = placeholderInput.value;
			let required = input.required;
			if (placeholderInput.value) input.required = false;
			delButton.addEventListener("click", () => {
				if (delButton.classList.contains("active")) {
					previewLink.style.textDecoration = "";
					previewLink.style.setProperty("color", "");
					placeholderInput.value = inputValue;
					delButton.classList.remove("active");
					input.required = false;
				} else {
					previewLink.style.textDecoration = "line-through";
					previewLink.style.color = "var(--fd-delete-color, var(--bs-danger))";
					placeholderInput.value = "";
					delButton.classList.add("active");
					input.required = required;
				}
			});
		}
	} });
}
var ready = /*@__PURE__*/ init();
//#endregion
export { FileDragElement, ready };

//# sourceMappingURL=field-file-drag.js.map