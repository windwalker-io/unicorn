import { t as defu } from "./defu.js";
// ../../../../node_modules/@nuxt/ui/dist/runtime/utils/index.js
function pick(data, keys) {
	const result = {};
	for (const key of keys) result[key] = data[key];
	return result;
}
function omit(data, keys) {
	const result = { ...data };
	for (const key of keys) delete result[key];
	return result;
}
function get(object, path, defaultValue) {
	const keys = typeof path === "string" ? path.split(".") : path;
	let result = object;
	for (const key of keys) {
		if (result === void 0 || result === null) return defaultValue;
		result = result[key];
	}
	return result !== void 0 ? result : defaultValue;
}
function looseToNumber(val) {
	const n = Number.parseFloat(val);
	return Number.isNaN(n) ? val : n;
}
function isEmpty(value) {
	if (value == null) return true;
	if (typeof value === "boolean" || typeof value === "number") return false;
	if (typeof value === "string") return value.trim().length === 0;
	if (Array.isArray(value)) return value.length === 0;
	if (value instanceof Map || value instanceof Set) return value.size === 0;
	if (value instanceof Date || value instanceof RegExp || typeof value === "function") return false;
	if (typeof value === "object") {
		for (const _ in value) if (Object.prototype.hasOwnProperty.call(value, _)) return false;
		return true;
	}
	return false;
}
function isArrayOfArray(item) {
	return Array.isArray(item[0]);
}
function mergeClasses(appConfigClass, propClass) {
	if (!appConfigClass && !propClass) return "";
	return [...Array.isArray(appConfigClass) ? appConfigClass : [appConfigClass], propClass].filter(Boolean);
}
function transformUI(ui, uiProp) {
	return Object.entries(ui).reduce((acc, [key, value]) => {
		acc[key] = typeof value === "function" ? value({ class: uiProp?.[key] }) : value;
		return acc;
	}, { ...uiProp || {} });
}
function isUnsafeComponent(value) {
	if (!value || typeof value !== "object") return false;
	const component = value;
	if (typeof component.render === "function" || typeof component.ssrRender === "function" || typeof component.setup === "function") return false;
	if ((component.__v_isVNode || component.__isTeleport || component.__isSuspense || component.__isKeepAlive || Object.hasOwn(component, "__v_raw")) && !Object.values(component).some((item) => typeof item === "function")) return true;
	return typeof component.template === "string" || typeof component.template === "object" && component.template !== null || isUnsafeComponent(component.extends) || Array.isArray(component.mixins) && component.mixins.some(isUnsafeComponent);
}
var UNSAFE_TAGS = /*@__PURE__*/ new Set([
	"script",
	"style",
	"iframe",
	"frame",
	"frameset",
	"object",
	"embed",
	"applet",
	"base",
	"link",
	"meta",
	"noscript"
]);
function isUnsafeAs(value) {
	if (typeof value === "string") return !/^[a-z][a-z0-9-]*$/i.test(value) || UNSAFE_TAGS.has(value.toLowerCase());
	return isUnsafeComponent(value);
}
function resolveAs(as, defaults) {
	if (isUnsafeAs(as)) return defaults;
	if (typeof as === "string" || typeof as === "function" || typeof as?.render === "function" || typeof as?.setup === "function" || !!as?.extends || !!as?.mixins) return {
		...defaults,
		root: as
	};
	return defu(Object.fromEntries(Object.entries(as ?? {}).filter(([, value]) => !isUnsafeAs(value))), defaults);
}
export { isUnsafeComponent as a, omit as c, transformUI as d, isUnsafeAs as i, pick as l, isArrayOfArray as n, looseToNumber as o, isEmpty as r, mergeClasses as s, get as t, resolveAs as u };

//# sourceMappingURL=utils.js.map