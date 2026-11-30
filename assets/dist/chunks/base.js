import { getCurrentInstance, getCurrentScope, hasInjectionContext, inject, onActivated, onBeforeUnmount, onDeactivated, onScopeDispose, ref, unref, watchEffect } from "vue";
// ../../../../node_modules/hookable/dist/index.mjs
function flatHooks(configHooks, hooks = {}, parentName) {
	for (const key in configHooks) {
		const subHook = configHooks[key];
		const name = parentName ? `${parentName}:${key}` : key;
		if (typeof subHook === "object" && subHook !== null) flatHooks(subHook, hooks, name);
		else if (typeof subHook === "function") hooks[name] = subHook;
	}
	return hooks;
}
var createTask = /*@__PURE__*/ (() => {
	if (console.createTask) return console.createTask;
	const defaultTask = { run: (fn) => fn() };
	return () => defaultTask;
})();
function callHooks(hooks, args, startIndex, task) {
	for (let i = startIndex; i < hooks.length; i += 1) try {
		const result = task ? task.run(() => hooks[i](...args)) : hooks[i](...args);
		if (result && typeof result.then === "function") return Promise.resolve(result).then(() => callHooks(hooks, args, i + 1, task));
	} catch (error) {
		return Promise.reject(error);
	}
}
function serialTaskCaller(hooks, args, name) {
	if (hooks.length > 0) return callHooks(hooks, args, 0, createTask(name));
}
function parallelTaskCaller(hooks, args, name) {
	if (hooks.length > 0) {
		const task = createTask(name);
		return Promise.all(hooks.map((hook) => task.run(() => hook(...args))));
	}
}
function callEachWith(callbacks, arg0) {
	for (const callback of [...callbacks]) callback(arg0);
}
var Hookable = class {
	_hooks;
	_before;
	_after;
	_deprecatedHooks;
	_deprecatedMessages;
	constructor() {
		this._hooks = {};
		this._before = void 0;
		this._after = void 0;
		this._deprecatedMessages = void 0;
		this._deprecatedHooks = {};
		this.hook = this.hook.bind(this);
		this.callHook = this.callHook.bind(this);
		this.callHookWith = this.callHookWith.bind(this);
	}
	hook(name, function_, options = {}) {
		if (!name || typeof function_ !== "function") return () => {};
		const originalName = name;
		let dep;
		while (this._deprecatedHooks[name]) {
			dep = this._deprecatedHooks[name];
			name = dep.to;
		}
		if (dep && !options.allowDeprecated) {
			let message = dep.message;
			if (!message) message = `${originalName} hook has been deprecated` + (dep.to ? `, please use ${dep.to}` : "");
			if (!this._deprecatedMessages) this._deprecatedMessages = /* @__PURE__ */ new Set();
			if (!this._deprecatedMessages.has(message)) {
				console.warn(message);
				this._deprecatedMessages.add(message);
			}
		}
		if (!function_.name) try {
			Object.defineProperty(function_, "name", {
				get: () => "_" + name.replace(/\W+/g, "_") + "_hook_cb",
				configurable: true
			});
		} catch {}
		this._hooks[name] = this._hooks[name] || [];
		this._hooks[name].push(function_);
		return () => {
			if (function_) {
				this.removeHook(name, function_);
				function_ = void 0;
			}
		};
	}
	hookOnce(name, function_) {
		let _unreg;
		let _function = (...arguments_) => {
			if (typeof _unreg === "function") _unreg();
			_unreg = void 0;
			_function = void 0;
			return function_(...arguments_);
		};
		_unreg = this.hook(name, _function);
		return _unreg;
	}
	removeHook(name, function_) {
		const hooks = this._hooks[name];
		if (hooks) {
			const index = hooks.indexOf(function_);
			if (index !== -1) hooks.splice(index, 1);
			if (hooks.length === 0) this._hooks[name] = void 0;
		}
	}
	clearHook(name) {
		this._hooks[name] = void 0;
	}
	deprecateHook(name, deprecated) {
		this._deprecatedHooks[name] = typeof deprecated === "string" ? { to: deprecated } : deprecated;
		const _hooks = this._hooks[name] || [];
		this._hooks[name] = void 0;
		for (const hook of _hooks) this.hook(name, hook);
	}
	deprecateHooks(deprecatedHooks) {
		for (const name in deprecatedHooks) this.deprecateHook(name, deprecatedHooks[name]);
	}
	addHooks(configHooks) {
		const hooks = flatHooks(configHooks);
		const removeFns = Object.keys(hooks).map((key) => this.hook(key, hooks[key]));
		return () => {
			for (const unreg of removeFns) unreg();
			removeFns.length = 0;
		};
	}
	removeHooks(configHooks) {
		const hooks = flatHooks(configHooks);
		for (const key in hooks) this.removeHook(key, hooks[key]);
	}
	removeAllHooks() {
		this._hooks = {};
	}
	callHook(name, ...args) {
		return this.callHookWith(serialTaskCaller, name, args);
	}
	callHookParallel(name, ...args) {
		return this.callHookWith(parallelTaskCaller, name, args);
	}
	callHookWith(caller, name, args) {
		const event = this._before || this._after ? {
			name,
			args,
			context: {}
		} : void 0;
		if (this._before) callEachWith(this._before, event);
		const result = caller(this._hooks[name] ? [...this._hooks[name]] : [], args, name);
		if (result instanceof Promise) return result.finally(() => {
			if (this._after && event) callEachWith(this._after, event);
		});
		if (this._after && event) callEachWith(this._after, event);
		return result;
	}
	beforeEach(function_) {
		this._before = this._before || [];
		this._before.push(function_);
		return () => {
			if (this._before !== void 0) {
				const index = this._before.indexOf(function_);
				if (index !== -1) this._before.splice(index, 1);
			}
		};
	}
	afterEach(function_) {
		this._after = this._after || [];
		this._after.push(function_);
		return () => {
			if (this._after !== void 0) {
				const index = this._after.indexOf(function_);
				if (index !== -1) this._after.splice(index, 1);
			}
		};
	}
};
function createHooks() {
	return new Hookable();
}
var HookableCore = class {
	_hooks;
	constructor() {
		this._hooks = {};
	}
	hook(name, fn) {
		if (!name || typeof fn !== "function") return () => {};
		this._hooks[name] = this._hooks[name] || [];
		this._hooks[name].push(fn);
		return () => {
			if (fn) {
				this.removeHook(name, fn);
				fn = void 0;
			}
		};
	}
	removeHook(name, function_) {
		const hooks = this._hooks[name];
		if (hooks) {
			const index = hooks.indexOf(function_);
			if (index !== -1) hooks.splice(index, 1);
			if (hooks.length === 0) this._hooks[name] = void 0;
		}
	}
	callHook(name, ...args) {
		const hooks = this._hooks[name];
		if (!hooks || hooks.length === 0) return;
		return callHooks(hooks.slice(), args, 0);
	}
};
// ../../../../node_modules/unhead/dist/shared/unhead.mZmt1d9n.mjs
var DupeableTags = /*@__PURE__*/ new Set([
	"link",
	"style",
	"script",
	"noscript"
]);
var TagsWithInnerContent = /*@__PURE__*/ new Set([
	"title",
	"titleTemplate",
	"script",
	"style",
	"noscript"
]);
var HasElementTags = /*@__PURE__*/ new Set([
	"base",
	"meta",
	"link",
	"style",
	"script",
	"noscript"
]);
var ValidHeadTags = /*@__PURE__*/ new Set([
	"title",
	"base",
	"htmlAttrs",
	"bodyAttrs",
	"meta",
	"link",
	"style",
	"script",
	"noscript"
]);
var UniqueTags = /*@__PURE__*/ new Set([
	"base",
	"title",
	"titleTemplate",
	"bodyAttrs",
	"htmlAttrs",
	"templateParams"
]);
var TagConfigKeys = /*@__PURE__*/ new Set([
	"key",
	"tagPosition",
	"tagPriority",
	"tagDuplicateStrategy",
	"innerHTML",
	"textContent",
	"processTemplateParams"
]);
var UsesMergeStrategy = /*@__PURE__*/ new Set([
	"templateParams",
	"htmlAttrs",
	"bodyAttrs"
]);
var TagPriorityAliases = {
	critical: -8,
	high: -1,
	low: 2
};
var hasContent = (value) => typeof value == "number" ? Number.isFinite(value) : value;
function isJsonScriptType(type) {
	return type.endsWith("json") || type === "importmap" || type === "speculationrules";
}
// @__NO_SIDE_EFFECTS__
function isUnsafeKey(key) {
	return key === "__proto__" || key === "constructor" || key === "prototype";
}
var isPrim = (v) => !v || typeof v != "object" && typeof v != "function";
function walkResolver(val, resolve, key, skipPrim = !resolve || !!resolve._static) {
	if (key === "_resolver") return val;
	typeof val == "function" && key !== "titleTemplate" && !key?.startsWith("on") && (val = val());
	const v = resolve ? resolve(key, val) : val;
	if (!v || typeof v != "object") return v;
	if (Array.isArray(v)) {
		let out;
		for (let i = 0; i < v.length; i++) {
			const item = v[i], r = skipPrim && isPrim(item) ? item : walkResolver(item, resolve, void 0, skipPrim);
			!out && r !== item && (out = v.slice(0, i)), out && (out[i] = r);
		}
		return out || v;
	}
	if (v.constructor === Object) {
		let next;
		for (const k in v) {
			const unsafe = /* @__PURE__ */ isUnsafeKey(k), child = unsafe ? void 0 : v[k], r = unsafe ? void 0 : skipPrim && isPrim(child) ? child : walkResolver(child, resolve, k, skipPrim);
			if (!next && (unsafe || r !== child)) {
				next = {};
				for (const pk in v) {
					if (pk === k) break;
					next[pk] = v[pk];
				}
			}
			next && !unsafe && (next[k] = r);
		}
		return next || v;
	}
	return v;
}
var INVALID_ATTR_NAME_RE = /[\s"'<>/=\x00-\x1F\x7F]/;
var ASCII_UPPER_RE = /[A-Z]/g;
var NON_LOWERCASE_ATTR_RE = /[^a-z0-9_:.@-]/;
var CLASS_SEPARATOR_RE = /[\t\n\f\r ]+/;
function normalizeStyleClassProps(key, value) {
	const isStyle = key === "style", store = isStyle ? /* @__PURE__ */ new Map() : /* @__PURE__ */ new Set(), add = (item) => {
		if (typeof item == "string") if (isStyle) {
			const colon = item.indexOf(":");
			colon > 0 && store.set(item.slice(0, colon).trim(), item.slice(colon + 1).trim());
		} else item.split(CLASS_SEPARATOR_RE).forEach((name) => name && store.add(name));
		else if (Array.isArray(item)) item.forEach(add);
		else if (item && typeof item == "object") for (const name in item) {
			const value2 = item[name];
			value2 !== "false" && (value2 || isStyle && value2 === 0) && (isStyle ? store.set(name.trim(), String(value2)) : add(name));
		}
	};
	return add(isStyle && typeof value == "string" ? value.split(";") : value), store;
}
function normalizeProps(tag, input) {
	if (tag.props = tag.props || {}, !input) return tag;
	if (tag.tag === "templateParams") return tag.props = { ...input }, tag;
	const isHtmlTag = HasElementTags.has(tag.tag) || tag.tag === "htmlAttrs" || tag.tag === "bodyAttrs";
	for (const prop in input) {
		if (/* @__PURE__ */ isUnsafeKey(prop)) continue;
		const isData = prop.startsWith("data-"), isConfig = TagConfigKeys.has(prop);
		let key = prop;
		if (isHtmlTag && !isConfig && (!prop || NON_LOWERCASE_ATTR_RE.test(prop)) && (isData || (key = prop.replace(ASCII_UPPER_RE, (letter) => letter.toLowerCase())), !key || INVALID_ATTR_NAME_RE.test(key))) continue;
		const value = input[prop];
		if (value === null) tag.props[key] = null;
		else if (prop === "class" || prop === "style") tag.props[prop] = normalizeStyleClassProps(prop, value);
		else if (isConfig) if ((prop === "textContent" || prop === "innerHTML") && typeof value == "object") {
			const type = input.type || "application/json";
			isJsonScriptType(type) && (tag.props.type = type, tag[prop] = JSON.stringify(value));
		} else tag[prop] = value;
		else if (value !== void 0) {
			const str = String(value), preserveString = isData || tag.tag === "meta" && key === "content" || tag.tag === "script" && typeof value == "string" && (key === "type" || key === "language");
			tag.props[key] = str === "true" || str === "" ? preserveString ? str : true : !value && isData && str === "false" ? "false" : value;
		}
	}
	return tag;
}
function resolveHeadInput(input, propResolvers) {
	const len = propResolvers.length;
	if (!len) return walkResolver(input);
	const resolve = len === 1 ? propResolvers[0] : (key, val) => {
		for (let i = 0; i < len; i++) val = propResolvers[i](key, val);
		return val;
	};
	return walkResolver(resolve(void 0, input), resolve, void 0, propResolvers.every((r) => r._static));
}
function cloneTagProps(source) {
	const props = { ...source };
	return props.class instanceof Set && (props.class = new Set(props.class)), props.style instanceof Map && (props.style = new Map(props.style)), props;
}
function normalizeTag(tags, tagName, _input) {
	if (typeof _input != "object" && tagName !== "templateParams") {
		tags.push({
			tag: tagName,
			props: {},
			[tagName === "script" || tagName === "noscript" || tagName === "style" ? "innerHTML" : "textContent"]: _input
		});
		return;
	}
	const tag = normalizeProps({
		tag: tagName,
		props: {}
	}, typeof _input == "object" ? _input : { textContent: _input });
	if (tag.key && DupeableTags.has(tag.tag) && (tag.props["data-hid"] = tag._h = tag.key), Array.isArray(tag.props.content)) for (const content of tag.props.content) {
		const props = cloneTagProps(tag.props);
		props.content = content, tags.push({
			...tag,
			props
		});
	}
	else tags.push(tag);
}
function normalizeEntryToTags(input, propResolvers) {
	if (!input) return [];
	typeof input == "function" && (input = input()), input = resolveHeadInput(input, propResolvers);
	const tags = [];
	for (const key in input) {
		const value = input[key];
		if (value !== void 0) if (Array.isArray(value)) for (const v of value) normalizeTag(tags, key, v);
		else normalizeTag(tags, key, value);
	}
	return tags;
}
// ../../../../node_modules/@unhead/vue/dist/shared/vue.BT5UveGE.mjs
var headSymbol = "usehead";
// @__NO_SIDE_EFFECTS__
function injectHead() {
	const instance = hasInjectionContext() && inject("usehead");
	if (instance) return instance;
	throw new Error("useHead() was called without provide context, ensure you call it through the setup() function.");
}
function installHead(app, head) {
	app.config.globalProperties.$unhead = app.config.globalProperties.$head = head;
	app.provide(headSymbol, head);
}
// @__NO_SIDE_EFFECTS__
function vueInstall(head) {
	return (app) => installHead(app, head);
}
// ../../../../node_modules/@unhead/vue/dist/shared/vue.CRUyf2JW.mjs
var resolveRefs = (_, value) => unref(value);
function useHead(input, options = {}) {
	const head = options.head || /* @__PURE__ */ injectHead();
	if (head.ssr) return head.push(input || {}, options);
	const scope = getCurrentScope();
	if (scope && !scope.active) return {
		patch() {},
		dispose() {},
		_i: -1
	};
	const deactivated = ref(false);
	if (options.onRendered && scope) {
		const _onRendered = options.onRendered;
		options = {
			...options,
			onRendered: (ctx) => scope.run(() => _onRendered(ctx))
		};
	}
	let entry;
	watchEffect(() => {
		const i = deactivated.value ? {} : walkResolver(input, resolveRefs);
		if (entry) entry.patch(i);
		else entry = head.push(i, options);
	});
	if (getCurrentInstance()) {
		onBeforeUnmount(() => {
			entry.dispose();
		});
		onDeactivated(() => {
			deactivated.value = true;
		});
		onActivated(() => {
			deactivated.value = false;
		});
	} else if (scope) onScopeDispose(() => entry.dispose());
	return entry;
}
// ../../../../node_modules/@nuxt/ui/dist/runtime/vue/stubs/base.js
var state = {};
var useState = (key, init) => {
	if (state[key]) return state[key];
	const value = ref(init());
	state[key] = value;
	return value;
};
var hooks = /*@__PURE__*/ createHooks();
function useNuxtApp() {
	return {
		isHydrating: true,
		payload: { serverRendered: false },
		hooks,
		hook: hooks.hook
	};
}
function defineNuxtPlugin(plugin) {
	return { install(app) {
		app.runWithContext(() => plugin({ vueApp: app }));
	} };
}
export { normalizeEntryToTags as _, injectHead as a, HasElementTags as c, UniqueTags as d, UsesMergeStrategy as f, isJsonScriptType as g, hasContent as h, useHead as i, TagPriorityAliases as l, cloneTagProps as m, useNuxtApp as n, vueInstall as o, ValidHeadTags as p, useState as r, CLASS_SEPARATOR_RE as s, defineNuxtPlugin as t, TagsWithInnerContent as u, normalizeProps as v, HookableCore as y };

//# sourceMappingURL=base.js.map