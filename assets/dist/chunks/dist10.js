import "./floating-ui.dom.js";
// ../../../../node_modules/bootstrap6/js/dist/dom/data.js
/*!
* Bootstrap data.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
/**
* --------------------------------------------------------------------------
* Bootstrap dom/data.ts
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
* --------------------------------------------------------------------------
*/
/**
* Constants
*/
var elementMap = /*@__PURE__*/ new Map();
var data_default = {
	set(element, key, instance) {
		if (!elementMap.has(element)) elementMap.set(element, /* @__PURE__ */ new Map());
		elementMap.get(element).set(key, instance);
	},
	get(element, key) {
		if (element && elementMap.has(element)) return elementMap.get(element).get(key) || null;
		return null;
	},
	remove(element, key) {
		if (!elementMap.has(element)) return;
		const instanceMap = elementMap.get(element);
		instanceMap.delete(key);
		if (instanceMap.size === 0) elementMap.delete(element);
	}
};
// ../../../../node_modules/bootstrap6/js/dist/dom/event-handler.js
/*!
* Bootstrap event-handler.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
/**
* Constants
*/
var namespaceRegex = /[^.]*(?=\..*)\.|.*/;
var stripNameRegex = /\..*/;
var stripUidRegex = /::\d+$/;
var eventRegistry = {};
var uidEvent = 1;
var customEvents = {
	mouseenter: "mouseover",
	mouseleave: "mouseout"
};
var nativeEvents = /*@__PURE__*/ new Set([
	"click",
	"dblclick",
	"mouseup",
	"mousedown",
	"contextmenu",
	"mousewheel",
	"DOMMouseScroll",
	"mouseover",
	"mouseout",
	"mousemove",
	"selectstart",
	"selectend",
	"keydown",
	"keypress",
	"keyup",
	"input",
	"compositionstart",
	"compositionupdate",
	"compositionend",
	"paste",
	"orientationchange",
	"touchstart",
	"touchmove",
	"touchend",
	"touchcancel",
	"pointerdown",
	"pointermove",
	"pointerover",
	"pointerup",
	"pointerleave",
	"pointercancel",
	"gesturestart",
	"gesturechange",
	"gestureend",
	"focus",
	"blur",
	"change",
	"reset",
	"select",
	"submit",
	"focusin",
	"focusout",
	"load",
	"unload",
	"beforeunload",
	"resize",
	"move",
	"DOMContentLoaded",
	"readystatechange",
	"error",
	"abort",
	"scroll",
	"scrollend",
	"hashchange"
]);
/**
* Private methods
*/
function makeEventUid(element, uid) {
	return uid && `${uid}::${uidEvent++}` || element.uidEvent || uidEvent++;
}
function getElementEvents(element) {
	const uid = makeEventUid(element);
	element.uidEvent = uid;
	eventRegistry[uid] = eventRegistry[uid] || {};
	return eventRegistry[uid];
}
function isMouseEventWithinTarget(event) {
	const { delegateTarget, relatedTarget } = event;
	return Boolean(relatedTarget && delegateTarget.contains(relatedTarget));
}
function bootstrapHandler(element, fn, handlerTypeEvent) {
	const isCustomMouseEvent = handlerTypeEvent in customEvents;
	return function handler(event) {
		const bootstrapEvent = hydrateObj(event, { delegateTarget: element });
		if (isCustomMouseEvent && isMouseEventWithinTarget(bootstrapEvent)) return;
		if (handler.oneOff) EventHandler.off(element, handlerTypeEvent, fn);
		return fn.apply(element, [bootstrapEvent]);
	};
}
function bootstrapDelegationHandler(element, selector, fn, handlerTypeEvent) {
	const isCustomMouseEvent = handlerTypeEvent in customEvents;
	return function handler(event) {
		const domElements = element.querySelectorAll(selector);
		for (let { target } = event; target && target !== this; target = target.parentNode) for (const domElement of domElements) {
			if (domElement !== target) continue;
			const bootstrapEvent = hydrateObj(event, { delegateTarget: target });
			if (isCustomMouseEvent && isMouseEventWithinTarget(bootstrapEvent)) return;
			if (handler.oneOff) EventHandler.off(element, handlerTypeEvent, selector, fn);
			return fn.apply(target, [bootstrapEvent]);
		}
	};
}
function findHandler(events, callable, handlerTypeEvent, delegationSelector = null) {
	return Object.values(events).find((event) => event.callable === callable && event.handlerTypeEvent === handlerTypeEvent && event.delegationSelector === delegationSelector);
}
function normalizeParameters(originalTypeEvent, handler, delegationFunction) {
	const isDelegated = typeof handler === "string";
	const callable = isDelegated ? delegationFunction : handler || delegationFunction;
	const baseTypeEvent = originalTypeEvent.replace(stripNameRegex, "");
	let typeEvent = customEvents[baseTypeEvent] || baseTypeEvent;
	if (!nativeEvents.has(typeEvent)) typeEvent = originalTypeEvent;
	const handlerTypeEvent = baseTypeEvent in customEvents ? baseTypeEvent : typeEvent;
	return {
		isDelegated,
		callable,
		typeEvent,
		handlerTypeEvent
	};
}
function addHandler(element, originalTypeEvent, handler, delegationFunction, oneOff) {
	if (typeof originalTypeEvent !== "string" || !element) return;
	const { isDelegated, callable, typeEvent, handlerTypeEvent } = normalizeParameters(originalTypeEvent, handler, delegationFunction);
	const events = getElementEvents(element);
	const handlers = events[typeEvent] || (events[typeEvent] = {});
	const previousFunction = findHandler(handlers, callable, handlerTypeEvent, isDelegated ? handler : null);
	if (previousFunction) {
		previousFunction.oneOff = previousFunction.oneOff && oneOff;
		return;
	}
	const uid = makeEventUid(callable, originalTypeEvent.replace(namespaceRegex, ""));
	const fn = isDelegated ? bootstrapDelegationHandler(element, handler, callable, handlerTypeEvent) : bootstrapHandler(element, callable, handlerTypeEvent);
	fn.delegationSelector = isDelegated ? handler : null;
	fn.callable = callable;
	fn.handlerTypeEvent = handlerTypeEvent;
	fn.oneOff = oneOff;
	fn.uidEvent = uid;
	handlers[uid] = fn;
	element.addEventListener(typeEvent, fn, isDelegated);
}
function removeHandler(element, events, typeEvent, handler) {
	element.removeEventListener(typeEvent, handler, Boolean(handler.delegationSelector));
	delete events[typeEvent][handler.uidEvent];
}
function removeNamespacedHandlers(element, events, typeEvent, namespace) {
	const storeElementEvent = events[typeEvent] || {};
	for (const [handlerKey, event] of Object.entries(storeElementEvent)) if (handlerKey.includes(namespace)) removeHandler(element, events, typeEvent, event);
}
function trigger(element, event, args) {
	if (typeof event !== "string" || !element) return null;
	const evt = hydrateObj(new Event(event, {
		bubbles: true,
		cancelable: true
	}), args);
	element.dispatchEvent(evt);
	return evt;
}
var EventHandler = {
	on(element, event, handler, delegationFunction) {
		addHandler(element, event, handler, delegationFunction, false);
	},
	one(element, event, handler, delegationFunction) {
		addHandler(element, event, handler, delegationFunction, true);
	},
	off(element, originalTypeEvent, handler, delegationFunction) {
		if (typeof originalTypeEvent !== "string" || !element) return;
		const { isDelegated, callable, typeEvent, handlerTypeEvent } = normalizeParameters(originalTypeEvent, handler, delegationFunction);
		const inNamespace = typeEvent !== originalTypeEvent && handlerTypeEvent !== originalTypeEvent;
		const events = getElementEvents(element);
		const storeElementEvent = events[typeEvent] || {};
		const isNamespace = originalTypeEvent.startsWith(".");
		if (typeof callable !== "undefined") {
			if (!Object.keys(storeElementEvent).length) return;
			const fn = findHandler(storeElementEvent, callable, handlerTypeEvent, isDelegated ? handler : null);
			if (fn) removeHandler(element, events, typeEvent, fn);
			return;
		}
		if (isNamespace) for (const elementEvent of Object.keys(events)) removeNamespacedHandlers(element, events, elementEvent, originalTypeEvent.slice(1));
		for (const [keyHandlers, event] of Object.entries(storeElementEvent)) {
			const handlerKey = keyHandlers.replace(stripUidRegex, "");
			if (event.handlerTypeEvent === handlerTypeEvent && (!inNamespace || originalTypeEvent.includes(handlerKey))) removeHandler(element, events, typeEvent, event);
		}
	},
	trigger
};
function hydrateObj(obj, meta = {}) {
	for (const [key, value] of Object.entries(meta)) try {
		obj[key] = value;
	} catch {
		Object.defineProperty(obj, key, {
			configurable: true,
			get() {
				return value;
			}
		});
	}
	return obj;
}
// ../../../../node_modules/bootstrap6/js/dist/dom/manipulator.js
/*!
* Bootstrap manipulator.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
/**
* --------------------------------------------------------------------------
* Bootstrap dom/manipulator.ts
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
* --------------------------------------------------------------------------
*/
function normalizeData(value) {
	if (value === "true") return true;
	if (value === "false") return false;
	if (value === Number(value).toString()) return Number(value);
	if (value === "" || value === "null") return null;
	if (typeof value !== "string") return value;
	try {
		return JSON.parse(decodeURIComponent(value));
	} catch {
		return value;
	}
}
function normalizeDataKey(key) {
	return key.replace(/[A-Z]/g, (chr) => `-${chr.toLowerCase()}`);
}
var Manipulator = {
	setDataAttribute(element, key, value) {
		element.setAttribute(`data-bs-${normalizeDataKey(key)}`, value);
	},
	removeDataAttribute(element, key) {
		element.removeAttribute(`data-bs-${normalizeDataKey(key)}`);
	},
	getDataAttributes(element) {
		if (!element) return {};
		const attributes = {};
		const bsKeys = Object.keys(element.dataset).filter((key) => key.startsWith("bs") && !key.startsWith("bsConfig"));
		for (const key of bsKeys) {
			let pureKey = key.replace(/^bs/, "");
			pureKey = pureKey.charAt(0).toLowerCase() + pureKey.slice(1);
			attributes[pureKey] = normalizeData(element.dataset[key]);
		}
		return attributes;
	},
	getDataAttribute(element, key) {
		return normalizeData(element.getAttribute(`data-bs-${normalizeDataKey(key)}`));
	}
};
/*!
* Bootstrap index.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var MILLISECONDS_MULTIPLIER = 1e3;
var TRANSITION_END = "transitionend";
/**
* Properly escapes ID selectors to handle special characters in IDs
* (e.g. forward slashes, periods) so that they work with `document.querySelector`.
*
* @param selector - The selector to escape
* @returns The escaped selector
*/
var parseSelector = (selector) => {
	if (selector && window.CSS && window.CSS.escape) selector = selector.replace(/#([^\s"#']+)/g, (match, id) => `#${CSS.escape(id)}`);
	return selector;
};
var toType = (object) => {
	if (object === null || object === void 0) return `${object}`;
	return Object.prototype.toString.call(object).match(/\s([a-z]+)/i)[1].toLowerCase();
};
var getTransitionDurationFromElement = (element) => {
	if (!element) return 0;
	let { transitionDuration, transitionDelay } = window.getComputedStyle(element);
	if (!Number.parseFloat(transitionDuration) && !Number.parseFloat(transitionDelay)) return 0;
	transitionDuration = transitionDuration.split(",")[0];
	transitionDelay = transitionDelay.split(",")[0];
	return (Number.parseFloat(transitionDuration) + Number.parseFloat(transitionDelay)) * MILLISECONDS_MULTIPLIER;
};
var triggerTransitionEnd = (element) => {
	element.dispatchEvent(new Event(TRANSITION_END));
};
var isElement = (object) => {
	if (!object || typeof object !== "object") return false;
	return typeof object.nodeType !== "undefined";
};
var getElement = (object) => {
	if (isElement(object)) return object;
	if (typeof object === "string" && object.length > 0) return document.querySelector(parseSelector(object));
	return null;
};
var isVisible = (element) => {
	if (!isElement(element) || element.getClientRects().length === 0) return false;
	const elementIsVisible = getComputedStyle(element).getPropertyValue("visibility") === "visible";
	const closedDetails = element.closest("details:not([open])");
	if (!closedDetails) return elementIsVisible;
	if (closedDetails !== element) {
		const summary = element.closest("summary");
		if (summary && summary.parentNode !== closedDetails) return false;
		if (summary === null) return false;
	}
	return elementIsVisible;
};
var isDisabled = (element) => {
	if (!element || element.nodeType !== Node.ELEMENT_NODE) return true;
	if (element.classList.contains("disabled")) return true;
	const disableableElement = element;
	if (typeof disableableElement.disabled !== "undefined") return disableableElement.disabled;
	return element.hasAttribute("disabled") && element.getAttribute("disabled") !== "false";
};
var execute = (possibleCallback, args = [], defaultValue = possibleCallback) => {
	return typeof possibleCallback === "function" ? possibleCallback.call(...args) : defaultValue;
};
var executeAfterTransition = (callback, transitionElement, waitForTransition = true) => {
	if (!waitForTransition) {
		execute(callback);
		return;
	}
	const emulatedDuration = getTransitionDurationFromElement(transitionElement) + 5;
	const handler = ({ target }) => {
		if (target !== transitionElement) return;
		cancel();
		execute(callback);
	};
	transitionElement.addEventListener(TRANSITION_END, handler);
	const timeout = setTimeout(() => triggerTransitionEnd(transitionElement), emulatedDuration);
	const cancel = () => {
		clearTimeout(timeout);
		transitionElement.removeEventListener(TRANSITION_END, handler);
	};
	return cancel;
};
// ../../../../node_modules/bootstrap6/js/dist/util/config.js
/*!
* Bootstrap config.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
/**
* --------------------------------------------------------------------------
* Bootstrap util/config.ts
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
* --------------------------------------------------------------------------
*/
/**
* Class definition
*/
var Config = class {
	static get Default() {
		return {};
	}
	static get DefaultType() {
		return {};
	}
	static get NAME() {
		throw new Error("You have to implement the static method \"NAME\", for each component!");
	}
	_getConfig(config) {
		config = this._mergeConfigObj(config);
		config = this._configAfterMerge(config);
		this._typeCheckConfig(config);
		return config;
	}
	_configAfterMerge(config) {
		return config;
	}
	_mergeConfigObj(config, element) {
		const jsonConfig = isElement(element) ? Manipulator.getDataAttribute(element, "config") : {};
		return {
			...this.constructor.Default,
			...typeof jsonConfig === "object" ? jsonConfig : {},
			...isElement(element) ? Manipulator.getDataAttributes(element) : {},
			...typeof config === "object" ? config : {}
		};
	}
	_typeCheckConfig(config, configTypes = this.constructor.DefaultType) {
		for (const [property, expectedTypes] of Object.entries(configTypes)) {
			const value = config[property];
			const valueType = isElement(value) ? "element" : toType(value);
			if (!new RegExp(expectedTypes).test(valueType)) throw new TypeError(`${this.constructor.NAME.toUpperCase()}: Option "${property}" provided type "${valueType}" but expected type "${expectedTypes}".`);
		}
	}
};
// ../../../../node_modules/bootstrap6/js/dist/base-component.js
/*!
* Bootstrap base-component.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
/**
* --------------------------------------------------------------------------
* Bootstrap base-component.ts
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
* --------------------------------------------------------------------------
*/
/**
* Constants
*/
var VERSION = "6.0.0-alpha.2";
/**
* Class definition
*/
var BaseComponent = class extends Config {
	constructor(element, config) {
		super();
		element = getElement(element);
		if (!element) return;
		this._element = element;
		this._config = this._getConfig(config);
		const existingInstance = data_default.get(this._element, this.constructor.DATA_KEY);
		if (existingInstance) existingInstance.dispose();
		data_default.set(this._element, this.constructor.DATA_KEY, this);
	}
	dispose() {
		data_default.remove(this._element, this.constructor.DATA_KEY);
		EventHandler.off(this._element, this.constructor.EVENT_KEY);
		for (const propertyName of Object.getOwnPropertyNames(this)) this[propertyName] = null;
	}
	_queueCallback(callback, element, isAnimated = true) {
		return new Promise((resolve) => {
			executeAfterTransition(() => {
				if (this._element) callback();
				resolve();
			}, element, isAnimated);
		});
	}
	_getConfig(config) {
		config = this._mergeConfigObj(config, this._element);
		config = this._configAfterMerge(config);
		this._typeCheckConfig(config);
		return config;
	}
	static getInstance(element) {
		return data_default.get(getElement(element), this.DATA_KEY);
	}
	static getOrCreateInstance(element, config = {}) {
		return this.getInstance(element) || new this(element, typeof config === "object" ? config : null);
	}
	static get VERSION() {
		return VERSION;
	}
	static get DATA_KEY() {
		return `bs.${this.NAME}`;
	}
	static get EVENT_KEY() {
		return `.${this.DATA_KEY}`;
	}
	static eventName(name) {
		return `${name}${this.EVENT_KEY}`;
	}
};
// ../../../../node_modules/bootstrap6/js/dist/dom/selector-engine.js
/*!
* Bootstrap selector-engine.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
/**
* --------------------------------------------------------------------------
* Bootstrap dom/selector-engine.ts
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
* --------------------------------------------------------------------------
*/
var getSelector = (element) => {
	let selector = element.getAttribute("data-bs-target");
	if (!selector || selector === "#") {
		let hrefAttribute = element.getAttribute("href");
		if (!hrefAttribute || !hrefAttribute.includes("#") && !hrefAttribute.startsWith(".")) return null;
		if (hrefAttribute.includes("#") && !hrefAttribute.startsWith("#")) hrefAttribute = `#${hrefAttribute.split("#")[1]}`;
		selector = hrefAttribute && hrefAttribute !== "#" ? hrefAttribute.trim() : null;
	}
	return selector ? selector.split(",").map((sel) => parseSelector(sel)).join(",") : null;
};
var SelectorEngine = {
	find(selector, element = document.documentElement) {
		return [...Element.prototype.querySelectorAll.call(element, selector)];
	},
	findOne(selector, element = document.documentElement) {
		return Element.prototype.querySelector.call(element, selector);
	},
	parents(element, selector) {
		const parents = [];
		let ancestor = element.parentNode.closest(selector);
		while (ancestor) {
			parents.push(ancestor);
			ancestor = ancestor.parentNode.closest(selector);
		}
		return parents;
	},
	closest(element, selector) {
		return Element.prototype.closest.call(element, selector);
	},
	prev(element, selector) {
		let previous = element.previousElementSibling;
		while (previous) {
			if (previous.matches(selector)) return [previous];
			previous = previous.previousElementSibling;
		}
		return [];
	},
	next(element, selector) {
		let next = element.nextElementSibling;
		while (next) {
			if (next.matches(selector)) return [next];
			next = next.nextElementSibling;
		}
		return [];
	},
	getSelectorFromElement(element) {
		const selector = getSelector(element);
		if (selector) return SelectorEngine.findOne(selector) ? selector : null;
		return null;
	},
	getElementFromSelector(element) {
		const selector = getSelector(element);
		return selector ? SelectorEngine.findOne(selector) : null;
	},
	getMultipleElementsFromSelector(element) {
		const selector = getSelector(element);
		return selector ? SelectorEngine.find(selector) : [];
	}
};
/*!
* Bootstrap component-functions.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
/*!
* Bootstrap alert.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var EVENT_KEY$17 = `.bs.alert`;
`${EVENT_KEY$17}`;
`${EVENT_KEY$17}`;
/*!
* Bootstrap button.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var EVENT_KEY$16 = `.bs.button`;
var DATA_API_KEY$11 = ".data-api";
`${EVENT_KEY$16}${DATA_API_KEY$11}`;
`${EVENT_KEY$16}${DATA_API_KEY$11}`;
/*!
* Bootstrap carousel.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var EVENT_KEY$15 = `.bs.carousel`;
var DATA_API_KEY$10 = ".data-api";
`${EVENT_KEY$15}`;
`${EVENT_KEY$15}`;
`${EVENT_KEY$15}`;
`${EVENT_KEY$15}`;
`${EVENT_KEY$15}`;
`${EVENT_KEY$15}`;
`${EVENT_KEY$15}${DATA_API_KEY$10}`;
`${EVENT_KEY$15}${DATA_API_KEY$10}`;
/*!
* Bootstrap hash-target.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
/*!
* Bootstrap collapse.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var EVENT_KEY$14 = `.bs.collapse`;
var DATA_API_KEY$9 = ".data-api";
`${EVENT_KEY$14}`;
`${EVENT_KEY$14}`;
`${EVENT_KEY$14}`;
`${EVENT_KEY$14}`;
`${EVENT_KEY$14}${DATA_API_KEY$9}`;
var CLASS_NAME_COLLAPSE = "collapse";
`${CLASS_NAME_COLLAPSE}${CLASS_NAME_COLLAPSE}`;
/**
* Open opted-in collapses when the URL fragment matches their id.
* Put `data-bs-hash` on the collapsible target.
*/
`${EVENT_KEY$14}${DATA_API_KEY$9}`;
/*!
* Bootstrap floating-ui.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
/*!
* Bootstrap menu.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var EVENT_KEY$13 = `.bs.menu`;
var DATA_API_KEY$8 = ".data-api";
`${EVENT_KEY$13}`;
`${EVENT_KEY$13}`;
`${EVENT_KEY$13}`;
`${EVENT_KEY$13}`;
`${EVENT_KEY$13}${DATA_API_KEY$8}`;
`${EVENT_KEY$13}${DATA_API_KEY$8}`;
`${EVENT_KEY$13}${DATA_API_KEY$8}`;
`${EVENT_KEY$13}`;
/*!
* Bootstrap combobox.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var EVENT_KEY$12 = `.bs.combobox`;
var DATA_API_KEY$7 = ".data-api";
`${EVENT_KEY$12}`;
`${EVENT_KEY$12}${DATA_API_KEY$7}`;
/*! name: vanilla-calendar-pro v3.4.2 | url: https://github.com/uvarov-frontend/vanilla-calendar-pro */
/*!
* Bootstrap datepicker.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var EVENT_KEY$11 = `.bs.datepicker`;
var DATA_API_KEY$6 = ".data-api";
`${EVENT_KEY$11}`;
`${EVENT_KEY$11}`;
`${EVENT_KEY$11}`;
`${EVENT_KEY$11}`;
`${EVENT_KEY$11}`;
`${EVENT_KEY$11}`;
`${EVENT_KEY$11}`;
`${EVENT_KEY$11}`;
`${EVENT_KEY$11}${DATA_API_KEY$6}`;
`${EVENT_KEY$11}${DATA_API_KEY$6}`;
`${EVENT_KEY$11}`;
`${EVENT_KEY$11}${DATA_API_KEY$6}`;
// ../../../../node_modules/bootstrap6/js/dist/util/scroll-lock.js
/*!
* Bootstrap scroll-lock.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
/**
* --------------------------------------------------------------------------
* Bootstrap util/scroll-lock.ts
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
* --------------------------------------------------------------------------
*/
var CLASS_NAME_OPEN = "dialog-open";
var SELECTOR_FIXED_CONTENT = ".fixed-top, .fixed-bottom, .is-fixed";
var owners = /*@__PURE__*/ new Map();
var restore = null;
var observer = null;
var getStyleChange = (element, property, offset) => {
	const value = Number.parseFloat(getComputedStyle(element).getPropertyValue(property)) || 0;
	return {
		element,
		property,
		value: element.style.getPropertyValue(property),
		priority: element.style.getPropertyPriority(property),
		adjustedValue: `${value + offset}px`
	};
};
var releaseUnusedLock = () => {
	for (const [owner, onDetach] of owners) if (!owner.isConnected) {
		owners.delete(owner);
		if (onDetach) queueMicrotask(onDetach);
	} else if (!owner.open) owners.delete(owner);
	if (owners.size === 0 && restore) {
		observer?.disconnect();
		observer = null;
		restore();
		restore = null;
	}
};
var lockScroll = (owner, onDetach) => {
	releaseUnusedLock();
	if (owners.has(owner)) return;
	owners.set(owner, onDetach);
	if (owners.size > 1) return;
	const root = document.documentElement;
	const alreadyLocked = root.classList.contains(CLASS_NAME_OPEN);
	const initialWidth = root.offsetWidth;
	const viewportWidth = root.clientWidth;
	const initialLeft = root.getBoundingClientRect().left + root.clientLeft + window.scrollX;
	const changes = [];
	const fixed = SelectorEngine.find(SELECTOR_FIXED_CONTENT).filter((element) => !element.closest("dialog") && getComputedStyle(element).position === "fixed" && element.clientWidth >= viewportWidth).map((element) => ({
		element,
		width: element.offsetWidth
	}));
	root.classList.add(CLASS_NAME_OPEN);
	const width = Math.max(0, root.offsetWidth - initialWidth);
	const side = initialLeft > root.getBoundingClientRect().left + root.clientLeft + window.scrollX ? "left" : "right";
	const fixedChanges = fixed.map((item) => ({
		element: item.element,
		width: Math.max(0, item.element.offsetWidth - item.width)
	}));
	if (width > 0) changes.push(getStyleChange(root, `padding-${side}`, width));
	for (const item of fixedChanges) if (item.width > 0) changes.push(getStyleChange(item.element, `margin-${side}`, item.width));
	for (const { element, property, adjustedValue } of changes) element.style.setProperty(property, adjustedValue, "important");
	restore = () => {
		for (const { element, property, value, priority } of changes) if (value) element.style.setProperty(property, value, priority);
		else element.style.removeProperty(property);
		if (!alreadyLocked) root.classList.remove(CLASS_NAME_OPEN);
	};
	observer = new MutationObserver(releaseUnusedLock);
	observer.observe(root, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ["open"]
	});
};
var unlockScroll = (owner) => {
	owners.delete(owner);
	releaseUnusedLock();
};
// ../../../../node_modules/bootstrap6/js/dist/dialog-base.js
/*!
* Bootstrap dialog-base.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
/**
* --------------------------------------------------------------------------
* Bootstrap dialog-base.ts
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
* --------------------------------------------------------------------------
*/
/**
* Class definition
*
* Shared base class for Dialog and Drawer components that use
* the native <dialog> element. Provides common behavior for:
* - Show/hide/toggle lifecycle with events
* - Opening/closing via showModal()/show()/close()
* - Escape key handling (modal and non-modal)
* - Backdrop click handling
* - Static backdrop transition ("bounce")
* - Body scroll prevention
* - Transition coordination
* - Child component cleanup (tooltips, popovers, toasts)
*/
var DialogBase = class extends BaseComponent {
	constructor(element, config) {
		super(element, config);
		this._isTransitioning = false;
		this._opening = false;
		this._active = Boolean(this._element?.open);
		this._openedAsModal = Boolean(this._element?.matches(":modal"));
		this._operation = 0;
		this._returnFocus = null;
		this._closedBy = void 0;
		this._cancelTransition = null;
		this._addDialogListeners();
	}
	static get NAME() {
		return "dialogbase";
	}
	toggle(relatedTarget) {
		return this._element?.open ? this.hide() : this.show(relatedTarget);
	}
	async show(relatedTarget) {
		if (!this._canShow(relatedTarget)) return;
		await this._show(relatedTarget);
	}
	async hide() {
		if (!this._canHide()) return;
		await this._hide();
	}
	_canShow(relatedTarget) {
		if (this._active && this._element?.isConnected && !this._element.open) {
			unlockScroll(this._element);
			this._finishHide();
		}
		if (!this._element?.isConnected || this._element.open || this._isTransitioning) return false;
		return !EventHandler.trigger(this._element, this.constructor.eventName("show"), { relatedTarget }).defaultPrevented;
	}
	async _show(relatedTarget, returnFocus = relatedTarget) {
		if (!this._element?.isConnected || this._element.open || this._isTransitioning) return;
		const operation = ++this._operation;
		this._isTransitioning = true;
		this._opening = true;
		this._active = true;
		const previousFocus = this._element.ownerDocument.activeElement;
		this._returnFocus = returnFocus === void 0 && previousFocus instanceof HTMLElement ? previousFocus : returnFocus ?? null;
		this._onBeforeShow();
		const { modal, preventBodyScroll } = this._getShowOptions();
		this._showElement({
			modal,
			preventBodyScroll
		});
		if (!this._element || this._operation !== operation) return;
		if (!this._element.open) {
			this._clearOpenState();
			this._active = false;
			this._returnFocus = null;
			this._isTransitioning = false;
			this._opening = false;
			return;
		}
		await this._queueLifecycle(() => {
			if (this._operation !== operation || !this._element.open || !this._element.isConnected) return;
			this._isTransitioning = false;
			this._opening = false;
			EventHandler.trigger(this._element, this.constructor.eventName("shown"), { relatedTarget });
		}, this._isAnimated());
	}
	_canHide() {
		if (!this._element?.open || this._isTransitioning && !this._opening) return false;
		return !EventHandler.trigger(this._element, this.constructor.eventName("hide")).defaultPrevented;
	}
	async _hide(restoreFocus = true) {
		if (!this._element?.open || this._isTransitioning && !this._opening) return;
		const operation = ++this._operation;
		this._cancelTransition?.();
		this._isTransitioning = true;
		this._opening = false;
		if (!restoreFocus) this._returnFocus = null;
		this._hideElement();
		await this._queueLifecycle(() => {
			if (this._operation === operation) {
				this._closeAndCleanup();
				if (this._element && !this._element.open && this._operation === operation) this._finishHide();
			}
		}, this._shouldDeferClose());
	}
	dispose() {
		if (!this._element) return;
		this._cancelTransition?.();
		if (this._element.open) {
			this._hideChildComponents();
			this._closeAndCleanup();
		}
		if (!this._element) return;
		unlockScroll(this._element);
		this._clearOpenState();
		EventHandler.off(this._element, "cancel", this._cancelHandler);
		EventHandler.off(this._element, "close", this._closeHandler);
		EventHandler.off(this._element, "toggle", this._toggleHandler);
		super.dispose();
	}
	_getShowOptions() {
		return {
			modal: true,
			preventBodyScroll: true
		};
	}
	_onBeforeShow() {}
	_onAfterHide() {}
	_isAnimated() {
		return !this._element.classList.contains(this._getInstantClassName());
	}
	_getInstantClassName() {
		return "dialog-instant";
	}
	_getStaticClassName() {
		return "dialog-static";
	}
	_onCancel() {}
	_showElement({ modal = true, preventBodyScroll = true } = {}) {
		this._openedAsModal = modal;
		this._closedBy = this._element.getAttribute("closedby");
		this._element.setAttribute("closedby", modal && this._config.keyboard ? "closerequest" : "none");
		this._element.classList.toggle("dialog-no-backdrop", !this._config.backdrop);
		if (modal) this._element.showModal();
		else this._element.show();
		if (preventBodyScroll && this._element?.open) {
			const element = this._element;
			lockScroll(element, () => {
				if (this._element === element && this._active && !element.isConnected) {
					this._hideChildComponents();
					this._closeAndCleanup();
					this._finishHide();
				}
			});
		}
	}
	_hideElement() {
		this._hideChildComponents();
		this._element.classList.add("hiding");
	}
	_closeAndCleanup() {
		const element = this._element;
		element.close();
		unlockScroll(element);
	}
	_clearOpenState() {
		this._openedAsModal = false;
		this._element.classList.remove("hiding", "dialog-no-backdrop", this._getStaticClassName());
		if (this._closedBy === null) this._element.removeAttribute("closedby");
		else if (this._closedBy !== void 0) this._element.setAttribute("closedby", this._closedBy);
		this._closedBy = void 0;
		this._onAfterHide();
	}
	_finishHide() {
		const element = this._element;
		const trigger = this._returnFocus;
		const { activeElement, body } = element.ownerDocument;
		const restoreFocus = activeElement === body || element.contains(activeElement);
		this._cancelTransition?.();
		this._clearOpenState();
		this._active = false;
		this._returnFocus = null;
		this._isTransitioning = false;
		this._opening = false;
		this._operation++;
		if (trigger && restoreFocus && isVisible(trigger)) trigger.focus({ preventScroll: true });
		EventHandler.trigger(element, this.constructor.eventName("hidden"));
	}
	_queueLifecycle(callback, animated) {
		if (!animated) {
			callback();
			return Promise.resolve();
		}
		return new Promise((resolve) => {
			const cancel = executeAfterTransition(() => {
				this._cancelTransition = null;
				callback();
				resolve();
			}, this._element);
			this._cancelTransition = () => {
				cancel?.();
				this._cancelTransition = null;
				resolve();
			};
		});
	}
	_shouldDeferClose() {
		return false;
	}
	_triggerBackdropTransition() {
		if (EventHandler.trigger(this._element, this.constructor.eventName("hidePrevented")).defaultPrevented) return;
		const staticClass = this._getStaticClassName();
		this._element.classList.add(staticClass);
		this._queueCallback(() => {
			this._element.classList.remove(staticClass);
		}, this._element);
	}
	_hideChildComponents() {
		for (const el of SelectorEngine.find("[data-bs-toggle=\"tooltip\"], [data-bs-toggle=\"popover\"], [data-bs-toggle=\"datepicker\"]", this._element)) {
			const instance = data_default.get(el, `bs.${el.getAttribute("data-bs-toggle")}`);
			if (instance && typeof instance.hide === "function") instance.hide();
		}
		for (const el of SelectorEngine.find(".toast.show", this._element)) {
			const instance = data_default.get(el, "bs.toast");
			if (instance && typeof instance.hide === "function") instance.hide();
		}
	}
	_addDialogListeners() {
		if (!this._element) return;
		const eventKey = this.constructor.EVENT_KEY;
		this._closeHandler = () => {
			if (!this._element.open) {
				unlockScroll(this._element);
				if (this._active) {
					this._hideChildComponents();
					this._finishHide();
				}
			}
		};
		EventHandler.on(this._element, "close", this._closeHandler);
		this._toggleHandler = () => {
			if (this._element.open && !this._active) {
				this._active = true;
				this._openedAsModal = this._element.matches(":modal");
			}
		};
		EventHandler.on(this._element, "toggle", this._toggleHandler);
		this._cancelHandler = (event) => {
			if (event.target !== this._element) return;
			event.preventDefault();
			if (!this._config.keyboard) {
				this._triggerBackdropTransition();
				return;
			}
			this._onCancel();
			this.hide();
		};
		EventHandler.on(this._element, "cancel", this._cancelHandler);
		EventHandler.on(this._element, `keydown${eventKey}`, (event) => {
			if (event.key !== "Escape" || event.defaultPrevented || !this._element.open || event.target.closest("dialog") !== this._element) return;
			if (this._openedAsModal && this._config.keyboard) return;
			event.preventDefault();
			if (!this._config.keyboard) {
				if (this._openedAsModal) this._triggerBackdropTransition();
				return;
			}
			this._onCancel();
			this.hide();
		});
		const isOutside = (event) => {
			const { left, right, top, bottom } = this._element.getBoundingClientRect();
			return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
		};
		let backdropPress = false;
		EventHandler.on(this._element, `pointerdown${eventKey}`, (event) => {
			backdropPress = event.button === 0 && event.target === this._element && isOutside(event);
		});
		EventHandler.on(this._element, `pointercancel${eventKey}`, () => {
			backdropPress = false;
		});
		EventHandler.on(this._element, `click${eventKey}`, (event) => {
			const startedOutside = backdropPress;
			backdropPress = false;
			if (!startedOutside || !event.detail || event.target !== this._element || !this._openedAsModal || !isOutside(event)) return;
			if (this._config.backdrop === false) return;
			if (this._config.backdrop === "static") {
				this._triggerBackdropTransition();
				return;
			}
			this.hide();
		});
	}
};
// ../../../../node_modules/bootstrap6/js/dist/dialog.js
/*!
* Bootstrap dialog.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
/**
* --------------------------------------------------------------------------
* Bootstrap dialog.ts
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
* --------------------------------------------------------------------------
*/
/**
* Constants
*/
var NAME$13 = "dialog";
var EVENT_KEY$10 = `.bs.dialog`;
var DATA_API_KEY$5 = ".data-api";
var EVENT_CANCEL = `cancel${EVENT_KEY$10}`;
`${EVENT_KEY$10}${DATA_API_KEY$5}`;
var CLASS_NAME_NONMODAL = "dialog-nonmodal";
var CLASS_NAME_INSTANT$1 = "dialog-instant";
var CLASS_NAME_SWAP_IN = "dialog-swap-in";
var Default$12 = {
	backdrop: true,
	keyboard: true,
	modal: true
};
var DefaultType$12 = {
	backdrop: "(boolean|string)",
	keyboard: "boolean",
	modal: "boolean"
};
/**
* Class definition
*/
var Dialog = class Dialog extends DialogBase {
	constructor(element, config) {
		super(element, config);
	}
	static get Default() {
		return Default$12;
	}
	static get DefaultType() {
		return DefaultType$12;
	}
	static get NAME() {
		return NAME$13;
	}
	static {}
	static _handleDataApiClick(trigger, event) {
		const target = SelectorEngine.getElementFromSelector(trigger);
		if (!(target instanceof HTMLDialogElement) || isDisabled(trigger)) return;
		if (["A", "AREA"].includes(trigger.tagName)) event.preventDefault();
		const config = Manipulator.getDataAttributes(trigger);
		const currentDialog = trigger.closest("dialog.dialog[open]");
		if (currentDialog === target) return;
		if (!(currentDialog && currentDialog !== target)) {
			Dialog.getOrCreateInstance(target, config).toggle(trigger);
			return;
		}
		if (currentDialog.classList.contains(CLASS_NAME_SWAP_IN)) return;
		const newDialog = Dialog.getOrCreateInstance(target, config);
		const currentInstance = Dialog.getOrCreateInstance(currentDialog);
		if (!newDialog._canShow(trigger) || !currentInstance._canHide()) return;
		const returnFocus = currentInstance._returnFocus;
		const wasInstant = currentDialog.classList.contains(CLASS_NAME_INSTANT$1);
		target.classList.add(CLASS_NAME_SWAP_IN);
		newDialog._show(trigger, returnFocus).finally(() => {
			target.classList.remove(CLASS_NAME_SWAP_IN);
		});
		if (target.open) {
			currentDialog.classList.add(CLASS_NAME_INSTANT$1);
			currentInstance._hide(false).finally(() => {
				if (!wasInstant) currentDialog.classList.remove(CLASS_NAME_INSTANT$1);
			});
		}
	}
	handleUpdate() {}
	_getShowOptions() {
		return {
			modal: this._config.modal,
			preventBodyScroll: this._config.modal
		};
	}
	_onBeforeShow() {
		if (!this._config.modal) this._element.classList.add(CLASS_NAME_NONMODAL);
	}
	_onAfterHide() {
		this._element.classList.remove(CLASS_NAME_NONMODAL);
	}
	_shouldDeferClose() {
		return this._isAnimated();
	}
	_onCancel() {
		EventHandler.trigger(this._element, EVENT_CANCEL);
	}
};
/*!
* Bootstrap sanitizer.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
/*!
* Bootstrap nav-overflow.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var EVENT_KEY$9 = `.bs.navoverflow`;
`${EVENT_KEY$9}`;
`${EVENT_KEY$9}`;
`${EVENT_KEY$9}`;
/*!
* Bootstrap swipe.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var EVENT_KEY$8 = ".bs.swipe";
`${EVENT_KEY$8}`;
`${EVENT_KEY$8}`;
`${EVENT_KEY$8}`;
`${EVENT_KEY$8}`;
`${EVENT_KEY$8}`;
`${EVENT_KEY$8}`;
`${EVENT_KEY$8}`;
/*!
* Bootstrap drawer.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var EVENT_KEY$7 = `.bs.drawer`;
var DATA_API_KEY$4 = ".data-api";
`${EVENT_KEY$7}${DATA_API_KEY$4}`;
`${EVENT_KEY$7}`;
`${EVENT_KEY$7}${DATA_API_KEY$4}`;
`${EVENT_KEY$7}${DATA_API_KEY$4}`;
/*!
* Bootstrap strength.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var EVENT_KEY$6 = `.bs.strength`;
var DATA_API_KEY$3 = ".data-api";
`${EVENT_KEY$6}`;
/**
* Data API implementation
*/
`${EVENT_KEY$6}${DATA_API_KEY$3}`;
/*!
* Bootstrap otp-input.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var EVENT_KEY$5 = `.bs.otpInput`;
var DATA_API_KEY$2 = ".data-api";
`${EVENT_KEY$5}`;
`${EVENT_KEY$5}`;
`${EVENT_KEY$5}${DATA_API_KEY$2}`;
/*!
* Bootstrap template-factory.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
/*!
* Bootstrap tooltip.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
/*!
* Bootstrap popover.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
/*!
* Bootstrap range.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var EVENT_KEY$4 = `.bs.range`;
var DATA_API_KEY$1 = ".data-api";
`${EVENT_KEY$4}`;
`${EVENT_KEY$4}${DATA_API_KEY$1}`;
/*!
* Bootstrap scrollspy.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var EVENT_KEY$3 = `.bs.scrollspy`;
var DATA_API_KEY = ".data-api";
`${EVENT_KEY$3}`;
`${EVENT_KEY$3}`;
`${EVENT_KEY$3}`;
`${EVENT_KEY$3}`;
`${EVENT_KEY$3}`;
`${EVENT_KEY$3}${DATA_API_KEY}`;
var SELECTOR_NAV_LINKS = ".nav-link";
`${SELECTOR_NAV_LINKS}${SELECTOR_NAV_LINKS}`;
/*!
* Bootstrap tab.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var EVENT_KEY$2 = `.bs.tab`;
`${EVENT_KEY$2}`;
`${EVENT_KEY$2}`;
`${EVENT_KEY$2}`;
`${EVENT_KEY$2}`;
`${EVENT_KEY$2}`;
`${EVENT_KEY$2}`;
`${EVENT_KEY$2}`;
var CLASS_NAME_ACTIVE = "active";
var NOT_SELECTOR_MENU_TOGGLE = `:not([data-bs-toggle="menu"])`;
`${NOT_SELECTOR_MENU_TOGGLE}${NOT_SELECTOR_MENU_TOGGLE}${NOT_SELECTOR_MENU_TOGGLE}`;
`${CLASS_NAME_ACTIVE}`;
/**
* Open opted-in tab panes when the URL fragment matches their id.
* Put `data-bs-hash` on the tab pane.
*/
`${EVENT_KEY$2}`;
/*!
* Bootstrap toast.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var EVENT_KEY$1 = `.bs.toast`;
`${EVENT_KEY$1}`;
`${EVENT_KEY$1}`;
`${EVENT_KEY$1}`;
`${EVENT_KEY$1}`;
`${EVENT_KEY$1}`;
`${EVENT_KEY$1}`;
`${EVENT_KEY$1}`;
`${EVENT_KEY$1}`;
/*!
* Bootstrap toggler.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
var EVENT_KEY = `.bs.toggler`;
`${EVENT_KEY}`;
`${EVENT_KEY}`;
// ../../../../node_modules/bootstrap6/js/dist/index.js
/*!
* Bootstrap index.js v6.0.0-alpha.2 (https://getbootstrap.com/)
* Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
* Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
*/
export { Dialog };

//# sourceMappingURL=dist10.js.map