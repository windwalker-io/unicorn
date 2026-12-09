import { injectCssToDocument, selectAll, simpleAlert, useHttpClient, useUITheme } from "../unicorn.js";
import { t as __ } from "./lang.js";
import { t as mergeDeep } from "./arr.js";
// scss/field/single-image-drag.scss?inline
var single_image_drag_default = ".c-sid-default__left-col {\n  width: 30%;\n  margin-right: 15px;\n  justify-content: center;\n}\n.c-sid-default__left-col img {\n  max-height: 250px;\n}\n.c-sid-default__right-col {\n  overflow: hidden;\n}\n.c-sid-default__dragarea {\n  font-weight: bold;\n  text-align: center;\n  padding: 9% 0;\n  color: #ccc;\n  border: 2px dashed #ccc;\n  border-radius: 7px;\n  cursor: default;\n}\n.c-sid-default__dragarea.hover {\n  color: #333;\n  border-color: #333;\n  background-color: #f9f9f9;\n}\n.c-sid-default__img-loader {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  width: 100%;\n  height: 180px;\n}\n.c-sid-default__size-info {\n  margin-top: 5px;\n  font-size: 13px;\n}\n.c-sid-default__remove {\n  margin-left: 5px;\n}\n.c-sid-default__modal .btn {\n  position: relative;\n}\n\n.c-sid-modal .modal-body {\n  position: relative;\n}\n.c-sid-modal__content {\n  position: relative;\n  z-index: 3;\n}\n.c-sid-modal__loading {\n  position: absolute;\n  left: 0;\n  right: 0;\n  top: 0;\n  bottom: 0;\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  z-index: 1;\n}\n.is-invalid[uni-field-validate] > uni-sid ~ [data-field-error] {\n  display: block;\n}";
// src/module/field-single-image-drag.ts
var defaultOptions = {
	accept: [
		"image/jpeg",
		"image/png",
		"image/webp",
		"image/avif",
		"image/gif"
	],
	crop: false,
	width: 800,
	height: 800
};
var SingleImageDragElement = class extends HTMLElement {
	static is = "uni-sid";
	currentImage = "";
	currentFile = void 0;
	lastZoom = 0;
	valueBackup = "";
	options;
	valueInput;
	fileInput;
	selectButton = null;
	pasteButton = null;
	dragarea = null;
	previewImage;
	removeCheckbox;
	sizeNotice;
	modalElement;
	cropContainer;
	savebutton;
	modalToolbarButtons;
	cropper;
	constructor() {
		super();
	}
	connectedCallback() {
		this.options = mergeDeep({}, defaultOptions, JSON.parse(this.getAttribute("options") || "{}"));
		this.valueInput = this.querySelector("[data-field-input]");
		this.fileInput = this.querySelector("[data-sid=file]");
		this.selectButton = this.querySelector("[data-sid=select]");
		this.pasteButton = this.querySelector("[data-sid=paste]");
		this.dragarea = this.querySelector("[data-sid=dragarea]");
		this.previewImage = this.querySelector("[data-sid=preview]");
		this.removeCheckbox = this.querySelector("[data-sid=remove]");
		this.sizeNotice = this.querySelector("[data-sid=size-notice]");
		this.modalElement = document.querySelector(this.options.modalTarget);
		this.cropContainer = this.modalElement.querySelector("[data-sid=\"crop-container\"]");
		this.savebutton = this.modalElement.querySelector("[data-sid=save-button]");
		this.modalToolbarButtons = this.modalElement.querySelectorAll("[data-sid-toolbar]");
		const modal = useUITheme().modal;
		const modalShown = async () => {
			(await this.getCropper()).replace(this.currentImage);
			this.cropContainer.style.visibility = "";
			this.currentImage = "";
		};
		this.modalElement.addEventListener("shown.bs.modal", modalShown.bind(this));
		this.modalElement.addEventListener("shown.bs.dialog", modalShown.bind(this));
		this.savebutton.addEventListener("click", () => {
			this.saveCropped();
			modal.hide(this.modalElement);
		});
		this.bindEvents();
		this.renderSizeNotice();
		this.style.visibility = "";
	}
	/**
	* Render the size notice text from options. Hidden when there is nothing to show.
	*/
	renderSizeNotice() {
		if (!this.sizeNotice) return;
		const o = this.options;
		const lines = [];
		if (o.show_size_notice && o.crop) lines.push(__("unicorn.field.sid.crop.size.desc", o.width, o.height));
		else if (o.show_size_notice) {
			if (o.max_width !== void 0 && o.max_height !== void 0) lines.push(__("unicorn.field.sid.max.width.height", o.max_width, o.max_height));
			else if (o.max_width !== void 0) lines.push(__("unicorn.field.sid.max.width", o.max_width));
			else if (o.max_height !== void 0) lines.push(__("unicorn.field.sid.max.height", o.max_height));
			if (o.min_width !== void 0 && o.min_height !== void 0) lines.push(__("unicorn.field.sid.min.width.height", o.min_width, o.min_height));
			else if (o.min_width !== void 0) lines.push(__("unicorn.field.sid.min.width", o.min_width));
			else if (o.min_height !== void 0) lines.push(__("unicorn.field.sid.min.height", o.min_height));
		}
		this.sizeNotice.replaceChildren(...lines.map((text) => {
			const div = document.createElement("div");
			div.textContent = text;
			return div;
		}));
		this.sizeNotice.style.display = lines.length ? "" : "none";
	}
	bindEvents() {
		if (this.dragarea) {
			this.dragarea.addEventListener("dragover", (event) => {
				event.stopPropagation();
				event.preventDefault();
				this.dragarea.classList.add("hover");
			});
			this.dragarea.addEventListener("dragleave", (event) => {
				event.stopPropagation();
				event.preventDefault();
				this.dragarea.classList.remove("hover");
			});
			this.dragarea.addEventListener("drop", (event) => {
				event.stopPropagation();
				event.preventDefault();
				this.dragarea.classList.remove("hover");
				const files = event.target.files || event.dataTransfer?.files || [];
				this.handleFileSelect(files[0]);
			});
		}
		this.selectButton?.addEventListener("click", () => {
			const input = document.createElement("input");
			input.setAttribute("type", "file");
			input.setAttribute("accept", this.getInputAccept());
			input.style.display = "none";
			input.addEventListener("change", (e) => {
				this.handleFileSelect(input.files[0]);
				input.remove();
			});
			document.body.appendChild(input);
			input.click();
		});
		this.pasteButton?.addEventListener("click", () => {
			navigator.clipboard.read().then((items) => {
				let types = items[0].types;
				if (types.length === 0) {
					this.alert("This browser unable to get clipboard data.");
					return;
				}
				types = types.slice().sort();
				const type = types[0];
				items[0].getType(type).then((blob) => {
					this.handleFileSelect(new File([blob], "image.png", { type }));
				});
			});
		});
		this.removeCheckbox?.addEventListener("click", () => {
			if (this.removeCheckbox.checked) {
				this.valueBackup = this.valueInput.value;
				this.valueInput.value = "";
			} else {
				this.valueInput.value = this.valueBackup;
				this.valueBackup = "";
			}
		});
		selectAll(this.modalToolbarButtons, (button) => {
			button.addEventListener("click", (event) => {
				this.toolbarClicked(button, event);
			});
		});
	}
	/**
	* Merge new options at runtime. Size, accept, crop and ajax options take effect on the next action.
	* Changing modalTarget is not supported after connection.
	*/
	setOptions(options) {
		this.options = mergeDeep({}, this.options, options);
		if (this.cropper && options.width && options.height) this.cropper.setAspectRatio(this.options.width / this.options.height);
		this.renderSizeNotice();
	}
	getInputAccept() {
		let accept = this.options.accept;
		if (Array.isArray(accept)) accept = accept.join(",");
		return accept;
	}
	async handleFileSelect(file) {
		this.selectButton?.setAttribute("disabled", "disabled");
		try {
			if (!this.checkFile(file)) return;
			if (!await this.checkImageSize(file)) return;
			if (this.options.crop) {
				const reader = new FileReader();
				const modal = useUITheme().modal;
				reader.addEventListener("load", (event) => {
					this.cropContainer.style.visibility = "hidden";
					this.currentImage = event.target.result;
					this.currentFile = file;
					modal.show(this.modalElement);
				});
				reader.readAsDataURL(file);
				return;
			}
			if (!this.checkFileSize(file)) return;
			await this.saveImage(file);
		} finally {
			this.selectButton?.removeAttribute("disabled");
		}
	}
	checkFileSize(file) {
		const maxSize = this.options.max_size;
		if (!maxSize || file.size <= maxSize) return true;
		this.alert(__("unicorn.field.sid.message.invalid.size.title"), __("unicorn.field.sid.message.invalid.size.max.file", Math.round(maxSize / 1024)), "error");
		return false;
	}
	async saveCropped() {
		(await this.getCropper()).getCroppedCanvas({
			width: this.options.width,
			height: this.options.height,
			imageSmoothingEnabled: true
		}).toBlob((blob) => {
			const file = new File([blob], this.currentFile.name, { type: "image/png" });
			this.saveImage(file);
		}, "image/png");
	}
	async getCropper() {
		if (this.cropper) return this.cropper;
		const Cropper = await loadCropper();
		return this.cropper = new Cropper(this.cropContainer.querySelector("img"), {
			aspectRatio: this.options.width / this.options.height,
			autoCropArea: 1,
			viewMode: 1,
			dragMode: "move",
			cropBoxMovable: false,
			cropBoxResizable: false,
			ready: (e) => {}
		});
	}
	async toolbarClicked(button, event) {
		const cropper = await this.getCropper();
		const data = cropper.getData();
		switch (button.dataset.sidToolbar) {
			case "zoom-in":
				cropper.zoom(.1);
				break;
			case "zoom-out":
				cropper.zoom(-.1);
				break;
			case "rotate-left":
				cropper.rotate(-90);
				break;
			case "rotate-right":
				cropper.rotate(90);
				break;
			case "scale-x":
				cropper.scaleX(-data.scaleX);
				break;
			case "scale-y": cropper.scaleY(-data.scaleY);
		}
	}
	checkFile(file) {
		let accept = this.options.accept;
		if (typeof accept === "string") accept = accept.split(",").map((v) => v.trim());
		if (!accept.length) return true;
		let allow = false;
		for (const type of accept) if (type.indexOf("/") !== -1) allow = allow || this.compareMimeType(type, file.type);
		else allow = allow || type.toLowerCase() === getFileExtension(file)?.toLowerCase();
		if (allow) return true;
		this.alert(__("unicorn.field.sid.message.invalid.image.title"), __("unicorn.field.sid.message.invalid.image.desc"), "error");
		return false;
	}
	compareMimeType(accept, mime) {
		const accept2 = accept.split("/");
		const mime2 = mime.split("/");
		if (accept2[1] === "*") return accept2[0] === mime2[0];
		return accept === mime;
	}
	/**
	* Load the image to read its dimensions and run checkSize().
	* Files that cannot be decoded as an image skip the size check.
	*/
	async checkImageSize(file) {
		if (!file.type.startsWith("image/")) return true;
		const url = URL.createObjectURL(file);
		try {
			const image = new Image();
			await new Promise((resolve, reject) => {
				image.onload = () => resolve();
				image.onerror = () => reject(/* @__PURE__ */ new Error("Unable to load image"));
				image.src = url;
			});
			return this.checkSize(image);
		} catch {
			return true;
		} finally {
			URL.revokeObjectURL(url);
		}
	}
	checkSize(image) {
		try {
			if (this.options.max_width && this.options.max_width < image.width) throw new Error(__("unicorn.field.sid.message.invalid.size.max.width", this.options.max_width));
			if (this.options.min_width && this.options.min_width > image.width) throw new Error(__("unicorn.field.sid.message.invalid.size.min.width", this.options.min_width));
			if (this.options.max_height && this.options.max_height < image.height) throw new Error(__("unicorn.field.sid.message.invalid.size.max.height", this.options.max_height));
			if (this.options.min_height && this.options.min_height > image.height) throw new Error(__("unicorn.field.sid.message.invalid.size.min.height", this.options.min_height));
		} catch (e) {
			this.alert(__("unicorn.field.sid.message.invalid.size.title"), e.message, "error");
			return false;
		}
		return true;
	}
	alert(title, text = "", type = "info") {
		return simpleAlert(title, text, type);
	}
	async saveImage(file) {
		if (this.options.ajax_url) {
			const loading = this.querySelector("[data-sid=file-uploading]");
			this.previewImage.src = "";
			this.previewImage.style.display = "none";
			loading.style.display = "flex";
			try {
				const res = await this.uploadImage(file);
				this.storeValue(res.data.data.url, res.data.data.url);
			} catch (e) {
				console.error(e);
				simpleAlert(e.message);
				return;
			} finally {
				loading.style.display = "none";
			}
			return;
		}
		const dt = new DataTransfer();
		dt.items.add(file);
		this.valueInput.required = false;
		this.fileInput.files = dt.files;
		this.fileInput.dispatchEvent(new CustomEvent("change", { bubbles: true }));
		this.fileInput.dispatchEvent(new CustomEvent("input", { bubbles: true }));
		this.storeValue("", URL.createObjectURL(file));
	}
	async uploadImage(file) {
		const formData = new FormData();
		formData.append("file", file);
		const { post } = await useHttpClient();
		return post(this.options.ajax_url, formData, { headers: { "Content-Type": "multipart/form-data" } });
	}
	storeValue(url, preview) {
		this.previewImage.src = preview;
		this.previewImage.style.display = "inline-block";
		if (this.removeCheckbox) this.removeCheckbox.checked = false;
		if (url) this.valueInput.value = url;
		this.previewImage.dispatchEvent(new CustomEvent("change", { bubbles: true }));
		this.valueInput.dispatchEvent(new CustomEvent("change", { bubbles: true }));
		this.valueInput.dispatchEvent(new CustomEvent("input", { bubbles: true }));
	}
};
function getFileExtension(file) {
	const parts = file.name.split(".");
	if (parts.length > 1) return parts.pop();
}
var loadingCropper;
async function loadCropper() {
	loadingCropper ??= Promise.all([import("cropperjs"), import("cropperjs/dist/cropper.min.css?inline").then(({ default: css }) => {
		injectCssToDocument(css);
	})]);
	return (await loadingCropper)[0].default;
}
async function init() {
	injectCssToDocument(single_image_drag_default);
	customElements.define(SingleImageDragElement.is, SingleImageDragElement);
	await loadCropper();
}
var ready = /*@__PURE__*/ init();
export { SingleImageDragElement, ready };

//# sourceMappingURL=field-single-image-drag.js.map