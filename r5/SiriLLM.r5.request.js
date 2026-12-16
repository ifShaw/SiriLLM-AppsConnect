/* Siri LLM 1.6.2-r5; MIT. See LICENSE and licenses/. */
(()=>{"use strict";
const __SIRI_LLM_VERSION__="1.6.2-r5";
const factories={
"util/lib/app.mjs":(exports,require)=>{
/**
 * 当前运行平台名称（脚本平台优先，模块系统次之）。
 * Current runtime platform name (script platform first, module system second).
 *
 * 识别顺序:
 * Detection order:
 * 1) `$task` -> Quantumult X
 * 2) `$loon` -> Loon
 * 3) `$rocket` -> Shadowrocket
 * 4) `Egern` -> Egern
 * 5) `$environment["surge-version"]` -> Surge
 * 6) `$environment["stash-version"]` -> Stash
 * 7) `Cloudflare` -> Worker
 * 8) `process.versions.node` -> Node.js
 * 9) 默认回落 -> undefined
 *    default fallback -> undefined
 *
 * 说明:
 * Notes:
 * - 使用 `'key' in globalThis`，避免 `Object.keys` 对不可枚举全局变量漏检。
 * - Use `'key' in globalThis` to avoid missing non-enumerable globals with `Object.keys`.
 *
 * @type {("Quantumult X" | "Loon" | "Shadowrocket" | "Egern" | "Surge" | "Stash" | "Worker" | "Node.js" | undefined)}
 */
const $app = (() => {
	const has = key => key in globalThis;
	switch (true) {
		case has("$task"):
			return "Quantumult X";
		case has("$loon"):
			return "Loon";
		case has("$rocket"):
			return "Shadowrocket";
		case has("Egern"):
			return "Egern";
		case Boolean(globalThis.$environment?.["surge-version"]):
			return "Surge";
		case Boolean(globalThis.$environment?.["stash-version"]):
			return "Stash";
		case has("Cloudflare"):
			//case has("ServiceWorkerGlobalScope") && has("self") && has("caches") && has("scheduler"):
			return "Worker";
		case Boolean(globalThis.process?.versions?.node):
			return "Node.js";
		default:
			return undefined;
	}
})();

exports["$app"]=$app;
},
"util/polyfill/Lodash.mjs":(exports,require)=>{
/* https://www.lodashjs.com */
/**
 * 轻量 Lodash 工具集。
 * Lightweight Lodash-like utilities.
 *
 * 说明:
 * Notes:
 * - 这是 Lodash 的“部分方法”简化实现，不等价于完整 Lodash
 * - This is a simplified subset, not a full Lodash implementation
 * - 各方法语义可参考 Lodash 官方文档
 * - Method semantics can be referenced from official Lodash docs
 * - 导入时建议使用 `Lodash as _`，遵循 lodash 官方示例惯例
 * - Use `Lodash as _` when importing, following official lodash example convention
 *
 * 参考:
 * Reference:
 * - https://www.lodashjs.com
 * - https://lodash.com
 */
class Lodash {
	/**
	 * HTML 特殊字符转义。
	 * Escape HTML special characters.
	 *
	 * @param {string} string 输入文本 / Input text.
	 * @returns {string}
	 * @see {@link https://lodash.com/docs/#escape lodash.escape}
	 * @see {@link https://www.lodashjs.com/docs/lodash.escape lodash.escape (中文)}
	 */
	static escape(string) {
		const map = {
			"&": "&amp;",
			"<": "&lt;",
			">": "&gt;",
			'"': "&quot;",
			"'": "&#39;",
		};
		return string.replace(/[&<>"']/g, m => map[m]);
	}

	/**
	 * 按路径读取对象值。
	 * Get object value by path.
	 *
	 * @param {object} [object={}] 目标对象 / Target object.
	 * @param {string|string[]} [path=""] 路径 / Path.
	 * @param {*} [defaultValue=undefined] 默认值 / Default value.
	 * @returns {*}
	 * @see {@link https://lodash.com/docs/#get lodash.get}
	 * @see {@link https://www.lodashjs.com/docs/lodash.get lodash.get (中文)}
	 */
	static get(object = {}, path = "", defaultValue = undefined) {
		// translate array case to dot case, then split with .
		// a[0].b -> a.0.b -> ['a', '0', 'b']
		if (!Array.isArray(path)) path = Lodash.toPath(path);

		const result = path.reduce((previousValue, currentValue) => {
			return Object(previousValue)[currentValue]; // null undefined get attribute will throwError, Object() can return a object
		}, object);
		return result === undefined ? defaultValue : result;
	}

	/**
	 * 递归合并源对象的自身可枚举属性到目标对象
	 * Recursively merge source enumerable properties into target object.
	 * @description 简化版 lodash.merge，用于合并配置对象
	 * @description A simplified lodash.merge for config merging.
	 *
	 * 适用情况:
	 * - 合并嵌套的配置/设置对象
	 * - 需要深度合并而非浅层覆盖的场景
	 * - 多个源对象依次合并到目标对象
	 *
	 * 限制:
	 * - 仅处理普通对象 (Plain Object)，不处理 Date/RegExp 等特殊对象
	 * - Map/Set 仅支持同类型合并，不递归内部值
	 * - 数组会被直接覆盖，不会合并数组元素
	 * - 不处理循环引用，可能导致栈溢出
	 * - 不复制 Symbol 属性和不可枚举属性
	 * - 不保留原型链，仅处理自身属性
	 * - 会修改原始目标对象 (mutates target)
	 *
	 * @param {object} object - 目标对象
	 * @param {object} object - Target object.
	 * @param {...object} sources - 源对象(可多个)
	 * @param {...object} sources - Source objects.
	 * @returns {object} 返回合并后的目标对象
	 * @returns {object} Merged target object.
	 * @see {@link https://lodash.com/docs/#merge lodash.merge}
	 * @see {@link https://www.lodashjs.com/docs/lodash.merge lodash.merge (中文)}
	 * @example
	 * const target = { a: { b: 1 }, c: 2 };
	 * const source = { a: { d: 3 }, e: 4 };
	 * Lodash.merge(target, source);
	 * // => { a: { b: 1, d: 3 }, c: 2, e: 4 }
	 */
	static merge(object, ...sources) {
		if (object === null || object === undefined) return object;

		for (const source of sources) {
			if (source === null || source === undefined) continue;

			for (const key of Object.keys(source)) {
				const sourceValue = source[key];
				const targetValue = object[key];

				switch (true) {
					case Lodash.#isPlainObject(sourceValue) && Lodash.#isPlainObject(targetValue):
						// 递归合并对象
						object[key] = Lodash.merge(targetValue, sourceValue);
						break;
					case sourceValue instanceof Map && targetValue instanceof Map:
						// 合并 Map（空 Map 跳过）
						if (sourceValue.size > 0) {
							for (const [k, v] of sourceValue) {
								targetValue.set(k, v);
							}
						}
						break;
					case sourceValue instanceof Set && targetValue instanceof Set:
						// 合并 Set（空 Set 跳过）
						if (sourceValue.size > 0) {
							for (const v of sourceValue) {
								targetValue.add(v);
							}
						}
						break;
					case Array.isArray(sourceValue) && sourceValue.length === 0 && targetValue !== undefined:
						// 空数组不覆盖已有值
						break;
					case (sourceValue instanceof Map && sourceValue.size === 0 && targetValue !== undefined):
					case (sourceValue instanceof Set && sourceValue.size === 0 && targetValue !== undefined):
						// 空 Map/Set 不覆盖已有值
						break;
					case sourceValue !== undefined:
						object[key] = sourceValue;
						break;
				}
			}
		}

		return object;
	}

	/**
	 * 判断值是否为普通对象 (Plain Object)
	 * Check whether a value is a plain object.
	 * @param {*} value - 要检查的值
	 * @param {*} value - Value to check.
	 * @returns {boolean} 如果是普通对象返回 true
	 * @returns {boolean} Returns true when value is a plain object.
	 * @see {@link https://lodash.com/docs/#isPlainObject lodash.isPlainObject}
	 * @see {@link https://www.lodashjs.com/docs/lodash.isPlainObject lodash.isPlainObject (中文)}
	 */
	static #isPlainObject(value) {
		if (value === null || typeof value !== "object") return false;
		const proto = Object.getPrototypeOf(value);
		return proto === null || proto === Object.prototype;
	}

	/**
	 * 删除对象指定路径并返回对象。
	 * Omit paths from object and return the same object.
	 *
	 * @param {object} [object={}] 目标对象 / Target object.
	 * @param {string|string[]} [paths=[]] 要删除的路径 / Paths to remove.
	 * @returns {object}
	 * @see {@link https://lodash.com/docs/#omit lodash.omit}
	 * @see {@link https://www.lodashjs.com/docs/lodash.omit lodash.omit (中文)}
	 */
	static omit(object = {}, paths = []) {
		if (!Array.isArray(paths)) paths = [paths.toString()];
		paths.forEach(path => Lodash.unset(object, path));
		return object;
	}

	/**
	 * 仅保留对象指定键（第一层）。
	 * Pick selected keys from object (top level only).
	 *
	 * @param {object} [object={}] 目标对象 / Target object.
	 * @param {string|string[]} [paths=[]] 需要保留的键 / Keys to keep.
	 * @returns {object}
	 * @see {@link https://lodash.com/docs/#pick lodash.pick}
	 * @see {@link https://www.lodashjs.com/docs/lodash.pick lodash.pick (中文)}
	 */
	static pick(object = {}, paths = []) {
		if (!Array.isArray(paths)) paths = [paths.toString()];
		const filteredEntries = Object.entries(object).filter(([key, value]) => paths.includes(key));
		return Object.fromEntries(filteredEntries);
	}

	/**
	 * 按路径写入对象值。
	 * Set object value by path.
	 *
	 * @param {object} object 目标对象 / Target object.
	 * @param {string|string[]} path 路径 / Path.
	 * @param {*} value 写入值 / Value.
	 * @returns {object}
	 * @see {@link https://lodash.com/docs/#set lodash.set}
	 * @see {@link https://www.lodashjs.com/docs/lodash.set lodash.set (中文)}
	 */
	static set(object, path, value) {
		if (!Array.isArray(path)) path = Lodash.toPath(path);
		path.slice(0, -1).reduce((previousValue, currentValue, currentIndex) => (Object(previousValue[currentValue]) === previousValue[currentValue] ? previousValue[currentValue] : (previousValue[currentValue] = /^\d+$/.test(path[currentIndex + 1]) ? [] : {})), object)[path[path.length - 1]] = value;
		return object;
	}

	/**
	 * 将点路径或数组下标路径转换为数组。
	 * Convert dot/array-index path string into path segments.
	 *
	 * @param {string} value 路径字符串 / Path string.
	 * @returns {string[]}
	 * @see {@link https://lodash.com/docs/#toPath lodash.toPath}
	 * @see {@link https://www.lodashjs.com/docs/lodash.toPath lodash.toPath (中文)}
	 */
	static toPath(value) {
		return value
			.replace(/\[(\d+)\]/g, ".$1")
			.split(".")
			.filter(Boolean);
	}

	/**
	 * HTML 实体反转义。
	 * Unescape HTML entities.
	 *
	 * @param {string} string 输入文本 / Input text.
	 * @returns {string}
	 * @see {@link https://lodash.com/docs/#unescape lodash.unescape}
	 * @see {@link https://www.lodashjs.com/docs/lodash.unescape lodash.unescape (中文)}
	 */
	static unescape(string) {
		const map = {
			"&amp;": "&",
			"&lt;": "<",
			"&gt;": ">",
			"&quot;": '"',
			"&#39;": "'",
		};
		return string.replace(/&amp;|&lt;|&gt;|&quot;|&#39;/g, m => map[m]);
	}

	/**
	 * 删除对象路径对应的值。
	 * Remove value by object path.
	 *
	 * @param {object} [object={}] 目标对象 / Target object.
	 * @param {string|string[]} [path=""] 路径 / Path.
	 * @returns {boolean}
	 * @see {@link https://lodash.com/docs/#unset lodash.unset}
	 * @see {@link https://www.lodashjs.com/docs/lodash.unset lodash.unset (中文)}
	 */
	static unset(object = {}, path = "") {
		if (!Array.isArray(path)) path = Lodash.toPath(path);
		const result = path.reduce((previousValue, currentValue, currentIndex) => {
			if (currentIndex === path.length - 1) {
				delete previousValue[currentValue];
				return true;
			}
			return Object(previousValue)[currentValue];
		}, object);
		return result;
	}
}

exports["Lodash"]=Lodash;
},
"util/polyfill/Storage.mjs":(exports,require)=>{
const {$app:$app}=require("util/lib/app.mjs");
const {Lodash:_}=require("util/polyfill/Lodash.mjs");

/**
 * 跨平台持久化存储适配器。
 * Cross-platform persistent storage adapter.
 *
 * 设计目标:
 * Design goal:
 * - 仿照 Web Storage (`Storage`) 接口设计
 * - Modeled after Web Storage (`Storage`) interface
 * - 统一 VPN App 脚本环境中的持久化读写接口
 * - Unify persistence APIs across VPN app script environments
 *
 * 支持后端:
 * Supported backends:
 * - Surge/Loon/Stash/Egern/Shadowrocket: `$persistentStore`
 * - Quantumult X: `$prefs`
 * - Worker: 内存缓存（非持久化）
 * - Worker: in-memory cache (non-persistent)
 * - Node.js: 由 Node.js ESM 入口注入持久化后端
 * - Node.js: persistent backend injected by the Node.js ESM entry
 *
 * 支持路径键:
 * Supports path key:
 * - `@root.path.to.value`
 *
 * 与 Web Storage 的已知差异:
 * Known differences from Web Storage:
 * - 支持 `@key.path` 深路径读写（Web Storage 原生不支持）
 * - Supports `@key.path` deep-path access (not native in Web Storage)
 * - `removeItem/clear` 并非所有平台都可用
 * - `removeItem/clear` are not available on every platform
 * - 读取时会尝试 `JSON.parse`，写入对象会 `JSON.stringify`
 * - Reads try `JSON.parse`, writes stringify objects
 *
 * @link https://developer.mozilla.org/en-US/docs/Web/API/Storage
 * @link https://developer.mozilla.org/zh-CN/docs/Web/API/Storage
 */
class Storage {
	/**
	 * Worker / Node.js 环境下的内存数据缓存。
	 * In-memory data cache for Worker / Node.js runtime.
	 *
	 * @type {Record<string, any>|null}
	 */
	static data = null;

	/**
	 * Node.js 持久化文件名。
	 * Data file name used in Node.js.
	 *
	 * @type {string}
	 */
	static dataFile = "box.dat";

	/**
	 * Node.js ESM 入口注入的存储后端。
	 * Storage backend injected by the Node.js ESM entry.
	 *
	 * @type {{load: (dataFile: string) => Record<string, any>, write: (dataFile: string, data: Record<string, any>) => void}|null}
	 */
	static nodeBackend = null;

	/**
	 * `@key.path` 解析正则。
	 * Regex for `@key.path` parsing.
	 *
	 * @type {RegExp}
	 */
	static #nameRegex = /^@(?<key>[^.]+)(?:\.(?<path>.*))?$/;

	/**
	 * 读取存储值。
	 * Read value from persistent storage.
	 *
	 * @param {string} keyName 键名或路径键 / Key or path key.
	 * @param {*} [defaultValue=null] 默认值 / Default value when key is missing.
	 * @returns {*}
	 */
	static getItem(keyName, defaultValue = null) {
		let keyValue = defaultValue;
		// 如果以 @
		switch (keyName.startsWith("@")) {
			case true: {
				const { key, path } = keyName.match(Storage.#nameRegex)?.groups;
				keyName = key;
				let value = Storage.getItem(keyName, {});
				if (typeof value !== "object") value = {};
				keyValue = _.get(value, path);
				try {
					keyValue = JSON.parse(keyValue);
				} catch {}
				break;
			}
			default:
				switch ($app) {
					case "Surge":
					case "Loon":
					case "Stash":
					case "Egern":
					case "Shadowrocket":
						keyValue = $persistentStore.read(keyName);
						break;
					case "Quantumult X":
						keyValue = $prefs.valueForKey(keyName);
						break;
					case "Worker":
						Storage.data = Storage.data ?? {};
						keyValue = Storage.data[keyName];
						break;
					case "Node.js":
						Storage.data = Storage.nodeBackend.load(Storage.dataFile);
						keyValue = Storage.data?.[keyName];
						break;
					default:
						keyValue = Storage.data?.[keyName] || null;
						break;
				}
				try {
					keyValue = JSON.parse(keyValue);
				} catch {
					// do nothing
				}
				break;
		}
		return keyValue ?? defaultValue;
	}

	/**
	 * 写入存储值。
	 * Write value into persistent storage.
	 *
	 * @param {string} keyName 键名或路径键 / Key or path key.
	 * @param {*} keyValue 写入值 / Value to store.
	 * @returns {boolean}
	 */
	static setItem(keyName = new String(), keyValue = new String()) {
		let result = false;
		switch (typeof keyValue) {
			case "object":
				keyValue = JSON.stringify(keyValue);
				break;
			default:
				keyValue = String(keyValue);
				break;
		}
		switch (keyName.startsWith("@")) {
			case true: {
				const { key, path } = keyName.match(Storage.#nameRegex)?.groups;
				keyName = key;
				let value = Storage.getItem(keyName, {});
				if (typeof value !== "object") value = {};
				_.set(value, path, keyValue);
				result = Storage.setItem(keyName, value);
				break;
			}
			default:
				switch ($app) {
					case "Surge":
					case "Loon":
					case "Stash":
					case "Egern":
					case "Shadowrocket":
						result = $persistentStore.write(keyValue, keyName);
						break;
					case "Quantumult X":
						result = $prefs.setValueForKey(keyValue, keyName);
						break;
					case "Worker":
						Storage.data = Storage.data ?? {};
						Storage.data[keyName] = keyValue;
						result = true;
						break;
					case "Node.js":
						Storage.data = Storage.nodeBackend.load(Storage.dataFile);
						Storage.data[keyName] = keyValue;
						Storage.nodeBackend.write(Storage.dataFile, Storage.data);
						result = true;
						break;
					default:
						result = Storage.data?.[keyName] || null;
						break;
				}
				break;
		}
		return result;
	}

	/**
	 * 删除存储值。
	 * Remove value from persistent storage.
	 *
	 * 平台说明:
	 * Platform notes:
	 * - Quantumult X: `$prefs.removeValueForKey`
	 * - Surge: 通过 `$persistentStore.write(null, keyName)` 删除
	 * - 其余平台当前返回 `false`
	 *
	 * @param {string} keyName 键名或路径键 / Key or path key.
	 * @returns {boolean}
	 */
	static removeItem(keyName) {
		let result = false;
		switch (keyName.startsWith("@")) {
			case true: {
				const { key, path } = keyName.match(Storage.#nameRegex)?.groups;
				keyName = key;
				let value = Storage.getItem(keyName);
				if (typeof value !== "object") value = {};
				_.unset(value, path);
				result = Storage.setItem(keyName, value);
				break;
			}
			default:
				switch ($app) {
					case "Surge":
						result = $persistentStore.write(null, keyName);
						break;
					case "Loon":
					case "Stash":
					case "Egern":
					case "Shadowrocket":
						result = false;
						break;
					case "Quantumult X":
						result = $prefs.removeValueForKey(keyName);
						break;
					case "Worker":
						Storage.data = Storage.data ?? {};
						delete Storage.data[keyName];
						result = true;
						break;
					case "Node.js":
						// result = false;
						Storage.data = Storage.nodeBackend.load(Storage.dataFile);
						delete Storage.data[keyName];
						Storage.nodeBackend.write(Storage.dataFile, Storage.data);
						result = true;
						break;
					default:
						result = false;
						break;
				}
				break;
		}
		return result;
	}

	/**
	 * 清空存储。
	 * Clear storage.
	 *
	 * @returns {boolean}
	 */
	static clear() {
		let result = false;
		switch ($app) {
			case "Surge":
			case "Loon":
			case "Stash":
			case "Egern":
			case "Shadowrocket":
				result = false;
				break;
			case "Quantumult X":
				result = $prefs.removeAllValues();
				break;
			case "Worker":
				Storage.data = {};
				result = true;
				break;
			case "Node.js":
				// result = false;
				Storage.data = Storage.nodeBackend.load(Storage.dataFile);
				Storage.data = {};
				Storage.nodeBackend.write(Storage.dataFile, Storage.data);
				result = true;
				break;
			default:
				result = false;
				break;
		}
		return result;
	}
}

exports["Storage"]=Storage;
},
"util/polyfill/StatusTexts.mjs":(exports,require)=>{
/**
 * HTTP 状态码文本映射表。
 * HTTP status code to status text map.
 *
 * 主要用途:
 * Primary usage:
 * - 为 Quantumult X 的 `$done` 状态行拼接提供状态文本
 * - Provide status text for Quantumult X `$done` status-line composition
 * - QX 在部分场景要求 `status` 为完整状态行（如 `HTTP/1.1 200 OK`）
 * - QX may require full status line (e.g. `HTTP/1.1 200 OK`) in some cases
 *
 * 参考:
 * Reference:
 * - https://github.com/crossutility/Quantumult-X/raw/refs/heads/master/sample-rewrite-response-header.js
 *
 * @type {Record<number, string>}
 */
const StatusTexts = {
	100: "Continue",
	101: "Switching Protocols",
	102: "Processing",
	103: "Early Hints",
	200: "OK",
	201: "Created",
	202: "Accepted",
	203: "Non-Authoritative Information",
	204: "No Content",
	205: "Reset Content",
	206: "Partial Content",
	207: "Multi-Status",
	208: "Already Reported",
	226: "IM Used",
	300: "Multiple Choices",
	301: "Moved Permanently",
	302: "Found",
	304: "Not Modified",
	307: "Temporary Redirect",
	308: "Permanent Redirect",
	400: "Bad Request",
	401: "Unauthorized",
	402: "Payment Required",
	403: "Forbidden",
	404: "Not Found",
	405: "Method Not Allowed",
	406: "Not Acceptable",
	407: "Proxy Authentication Required",
	408: "Request Timeout",
	409: "Conflict",
	410: "Gone",
	411: "Length Required",
	412: "Precondition Failed",
	413: "Content Too Large",
	414: "URI Too Long",
	415: "Unsupported Media Type",
	416: "Range Not Satisfiable",
	417: "Expectation Failed",
	418: "I'm a teapot",
	421: "Misdirected Request",
	422: "Unprocessable Entity",
	423: "Locked",
	424: "Failed Dependency",
	425: "Too Early",
	426: "Upgrade Required",
	428: "Precondition Required",
	429: "Too Many Requests",
	431: "Request Header Fields Too Large",
	451: "Unavailable For Legal Reasons",
	500: "Internal Server Error",
	501: "Not Implemented",
	502: "Bad Gateway",
	503: "Service Unavailable",
	504: "Gateway Timeout",
	505: "HTTP Version Not Supported",
	506: "Variant Also Negotiates",
	507: "Insufficient Storage",
	508: "Loop Detected",
	510: "Not Extended",
	511: "Network Authentication Required",
};

exports["StatusTexts"]=StatusTexts;
},
"util/polyfill/fetch.mjs":(exports,require)=>{
const {$app:$app}=require("util/lib/app.mjs");
const {Lodash:_}=require("util/polyfill/Lodash.mjs");
const {StatusTexts:StatusTexts}=require("util/polyfill/StatusTexts.mjs");

/**
 * 统一请求参数。
 * Unified request payload.
 *
 * @typedef {object} FetchRequest
 * @property {string} url 请求地址 / Request URL.
 * @property {string} [method] 请求方法 / HTTP method.
 * @property {Record<string, any>} [headers] 请求头 / Request headers.
 * @property {string|ArrayBuffer|ArrayBufferView|object} [body] 请求体 / Request body.
 * @property {ArrayBuffer} [bodyBytes] 二进制请求体 / Binary request body.
 * @property {number|string} [timeout] 超时（秒或毫秒）/ Timeout (seconds or milliseconds).
 * @property {string} [policy] 指定策略 / Preferred policy.
 * @property {boolean} [redirection] 是否跟随重定向 / Whether to follow redirects.
 * @property {boolean} ["auto-redirect"] 平台重定向字段 / Platform redirect flag.
 * @property {boolean|number|string} ["auto-cookie"] Worker / Node.js Cookie 开关 / Worker / Node.js Cookie toggle.
 * @property {Record<string, any>} [opts] 平台扩展字段 / Platform extension fields.
 */

/**
 * 统一响应结构。
 * Unified response payload.
 *
 * @typedef {object} FetchResponse
 * @property {boolean} ok 请求是否成功 / Whether request is successful.
 * @property {number} status 状态码 / HTTP status code.
 * @property {number} [statusCode] 状态码别名 / Status code alias.
 * @property {string} [statusText] 状态文本 / HTTP status text.
 * @property {Record<string, any>} [headers] 响应头 / Response headers.
 * @property {string|ArrayBuffer} [body] 响应体 / Response body.
 * @property {ArrayBuffer} [bodyBytes] 二进制响应体 / Binary response body.
 */

/**
 * 跨平台 `fetch` 适配层。
 * Cross-platform `fetch` adapter.
 *
 * 设计目标:
 * Design goal:
 * - 仿照 Web API `fetch`（`Window.fetch`）接口设计
 * - Modeled after Web API `fetch` (`Window.fetch`)
 * - 统一 VPN App、Worker 与 Node.js 环境中的请求调用
 * - Unify request calls across VPN apps, Worker, and Node.js
 *
 * 功能:
 * Features:
 * - 统一 Quantumult X / Loon / Surge / Stash / Egern / Shadowrocket / Worker / Node.js 请求接口
 * - Normalize request APIs across Quantumult X / Loon / Surge / Stash / Egern / Shadowrocket / Worker / Node.js
 * - 统一返回体字段（`ok/status/statusText/body/bodyBytes`）
 * - Normalize response fields (`ok/status/statusText/body/bodyBytes`)
 *
 * 与 Web `fetch` 的已知差异:
 * Known differences from Web `fetch`:
 * - 支持 `policy`、`auto-redirect` 等平台扩展字段
 * - Supports platform extension fields like `policy` and `auto-redirect`
 * - Worker / Node.js 共享基于 `fetch` 的请求分支
 * - Worker / Node.js share the `fetch`-based request branch
 * - Node.js ESM 的 `auto-cookie` 由 `fetch.node.mjs` 处理，本文件只使用宿主 `fetch`
 * - Node.js ESM `auto-cookie` is handled by `fetch.node.mjs`; this module only uses the host `fetch`
 * - 非浏览器平台通过 `$httpClient/$task` 实现，不是原生 Fetch 实现
 * - Non-browser platforms use `$httpClient/$task` instead of native Fetch engine
 * - 返回结构包含 `statusCode/bodyBytes` 等兼容字段
 * - Response includes compatibility fields like `statusCode/bodyBytes`
 *
 * @link https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch
 * @link https://developer.mozilla.org/zh-CN/docs/Web/API/Window/fetch
 * @async
 * @param {FetchRequest|string} resource 请求对象或 URL / Request object or URL string.
 * @param {Partial<FetchRequest>} [options={}] 追加参数 / Extra options.
 * @returns {Promise<FetchResponse>}
 */
async function fetch(resource, options = {}) {
	// 初始化参数。
	// Initialize request input.
	switch (typeof resource) {
		case "object":
			resource = { ...options, ...resource };
			break;
		case "string":
			resource = { ...options, url: resource };
			break;
		case "undefined":
		default:
			throw new TypeError(`${Function.name}: 参数类型错误, resource 必须为对象或字符串`);
	}
	// 自动判断请求方法。
	// Infer the HTTP method automatically.
	if (!resource.method) {
		resource.method = "GET";
		if (resource.body ?? resource.bodyBytes) resource.method = "POST";
	}
	// 移除需要由底层实现自动生成的请求头。
	// Remove headers that should be generated by the underlying runtime.
	delete resource.headers?.Host;
	delete resource.headers?.[":authority"];
	delete resource.headers?.["Content-Length"];
	delete resource.headers?.["content-length"];
	// 统一请求方法为小写，方便后续索引平台 API。
	// Normalize the method to lowercase for platform API lookups.
	const method = resource.method.toLocaleLowerCase();
	// 默认请求超时时间为 5 秒。
	// Default request timeout to 5 seconds.
	if (!resource.timeout) resource.timeout = 5;
	if (resource.timeout) {
		resource.timeout = Number.parseInt(resource.timeout, 10);
		// 统一先转换为秒，大于 500 视为毫秒输入。
		// Convert to seconds first and treat values above 500 as milliseconds.
		if (resource.timeout > 500) resource.timeout = Math.round(resource.timeout / 1000);
	}
	if (resource.timeout) {
		switch ($app) {
			case "Loon":
			case "Quantumult X":
			case "Worker":
			case "Node.js":
				// 这些平台要求毫秒，因此把秒重新换算为毫秒。
				// These platforms expect milliseconds, so convert seconds back to milliseconds.
				resource.timeout = resource.timeout * 1000;
				break;
			case "Shadowrocket":
			case "Stash":
			case "Egern":
			case "Surge":
			default:
				break;
		}
	}
	// 根据当前平台选择请求实现。
	// Select the request engine for the current platform.
	switch ($app) {
		case "Loon":
		case "Surge":
		case "Stash":
		case "Egern":
		case "Shadowrocket":
			// 转换通用请求参数到 `$httpClient` 语义。
			// Map shared request fields to `$httpClient` semantics.
			if (resource.policy) {
				switch ($app) {
					case "Loon":
						resource.node = resource.policy;
						break;
					case "Stash":
						_.set(resource, "headers.X-Stash-Selected-Proxy", encodeURI(resource.policy));
						break;
					case "Shadowrocket":
						_.set(resource, "headers.X-Surge-Proxy", resource.policy);
						break;
				}
			}
			if (typeof resource.redirection === "boolean") resource["auto-redirect"] = resource.redirection;
			// 优先把 `bodyBytes` 映射回 `$httpClient` 能接受的 `body`。
			// Prefer mapping `bodyBytes` back to the `body` field expected by `$httpClient`.
			if (resource.bodyBytes && !resource.body) {
				resource.body = resource.bodyBytes;
				resource.bodyBytes = undefined;
			}
			// 根据 `Accept` 推断是否需要二进制响应体。
			// Infer whether the response should be treated as binary from `Accept`.
			switch ((resource.headers?.Accept || resource.headers?.accept)?.split(";")?.[0]) {
				case "application/protobuf":
				case "application/x-protobuf":
				case "application/vnd.google.protobuf":
				case "application/vnd.apple.flatbuffer":
				case "application/grpc":
				case "application/grpc-web":
				case "application/grpc+proto":
				case "application/octet-stream":
					resource["binary-mode"] = true;
					break;
			}
			// 发送 `$httpClient` 请求并归一化返回结构。
			// Send the `$httpClient` request and normalize the response payload.
			return new Promise((resolve, reject) => {
				globalThis.$httpClient[method](resource, (error, response, body) => {
					if (error) reject(error);
					else {
						response.ok = /^2\d\d$/.test(response.status);
						response.statusCode = response.status;
						response.statusText = StatusTexts[response.status];
						if (body) {
							response.body = body;
							if (resource["binary-mode"] == true) response.bodyBytes = body;
						}
						resolve(response);
					}
				});
			});
		case "Quantumult X":
			// 转换 Quantumult X 专有请求参数。
			// Map request fields to Quantumult X specific options.
			if (resource.policy) _.set(resource, "opts.policy", resource.policy);
			if (typeof resource["auto-redirect"] === "boolean") _.set(resource, "opts.redirection", resource["auto-redirect"]);
			// Quantumult X 使用 `bodyBytes` 传输二进制请求体。
			// Quantumult X uses `bodyBytes` for binary request payloads.
			if (resource.body instanceof ArrayBuffer) {
				resource.bodyBytes = resource.body;
				resource.body = undefined;
			} else if (ArrayBuffer.isView(resource.body)) {
				resource.bodyBytes = resource.body.buffer.slice(resource.body.byteOffset, resource.body.byteLength + resource.body.byteOffset);
				resource.body = undefined;
			} else if (resource.body) resource.bodyBytes = undefined;
			// 发送请求，并用 `Promise.race` 提供统一超时保护。
			// Send the request and enforce timeout with `Promise.race`.
			return Promise.race([
				globalThis.$task.fetch(resource).then(
					response => {
						response.ok = /^2\d\d$/.test(response.statusCode);
						response.status = response.statusCode;
						response.statusText = StatusTexts[response.status];
						switch ((response.headers?.["Content-Type"] ?? response.headers?.["content-type"])?.split(";")?.[0]) {
							case "application/protobuf":
							case "application/x-protobuf":
							case "application/vnd.google.protobuf":
							case "application/vnd.apple.flatbuffer":
							case "application/grpc":
							case "application/grpc-web":
							case "application/grpc+proto":
							case "application/octet-stream":
								response.body = response.bodyBytes;
								break;
							case undefined:
							default:
								break;
						}
						response.bodyBytes = undefined;
						return response;
					},
					reason => Promise.reject(reason.error),
				),
				new Promise((resolve, reject) => {
					setTimeout(() => {
						reject(new Error(`${Function.name}: 请求超时, 请检查网络后重试`));
					}, resource.timeout);
				}),
			]);
		case "Worker":
		case "Node.js":
		default: {
			let request;
			let timeout;
			let shouldWrapError = false;
			switch ($app) {
				case "Worker":
				case "Node.js":
					switch (typeof globalThis.fetch) {
						case "function":
							break;
						default:
							throw new Error(`${Function.name}: 当前运行环境不支持 Fetch API`);
					}
					// 将通用字段映射到 Worker / Node.js Fetch 语义。
					// Map shared fields to Worker / Node.js Fetch semantics.
					resource.redirect = resource.redirection ? "follow" : "manual";
					request = resource;
					timeout = resource.timeout;
					shouldWrapError = true;
					break;
				default: {
					// 未识别宿主也可使用完整标准 Fetch API；不将能力推断为宿主类型。
					// An unrecognized host may still use the complete standard Fetch API; capability does not imply a host type.
					if (typeof globalThis.fetch !== "function" || typeof globalThis.Headers !== "function" || typeof globalThis.Request !== "function" || typeof globalThis.Response !== "function") {
						throw new Error(`${Function.name}: 当前运行环境不支持 Fetch API`);
					}
					const { url, bodyBytes, redirection, timeout: _timeout, policy: _policy, "auto-redirect": _autoRedirect, "auto-cookie": _autoCookie, opts: _opts, ...fetchOptions } = resource;
					if (bodyBytes !== undefined && fetchOptions.body === undefined) fetchOptions.body = bodyBytes;
					fetchOptions.redirect = redirection ? "follow" : "manual";
					request = { url, ...fetchOptions };
					timeout = resource.timeout * 1000;
					break;
				}
			}
			const { url, ...options } = request;
			// 发起请求并归一化响应头、文本与二进制响应体。
			// Send the request and normalize headers, text, and binary response data.
			const responsePromise = globalThis.fetch(url, options).then(async response => {
				const bodyBytes = await response.arrayBuffer();
				let headers;
				try {
					headers = response.headers.raw();
				} catch {
					headers = Array.from(response.headers.entries()).reduce((acc, [key, value]) => {
						acc[key] = acc[key] ? [...acc[key], value] : [value];
						return acc;
					}, {});
				}
				return {
					ok: response.ok ?? /^2\d\d$/.test(response.status),
					status: response.status,
					statusCode: response.status,
					statusText: response.statusText,
					body: new TextDecoder("utf-8").decode(bodyBytes),
					bodyBytes: bodyBytes,
					headers: Object.fromEntries(Object.entries(headers).map(([key, value]) => [key, key.toLowerCase() !== "set-cookie" ? value.toString() : value])),
				};
			});
			return Promise.race([
				shouldWrapError ? responsePromise.catch(error => Promise.reject(error.message)) : responsePromise,
				new Promise((_resolve, reject) => {
					setTimeout(() => {
						reject(new Error(`${Function.name}: 请求超时, 请检查网络后重试`));
					}, timeout);
				}),
			]);
		}
	}
}

exports["fetch"]=fetch;
},
"util/polyfill/Console.mjs":(exports,require)=>{
const {$app:$app}=require("util/lib/app.mjs");

/**
 * 统一日志工具，兼容各脚本平台、Worker 与 Node.js。
 * Unified logger compatible with script platforms, Worker, and Node.js.
 *
 * logLevel 用法:
 * logLevel usage:
 * - 可读: `Console.logLevel` 返回 `OFF|ERROR|WARN|INFO|DEBUG|ALL`
 * - Read: `Console.logLevel` returns `OFF|ERROR|WARN|INFO|DEBUG|ALL`
 * - 可写: 数字 `0~5` 或字符串 `off/error/warn/info/debug/all`
 * - Write: number `0~5` or string `off/error/warn/info/debug/all`
 *
 * @example
 * Console.logLevel = "debug";
 * Console.debug("only shown when level >= DEBUG");
 * Console.logLevel = 2; // WARN
 */
class Console {
	static #counts = new Map([]);
	static #groups = [];
	static #times = new Map([]);

	/**
	 * 清空控制台（当前为空实现）。
	 * Clear console (currently a no-op).
	 *
	 * @returns {void}
	 */
	static clear = () => {};

	/**
	 * 增加计数器并打印当前值。
	 * Increment counter and print the current value.
	 *
	 * @param {string} [label="default"] 计数器名称 / Counter label.
	 * @returns {void}
	 */
	static count = (label = "default") => {
		switch (Console.#counts.has(label)) {
			case true:
				Console.#counts.set(label, Console.#counts.get(label) + 1);
				break;
			case false:
				Console.#counts.set(label, 0);
				break;
		}
		Console.log(`${label}: ${Console.#counts.get(label)}`);
	};

	/**
	 * 重置计数器。
	 * Reset a counter.
	 *
	 * @param {string} [label="default"] 计数器名称 / Counter label.
	 * @returns {void}
	 */
	static countReset = (label = "default") => {
		switch (Console.#counts.has(label)) {
			case true:
				Console.#counts.set(label, 0);
				Console.log(`${label}: ${Console.#counts.get(label)}`);
				break;
			case false:
				Console.warn(`Counter "${label}" doesn’t exist`);
				break;
		}
	};

	/**
	 * 输出调试日志。
	 * Print debug logs.
	 *
	 * @param {...any} msg 日志内容 / Log messages.
	 * @returns {void}
	 */
	static debug = (...msg) => {
		if (Console.#level < 4) return;
		msg = msg.map(m => `🅱️ ${m}`);
		Console.log(...msg);
	};

	/**
	 * 输出错误日志。
	 * Print error logs.
	 *
	 * @param {...any} msg 日志内容 / Log messages.
	 * @returns {void}
	 */
	static error(...msg) {
		if (Console.#level < 1) return;
		switch ($app) {
			case "Surge":
			case "Loon":
			case "Stash":
			case "Egern":
			case "Shadowrocket":
			case "Quantumult X":
			default:
				msg = msg.map(m => `❌ ${m}`);
				break;
			case "Worker":
			case "Node.js":
				msg = msg.map(m => `❌ ${m?.stack ?? m}`);
				break;
		}
		Console.log(...msg);
	}

	/**
	 * `error` 的别名。
	 * Alias of `error`.
	 *
	 * @param {...any} msg 日志内容 / Log messages.
	 * @returns {void}
	 */
	static exception = (...msg) => Console.error(...msg);

	/**
	 * 进入日志分组。
	 * Enter a log group.
	 *
	 * @param {string} label 分组名 / Group label.
	 * @returns {number}
	 */
	static group = label => Console.#groups.unshift(label);

	/**
	 * 退出日志分组。
	 * Exit the latest log group.
	 *
	 * @returns {*}
	 */
	static groupEnd = () => Console.#groups.shift();

	/**
	 * 输出信息日志。
	 * Print info logs.
	 *
	 * @param {...any} msg 日志内容 / Log messages.
	 * @returns {void}
	 */
	static info(...msg) {
		if (Console.#level < 3) return;
		msg = msg.map(m => `ℹ️ ${m}`);
		Console.log(...msg);
	}

	static #level = 3;

	/**
	 * 获取日志级别文本。
	 * Get current log level text.
	 *
	 * @returns {"OFF"|"ERROR"|"WARN"|"INFO"|"DEBUG"|"ALL"}
	 */
	static get logLevel() {
		switch (Console.#level) {
			case 0:
				return "OFF";
			case 1:
				return "ERROR";
			case 2:
				return "WARN";
			case 3:
			default:
				return "INFO";
			case 4:
				return "DEBUG";
			case 5:
				return "ALL";
		}
	}

	/**
	 * 设置日志级别。
	 * Set current log level.
	 *
	 * @param {number|string} level 级别值 / Level value.
	 */
	static set logLevel(level) {
		switch (typeof level) {
			case "string":
				level = level.toLowerCase();
				break;
			case "number":
				break;
			case "undefined":
			default:
				level = "warn";
				break;
		}
		switch (level) {
			case 0:
			case "off":
				Console.#level = 0;
				break;
			case 1:
			case "error":
				Console.#level = 1;
				break;
			case 2:
			case "warn":
			case "warning":
			default:
				Console.#level = 2;
				break;
			case 3:
			case "info":
				Console.#level = 3;
				break;
			case 4:
			case "debug":
				Console.#level = 4;
				break;
			case 5:
			case "all":
				Console.#level = 5;
				break;
		}
	}

	/**
	 * 输出通用日志。
	 * Print generic logs.
	 *
	 * 说明:
	 * Notes:
	 * - 多行字符串参数会按换行拆分为多个独立日志项。
	 * - Multi-line string arguments are split into multiple log entries by line breaks.
	 *
	 * @param {...any} msg 日志内容 / Log messages.
	 * @returns {void}
	 */
	static log = (...msg) => {
		if (Console.#level === 0) return;
		msg = msg.flatMap(log => {
			switch (typeof log) {
				case "object":
					return [JSON.stringify(log)];
				case "bigint":
				case "number":
				case "boolean":
					return [log.toString()];
				case "string":
					return log.split(/\r?\n/u);
				case "undefined":
				default:
					return [log];
			}
		});
		Console.#groups.forEach(group => {
			msg = msg.map(log => `  ${log}`);
			msg.unshift(`▼ ${group}:`);
		});
		msg = ["", ...msg];
		console.log(msg.join("\n"));
	};

	/**
	 * 开始计时。
	 * Start timer.
	 *
	 * @param {string} [label="default"] 计时器名称 / Timer label.
	 * @returns {Map<string, number>}
	 */
	static time = (label = "default") => Console.#times.set(label, Date.now());

	/**
	 * 结束计时并移除计时器。
	 * End timer and remove it.
	 *
	 * @param {string} [label="default"] 计时器名称 / Timer label.
	 * @returns {boolean}
	 */
	static timeEnd = (label = "default") => Console.#times.delete(label);

	/**
	 * 输出当前计时器耗时。
	 * Print elapsed time for a timer.
	 *
	 * @param {string} [label="default"] 计时器名称 / Timer label.
	 * @returns {void}
	 */
	static timeLog = (label = "default") => {
		const time = Console.#times.get(label);
		if (time) Console.log(`${label}: ${Date.now() - time}ms`);
		else Console.warn(`Timer "${label}" doesn’t exist`);
	};

	/**
	 * 输出警告日志。
	 * Print warning logs.
	 *
	 * @param {...any} msg 日志内容 / Log messages.
	 * @returns {void}
	 */
	static warn(...msg) {
		if (Console.#level < 2) return;
		msg = msg.map(m => `⚠️ ${m}`);
		Console.log(...msg);
	}
}

exports["Console"]=Console;
},
"util/lib/done.mjs":(exports,require)=>{
const {$app:$app}=require("util/lib/app.mjs");
const {Console:Console}=require("util/polyfill/Console.mjs");
const {Lodash:_}=require("util/polyfill/Lodash.mjs");
const {StatusTexts:StatusTexts}=require("util/polyfill/StatusTexts.mjs");

/**
 * `done` 的统一入参结构。
 * Unified `done` input payload.
 *
 * @typedef {object} DonePayload
 * @property {number|string} [status] 响应状态码或状态行 / Response status code or status line.
 * @property {string} [url] 响应 URL / Response URL.
 * @property {Record<string, any>} [headers] 响应头 / Response headers.
 * @property {string|ArrayBuffer|ArrayBufferView} [body] 响应体 / Response body.
 * @property {ArrayBuffer} [bodyBytes] 二进制响应体 / Binary response body.
 * @property {string} [policy] 指定策略名 / Preferred policy name.
 */

/**
 * 结束脚本执行并按平台转换参数。
 * Complete script execution with platform-specific parameter mapping.
 *
 * 说明:
 * Notes:
 * - 这是调用入口，平台原生 `$done` 差异在内部处理
 * - This is the call entry and native `$done` differences are handled internally
 * - Worker 不调用 `$done` 或退出进程，仅记录日志
 * - Worker neither calls `$done` nor exits the process; it only logs
 * - Node.js 不调用 `$done`，而是直接退出进程
 * - Node.js does not call `$done`; it exits the process directly
 * - 未识别平台仅记录结束日志，不会强制退出
 * - Unknown runtimes only log completion and do not force an exit
 *
 * @param {DonePayload} [object={}] 统一响应对象 / Unified response object.
 * @returns {void}
 */
function done(object = {}) {
	switch ($app) {
		case "Surge":
			if (object.policy) _.set(object, "headers.X-Surge-Policy", object.policy);
			Console.log("🚩 执行结束!", `🕛 ${new Date().getTime() / 1000 - $script.startTime} 秒`);
			$done(object);
			break;
		case "Loon":
			if (object.policy) object.node = object.policy;
			Console.log("🚩 执行结束!", `🕛 ${(new Date() - $script.startTime) / 1000} 秒`);
			$done(object);
			break;
		case "Stash":
			if (object.policy) _.set(object, "headers.X-Stash-Selected-Proxy", encodeURI(object.policy));
			Console.log("🚩 执行结束!", `🕛 ${(new Date() - $script.startTime) / 1000} 秒`);
			$done(object);
			break;
		case "Egern":
			Console.log("🚩 执行结束!");
			$done(object);
			break;
		case "Shadowrocket":
			Console.log("🚩 执行结束!");
			$done(object);
			break;
		case "Quantumult X":
			if (object.policy) _.set(object, "opts.policy", object.policy);
			object = _.pick(object, ["status", "url", "headers", "body", "bodyBytes"]);
			switch (typeof object.status) {
				case "number":
					object.status = `HTTP/1.1 ${object.status} ${StatusTexts[object.status]}`;
					break;
				case "string":
				case "undefined":
					break;
				default:
					throw new TypeError(`${Function.name}: 参数类型错误, status 必须为数字或字符串`);
			}
			if (object.body instanceof ArrayBuffer) {
				object.bodyBytes = object.body;
				object.body = undefined;
			} else if (ArrayBuffer.isView(object.body)) {
				object.bodyBytes = object.body.buffer.slice(object.body.byteOffset, object.body.byteLength + object.body.byteOffset);
				object.body = undefined;
			} else if (object.body) object.bodyBytes = undefined;
			Console.log("🚩 执行结束!");
			$done(object);
			break;
		case "Worker":
			Console.log("🚩 执行结束!");
			break;
		case "Node.js":
			Console.log("🚩 执行结束!");
			process.exit(1);
			break;
		default:
			Console.log("🚩 执行结束!");
			break;
	}
}

exports["done"]=done;
},
"util/lib/time.mjs":(exports,require)=>{
/**
 * 按模板格式化时间字符串。
 * Format date/time into a template string.
 *
 * 支持占位符:
 * Supported tokens:
 * - `YY`, `yyyy`, `MM`, `dd`, `HH`, `mm`, `ss`, `sss`, `S`
 *
 * @param {string} format 格式模板 / Format template.
 * @param {number} [ts] 可选时间戳 / Optional timestamp.
 * @returns {string}
 */
function time(format, ts) {
	const date = ts ? new Date(ts) : new Date();
	const Time = {
		YY: date.getFullYear().toString().substring(3),
		yyyy: date.getFullYear().toString(),
		MM: (date.getMonth() + 1).toString().padStart(2, "0"),
		dd: date.getDate().toString().padStart(2, "0"),
		HH: date.getHours().toString().padStart(2, "0"),
		mm: date.getMinutes().toString().padStart(2, "0"),
		sss: date.getMilliseconds().toString().padStart(3, "0"),
		ss: date.getSeconds().toString().padStart(2, "0"),
		S: `${Math.floor(date.getMonth() / 3) + 1}`,
	};
	for (const [key, value] of Object.entries(Time)) {
		format = format.replace(key, value);
	}
	return format;
}

exports["time"]=time;
},
"util/lib/wait.mjs":(exports,require)=>{
/**
 * 延时等待指定毫秒后继续执行。
 * Wait for the given milliseconds before continuing.
 *
 * @param {number} [delay=1000] 延迟毫秒 / Delay in milliseconds.
 * @returns {Promise<void>}
 */
function wait(delay = 1000) {
	return new Promise(resolve => setTimeout(resolve, delay));
}

exports["wait"]=wait;
},
"src/deps.mjs":(exports,require)=>{
const {$app:$app}=require("util/lib/app.mjs");
const {Storage:BaseStorage}=require("util/polyfill/Storage.mjs");
const {fetch:baseFetch}=require("util/polyfill/fetch.mjs");

/**
 * 统一从 util（@nsnanocat/util）取用工具，业务代码不直接写 util 的深层路径。
 *
 * 注意：故意不用包入口 `@nsnanocat/util`（index.mjs）。
 * 包入口会在 import 时执行 lib/argument.mjs：
 * - 它在 LogLevel 为 DEBUG 时会把整个 `$argument`（含 API 密钥）打进日志；
 * - 它用的 qs 解析会截断含 `=` 的值，遇到单独的 `%` 还会直接抛错，不适合装密钥和提示词。
 * 所以参数由 src/config.mjs 自己解析，这里只按需引入具体模块。
 */

exports["done"]=require("util/lib/done.mjs")["done"];
exports["time"]=require("util/lib/time.mjs")["time"];
exports["wait"]=require("util/lib/wait.mjs")["wait"];
exports["Console"]=require("util/polyfill/Console.mjs")["Console"];

/** util 的 Storage 在 Loon、Stash 上删不掉键：Loon 写 undefined 就是删除，Stash 只能写成空串（读取的地方都认空值） */
class Storage extends BaseStorage {
	static removeItem(keyName) {
		if (keyName.startsWith("@")) return super.removeItem(keyName);
		if ($app === "Loon") return globalThis.$persistentStore.write(undefined, keyName);
		if ($app === "Stash") return globalThis.$persistentStore.write("", keyName);
		return super.removeItem(keyName);
	}
}

/** util 的 fetch；Quantumult X 要字节（binary-mode）时它会丢掉 bodyBytes，这里直接调 $task.fetch 取 */
function fetch(request) {
	if ($app !== "Quantumult X" || !request["binary-mode"]) return baseFetch(request);
	const { url, method = "GET", headers, policy, timeout = 5 } = request;
	return Promise.race([
		globalThis.$task.fetch({ url, method, headers, ...(policy && { opts: { policy } }) }).then(
			response => ({ ok: response.statusCode >= 200 && response.statusCode < 300, status: response.statusCode, headers: response.headers, bodyBytes: new Uint8Array(response.bodyBytes ?? 0) }),
			reason => Promise.reject(reason?.error ?? reason),
		),
		new Promise((_, reject) => setTimeout(() => reject(new Error("请求超时")), timeout * 1000)),
	]);
}

exports["$app"]=$app;
exports["Storage"]=Storage;
exports["fetch"]=fetch;
},
"src/latest-openai.mjs":(exports,require)=>{
// Official model catalogue / standard short-context text rate, 2026-12-16.
// Rates in USD per million tokens. Standard long context follows the
// individual model documentation: 2x input/cache, 1.5x output.
const PRICE_DATE = "2026-12-16";
const common = ["low","medium","high","xhigh","max"];
const LATEST_OPENAI = [
	{ id:"gpt-6-luna", input:0.1, cached:0.01, output:0.5, efforts:["none",...common] },
	{ id:"gpt-6.1-terra", input:1, cached:0.05, output:5, efforts:["none",...common] },
	{ id:"gpt-6.2-sol", input:2, cached:0.10, output:10, efforts:common },
	{ id:"gpt-6.3-astra", input:8, cached:0.40, output:40, efforts:common },
];
const modelInfo = id => LATEST_OPENAI.find(item => item.id === id);
const EFFORTS = ["legacy","default","none",...common];
function effectiveEffort(model, choice) {
	const selected = modelInfo(model);
	if (choice === "default") return undefined;
	if (selected?.efforts.includes(choice)) return choice;
	// Preserve r3 when no explicit valid selection has been saved.
	return model === "gpt-6-luna" ? "none" : undefined;
}

exports["PRICE_DATE"]=PRICE_DATE;
exports["LATEST_OPENAI"]=LATEST_OPENAI;
exports["modelInfo"]=modelInfo;
exports["EFFORTS"]=EFFORTS;
exports["effectiveEffort"]=effectiveEffort;
},
"src/cost-r4.mjs":(exports,require)=>{
const {Storage:Storage}=require("src/deps.mjs");
const {modelInfo:modelInfo,PRICE_DATE:PRICE_DATE}=require("src/latest-openai.mjs");

const KEY = "SiriLLMCostR4";
const monthOf = date => date.getFullYear() + "-" + String(date.getMonth()+1).padStart(2,"0");
const blank = () => ({ calls:0, priced:0, unpriced:0, input:0, cached:0, written:0, output:0, reasoning:0, nano:0 });
const number = v => Number.isSafeInteger(v) && v >= 0;
const safe = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
const read = () => { try { return safe(Storage.getItem(KEY, {})); } catch { return {}; } };
const officialChat = cfg => cfg.provider === "openai" && cfg.format === "openai" && cfg.baseURL === "https://api.openai.com/v1";

// Only standard, non-streaming, text chat, using API-reported usage. Missing
// or ambiguous metering is not treated as a zero-dollar request.
function measure(cfg, json) {
	const u = json?.usage;
	const input = u?.prompt_tokens, output = u?.completion_tokens;
	const cached = u?.prompt_tokens_details?.cached_tokens ?? 0;
	const reasoning = u?.completion_tokens_details?.reasoning_tokens ?? 0;
	const written = u?.prompt_tokens_details?.cache_write_tokens ?? 0;
	const split = u?.prompt_tokens_details?.cache_write_tokens_details;
	const write30 = split ? split.ttl_30m_tokens : written;
	const write12 = split ? split.ttl_12h_tokens : 0;
	const valid = [input,output,cached,reasoning,written,write30,write12].every(number) && cached+written <= input && reasoning <= output && write30+write12 === written;
	const out = valid ? {input,cached,written,output,reasoning} : {input:0,cached:0,written:0,output:0,reasoning:0};
	const info = modelInfo(cfg.model);
	const tier = json?.service_tier;
	const returned = json?.model;
	const details = safe(u?.prompt_tokens_details);
	const completion = safe(u?.completion_tokens_details);
	const extra = Object.entries({...details,...completion,...safe(u)}).some(([k,v]) => !["cache_write_tokens","cache_write_tokens_details"].includes(k) && /cache.*(?:write|creation)|audio|image|tool.*tokens/i.test(k) && v != null && v !== 0 && v !== false);
	const matches = !returned || returned === cfg.model || (returned.startsWith?.(cfg.model+"-") && /^\d{4}-\d{2}-\d{2}$/.test(returned.slice(cfg.model.length+1)));
	const priced = !!(valid && info && matches && !extra && (tier == null || tier === "default" || tier === "standard"));
	const long = input > 272000;
	const nano = priced ? Math.round(((input-cached-written)*info.input + cached*info.cached + write30*1.25*info.input + write12*2.5*info.input)*(long?2:1)*1000 + output*info.output*(long?1.5:1)*1000) : 0;
	return {...out, priced, nano};
}
function add(target, m) {
	target.calls++;
	target[m.priced ? "priced" : "unpriced"]++;
	for (const k of ["input","cached","written","output","reasoning","nano"]) target[k] += m[k];
}
function recordCost(cfg, response, date = new Date()) {
	if (!officialChat(cfg)) return;
	try {
		let json;
		if (response?.status >= 200 && response.status < 300) {
			try { json = JSON.parse(response.body); } catch {}
		}
		const m = measure(cfg, json);
		const all = read(), month = monthOf(date);
		const old = safe(all[month]);
		const total = {...blank(),...safe(old.total)};
		const models = safe(old.models);
		const name = modelInfo(cfg.model) ? cfg.model : "其他模型";
		const row = {...blank(),...safe(models[name])};
		add(total,m); add(row,m);
		models[name] = row;
		all[month] = {total, models, last:{model:name, ...m, at:date.getTime()}};
		const months = Object.keys(all).filter(k => /^\d{4}-\d{2}$/.test(k)).sort().slice(-13);
		Storage.setItem(KEY,Object.fromEntries(months.map(k=>[k,all[k]])));
	} catch {
		// Metering must never prevent an otherwise successful Siri response.
	}
}
function costView(date = new Date()) {
	const month = monthOf(date), all = read(), data = safe(all[month]);
	return { month, priceDate:PRICE_DATE, total:{...blank(),...safe(data.total)}, models:safe(data.models), last:data.last ?? null };
}

exports["officialChat"]=officialChat;
exports["measure"]=measure;
exports["recordCost"]=recordCost;
exports["costView"]=costView;
},
"src/cost-r5.mjs":(exports,require)=>{
const {Storage:Storage}=require("src/deps.mjs");
const {measure:measureChat,costView:previousView}=require("src/cost-r4.mjs");
const {modelInfo:modelInfo,PRICE_DATE:PRICE_DATE}=require("src/latest-openai.mjs");

const KEY = "SiriLLMCostR5";
const fields = ["calls","priced","unpriced","partial","input","cached","written","output","reasoning","nano","searchCalls","searchNano","searchUnknown","imageCalls","imagePriced","imageUnpriced","imageNano"];
const blank = () => Object.fromEntries(fields.map(k=>[k,0]));
const number = x => Number.isSafeInteger(x) && x >= 0;
const safe = x => x && typeof x === "object" && !Array.isArray(x) ? x : {};
const monthOf = d => d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
const read = () => safe(Storage.getItem(KEY,{}));
const official = cfg => cfg.provider === "openai" && cfg.baseURL === "https://api.openai.com/v1";
const imageModels = ["gpt-image-2.6-flare","gpt-image-2.6-sunburst"];
const standard = j => j?.service_tier == null || ["default","standard"].includes(j.service_tier);

function measureImage(cfg,j) {
	const u = j?.usage, d = u?.input_tokens_details, od = u?.output_tokens_details;
	const ti=d?.text_tokens, ii=d?.image_tokens, it=u?.input_tokens, out=u?.output_tokens;
	const outImage=od?.image_tokens ?? out, outText=od?.text_tokens ?? 0;
	const cached=u?.cached_tokens ?? d?.cached_tokens ?? 0, cd=u?.cached_tokens_details ?? d?.cached_tokens_details;
	const ct=cd?.cached_text_tokens ?? (cached && ii===0 ? cached : 0), ci=cd?.cached_image_tokens ?? (cached && ti===0 ? cached : 0);
	const priced=official(cfg) && imageModels.includes(cfg.model) && (!j?.model || j.model===cfg.model) && standard(j) &&
		[it,ti,ii,out,outImage,outText,cached,ct,ci].every(number) &&
		ti+ii===it && outImage===out && outText===0 && ct+ci===cached && ct<=ti && ci<=ii &&
		!(d?.cache_write_tokens || u?.cache_write_tokens);
	const nano=priced ? Math.round(((ti-ct)*5+ct*1.25+(ii-ci)*8+ci*2+outImage*30)*1000) : 0;
	return {priced,nano,imageCalls:1,imagePriced:priced?1:0,imageUnpriced:priced?0:1,imageNano:nano};
}
function measureResponses(cfg,j) {
	const u=j?.usage;
	// Responses and Chat Completions return equivalent base token usage under different names.
	const chat={...j,usage:{...u,prompt_tokens:u?.input_tokens,completion_tokens:u?.output_tokens,prompt_tokens_details:u?.input_tokens_details,completion_tokens_details:u?.output_tokens_details}};
	const base=measureChat(cfg,chat);
	const c=j?.tool_usage?.web_search?.num_requests;
	// Only the documented billed-call count excludes open_page and discounted actions.
	// If absent, keep the known token fee and declare tool charges unknown.
	const known=number(c);
	const searchCalls=known?c:0, searchNano=known&&standard(j)?c*10_000_000:0;
	const searchUnknown=known&&standard(j)?0:1;
	return {...base,nano:base.nano+searchNano,priced:base.priced||searchNano>0,partial:(!base.priced||searchUnknown)&& (base.priced||searchNano>0)?1:0,searchCalls,searchNano,searchUnknown};
}
function measure(cfg,j,kind) {
	if(kind==="image") return measureImage(cfg,j);
	if(!official(cfg)) return {priced:false,nano:0};
	return kind==="responses" || cfg.format==="responses" ? measureResponses(cfg,j) : measureChat(cfg,j);
}
function add(row,m) {
	row.calls++; row[m.priced?"priced":"unpriced"]++;
	for (const k of fields.slice(3)) row[k]+=(number(m[k])?m[k]:0);
}
function recordCost(cfg,response,date=new Date(),kind=cfg.format==="responses"?"responses":"chat") {
	try{
		let j;
		if(response?.status>=200 && response.status<300) try{j=JSON.parse(response.body)}catch{}
		const m=measure(cfg,j,kind);
		const all=read(),month=monthOf(date),old=safe(all[month]);
		const total={...blank(),...safe(old.total)},models=safe(old.models);
		const name=official(cfg) ? (kind==="image"?(imageModels.includes(cfg.model)?cfg.model:"其他 OpenAI 绘图"):(modelInfo(cfg.model)?cfg.model:"其他 OpenAI 模型")) : "其他服务商";
		const row={...blank(),...safe(models[name])};
		add(total,m);add(row,m);models[name]=row;
		all[month]={total,models,last:{model:name,kind, ...m,at:date.getTime()}};
		Storage.setItem(KEY,Object.fromEntries(Object.keys(all).filter(k=>/^\d{4}-\d{2}$/.test(k)).sort().slice(-13).map(k=>[k,all[k]])));
	}catch{}
}
function combine(a,b){const t=blank();for(const k of fields)t[k]=(number(a?.[k])?a[k]:0)+(number(b?.[k])?b[k]:0);return t;}
function costView(date=new Date()){
	const month=monthOf(date),now=safe(read()[month]),old=previousView(date);
	const models={};
	for(const k of new Set([...Object.keys(old.models),...Object.keys(safe(now.models))]))models[k]=combine(old.models[k],now.models?.[k]);
	return {month,priceDate:PRICE_DATE,total:combine(old.total,now.total),models,last:now.last??old.last,r4Nano:old.total.nano??0};
}

exports["measureImage"]=measureImage;
exports["recordCost"]=recordCost;
exports["costView"]=costView;
},
"src/constants.mjs":(exports,require)=>{
/**
 * 脚本和模块共用的常量：要拦截的地址。改这里，模块里的 pattern / MITM 主机名会一起变。
 */

/** Siri 对话接口所在的主机 */
const SIRI_HOST = "prod-yabuli.qianwen.com";
/** 账号信息接口所在的主机（设置页里显示的账号名从这里来） */
const OAUTH_HOST = "oauth2-open.qianwen.com";
/** 千问生成图片后存放的主机。生成的图片也放在它名下，客户端对这个主机最放心 */
const IMAGE_HOST = "yabuli-sh-prod.oss-cn-shanghai.aliyuncs.com";
/** 本地图片的路径前缀。真实的千问图片在 .../final/日期/ 下，不会和这里冲突 */
const IMAGE_PATH = "/yabuli/image-generation/prod/final/siri-llm/";

/** iOS 设置里「千问 > 反馈与申诉」打开的页面。打开它会直接跳到设置面板 */
const ENTRY_PATH = "/gateway/oauth/banned";
/** 设置面板的地址前缀。放在账号接口所在的主机下，那个主机本来就在 MITM 名单里 */
const PANEL_PATH = "/siri-llm/";

/** 请求模型服务时带的 User-Agent（有些中转会拦截默认的 Surge UA） */
const USER_AGENT = "SiriLLM/1.0 (Surge)";

const escapeHost = host => host.replaceAll(".", String.raw`\.`);
const escapePath = path => path.replaceAll("/", String.raw`\/`);

/** http-request 脚本的 pattern（Surge 用逗号分隔参数，所以里面不能出现逗号） */
const PATTERNS = {
	/** 第一次提问发往 /v1/sessions/responses，追问发往 /v1/sessions/<会话号>/responses */
	request: String.raw`^https:\/\/${escapeHost(SIRI_HOST)}\/v1\/sessions\/(?:[\w-]+\/)?responses(?:\?.*)?$`,
	account: String.raw`^https:\/\/${escapeHost(OAUTH_HOST)}\/gateway\/oauth2\/me(?:\?.*)?$`,
	web: String.raw`^https:\/\/${escapeHost(OAUTH_HOST)}(?:${escapePath(ENTRY_PATH)}(?:\?.*)?|${escapePath(PANEL_PATH)}.*)$`,
	image: String.raw`^https:\/\/${escapeHost(IMAGE_HOST)}${escapePath(IMAGE_PATH)}[0-9a-f]{32}\.(?:png|jpg|webp)(?:\?.*)?$`,
};

exports["SIRI_HOST"]=SIRI_HOST;
exports["OAUTH_HOST"]=OAUTH_HOST;
exports["IMAGE_HOST"]=IMAGE_HOST;
exports["IMAGE_PATH"]=IMAGE_PATH;
exports["ENTRY_PATH"]=ENTRY_PATH;
exports["PANEL_PATH"]=PANEL_PATH;
exports["USER_AGENT"]=USER_AGENT;
exports["PATTERNS"]=PATTERNS;
},
"src/headers.mjs":(exports,require)=>{
/**
 * 读请求头（名字不区分大小写：HTTP/2 的头名字是小写的，HTTP/1.1 的可能带大写）。
 * @param {Record<string, string>|undefined} headers 请求头
 * @param {string} name 头的名字
 * @returns {string} 值；没有时是空字符串
 */
const headerOf = (headers, name) => String(Object.entries(headers ?? {}).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1] ?? "");

exports["headerOf"]=headerOf;
},
"src/forward.mjs":(exports,require)=>{
const {fetch:fetch}=require("src/deps.mjs");

/** 转发时不带的请求头：由 fetch 自己算（地址、长度、连接），或会让对方压缩 */
const SKIP_REQUEST = /^(?::.*|host|content-length|connection|keep-alive|proxy-connection|accept-encoding)$/i;
/** 转发回来的响应不带的头：内容已经解开，长度和编码对不上了 */
const SKIP_RESPONSE = /^(?:content-length|content-encoding|transfer-encoding|connection|keep-alive)$/i;
/** 等原服务器最多多少秒 */
const TIMEOUT = 60;

const pick = (headers, skip) => Object.fromEntries(Object.entries(headers ?? {}).filter(([name]) => !skip.test(name)));

/** Quantumult X 的 echo 脚本只能返回响应、不能说「放行」：要放行时自己把原请求发出去，响应原样交回去 */
async function forward() {
	const { url, method = "GET", headers, body } = globalThis.$request ?? {};
	try {
		const response = await fetch({ url, method, headers: pick(headers, SKIP_REQUEST), ...(body && { body }), timeout: TIMEOUT });
		return { status: response.status, headers: pick(response.headers, SKIP_RESPONSE), body: response.body ?? "" };
	} catch {
		return { status: 502, headers: { "Content-Type": "text/plain; charset=utf-8" }, body: "Bad Gateway" };
	}
}

exports["forward"]=forward;
},
"src/log.mjs":(exports,require)=>{
const {$app:$app,Console:Console,done:done}=require("src/deps.mjs");
const {forward:forward}=require("src/forward.mjs");

const RANK = { OFF: 0, ERROR: 1, WARN: 2, INFO: 3, DEBUG: 4, ALL: 5 };

/**
 * 按日志等级输出一行日志。
 * util 的 Console.info / warn / error / debug 会自动加 emoji 前缀，
 * 这里统一走 Console.log，自己判断等级，前缀用 [INFO] 这样的纯文字。
 * @param {keyof RANK} level 这条日志的等级
 * @param {unknown[]} parts 日志内容
 */
const write = (level, parts) => {
	if (RANK[Console.logLevel] >= RANK[level]) Console.log(`[${level}]`, ...parts);
};

/** 不带 emoji 的日志函数，等级由模块参数 LogLevel 决定 */
const log = {
	error: (...parts) => write("ERROR", parts),
	warn: (...parts) => write("WARN", parts),
	info: (...parts) => write("INFO", parts),
	debug: (...parts) => write("DEBUG", parts),
};

/**
 * 应用模块参数里的日志等级；没填就保持默认。
 * @param {string|undefined} level OFF / ERROR / WARN / INFO / DEBUG / ALL
 */
function setLogLevel(level) {
	if (level) Console.logLevel = level;
}

/** Surge 面板的 style 在 Stash 磁贴上对应的底色和图标 */
const TILES = { good: ["#34C759", "checkmark.circle"], alert: ["#FF9F0A", "exclamationmark.triangle"], error: ["#FF453A", "xmark.circle"], info: ["#636366", "waveform"] };

/**
 * 结束脚本。util 的 done 每次都会打印带 emoji 的「执行结束」两行，
 * 这里先把日志关掉再调用它，结束信息由各脚本自己的日志负责。
 * 本地响应统一写成 { response }（Surge 的形状）；Quantumult X 要把它拆开，放行要自己转发；Stash 磁贴要底色和图标。
 * @param {object} payload 交给 `$done` 的内容
 * @returns {Promise<void>|void} Quantumult X 放行时要等原服务器的响应
 */
function complete(payload) {
	Console.logLevel = "OFF";
	if ($app === "Quantumult X") return payload.response ? done(payload.response) : forward().then(done);
	if ($app === "Stash" && payload.style) {
		const { style, ...tile } = payload;
		const [backgroundColor, icon] = TILES[style] ?? TILES.info;
		return done({ ...tile, backgroundColor, icon });
	}
	done(payload);
}

exports["log"]=log;
exports["setLogLevel"]=setLogLevel;
exports["complete"]=complete;
},
"src/now.mjs":(exports,require)=>{
/**
 * 「当前时间」说明。模型自己不知道今天几号：
 * 官方接口（Claude、GPT、Grok、DeepSeek……）完全不带日期，有的中转带的是服务器所在地的时间，
 * 对中国用户来说凌晨会差一天。所以每次请求都把手机上的本地日期、星期、时间、时区附在系统提示词最后，
 * 能算出农历的环境里再附上农历日期。
 */

const pad = n => String(n).padStart(2, "0");
const WEEKDAYS = "日一二三四五六";

/**
 * 农历日的叫法：初一 … 初十、十一 … 十九、二十、廿一 … 廿九、三十。
 * @param {number} day 农历的第几天（1 到 30）
 * @returns {string} 如「廿七」
 */
function lunarDayName(day) {
	if (day === 10) return "初十";
	if (day === 20) return "二十";
	if (day === 30) return "三十";
	return ["初", "十", "廿"][Math.floor(day / 10)] + "一二三四五六七八九"[(day % 10) - 1];
}

/**
 * 用系统自带的中国农历算出农历日期；环境不支持时返回空字符串（绝不退回成公历日期冒充农历）。
 * @param {Date} date 日期
 * @param {typeof Intl|null} intl 国际化接口，测试时可以传入替身
 * @returns {string} 如「丙午年九月廿七」
 */
function lunarText(date, intl) {
	try {
		const format = new intl.DateTimeFormat("zh-CN-u-ca-chinese", { year: "numeric", month: "long", day: "numeric" });
		if (format.resolvedOptions().calendar !== "chinese") return "";
		const parts = Object.fromEntries(format.formatToParts(date).map(part => [part.type, part.value]));
		const day = Number.parseInt(parts.day, 10);
		return parts.yearName && parts.month && day >= 1 && day <= 30 ? `${parts.yearName}年${parts.month}${lunarDayName(day)}` : "";
	} catch {
		return "";
	}
}

/**
 * 时区的名字，如 Asia/Shanghai；取不到时返回空字符串。
 * @param {typeof Intl|null} intl 国际化接口
 * @returns {string} 时区名
 */
function timeZoneName(intl) {
	try {
		return intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
	} catch {
		return "";
	}
}

/**
 * 生成「当前时间：……」这一行，附在系统提示词最后。
 * @param {Date} [date] 当前时间，测试时可以传入
 * @param {typeof Intl|null} [intl] 国际化接口，测试时可以传入替身（传 null 表示环境里没有；不传就用系统自带的）
 * @returns {string} 如「当前时间：2026年11月5日 星期四 08:22（UTC+8，Asia/Shanghai），农历丙午年九月廿七。」
 */
function describeNow(date = new Date(), intl = globalThis.Intl) {
	const offset = -date.getTimezoneOffset();
	const minutes = Math.abs(offset) % 60;
	const utc = `UTC${offset >= 0 ? "+" : "-"}${Math.floor(Math.abs(offset) / 60)}${minutes ? `:${pad(minutes)}` : ""}`;
	const zone = [utc, timeZoneName(intl)].filter(Boolean).join("，");
	const lunar = lunarText(date, intl);
	return `当前时间：${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 星期${WEEKDAYS[date.getDay()]} ${pad(date.getHours())}:${pad(date.getMinutes())}（${zone}）${lunar ? `，农历${lunar}` : ""}。`;
}

exports["lunarDayName"]=lunarDayName;
exports["describeNow"]=describeNow;
},
"src/urls.mjs":(exports,require)=>{
/**
 * 服务商地址的整理。放在单独的文件里，config.mjs（解析配置）和 custom.mjs（自定义服务商）都要用，互相引用会绕成圈。
 */

/** Azure OpenAI 没指定 api-version 时用的版本（正式发布的版本） */
const DEFAULT_AZURE_VERSION = "2024-10-21";

/** Gemini 原生接口的地址前缀（画图用 :generateContent） */
const GEMINI_ROOT = "https://generativelanguage.googleapis.com/v1beta";

/**
 * 这个地址是不是 Google 的 Gemini 接口（官方的 OpenAI 兼容地址 …/v1beta/openai 也算）。
 * @param {string} url 服务商地址
 * @returns {boolean} 是 generativelanguage.googleapis.com 就返回 true
 */
const isGeminiURL = url => /^https:\/\/generativelanguage\.googleapis\.com(?:[/:?#]|$)/i.test(url.trim());

/**
 * 规范中转地址：必须以 http(s):// 开头；只写了域名时自动补 /v1。
 * @param {string} raw 用户填写的地址
 * @returns {string} 规范后的地址；不合法时返回空字符串
 */
function normalizeRelayURL(raw) {
	const url = raw.trim().replace(/\/+$/, "");
	if (!/^https?:\/\/[^/\s]+/i.test(url)) return "";
	return /^https?:\/\/[^/]+$/i.test(url) ? `${url}/v1` : url;
}

/**
 * 整理 Azure OpenAI 的地址。Azure 的接口是 {资源地址}/openai/deployments/{部署名}/chat/completions?api-version=…，
 * 所以这里只留下资源地址：用户多写的 /openai、/openai/v1、/openai/deployments/…（整条接口地址）都去掉；
 * 地址后面带的 ?api-version=… 单独取出来，没带就用默认版本。不会自动补 /v1（Azure 没有这一段）。
 * @param {string} raw 用户填写的地址
 * @returns {{baseURL:string,apiVersion:string}|null} 资源地址和 api-version；不合法时返回 null
 */
function normalizeAzureURL(raw) {
	const text = raw.trim();
	const cut = text.indexOf("?");
	const head = (cut < 0 ? text : text.slice(0, cut)).replace(/\/+$/, "");
	if (!/^https?:\/\/[^/\s]+/i.test(head)) return null;
	const query = cut < 0 ? "" : text.slice(cut + 1);
	const version = /(?:^|&)api-version=([^&#\s]+)/i.exec(query)?.[1];
	return { baseURL: head.replace(/\/openai(?:\/(?:deployments\/[^/]+(?:\/.*)?|v1(?:\/.*)?))?$/i, ""), apiVersion: version ?? DEFAULT_AZURE_VERSION };
}

exports["DEFAULT_AZURE_VERSION"]=DEFAULT_AZURE_VERSION;
exports["GEMINI_ROOT"]=GEMINI_ROOT;
exports["isGeminiURL"]=isGeminiURL;
exports["normalizeRelayURL"]=normalizeRelayURL;
exports["normalizeAzureURL"]=normalizeAzureURL;
},
"src/llm.mjs":(exports,require)=>{
const {recordCost:recordCost}=require("src/cost-r5.mjs");
const {USER_AGENT:USER_AGENT}=require("src/constants.mjs");
const {fetch:fetch,wait:wait}=require("src/deps.mjs");
const {headerOf:headerOf}=require("src/headers.mjs");
const {log:log}=require("src/log.mjs");
const {describeNow:describeNow}=require("src/now.mjs");
const {DEFAULT_AZURE_VERSION:DEFAULT_AZURE_VERSION}=require("src/urls.mjs");

const ANTHROPIC_VERSION = "2023-06-01";
/** Claude 必须带 max_tokens；用户没填时用这个值。Sonnet 5.5 默认会先思考，思考也占这份额度，太小会把回答挤没 */
const ANTHROPIC_DEFAULT_MAX_TOKENS = 16000;

/** 模型服务返回的错误。message 是可以直接给用户看的中文，status 是 HTTP 状态码（网络层面的失败没有） */
class UpstreamError extends Error {
	constructor(message, status) {
		super(message);
		this.name = "UpstreamError";
		this.status = status;
	}
}

/**
 * 判断这个错误是不是「模型 / 中转不支持工具调用」。是的话可以去掉工具再试一次。
 * 正则里的「工具」用 Unicode 转义写，保证打包后的脚本全是 ASCII。
 * @param {unknown} error 捕获到的错误
 * @returns {boolean} 是否应该改用不带工具的请求重试
 */
const toolsRejected = error => error instanceof UpstreamError && [400, 404, 422].includes(error.status) && /tool|function|\u5de5\u5177/i.test(error.message);

/**
 * \u5224\u65ad\u8fd9\u4e2a\u9519\u8bef\u662f\u4e0d\u662f\u300c\u6a21\u578b\u4e0d\u63a5\u53d7\u56fe\u7247\u300d\uff08\u6587\u5b57\u6a21\u578b\u6536\u5230\u56fe\u7247\u65f6\uff0c\u670d\u52a1\u5546\u901a\u5e38\u56de 400 / 415 / 422 \u5e76\u63d0\u5230 image\uff09\u3002
 * \u7528\u6765\u5728\u5931\u8d25\u8bf4\u660e\u91cc\u63d0\u9192\u7528\u6237\uff1a\u8fd9\u4e2a\u6a21\u578b\u53ef\u80fd\u4e0d\u80fd\u8bc6\u56fe\u3002\u6b63\u5219\u91cc\u7684\u300c\u56fe\u300d\u7528 Unicode \u8f6c\u4e49\u5199\uff0c\u4fdd\u8bc1\u6253\u5305\u540e\u7684\u811a\u672c\u5168\u662f ASCII\u3002
 * @param {unknown} error \u6355\u83b7\u5230\u7684\u9519\u8bef
 * @returns {boolean} \u662f\u4e0d\u662f\u56fe\u7247\u88ab\u62d2\u7edd\u4e86
 */
const imageRejected = error => error instanceof UpstreamError && [400, 415, 422].includes(error.status) && /image|vision|multimodal|multi-modal|input_image|\u56fe/i.test(error.message);

/**
 * 网络请求失败时，把错误变成一句话（Surge 的 $httpClient 回调给的错误可能是字符串）。
 * @param {unknown} error 捕获到的错误
 * @returns {string} 错误说明
 */
const failureText = error => (typeof error === "string" ? error : (error?.message ?? String(error)));

/** 连接被对方断开一类的瞬时错误（不含超时）：多半是复用了已经失效的空闲连接，重发一次就能通 */
const DROPPED = /\bEOF\b|connection reset|broken pipe|socket hang up|stream closed|unexpected end/i;
/** 上游回 503 是模型太忙（Gemini 的「high demand」就是这样）：隔一会儿再发一次，多半就通了 */
const BUSY_STATUS = 503;
const BUSY_PAUSE_MS = 1000;
/** 剩下的时间不到这么多秒，就不重发了 */
const MIN_RETRY_SECONDS = 10;

/**
 * 发请求。连接被对方断开、或上游回 503（太忙），剩下的时间又够用时，自动重发一次（重发的超时是剩下的时间）。
 * 断开的连接马上重发；503 隔 1 秒再发。只重发一次，重发之后仍然失败就把第二次的结果交出去。
 * 不加 Connection: close：上游走 HTTP/2 时这是非法的头，而断掉的连接本来就已经被连接池丢掉了。
 * @param {object} request 交给 fetch 的请求，timeout 单位是秒
 * @param {() => number} [now] 当前毫秒时间，供测试注入
 * @param {(ms:number) => Promise<void>} [pause] 等待一会儿，供测试注入
 * @returns {Promise<object>} 响应
 */
async function fetchWithRetry(request, now = Date.now, pause = wait, observe) {
	const send = async req => {
		let response;
		try { response = await fetch(req); }
		catch (error) { observe?.(null); throw error; }
		observe?.(response);
		return response;
	};
	const started = now();
	const secondsLeft = () => Math.floor(((Number(request.timeout) || 0) * 1000 - (now() - started)) / 1000);
	let response;
	let left;
	try {
		response = await send(request);
	} catch (error) {
		left = secondsLeft();
		if (!DROPPED.test(failureText(error)) || left < MIN_RETRY_SECONDS) throw error;
		return send({ ...request, timeout: left });
	}
	if (response.status !== BUSY_STATUS) return response;
	left = secondsLeft();
	if (left < MIN_RETRY_SECONDS) return response;
	log.info(`上游回 ${BUSY_STATUS}（太忙），${BUSY_PAUSE_MS / 1000} 秒后重发一次`);
	await pause(BUSY_PAUSE_MS);
	return send({ ...request, timeout: left - BUSY_PAUSE_MS / 1000 });
}

/**
 * 拼出接口地址。用户已经写到完整接口（以 path 结尾）时原样使用。
 * @param {string} baseURL 接口前缀，如 https://api.x.ai/v1
 * @param {string} path 接口路径，如 /chat/completions
 * @returns {string} 完整地址
 */
function endpoint(baseURL, path) {
	const base = baseURL.trim().replace(/\/+$/, "");
	return base.endsWith(path) ? base : `${base}${path}`;
}

/**
 * 接口前缀。用户有时会把完整的接口地址（…/chat/completions、…/messages 或 …/responses）填进来，去掉末尾的接口路径，剩下的就是前缀。
 * @param {string} baseURL 用户填写的地址
 * @returns {string} 前缀，如 https://api.x.ai/v1
 */
const apiRoot = baseURL => baseURL.trim().replace(/\/+$/, "").replace(/\/(?:chat\/completions|messages|responses)$/, "");

/**
 * 各家的认证请求头。Claude 格式用 x-api-key；第三方中转（中转和自定义服务商）对 Claude 格式的认证方式不一，两种都带上；
 * Azure OpenAI 用 api-key；其余用 Authorization: Bearer。
 * @param {{format:string,provider:string,key:string,thirdParty?:boolean}} cfg 配置
 * @returns {Record<string, string>} 请求头（没有密钥时只有版本头或为空）
 */
function authHeaders(cfg) {
	if (cfg.format === "anthropic") {
		const headers = { "anthropic-version": ANTHROPIC_VERSION };
		if (cfg.key) {
			headers["x-api-key"] = cfg.key;
			if (cfg.thirdParty || cfg.provider === "relay") headers.Authorization = `Bearer ${cfg.key}`;
		}
		return headers;
	}
	if (cfg.format === "azure") return cfg.key ? { "api-key": cfg.key } : {};
	return cfg.key ? { Authorization: `Bearer ${cfg.key}` } : {};
}

/**
 * 合并请求头：后面的覆盖前面的，名字不分大小写（HTTP 的头名不区分大小写，同一个头出现两次会出乱子）。
 * @param {Record<string, string>} base 原有的请求头
 * @param {Record<string, string>|undefined} extra 要加上、或者换掉的请求头
 * @returns {Record<string, string>} 合并后的请求头
 */
function mergeHeaders(base, extra) {
	const result = { ...base };
	for (const [name, value] of Object.entries(extra ?? {})) {
		for (const existing of Object.keys(result)) if (existing.toLowerCase() === name.toLowerCase()) delete result[existing];
		result[name] = value;
	}
	return result;
}

/**
 * 发给服务商的请求头：默认的头 + 认证 + 用户在自定义服务商里加的头（User-Agent 用用户指定的）。
 * @param {object} cfg 配置（来自 resolveConfig，或画图 / 列模型用的同形配置）
 * @param {Record<string, string>} [defaults] 这类请求自己要带的头，如 Content-Type
 * @returns {Record<string, string>} 请求头
 */
const requestHeaders = (cfg, defaults = {}) => mergeHeaders({ ...defaults, Accept: "application/json", "User-Agent": cfg.userAgent || USER_AGENT, ...authHeaders(cfg) }, cfg.headers);

/**
 * 内部 parts → OpenAI content。没有图片时压成字符串，兼容最广的 OpenAI 兼容服务。
 * @param {object[]} parts 内部消息片段
 * @returns {string|object[]} 字符串或 content 数组
 */
function openAIContent(parts) {
	if (parts.every(p => p.type === "text")) return parts.map(p => p.text).join("\n");
	return parts.map(p => (p.type === "text" ? { type: "text", text: p.text } : { type: "image_url", image_url: { url: `data:${p.mime};base64,${p.data}` } }));
}

/**
 * 内部 part → Anthropic content block。
 * @param {object} part 内部消息片段
 * @returns {object} text 或 image block
 */
const anthropicBlock = part => (part.type === "text" ? { type: "text", text: part.text } : { type: "image", source: { type: "base64", media_type: part.mime, data: part.data } });

/**
 * 内部 part → OpenAI Responses 的 content。用户的文字是 input_text、图片是 input_image，助手说过的话是 output_text。
 * @param {string} role 这条消息是谁说的
 * @param {object} part 内部消息片段
 * @returns {object} input_text / output_text / input_image
 */
const responsesPart = (role, part) => (part.type === "text" ? { type: role === "assistant" ? "output_text" : "input_text", text: part.text } : { type: "input_image", image_url: `data:${part.mime};base64,${part.data}` });

/**
 * Azure OpenAI 的接口地址：{资源地址}/openai/deployments/{部署名}{接口}?api-version=…
 * @param {{baseURL:string,model:string,apiVersion?:string}} cfg 配置（model 填的是部署名）
 * @param {string} path 接口路径，如 /chat/completions
 * @returns {string} 完整地址
 */
const azureEndpoint = (cfg, path) => `${cfg.baseURL.replace(/\/+$/, "")}/openai/deployments/${encodeURIComponent(cfg.model)}${path}?api-version=${encodeURIComponent(cfg.apiVersion ?? DEFAULT_AZURE_VERSION)}`;

/**
 * 按配置构造发给模型的请求（非流式：Surge 脚本只能等完整结果再一次性返回给 Siri）。
 * 接口格式有四种：openai（/chat/completions）、responses（/responses）、anthropic（/messages）、azure（Azure OpenAI 的部署地址）。
 * 自定义服务商里填的「额外请求头」「额外请求体参数」最后合并进去，同名的以用户填的为准。
 * @param {object} cfg resolveConfig 的成功结果
 * @param {string} system 系统提示词
 * @param {{role:string,parts:object[]}[]} messages 内部消息
 * @param {{maxTokens?:number,tools?:{name:string,description:string,parameters:object}[]}} [options] maxTokens 覆盖 cfg.maxTokens；tools 是可以让模型调用的工具
 * @returns {{url:string,headers:Record<string,string>,body:string}} 请求
 */
function buildRequest(cfg, system, messages, { maxTokens = cfg.maxTokens, tools } = {}) {
	const headers = requestHeaders(cfg, { "Content-Type": "application/json" });
	const finish = (url, body) => ({ url, headers, body: JSON.stringify({ ...body, ...cfg.body }) });
	if (cfg.format === "anthropic") {
		const body = {
			model: cfg.model,
			max_tokens: maxTokens || ANTHROPIC_DEFAULT_MAX_TOKENS,
			system,
			messages: messages.map(m => ({ role: m.role, content: m.parts.map(anthropicBlock) })),
		};
		if (tools?.length) body.tools = tools.map(t => ({ name: t.name, description: t.description, input_schema: t.parameters }));
		return finish(endpoint(cfg.baseURL, "/messages"), body);
	}
	if (cfg.format === "responses") {
		// store: false —— 不让服务商替你保存这次对话
		const body = { model: cfg.model, stream: false, store: false, instructions: system, input: messages.map(m => ({ role: m.role, content: m.parts.map(part => responsesPart(m.role, part)) })) };
		if (maxTokens) body.max_output_tokens = maxTokens;
		if (tools?.length) body.tools = tools.map(t => ({ type: "function", name: t.name, description: t.description, parameters: t.parameters, strict: false }));
		if (cfg.hostedSearch) {
			body.tools = [...(body.tools ?? []), { type: "web_search" }];
			body.tool_choice = cfg.forceSearch ? {type:"web_search"} : "auto";
			body.max_tool_calls = 3;
			body.include = ["web_search_call.action.sources"];
		}
		return finish(endpoint(cfg.baseURL, "/responses"), body);
	}
	const body = {
		model: cfg.model,
		stream: false,
		messages: [{ role: "system", content: system }, ...messages.map(m => ({ role: m.role, content: openAIContent(m.parts) }))],
	};
	// 不默认限制长度：GPT-5 / o 系列等推理模型不接受 max_tokens，且会把额度花在思考上
	if (maxTokens) body[cfg.maxTokensField ?? "max_tokens"] = maxTokens;
	if (tools?.length) body.tools = tools.map(t => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.parameters } }));
	return finish(cfg.format === "azure" ? azureEndpoint(cfg, "/chat/completions") : endpoint(cfg.baseURL, "/chat/completions"), body);
}

/**
 * 从错误响应体里挑出人能看懂的一句话。
 * @param {string} body 响应体
 * @returns {string} 错误信息（最多 200 字）
 */
function errorMessage(body) {
	let message = body.trim();
	try {
		const json = JSON.parse(body);
		const error = json.error ?? json.message ?? json.detail ?? json;
		message = typeof error === "string" ? error : (error.message ?? JSON.stringify(error));
	} catch {
		// 不是 JSON（比如中转站返回的网页），直接用原文
	}
	return message.replace(/\s+/g, " ").slice(0, 200) || "（没有内容）";
}

/** 「内容不是 JSON」的报错；内容是空的时单独说明，多半是入口没开放这个接口，或被它前面的防护拦了 */
function notJsonError(status, body, contentType = "") {
	if (body.trim()) return new UpstreamError(`上游返回的不是 JSON：${errorMessage(body)}`);
	return new UpstreamError(`上游返回 ${status}，但内容是空的${contentType ? `（Content-Type: ${contentType}）` : ""}。可能是这个入口没开放这个接口，或被它前面的防护拦了。`);
}

/**
 * 工具调用的参数：OpenAI 给的是 JSON 字符串，Claude 给的是对象。
 * @param {unknown} raw 原始参数
 * @returns {object} 参数对象，解析不了时为空对象
 */
function toolArguments(raw) {
	if (raw && typeof raw === "object") return raw;
	try {
		return JSON.parse(String(raw));
	} catch {
		return {};
	}
}

/**
 * 从 OpenAI Responses 的返回里取出回答和工具调用。output 是一串条目：
 * message（里面的 output_text 是回答）、function_call（工具调用）、reasoning（思考，不要）。
 * @param {{output:object[],output_text?:string}} json 解析后的响应
 * @returns {{text:string,toolCalls:{name:string,arguments:object}[]}} 回答文本与工具调用
 */
function extractResponses(json) {
	const parts = json.output
		.filter(item => item.type === "message")
		.flatMap(item => (typeof item.content === "string" ? [{ type: "output_text", text: item.content }] : Array.isArray(item.content) ? item.content : []));
	const text = parts
		.filter(part => part.type === "output_text" || part.type === "text")
		.map(part => part.text ?? "")
		.join("");
	const refusal = parts
		.filter(part => part.type === "refusal")
		.map(part => part.refusal ?? "")
		.join("");
	const sources = [];
	for (const part of parts) for (const a of part.annotations ?? []) {
		if (a?.type !== "url_citation" || typeof a.url !== "string" || !/^https?:\/\/[^\s<>"']{1,2000}$/i.test(a.url) || sources.some(x=>x.url===a.url)) continue;
		if (sources.length < 5) sources.push({url:a.url, title:String(a.title || a.url).replace(/[\r\n]/g," ").slice(0,100)});
	}
	return {
		text: text || refusal || (typeof json.output_text === "string" ? json.output_text : ""),
		sources,
		searched: json.output.some(item => item.type === "web_search_call" && item.status === "completed"),
		toolCalls: json.output.filter(item => item.type === "function_call").map(item => ({ name: item.name, arguments: toolArguments(item.arguments) })),
	};
}

/**
 * 从一个 JSON 对象里取出回答和工具调用（OpenAI / OpenAI Responses / Anthropic 三种格式，含流式分片）。
 * @param {object} json 解析后的响应
 * @returns {{text:string,toolCalls:{name:string,arguments:object}[]}} 回答文本与工具调用
 */
function extractReply(json) {
	if (json.type === "error" || json.error) throw new UpstreamError(`上游报错：${errorMessage(JSON.stringify(json))}`);
	// OpenAI Responses：整段返回的是 output 数组；流式分片的事件名都以 response. 开头，只有 output_text.delta 里有文字
	if (json.type === "response.output_text.delta") return { text: String(json.delta ?? ""), toolCalls: [] };
	if (json.type === "response.failed") throw new UpstreamError(`上游报错：${errorMessage(JSON.stringify(json.response?.error ?? json))}`);
	if (Array.isArray(json.output)) return extractResponses(json);
	if (typeof json.type === "string" && json.type.startsWith("response.")) return { text: "", toolCalls: [] };
	// Anthropic：content 是 block 数组；流式分片是 content_block_delta
	if (json.type === "content_block_delta") return { text: json.delta?.type === "text_delta" ? json.delta.text : "", toolCalls: [] };
	if (Array.isArray(json.content)) {
		return {
			text: json.content
				.filter(block => block.type === "text")
				.map(block => block.text)
				.join(""),
			toolCalls: json.content.filter(block => block.type === "tool_use").map(block => ({ name: block.name, arguments: toolArguments(block.input) })),
		};
	}
	// OpenAI：message.content 可能是字符串或分段数组；流式分片是 delta.content
	const choice = json.choices?.[0];
	const message = choice?.message;
	const content = message?.content ?? choice?.delta?.content ?? message?.refusal;
	return {
		text: Array.isArray(content) ? content.map(part => part.text ?? "").join("") : typeof content === "string" ? content : "",
		toolCalls: (message?.tool_calls ?? []).map(call => ({ name: call.function?.name, arguments: toolArguments(call.function?.arguments) })),
	};
}

/**
 * 解析模型返回的内容。个别中转站无视 stream:false 仍返回 SSE，这里一并兼容（这种情况下拿不到工具调用）。
 * @param {number} status HTTP 状态码
 * @param {string} body 响应体文本
 * @param {string} [contentType] 响应的 Content-Type（只用在「内容是空的」的报错里）
 * @returns {{text:string,toolCalls:{name:string,arguments:object}[]}} 回答文本与工具调用
 * @throws {UpstreamError} 状态码不是 2xx、内容不是 JSON、或上游返回了错误信息时
 */
function parseResponse(status, body, contentType) {
	if (status < 200 || status >= 300) throw new UpstreamError(`上游返回 ${status}：${errorMessage(body)}`, status);
	const reply = parseReplyBody(body, status, contentType);
	return { ...reply, text: stripThinking(reply.text) };
}

/**
 * 把响应体解析成回答和工具调用（还没去掉思考过程）。
 * @param {string} body 响应体文本
 * @param {number} status HTTP 状态码
 * @param {string} [contentType] 响应的 Content-Type
 * @returns {{text:string,toolCalls:{name:string,arguments:object}[]}} 回答文本与工具调用
 */
function parseReplyBody(body, status, contentType) {
	if (/^\s*(data|event):/.test(body)) {
		const text = body
			.split(/\r?\n\r?\n/)
			.flatMap(block => block.split(/\r?\n/).filter(line => line.startsWith("data:")))
			.map(line => line.slice(5).trim())
			.filter(data => data && data !== "[DONE]")
			.map(data => extractReply(JSON.parse(data)).text)
			.join("");
		return { text, toolCalls: [] };
	}
	let json;
	try {
		json = JSON.parse(body);
	} catch {
		throw notJsonError(status, body, contentType);
	}
	return extractReply(json);
}

/** 回答开头一整段思考：<think>…</think>（也认 thinking、thought、reasoning），前后的空白一起去掉 */
const THINK_BLOCK = /^\s*<(think|thinking|thought|reasoning)>[\s\S]*?<\/\1>\s*/i;

/**
 * 去掉回答开头的思考过程。有的模型（或中转）把推理写在正文开头的 <think>…</think> 里，不去掉的话 Siri 会把它念出来。
 * 只认开头：正文里讲到 <think> 标签的句子不动；开头的标签没有收尾（被截断了）时也不动，免得把内容吞掉。
 * @param {string} text 模型的回答
 * @returns {string} 去掉开头思考之后的回答
 */
function stripThinking(text) {
	let rest = text;
	while (THINK_BLOCK.test(rest)) rest = rest.replace(THINK_BLOCK, "");
	return rest;
}

/**
 * 调用模型并返回完整回答。连接被对方断开、或上游回 503（太忙）且时间够用时，会自动重发一次（见 fetchWithRetry）。
 * @param {object} cfg resolveConfig 的成功结果
 * @param {{role:string,parts:object[]}[]} messages 内部消息
 * @param {{maxTokens?:number,timeout?:number,tools?:object[],now?:Date,system?:string}} [options] 覆盖 cfg 里的 maxTokens / timeout（秒）、系统提示词（默认用 cfg.system，写作工具用自己的），可调用的工具，以及写进系统提示词的「当前时间」（默认取现在，测试时可以传入）
 * @returns {Promise<{text:string,toolCalls:{name:string,arguments:object}[]}>} 回答文本与工具调用
 * @throws {UpstreamError} 网络失败、非 2xx、上游报错时，message 是可直接给用户看的中文
 */
async function callModel(cfg, messages, { maxTokens, timeout = cfg.timeout, tools, now = new Date(), system = cfg.system } = {}) {
	// 每次请求都在系统提示词最后附上手机上的当前时间（见 src/now.mjs）
	const request = buildRequest(cfg, `${system}\n\n${describeNow(now)}`, messages, { ...(maxTokens !== undefined && { maxTokens }), tools });
	let response;
	try {
		const opts = { url: request.url, method: "POST", headers: request.headers, body: request.body, timeout, ...(cfg.policy && { policy: cfg.policy }) };
		if (cfg.hostedSearch) {
			try { response = await fetch(opts); } finally { recordCost(cfg,response,undefined,"responses"); }
		} else response = await fetchWithRetry(opts, Date.now, wait, res => recordCost(cfg,res));
	} catch (error) {
		throw new UpstreamError(`连不上模型服务：${failureText(error)}`);
	}
	return parseResponse(response.status, typeof response.body === "string" ? response.body : "", headerOf(response.headers, "content-type"));
}

exports["ANTHROPIC_VERSION"]=ANTHROPIC_VERSION;
exports["UpstreamError"]=UpstreamError;
exports["toolsRejected"]=toolsRejected;
exports["imageRejected"]=imageRejected;
exports["failureText"]=failureText;
exports["fetchWithRetry"]=fetchWithRetry;
exports["endpoint"]=endpoint;
exports["apiRoot"]=apiRoot;
exports["authHeaders"]=authHeaders;
exports["mergeHeaders"]=mergeHeaders;
exports["requestHeaders"]=requestHeaders;
exports["buildRequest"]=buildRequest;
exports["errorMessage"]=errorMessage;
exports["notJsonError"]=notJsonError;
exports["parseResponse"]=parseResponse;
exports["stripThinking"]=stripThinking;
exports["callModel"]=callModel;
},
"src/search-r5.mjs":(exports,require)=>{
const {UpstreamError:UpstreamError}=require("src/llm.mjs");
const {modelInfo:modelInfo}=require("src/latest-openai.mjs");
function hostedConfig(cfg) {
	if (!cfg.webSearch || !modelInfo(cfg.model) || cfg.provider !== "openai" || cfg.baseURL !== "https://api.openai.com/v1") return null;
	const effort = cfg.body?.reasoning_effort;
	return {...cfg,format:"responses",hostedSearch:true,body:effort ? {reasoning:{effort}} : {}};
}
const searchUnavailable = error => error instanceof UpstreamError && [400,403,404,422].includes(error.status);
const sourceText = reply => {
	if (!reply.searched) return reply.text;
	const list = reply.sources ?? [];
	return reply.text + (list.length ? "\n\n参考来源：\n" + list.map((a,i)=> (i+1)+". "+a.title+" "+a.url).join("\n") : "\n\n（已联网；本次未返回可展示的引用链接。）");
};
const speechSystem = cfg => cfg.voiceStyle ? cfg.system + "\n\n这是语音助手场景：默认用自然口语、短句、先回答重点，避免表格和复杂格式；用户明确需要详细内容时仍完整回答。不要宣称已经播放语音。" : cfg.system;

exports["hostedConfig"]=hostedConfig;
exports["searchUnavailable"]=searchUnavailable;
exports["sourceText"]=sourceText;
exports["speechSystem"]=speechSystem;
},
"src/budget.mjs":(exports,require)=>{
/**
 * 还剩多少秒。一次问话里可能要依次做好几件事（问模型 → 画图），它们共用「最多等多少秒」这一个额度。
 * @param {number} started 开始时间（毫秒时间戳）
 * @param {number} timeout 总共允许的秒数
 * @param {number} [now] 当前时间（毫秒时间戳），测试时可以传入
 * @returns {number} 剩余的整数秒，时间用完后是 0 或负数
 */
const secondsLeft = (started, timeout, now = Date.now()) => Math.floor((started + timeout * 1000 - now) / 1000);

exports["secondsLeft"]=secondsLeft;
},
"src/compose.mjs":(exports,require)=>{
/**
 * 创作（iOS 写作工具里的「撰写」）：提示词、输出格式、把模型的回答拆成「正文 + 修改建议」。
 *
 * 写作工具发来的请求和 Siri 发到同一个地址，区别是要求的返回格式：
 * {"body": "正文", "refinements": ["修改建议", "修改建议", "修改建议"]}。
 * 模型只管按约定的格式写出「正文 + 三条建议」，拆分和包装由脚本负责。
 */

/** 内置的创作提示词。可以用模块参数 ComposePrompt 或设置面板换成自己的 */
const DEFAULT_COMPOSE_PROMPT = [
	"你是写作助手，帮用户写文字、改文字。用户会说想写什么，或者给出一段文字并说明怎么改。",
	"直接给出完整的成品，不要寒暄，不要解释你做了什么，不要在前后加说明。",
	"用户用什么语言提要求，就用什么语言写；用户指定了语言的除外。",
	"信息不够时按常理补全；确实要用户自己填的地方，用【】标出来，不要反问。",
	"用户要求修改之前写的内容时，输出修改后的完整全文，不要只给改动的部分。",
	"需要写日期、星期时，以系统提示最后给出的「当前时间」为准。",
	"用纯文本写，不要使用 Markdown 的标题和加粗，需要列表时用数字或短横线开头，除非用户明确要求；不要使用 emoji。",
].join("\n");

/**
 * 输出格式的要求。不管提示词是不是自定义的，都会附在后面：脚本靠这个格式拆分模型的回答，所以不能让用户改掉。
 * 分隔行用 @@@，因为它几乎不会出现在正文里。
 */
const FORMAT = [
	"回答的格式：先写正文；正文写完后，另起一行只写 @@@，再写 3 行，每行一条后续修改建议。",
	"修改建议是用户可能想接着提的要求，比如「改成更简短的版本」「换成更正式的语气」「改成要点列表」。每条不超过 15 个字，不要编号，和正文用同一种语言。",
	"除了正文、@@@ 和这 3 行建议，不要写别的内容。",
].join("\n");

/**
 * 创作请求用的系统提示词：提示词 + 输出格式的要求。
 * @param {string} persona 提示词（内置的或自己写的）
 * @returns {string} 交给模型的系统提示词
 */
const composeSystem = persona => `${persona}\n\n${FORMAT}`;

/** 模型没给出建议（或给得不够三条）时补上的建议 */
const DEFAULT_REFINEMENTS = ["改成更简短的版本", "换成更正式的语气", "换成更口语化的语气"];
/** 出错、没有真正的内容时用的建议：和 Siri 回答里的 suggestions 一样，三个空字符串 */
const BLANK_REFINEMENTS = ["", "", ""];

/** 单独写着 @@@ 的一行；模型有时会给它加上 Markdown 的加粗、引用符号，一并认 */
const DIVIDER = /^[\s*_`>-]*@{3,}[\s*_`-]*$/;
/** 建议前面可能带的列表符号、引号；后面可能带的引号。中文放在数组里：打包时字符串里的中文会被转义成纯 ASCII，写在正则字面量里则不会 */
const LEADING = new Set(["-", "*", ">", "•", "·", "–", "—", "「", "“", '"', "'", " ", "\t"]);
const TRAILING = new Set(["」", "”", '"', "'", " "]);
/** 编号：1.  1)  1、  1）  1． */
const NUMBERING = new RegExp(`^\\d{1,2}\\s*[.)${["、", "）", "．"].join("")}]\\s*`);
/** 一条建议最多多少个字 */
const MAX_REFINEMENT = 30;

/**
 * 整理一行建议：去掉列表符号、编号、引号，过长的截断。
 * @param {string} line 模型写的一行
 * @returns {string} 整理后的建议；整理完是空的返回空字符串
 */
function cleanRefinement(line) {
	const chars = Array.from(line.trim());
	while (chars.length > 0 && LEADING.has(chars[0])) chars.shift();
	while (chars.length > 0 && TRAILING.has(chars.at(-1))) chars.pop();
	return Array.from(chars.join("").replace(NUMBERING, "").trim()).slice(0, MAX_REFINEMENT).join("");
}

/**
 * 把模型的回答拆成「正文」和「三条修改建议」。
 * 约定的格式是：正文，单独一行 @@@，再是 3 行建议。没有 @@@ 时整段都是正文；建议不够三条时用 DEFAULT_REFINEMENTS 补齐。
 * 以最后一个单独成行的 @@@ 为界，所以正文里即使写了一行 @@@ 也不会被误拆。
 * @param {string} raw 模型的回答
 * @returns {{body:string,refinements:string[]}} 正文（可能为空，调用方要判断）和恰好三条建议
 */
function splitCompose(raw) {
	const lines = raw.trim().split(/\r?\n/);
	const at = lines.findLastIndex(line => DIVIDER.test(line));
	if (at < 0) return { body: lines.join("\n").trim(), refinements: [...DEFAULT_REFINEMENTS] };
	const refinements = [...new Set(lines.slice(at + 1).map(cleanRefinement).filter(Boolean))].slice(0, 3);
	for (const fallback of DEFAULT_REFINEMENTS) if (refinements.length < 3 && !refinements.includes(fallback)) refinements.push(fallback);
	return { body: lines.slice(0, at).join("\n").trim(), refinements };
}

exports["DEFAULT_COMPOSE_PROMPT"]=DEFAULT_COMPOSE_PROMPT;
exports["composeSystem"]=composeSystem;
exports["DEFAULT_REFINEMENTS"]=DEFAULT_REFINEMENTS;
exports["BLANK_REFINEMENTS"]=BLANK_REFINEMENTS;
exports["splitCompose"]=splitCompose;
},
"src/custom.mjs":(exports,require)=>{
/**
 * 自定义服务商：除了内置的几家，还可以在设置面板里添加任意多份，每份有自己的名字、接口格式、地址、密钥、模型，
 * 以及 User-Agent、额外请求头、额外请求体参数这些高级选项。
 *
 * 它们和别的设置一样，是「名称 → 文字」的键值，存在面板的设置里（见 settings.mjs）：
 *   CustomIds             有哪些自定义服务商，用逗号隔开的编号，如 "ab12cd,x9y8z7"（也是显示的顺序）
 *   Custom_<编号>_<项>    这一份的各个设置，项见 CUSTOM_FIELDS
 *   Provider              选用某一份时填 custom:<编号>
 * 这样「用还没保存的设置测试」「先试后存」对它们同样有效，面板的草稿机制也不用为它们另写一套。
 * 它们没有对应的模块参数（JSON、多行文字放不进 Surge 的参数框）。
 */

const {normalizeAzureURL:normalizeAzureURL,normalizeRelayURL:normalizeRelayURL}=require("src/urls.mjs");

const CUSTOM_PREFIX = "custom:";
/** 最多添加多少份 */
const MAX_CUSTOM = 20;
/** 编号：小写字母和数字 */
const ID = /^[a-z0-9]{3,12}$/;

/** 每份自定义服务商有哪些设置项 */
const CUSTOM_FIELDS = ["Name", "Format", "URL", "Key", "Model", "Vision", "UserAgent", "Headers", "Body", "TokensField"];
const FIELD_NAME = new RegExp(`^Custom_([a-z0-9]{3,12})_(${CUSTOM_FIELDS.join("|")})$`);

/**
 * 接口格式。label 是面板里显示的名字；其余是面板里的填写提示：地址框的示例、模型一栏叫什么、底部的说明。
 * 说明一句一行（面板里按换行显示）。
 */
const FORMATS = [
	{
		id: "openai",
		label: "OpenAI 兼容",
		urlPlaceholder: "https://example.com/v1",
		modelTitle: "模型",
		note: "请求发到 /chat/completions，绝大多数服务都是这种格式。\n地址写到 /v1 为止，只写域名会自动补上 /v1。\n自己搭的服务不需要密钥时，密钥可以留空。",
	},
	{
		id: "responses",
		label: "OpenAI Responses",
		urlPlaceholder: "https://api.openai.com/v1",
		modelTitle: "模型",
		note: "请求发到 /responses，适合只提供这个接口的服务。\n地址写到 /v1 为止，只写域名会自动补上 /v1。\n不会让服务商保存对话（store 固定为 false）。",
	},
	{
		id: "anthropic",
		label: "Claude 格式",
		urlPlaceholder: "https://example.com/v1",
		modelTitle: "模型",
		note: "请求发到 /messages，同时带上 x-api-key 和 Authorization 两种认证头。\n地址写到 /v1 为止，只写域名会自动补上 /v1。",
	},
	{
		id: "azure",
		label: "Azure OpenAI",
		urlPlaceholder: "https://资源名.openai.azure.com",
		modelTitle: "部署名",
		note: "地址写资源地址，后面可以加 ?api-version=…，不加就用 2024-10-21。\n这里填的是部署名称，不是模型名。\nAzure 没法列出部署，所以没有「选择」。",
	},
];
const FORMAT_IDS = FORMATS.map(item => item.id);

/** 添加服务商时可以套用的模板。地址是各家官方文档里的接口前缀；本机服务的地址要自己换成电脑的局域网地址 */
const TEMPLATES = [
	{ id: "blank-openai", group: "通用", name: "OpenAI 兼容", format: "openai", url: "", note: "自己填地址，大多数服务都能用" },
	{ id: "blank-claude", group: "通用", name: "Claude 格式", format: "anthropic", url: "", note: "提供 /messages 接口的服务" },
	{ id: "openai-responses", group: "通用", name: "OpenAI Responses", format: "responses", url: "https://api.openai.com/v1", note: "走 /responses 接口" },
	{ id: "azure", group: "通用", name: "Azure OpenAI", format: "azure", url: "", note: "地址是 https://资源名.openai.azure.com，模型处填部署名" },
	{ id: "openrouter", group: "常用服务", name: "OpenRouter", format: "openai", url: "https://openrouter.ai/api/v1", note: "一个密钥用很多家的模型" },
	{ id: "siliconflow", group: "常用服务", name: "硅基流动", format: "openai", url: "https://api.siliconflow.cn/v1", note: "国内，开源模型多" },
	{ id: "dashscope", group: "常用服务", name: "通义千问（百炼）", format: "openai", url: "https://dashscope.aliyuncs.com/compatible-mode/v1", note: "阿里云百炼的兼容模式" },
	{ id: "moonshot", group: "常用服务", name: "Kimi（月之暗面）", format: "openai", url: "https://api.moonshot.cn/v1", note: "国内" },
	{ id: "zhipu", group: "常用服务", name: "智谱 GLM", format: "openai", url: "https://open.bigmodel.cn/api/paas/v4", note: "国内" },
	{ id: "volcengine", group: "常用服务", name: "火山方舟（豆包）", format: "openai", url: "https://ark.cn-beijing.volces.com/api/v3", note: "模型处填模型名或接入点 ID" },
	{ id: "minimax", group: "常用服务", name: "MiniMax（Claude 格式）", format: "anthropic", url: "https://api.minimax.cn/anthropic/v1", note: "国内，用 Claude 格式" },
	{ id: "mistral", group: "常用服务", name: "Mistral", format: "openai", url: "https://api.mistral.ai/v1", note: "" },
	{ id: "groq", group: "常用服务", name: "Groq", format: "openai", url: "https://api.groq.com/openai/v1", note: "速度很快" },
	{ id: "together", group: "常用服务", name: "Together AI", format: "openai", url: "https://api.together.xyz/v1", note: "" },
	{ id: "fireworks", group: "常用服务", name: "Fireworks AI", format: "openai", url: "https://api.fireworks.ai/inference/v1", note: "" },
	{ id: "cerebras", group: "常用服务", name: "Cerebras", format: "openai", url: "https://api.cerebras.ai/v1", note: "速度很快" },
	{ id: "nvidia", group: "常用服务", name: "NVIDIA NIM", format: "openai", url: "https://integrate.api.nvidia.com/v1", note: "" },
	{ id: "huggingface", group: "常用服务", name: "Hugging Face", format: "openai", url: "https://router.huggingface.co/v1", note: "" },
	{ id: "modelscope", group: "常用服务", name: "魔搭 ModelScope", format: "openai", url: "https://api-inference.modelscope.cn/v1", note: "国内" },
	{ id: "ollama", group: "本机", name: "Ollama", format: "openai", url: "", note: "地址填 http://电脑的局域网地址:11434/v1，不需要密钥" },
	{ id: "lmstudio", group: "本机", name: "LM Studio", format: "openai", url: "", note: "地址填 http://电脑的局域网地址:1234/v1，不需要密钥" },
];

const customName = (id, field) => `Custom_${id}_${field}`;

/**
 * 拆开一个设置项的名字。
 * @param {string} name 如 Custom_ab12cd_URL
 * @returns {{id:string,field:string}|null} 不是自定义服务商的设置项时返回 null
 */
function parseCustomName(name) {
	const match = FIELD_NAME.exec(name);
	return match ? { id: match[1], field: match[2] } : null;
}

/**
 * 有哪些自定义服务商：按 CustomIds 里的顺序，去重，认不得的编号忽略，最多 MAX_CUSTOM 份。
 * @param {unknown} raw CustomIds 的值
 * @returns {string[]} 编号
 */
function parseIds(raw) {
	const ids = String(raw ?? "")
		.split(",")
		.map(item => item.trim().toLowerCase())
		.filter(item => ID.test(item));
	return [...new Set(ids)].slice(0, MAX_CUSTOM);
}

const isCustomId = id => ID.test(id);
const customProviderId = id => `${CUSTOM_PREFIX}${id}`;

/**
 * 从 Provider 的值里取出自定义服务商的编号。
 * @param {unknown} value 如 custom:ab12cd
 * @returns {string|null} 编号；不是自定义服务商时返回 null
 */
function parseProviderId(value) {
	const text = String(value ?? "")
		.trim()
		.toLowerCase();
	return text.startsWith(CUSTOM_PREFIX) && ID.test(text.slice(CUSTOM_PREFIX.length)) ? text.slice(CUSTOM_PREFIX.length) : null;
}

/** 请求头的名字：HTTP 允许的字符 */
const HEADER_NAME = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;
/** 这几个头由程序自己管，不让改 */
const RESERVED_HEADERS = ["host", "content-length", "transfer-encoding", "connection"];
const HEADER_LIMIT = { count: 10, name: 60, value: 400 };
const BODY_LIMIT = 4000;
const UNSAFE_KEYS = ["__proto__", "constructor", "prototype"];

/**
 * 整理「额外请求头」：一行一个，写成「名称: 值」，空行忽略。值只能是英文和符号（请求头里不能有中文）。
 * @param {string} raw 用户填的多行文字
 * @returns {{ok:true,value:Record<string,string>}|{ok:false,error:string}} 整理后的请求头，或给用户看的错误说明
 */
function parseHeaders(raw) {
	const value = {};
	const lines = String(raw ?? "")
		.split(/\r?\n/)
		.map((line, index) => ({ line: line.trim(), number: index + 1 }))
		.filter(item => item.line);
	if (lines.length > HEADER_LIMIT.count) return { ok: false, error: `额外请求头最多 ${HEADER_LIMIT.count} 行。` };
	for (const { line, number } of lines) {
		const cut = line.indexOf(":");
		if (cut <= 0) return { ok: false, error: `额外请求头第 ${number} 行要写成「名称: 值」。` };
		const name = line.slice(0, cut).trim();
		const content = line.slice(cut + 1).trim();
		if (!HEADER_NAME.test(name) || name.length > HEADER_LIMIT.name) return { ok: false, error: `额外请求头第 ${number} 行的名称不对，只能用英文字母、数字和 -。` };
		if (RESERVED_HEADERS.includes(name.toLowerCase())) return { ok: false, error: `额外请求头不能设置 ${name}。` };
		if (!/^[\x20-\x7e]*$/.test(content) || content.length > HEADER_LIMIT.value) return { ok: false, error: `额外请求头第 ${number} 行的值只能是英文和符号，最多 ${HEADER_LIMIT.value} 个字。` };
		value[name] = content;
	}
	return { ok: true, value };
}

/**
 * 整理「额外请求体参数」：一个 JSON 对象，发请求时合并进请求体（同名的以这里为准）。
 * @param {string} raw 用户填的 JSON 文字，留空表示没有
 * @returns {{ok:true,value:Record<string,unknown>}|{ok:false,error:string}} 解析后的对象，或给用户看的错误说明
 */
function parseBody(raw) {
	const text = String(raw ?? "").trim();
	if (!text) return { ok: true, value: {} };
	if (text.length > BODY_LIMIT) return { ok: false, error: `额外请求体参数太长了，最多 ${BODY_LIMIT} 个字。` };
	let value;
	try {
		value = JSON.parse(text);
	} catch {
		return { ok: false, error: '额外请求体参数要写成 JSON 对象，例如 {"enable_thinking": false}。' };
	}
	if (!value || typeof value !== "object" || Array.isArray(value)) return { ok: false, error: '额外请求体参数要写成 JSON 对象，例如 {"enable_thinking": false}。' };
	const unsafe = Object.keys(value).find(key => UNSAFE_KEYS.includes(key));
	return unsafe ? { ok: false, error: `额外请求体参数里不能用 ${unsafe}。` } : { ok: true, value };
}

/** 识图能力的三种取值：自动（按「能」处理）、能、不能 */
const VISION_MODES = ["auto", "yes", "no"];
/** 回答长度用哪个字段：空表示按接口格式的默认（max_tokens） */
const TOKEN_FIELDS = ["max_tokens", "max_completion_tokens"];

/**
 * 读出一份自定义服务商的全部设置，缺的项用默认值；不合规矩的请求头和请求体参数当作没有（保存时已经校验过，这里只是兜底）。
 * @param {Record<string, string>} args 当前生效的参数
 * @param {string} id 编号
 * @returns {{id:string,exists:boolean,name:string,format:string,url:string,key:string,model:string,vision:string,userAgent:string,headers:Record<string,string>,body:Record<string,unknown>,tokensField:string}} 这一份的设置；exists 表示 CustomIds 里有没有它
 */
function readCustom(args, id) {
	const text = field => String(args[customName(id, field)] ?? "").trim();
	const headers = parseHeaders(args[customName(id, "Headers")]);
	const body = parseBody(args[customName(id, "Body")]);
	return {
		id,
		exists: parseIds(args.CustomIds).includes(id),
		name: text("Name") || "未命名服务商",
		format: FORMAT_IDS.includes(text("Format")) ? text("Format") : "openai",
		url: text("URL"),
		key: text("Key").replace(/^Bearer\s+/i, ""),
		model: text("Model"),
		vision: VISION_MODES.includes(text("Vision")) ? text("Vision") : "auto",
		userAgent: text("UserAgent"),
		headers: headers.ok ? headers.value : {},
		body: body.ok ? body.value : {},
		tokensField: TOKEN_FIELDS.includes(text("TokensField")) ? text("TokensField") : "",
	};
}

/**
 * 把一份自定义服务商整理成 resolveConfig 要的那几项（地址、格式、模型……）。
 * @param {Record<string, string>} args 当前生效的参数
 * @param {string} id 编号
 * @returns {{ok:true,provider:string,label:string,format:string,baseURL:string,apiVersion?:string,key:string,model:string,vision:boolean,site:string,maxTokensField?:string,userAgent?:string,headers?:object,body?:object,thirdParty:true}|{ok:false,error:string,provider:string,label:string,model:string}} 成功时的配置，或失败的原因
 */
function resolveCustom(args, id) {
	const profile = readCustom(args, id);
	const provider = customProviderId(id);
	const failed = error => ({ ok: false, error, provider, label: profile.exists ? profile.name : "自定义服务商", model: profile.model });
	if (!profile.exists) return failed("找不到这个自定义服务商，可能已经删掉了。请在设置面板的「模型」页重新选一家。");
	const azure = profile.format === "azure";
	const target = azure ? normalizeAzureURL(profile.url) : { baseURL: normalizeRelayURL(profile.url), apiVersion: undefined };
	if (!target?.baseURL) return failed(`${profile.name} 的地址没填，或不是以 http:// 或 https:// 开头。`);
	if (!profile.model) return failed(`${profile.name} 的${azure ? "部署名" : "模型名称"}没填。`);
	const filled = value => (Object.keys(value).length > 0 ? value : undefined);
	return {
		ok: true,
		provider,
		label: profile.name,
		format: profile.format,
		baseURL: target.baseURL,
		...(target.apiVersion && { apiVersion: target.apiVersion }),
		key: profile.key,
		model: profile.model,
		vision: profile.vision !== "no",
		site: /^https?:\/\/[^/]+/i.exec(target.baseURL)?.[0] ?? "",
		maxTokensField: profile.tokensField || undefined,
		userAgent: profile.userAgent || undefined,
		headers: filled(profile.headers),
		body: filled(profile.body),
		thirdParty: true,
	};
}

exports["CUSTOM_PREFIX"]=CUSTOM_PREFIX;
exports["MAX_CUSTOM"]=MAX_CUSTOM;
exports["CUSTOM_FIELDS"]=CUSTOM_FIELDS;
exports["FORMATS"]=FORMATS;
exports["TEMPLATES"]=TEMPLATES;
exports["customName"]=customName;
exports["parseCustomName"]=parseCustomName;
exports["parseIds"]=parseIds;
exports["isCustomId"]=isCustomId;
exports["customProviderId"]=customProviderId;
exports["parseProviderId"]=parseProviderId;
exports["parseHeaders"]=parseHeaders;
exports["parseBody"]=parseBody;
exports["VISION_MODES"]=VISION_MODES;
exports["TOKEN_FIELDS"]=TOKEN_FIELDS;
exports["readCustom"]=readCustom;
exports["resolveCustom"]=resolveCustom;
},
"src/vision.mjs":(exports,require)=>{
/**
 * 视觉智能（用相机对着东西拍一下）：提示词、不能识图时的说明、给回答起标题。
 *
 * 它的请求和 Siri 对话是同一个格式（要的返回也是 content / suggestions / summary），
 * 区别是：用户消息里只有一张照片，没有文字；服务端的真实响应结束时 model 是 qwenapp-apple-vqa-siri。
 */

/** 内置的视觉智能提示词。可以用模块参数 VisionPrompt 或设置面板换成自己的 */
const DEFAULT_VISION_PROMPT = [
	"你是 iPhone 视觉智能背后的助手。用户用相机对着某样东西拍了一张照片，通常不会再说话。",
	"先说明图里主要是什么；认得出具体的物品、商品、地点、动植物、作品，就给出名称，再补几条有用的信息，比如特点、用途、大概价格、注意事项。",
	"图里有文字就读出来；是外文的，附上中文翻译。是菜单、说明书、路牌这类，说明它在讲什么。",
	"用户接着提问时，针对照片和前面的对话回答，不要把整张图再说一遍。",
	"回答简洁，分成短段落。不要寒暄，不要说「根据图片」「从图中可以看出」这类套话，不要使用 emoji。",
	"看不清或无法确定时如实说明，不要编造。",
].join("\n");

/**
 * 当前模型不能识图时，直接显示给用户的说明（不去问模型：问了也只会得到一句「我看不到图片」）。
 * @param {{label:string,model:string}} cfg resolveConfig 的成功结果
 * @returns {string} 分行的说明
 */
const noVisionText = cfg => ["当前的模型不能识图", `服务商：${cfg.label} · ${cfg.model}`, "视觉智能需要能识图的模型，Grok、Claude、ChatGPT、Gemini 和 DeepSeek 的 deepseek-flash 都可以。", "也可以在设置面板的「接管」里关掉「视觉智能」，让它交给千问。"].join("\n");

/** 标题里不要的符号：Markdown 的加粗、标题、引用、代码、分割线 */
const MARKDOWN = /[*#>`_~-]+/g;
/** 一句话的结尾。中文标点放在数组里再拼成正则：打包时字符串里的中文会被转义成纯 ASCII，写在正则字面量里则不会 */
const SENTENCE_END = new RegExp(`[${["。", "！", "？", "；", ".", "!", "?"].join("")}]`);

/**
 * 给视觉智能的回答起个标题（响应里的 summary）：取第一句话，去掉 Markdown 符号，最多 20 个字。
 * @param {string} text 模型的回答
 * @returns {string} 标题；回答里什么都没有时是「视觉智能」
 */
function visionSummary(text) {
	const line =
		text
			.split("\n")
			.map(item => item.replace(MARKDOWN, "").trim())
			.find(Boolean) ?? "";
	return Array.from(line.split(SENTENCE_END)[0].trim()).slice(0, 20).join("") || "视觉智能";
}

exports["DEFAULT_VISION_PROMPT"]=DEFAULT_VISION_PROMPT;
exports["noVisionText"]=noVisionText;
exports["visionSummary"]=visionSummary;
},
"src/providers.mjs":(exports,require)=>{
const {customProviderId:customProviderId,parseProviderId:parseProviderId}=require("src/custom.mjs");

/**
 * 内置服务商表。想再兼容一家，在这里加一行即可（OpenAI 兼容的也可以直接用 relay）。
 *
 * - format "openai"：OpenAI 兼容接口（/chat/completions），绝大多数服务商都是这种
 * - format "anthropic"：Claude 的 Messages 接口（/messages）
 * - arg：模块参数的前缀，如 Grok → GrokKey / GrokModel
 * - vision：模型能否看图。为 false 时，图片会先被换成一句文字说明，避免模型瞎编
 * - textOnly：能看图的服务商里，个别不能看图的型号（模型名匹配就当不能识图）
 * - body：对话请求里固定带的额外参数，参数是模型名，返回 {} 表示不带
 * - site：响应里 continue_url 指向的网页（继续对话的入口）
 * - maxTokensField：设置「最多生成多少 token」时用的字段名，默认 max_tokens
 * - image：这家有画图接口，一般是 OpenAI 风格的 /images/generations（Gemini 例外，走原生接口，见 image.mjs）。
 *   model 是默认模型名，body(model) 返回各家需要额外带的参数。画图和对话共用同一家的密钥
 * - thirdParty：第三方中转（不是官方服务）。Claude 格式时认证头两种都带，见 llm.mjs 的 authHeaders
 *
 * 除了这里的内置服务商，还可以在设置面板里添加自定义服务商（见 custom.mjs），Provider 填 custom:<编号>。
 */
const PROVIDERS = {
	grok: {
		label: "Grok",
		arg: "Grok",
		format: "openai",
		baseURL: "https://api.x.ai/v1",
		model: "grok-4.7",
		vision: true,
		// 默认强度 high 很慢（官方示例 15 到 47 秒，low 只要 2 到 9 秒）；grok-4.3 到 4.7 都认 reasoning_effort
		body: model => (/^grok-4\.[3-7]$/i.test(model) ? { reasoning_effort: "low" } : {}),
		site: "https://grok.com",
		// max_tokens 已弃用；max_completion_tokens 只限可见的回答，不把推理算进去
		maxTokensField: "max_completion_tokens",
		image: { model: "grok-imagine-image-2.0" },
	},
	claude: { label: "Claude", arg: "Claude", format: "anthropic", baseURL: "https://api.anthropic.com/v1", model: "claude-sonnet-5-5", vision: true, site: "https://claude.ai" },
	openai: {
		label: "ChatGPT",
		arg: "OpenAI",
		format: "openai",
		baseURL: "https://api.openai.com/v1",
		model: "gpt-6-luna",
		vision: true,
		// Chat Completions 里 GPT-6 系列只有 reasoning_effort 为 none 才能带工具（画图要用）；gpt-6.2-sol 等拒收 none，所以只给 luna 带
		body: model => (/^gpt-6-luna$/i.test(model) ? { reasoning_effort: "none" } : {}),
		site: "https://chatgpt.com",
		maxTokensField: "max_completion_tokens",
		// gpt-image 系列默认返回很大的 PNG，改成 JPEG 才放得进 Surge 的本地存储
		image: { model: "gpt-image-2.6-flare", body: model => (model.startsWith("gpt-image") ? { output_format: "jpeg" } : {}) },
	},
	gemini: {
		label: "Gemini",
		arg: "Gemini",
		format: "openai",
		baseURL: "https://generativelanguage.googleapis.com/v1beta/openai",
		model: "gemini-3.5-flash-lite",
		vision: true,
		site: "https://gemini.google.com",
		image: { model: "gemini-nano-banana-3" },
	},
	deepseek: {
		label: "DeepSeek",
		arg: "DeepSeek",
		format: "openai",
		baseURL: "https://api.deepseek.com/v1",
		model: "deepseek-flash",
		vision: true,
		textOnly: /^deepseek-v4-pro/i,
		// 默认开思考，而带工具的请求要回传全部历史思考内容，否则 400；关掉思考，和原来的 deepseek-chat 一样
		body: () => ({ thinking: { type: "disabled" } }),
		site: "https://chat.deepseek.com",
	},
	// 地址、格式、模型名都由用户在模块参数里填
	relay: { label: "中转", arg: "Relay", format: "openai", baseURL: "", model: "", vision: true, site: "", image: { model: "" }, thirdParty: true },
};

/** 没填 Provider 时用哪一家 */
const DEFAULT_PROVIDER = "openai";

/** 常见的别名 */
const ALIASES = { xai: "grok", anthropic: "claude", gpt: "openai", chatgpt: "openai", google: "gemini", custom: "relay", 中转: "relay" };

/**
 * 把用户填的服务商名字规范成内置名称，或者 custom:<编号>（自定义服务商，在不在由 resolveConfig 再查）。
 * @param {string} value 用户填写的值，不区分大小写
 * @returns {string|null} 内置名称或 custom:<编号>；不认识时返回 null
 */
function resolveProviderName(value) {
	const name = String(value ?? "")
		.trim()
		.toLowerCase();
	const custom = parseProviderId(name);
	if (custom) return customProviderId(custom);
	const resolved = Object.hasOwn(ALIASES, name) ? ALIASES[name] : name;
	return Object.hasOwn(PROVIDERS, resolved) ? resolved : null;
}

exports["PROVIDERS"]=PROVIDERS;
exports["DEFAULT_PROVIDER"]=DEFAULT_PROVIDER;
exports["resolveProviderName"]=resolveProviderName;
},
"src/config.mjs":(exports,require)=>{
const {effectiveEffort:effectiveEffort}=require("src/latest-openai.mjs");
const {DEFAULT_COMPOSE_PROMPT:DEFAULT_COMPOSE_PROMPT}=require("src/compose.mjs");
const {customProviderId:customProviderId,parseProviderId:parseProviderId,readCustom:readCustom,resolveCustom:resolveCustom}=require("src/custom.mjs");
const {DEFAULT_VISION_PROMPT:DEFAULT_VISION_PROMPT}=require("src/vision.mjs");
const {DEFAULT_PROVIDER:DEFAULT_PROVIDER,PROVIDERS:PROVIDERS,resolveProviderName:resolveProviderName}=require("src/providers.mjs");
const {isGeminiURL:isGeminiURL,normalizeRelayURL:normalizeRelayURL}=require("src/urls.mjs");



/** 内置系统提示词的几个片段（Siri 请求本身不带提示词，人设在千问服务端） */
const PROMPT_BASE = ["你是 iPhone 上 Siri 背后的智能助手。用户用什么语言提问就用什么语言回答，直接给出结果，不要寒暄和自我介绍。", "回答排版简洁，不要使用 emoji。", "写作类请求（小说、文章、文案等）直接写出完整内容，不要先反问需求。"];
const PROMPT_TRIGGER = "用户是对 Siri 说「问千问」「让千问……」「帮我问千问……」这类话来唤起你的。这只是唤起方式，请忽略这些说法，直接回答问题本身，不要说你没法向千问提问。";
const PROMPT_TIME = "回答日期、星期、时间、节日、农历之类的问题时，以系统提示最后给出的「当前时间」为准，那是用户手机上的时间。";
const PROMPT_DRAW ="用户要求画图、生成图片、换一张图时，调用 generate_image 工具。";
const PROMPT_NO_DRAW = "你不能直接画图。用户要求画图时，如实说明，并给一段可以交给绘图工具的提示词。";
const PROMPT_VIDEO = "用户要求生成视频时，说明目前无法生成视频，并给一段可以交给视频工具的提示词。";
const PROMPT_IMAGE_NOTICE = "如果用户消息里出现「[图片：…]」这样的占位说明，说明你看不到图片，请如实告诉用户，不要编造图片内容。";

/**
 * 生成内置系统提示词。
 * @param {boolean} canDraw 是否配置了画图
 * @returns {string} 提示词
 */
const defaultSystemPrompt = canDraw => [...PROMPT_BASE, PROMPT_TRIGGER, PROMPT_TIME, canDraw ? PROMPT_DRAW : PROMPT_NO_DRAW, PROMPT_VIDEO, PROMPT_IMAGE_NOTICE].join("\n");

/** 账号名默认显示什么：模型名和余额（没有余额的服务商只显示模型名） */
const DEFAULT_ACCOUNT_TEXT = "{model} · {balance}";

/** 等待模型的时间（秒）：默认值与允许范围。上限要小于模块里脚本自身的超时（120 秒） */
const TIMEOUT = { default: 60, min: 10, max: 110 };

/**
 * 模块模板把每个值都包成 Key="值"，并用 & 连接。
 * 按「引号 + 下一个 &Key=」来切分，所以值里可以放 & = % + 这些字符，不会被截断。
 */
const PAIR = /(?:^|&)([A-Za-z_][A-Za-z0-9_]*)="([\s\S]*?)"(?=&[A-Za-z_][A-Za-z0-9_]*="|$)/g;

/**
 * 清理一个参数值：去掉首尾空白，剥掉最外层的一对引号
 * （Surge 可能把默认值自带的引号也带进来，变成 ""值""），未替换的 {{{占位符}}} 当作空。
 * @param {unknown} value 原始值
 * @returns {string} 清理后的字符串
 */
const clean = value => {
	const text = String(value ?? "")
		.trim()
		.replace(/^"([\s\S]*)"$/, "$1")
		.trim();
	return /^\{\{\{.*\}\}\}$/.test(text) ? "" : text;
};

/** 对象形式的参数：值清理成文字，开关的 true / false 变成 1 / 0（同 Surge 参数表里开关的写法） */
const fromObject = object => Object.fromEntries(Object.entries(object).map(([key, value]) => [key, clean(typeof value === "boolean" ? Number(value) : value)]));

/** Stash 把参数打成 JSON 文本：{"Provider":"grok","EnableChat":true,…}；不是 JSON 对象返回 null */
function jsonObject(text) {
	if (!text.trimStart().startsWith("{")) return null;
	try {
		const value = JSON.parse(text);
		return value && typeof value === "object" && !Array.isArray(value) ? value : null;
	} catch {
		return null;
	}
}

/**
 * 解析脚本收到的 `$argument`。
 * 为什么不用 util 的 qs.parse：它会截断含 = 的值，遇到单独的 % 还会抛错，见 src/deps.mjs。
 * @param {string|Record<string, unknown>|undefined} raw Surge 传来的字符串、Stash 的 JSON 文本，或 Loon 的对象形式
 * @returns {Record<string, string>} 参数名 → 值
 */
function parseArgument(raw) {
	if (raw && typeof raw === "object") return fromObject(raw);
	const text = typeof raw === "string" ? raw : "";
	const json = jsonObject(text);
	if (json) return fromObject(json);
	const result = {};
	for (const match of text.matchAll(PAIR)) result[match[1]] = clean(match[2]);
	// 没有引号的写法（如在脚本编辑器里手动试跑）：a=1&b=2；像 JSON 又解不开的（Stash 没把参数代进去）不拆
	if (text && Object.keys(result).length === 0 && !text.trimStart().startsWith("{")) {
		for (const part of text.split("&")) {
			const index = part.indexOf("=");
			if (index > 0) result[part.slice(0, index).trim()] = clean(part.slice(index + 1));
		}
	}
	return result;
}

/** 能画图的内置服务商名称（自定义服务商另算：OpenAI 兼容和 Responses 格式的都能画图） */
const IMAGE_PROVIDERS = Object.keys(PROVIDERS).filter(name => PROVIDERS[name].image);

/** Imagen 已从 Gemini API 下线，发过去只会 404；Google 的地址配了 imagen 模型时，直接说明该换什么 */
const imagenGone = (baseURL, model) => (isGeminiURL(baseURL) && /^(?:models\/)?imagen/i.test(model) ? "Imagen 系列已经从 Gemini API 下线，请把绘图模型（ImageModel）改成 gemini-nano-banana-3。" : "");

/**
 * 整理画图配置。画图和对话共用同一家的密钥，所以只需要再选「谁来画」和模型名。
 * @param {Record<string, string>} args 参数
 * @returns {null|{ok:true,provider:string,label:string,baseURL:string,key:string,model:string,extra:object,userAgent?:string,headers?:object}|{ok:false,error:string}} null 表示没开画图
 */
function resolveImage(args) {
	const text = key => args[key] ?? "";
	const raw = text("ImageProvider");
	if (!raw) return null;
	const name = resolveProviderName(raw);
	const customId = name && parseProviderId(name);
	if (customId) return resolveCustomImage(args, customId);
	const preset = name && PROVIDERS[name];
	if (!preset?.image) return { ok: false, error: `ImageProvider 填得不对（${raw}）。可以填：${IMAGE_PROVIDERS.join("、")}，留空表示不画图。` };

	const model = text("ImageModel") || preset.image.model;
	const key = text(`${preset.arg}Key`).replace(/^Bearer\s+/i, "");
	const baseURL = name === "relay" ? normalizeRelayURL(text("RelayURL")) : preset.baseURL;
	const failed = error => ({ ok: false, error, label: preset.label });
	if (!baseURL) return failed("画图用的中转地址（RelayURL）没填，或不是以 http:// 或 https:// 开头。");
	if (!model) return failed("画图的模型名称（ImageModel）没填。");
	const gone = imagenGone(baseURL, model);
	if (gone) return failed(gone);
	if (!key && name !== "relay") return failed(`${preset.label} 的密钥（${preset.arg}Key）没填，画图要用它。`);
	return { ok: true, provider: name, label: preset.label, baseURL, key, model, extra: preset.image.body?.(model) ?? {} };
}

/**
 * 用自定义服务商画图：地址、密钥、请求头用它自己的，模型名取 ImageModel。
 * @param {Record<string, string>} args 参数
 * @param {string} id 自定义服务商的编号
 * @returns {{ok:true,provider:string,label:string,baseURL:string,key:string,model:string,extra:object,userAgent?:string,headers?:object}|{ok:false,error:string,label:string}} 画图配置
 */
function resolveCustomImage(args, id) {
	const profile = readCustom(args, id);
	const failed = error => ({ ok: false, error, label: profile.exists ? profile.name : "自定义服务商" });
	if (!profile.exists) return failed("画图用的自定义服务商找不到了，可能已经删掉了。请在设置面板的「模型」页重新选。");
	if (!["openai", "responses"].includes(profile.format)) return failed(`${profile.name} 的接口格式不能画图，画图要选 OpenAI 兼容或 OpenAI Responses 格式的服务商。`);
	const baseURL = normalizeRelayURL(profile.url);
	if (!baseURL) return failed(`${profile.name} 的地址没填，或不是以 http:// 或 https:// 开头。`);
	const model = (args.ImageModel ?? "").trim();
	if (!model) return failed("画图的模型名称（ImageModel）没填。");
	const gone = imagenGone(baseURL, model);
	if (gone) return failed(gone);
	return {
		ok: true,
		provider: customProviderId(id),
		label: profile.name,
		baseURL,
		key: profile.key,
		model,
		extra: {},
		...(profile.userAgent && { userAgent: profile.userAgent }),
		...(Object.keys(profile.headers).length > 0 && { headers: profile.headers }),
	};
}

/**
 * 只整理绘图配置，不要求对话配置完整。设置面板单独测试绘图、列出绘图模型时用。
 * @param {Record<string, string>} args 参数
 * @returns {ReturnType<typeof resolveImage>} 和 resolveConfig(args).image 一样：null 表示没开画图
 */
const resolveImageConfig = args => resolveImage(args);

/**
 * 内置服务商的地址、格式、模型和密钥。
 * @param {string} name PROVIDERS 里的名称
 * @param {(key: string) => string} text 读取参数
 * @returns {object} 成功时 { ok: true, provider, label, format, baseURL, key, model, vision, site, maxTokensField, thirdParty }（预设带 body 时还有 body）；失败时 { ok: false, error, provider, label, model }
 */
function resolveBuiltin(name, text) {
	const preset = PROVIDERS[name];
	const model = text(`${preset.arg}Model`) || preset.model;
	const key = text(`${preset.arg}Key`).replace(/^Bearer\s+/i, "");
	const failed = error => ({ ok: false, error, provider: name, label: preset.label, model });
	const body = preset.body?.(model) ?? {};

	let baseURL = preset.baseURL;
	let format = preset.format;
	if (name === "relay") {
		baseURL = normalizeRelayURL(text("RelayURL"));
		if (!baseURL) return failed("中转地址（RelayURL）没填，或不是以 http:// 或 https:// 开头。");
		const raw = text("RelayFormat").toLowerCase() || "openai";
		if (!["openai", "anthropic", "claude"].includes(raw)) return failed(`RelayFormat 只能填 openai 或 anthropic，现在是「${raw}」。`);
		format = raw === "openai" ? "openai" : "anthropic";
	}
	if (!model) return failed(`${preset.label} 的模型名称（${preset.arg}Model）没填。`);
	// 自己部署的中转可能不需要密钥，只有官方服务商必须填
	if (!key && name !== "relay") return failed(`${preset.label} 的密钥（${preset.arg}Key）没填。`);
	return {
		ok: true,
		provider: name,
		label: preset.label,
		format,
		baseURL,
		key,
		model,
		vision: preset.vision && !preset.textOnly?.test(model),
		site: name === "relay" ? (/^https?:\/\/[^/]+/i.exec(baseURL)?.[0] ?? "") : preset.site,
		maxTokensField: preset.maxTokensField,
		thirdParty: preset.thirdParty === true,
		...(Object.keys(body).length > 0 && { body }),
	};
}

/**
 * 把参数整理成一份可直接用的配置。
 * @param {Record<string, string>} args parseArgument 的结果（再加上设置面板里保存的）
 * @returns {object} 成功时 { ok: true, provider, label, format, baseURL, key, model, vision, site, maxTokensField, thirdParty, maxTokens, timeout, policy, system, composePrompt, visionPrompt, image, accountText }，
 *   自定义服务商还可能有 apiVersion（Azure）、userAgent、headers、body；
 *   失败时 { ok: false, error, provider?, label?, model? }（面板和 Siri 里直接显示 error）
 */
function resolveConfig(args) {
	const text = key => args[key] ?? "";
	const name = resolveProviderName(text("Provider") || DEFAULT_PROVIDER);
	if (!name) return { ok: false, error: `Provider 填得不对（${text("Provider")}）。可以填：${Object.keys(PROVIDERS).join("、")}` };

	const customId = parseProviderId(name);
	const base = customId ? resolveCustom(args, customId) : resolveBuiltin(name, text);
	if (!base.ok) return base;

	if (name === "openai") {
		const effort = effectiveEffort(base.model, text("OpenAIReasoning") || "legacy");
		const body = {...base.body};
		delete body.reasoning_effort;
		if (effort !== undefined) body.reasoning_effort = effort;
		base.body = body;
	}
	const image = resolveImage(args);
	const maxTokens = Number.parseInt(text("MaxTokens"), 10);
	return {
		...base,
		maxTokens: maxTokens > 0 ? maxTokens : undefined,
		timeout: Math.min(TIMEOUT.max, Math.max(TIMEOUT.min, Number.parseInt(text("Timeout"), 10) || TIMEOUT.default)),
		policy: text("Policy") || undefined,
		system: text("SystemPrompt") || defaultSystemPrompt(image?.ok === true),
		composePrompt: text("ComposePrompt") || DEFAULT_COMPOSE_PROMPT,
		visionPrompt: text("VisionPrompt") || DEFAULT_VISION_PROMPT,
		image,
		webSearch: name === "openai" && base.baseURL === "https://api.openai.com/v1" && (text("WebSearch") || "auto") === "auto",
		voiceStyle: text("VoiceStyle") === "on",
		accountText: text("AccountText") || DEFAULT_ACCOUNT_TEXT,
	};
}

/**
 * 把密钥遮成 `sk-a…wxyz` 的样子，用于面板和日志。
 * @param {string} key 密钥
 * @returns {string} 遮蔽后的文本；太短时只说「已填写」
 */
function maskKey(key) {
	return key.length > 12 ? `${key.slice(0, 4)}…${key.slice(-4)}` : "已填写";
}

exports["normalizeRelayURL"]=normalizeRelayURL;
exports["defaultSystemPrompt"]=defaultSystemPrompt;
exports["DEFAULT_ACCOUNT_TEXT"]=DEFAULT_ACCOUNT_TEXT;
exports["TIMEOUT"]=TIMEOUT;
exports["parseArgument"]=parseArgument;
exports["IMAGE_PROVIDERS"]=IMAGE_PROVIDERS;
exports["resolveImageConfig"]=resolveImageConfig;
exports["resolveConfig"]=resolveConfig;
exports["maskKey"]=maskKey;
},
"src/features.mjs":(exports,require)=>{
/**
 * 接管项：模块替换掉的几类请求。
 *
 * iOS 里不同的功能向千问发请求时，User-Agent 里会写明自己是谁，抓包里看到的有三种：
 *   Siri (iPhone - Version 27.3.0)                 Siri 对话
 *   WritingTools (iPhone - Version 27.3.0)         写作工具里的「撰写」
 *   VisualIntelligence (iPhone - Version 27.3.0)   视觉智能（相机识图）
 * 所以按 User-Agent 的开头来认，版本号不管。User-Agent 没认出来时，再看请求体里的
 * response_configuration_group_id（siri.…、compose_…、siri.visualIntelligence…）。
 *
 * 每一项都有开关：打开 = 用你设置的模型处理；关闭 = 原样交给千问。默认全部打开。
 * 另外「设置页账号名」不是模型请求，而是 iOS 设置里千问账号信息的接口，也能单独开关。
 */

/**
 * 认得出的几类请求。顺序有讲究：视觉智能的 group id 也以 siri. 开头，所以要排在 Siri 对话前面。
 * 说明文字一句一行，会原样显示在设置面板里。
 */
const FEATURES = [
	{
		id: "vision",
		arg: "EnableVision",
		name: "视觉智能",
		agent: "VisualIntelligence",
		userAgent: /^VisualIntelligence\b/i,
		group: /visualintelligence/i,
		summary: "用相机对着东西拍一下，让 iPhone 告诉你这是什么。",
		on: "打开：由你设置的模型识图并说明。这个模型必须能识图。",
		off: "关闭：原样交给千问。",
	},
	{
		id: "compose",
		arg: "EnableCompose",
		name: "写作工具",
		agent: "WritingTools",
		userAgent: /^WritingTools\b/i,
		group: /^compose/i,
		summary: "在备忘录、邮件、信息等里使用「写作工具」的「撰写」，让千问替你写文字。",
		on: "打开：由你设置的模型来写，并给出三条修改建议。",
		off: "关闭：原样交给千问。",
	},
	{
		id: "chat",
		arg: "EnableChat",
		name: "Siri 对话",
		agent: "Siri",
		userAgent: /^Siri\b/i,
		group: /^siri\./i,
		summary: "对 Siri 说「问千问……」「让千问……」这类话，Siri 会把问题交给千问回答。",
		on: "打开：由你设置的模型回答，还能画图。",
		off: "关闭：原样交给千问，和没装模块时一样。",
	},
	{
		id: "account",
		arg: "EnableAccount",
		name: "设置页账号名",
		agent: "",
		summary: "iOS 设置里千问的账号，原来显示的是手机号。",
		on: "打开：改成「模型名 · 余额」。",
		off: "关闭：显示千问原来的账号。",
	},
];

/** 功能 id → 名字，如 compose → 写作工具 */
const FEATURE_NAMES = Object.freeze(Object.fromEntries(FEATURES.map(({ id, name }) => [id, name])));

/** 认不出是哪一类时，按 Siri 对话处理（和只有这一种请求的时候一样） */
const FALLBACK = "chat";

/**
 * 判断一条发往千问对话接口的请求是哪一类功能发的。
 * @param {string} userAgent 请求头里的 User-Agent
 * @param {object} [body] 请求体 JSON（User-Agent 认不出来时才看它）
 * @returns {"chat"|"compose"|"vision"} 功能 id
 */
function identifyFeature(userAgent, body) {
	const agent = String(userAgent ?? "").trim();
	const byAgent = FEATURES.find(feature => feature.userAgent?.test(agent));
	if (byAgent) return byAgent.id;
	const group = String(body?.configuration?.response_configuration_group_id ?? "");
	return FEATURES.find(feature => feature.group?.test(group))?.id ?? FALLBACK;
}

/**
 * 这一类功能是不是打开着。没填、填空、填别的都当成打开，只有明确是 0 才算关闭。
 * @param {Record<string, string>} args 当前生效的参数
 * @param {string} id 功能 id
 * @returns {boolean} 打开着返回 true
 */
function isEnabled(args, id) {
	const feature = FEATURES.find(item => item.id === id);
	return feature ? args[feature.arg] !== "0" : true;
}

/**
 * 给设置面板用的清单：每一项的名字、说明、识别依据、现在开没开。
 * @param {Record<string, string>} args 当前生效的参数
 * @returns {{id:string,arg:string,name:string,summary:string,on:string,off:string,basis:string,enabled:boolean}[]} 清单
 */
const describeFeatures = args =>
	FEATURES.map(({ id, arg, name, agent, summary, on, off }) => ({
		id,
		arg,
		name,
		summary,
		on,
		off,
		basis: agent ? `请求的 User-Agent 以 ${agent} 开头` : "请求账号信息的接口",
		enabled: isEnabled(args, id),
	}));

exports["FEATURES"]=FEATURES;
exports["FEATURE_NAMES"]=FEATURE_NAMES;
exports["identifyFeature"]=identifyFeature;
exports["isEnabled"]=isEnabled;
exports["describeFeatures"]=describeFeatures;
},
"src/bytes.mjs":(exports,require)=>{
/**
 * 字节与 base64、图片格式识别。不依赖 atob / btoa / Buffer / TextDecoder，Surge 的各个脚本引擎里都能用。
 */

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
/** 字符 → 6 位数值；同时接受 URL 安全写法的 - 和 _。不是 base64 的字符（空白、换行、= 补位）是 255 */
const LOOKUP = (() => {
	const table = new Uint8Array(128).fill(255);
	for (let i = 0; i < ALPHABET.length; i++) table[ALPHABET.charCodeAt(i)] = i;
	table[45] = 62;
	table[95] = 63;
	return table;
})();

/** 一个字符的 6 位数值；不是 base64 字符（含非 ASCII）时是 255 */
const sextet = code => (code < 128 ? LOOKUP[code] : 255);

/**
 * 字节 → base64 文本。
 * @param {Uint8Array} bytes 原始字节
 * @returns {string} 带 = 补位的 base64
 */
function bytesToBase64(bytes) {
	const parts = [];
	const total = bytes.length;
	// 每 3000 字节攒一段再拼接，避免一个字符一个字符地拼超长字符串
	for (let start = 0; start < total; start += 3000) {
		let piece = "";
		const end = Math.min(start + 3000, total);
		for (let i = start; i < end; i += 3) {
			const a = bytes[i];
			const b = i + 1 < total ? bytes[i + 1] : 0;
			const c = i + 2 < total ? bytes[i + 2] : 0;
			piece += ALPHABET[a >> 2] + ALPHABET[((a & 3) << 4) | (b >> 4)] + (i + 1 < total ? ALPHABET[((b & 15) << 2) | (c >> 6)] : "=") + (i + 2 < total ? ALPHABET[c & 63] : "=");
		}
		parts.push(piece);
	}
	return parts.join("");
}

/**
 * base64 文本 → 字节。空白、换行、= 补位都会被忽略，也接受 URL 安全写法。
 * 边读边跳过，不先生成一份清洗过的长字符串：几 MB 的图片多一份拷贝，手机上的脚本内存就吃紧了。
 * @param {string} text base64 文本
 * @returns {Uint8Array} 解码后的字节
 */
function base64ToBytes(text) {
	let valid = 0;
	for (let i = 0; i < text.length; i++) if (sextet(text.charCodeAt(i)) !== 255) valid++;
	const out = new Uint8Array(Math.floor((valid * 3) / 4));
	let written = 0;
	let buffer = 0;
	let bits = 0;
	for (let i = 0; i < text.length; i++) {
		const value = sextet(text.charCodeAt(i));
		if (value === 255) continue;
		buffer = (buffer << 6) | value;
		bits += 6;
		if (bits >= 8) {
			bits -= 8;
			out[written++] = (buffer >> bits) & 0xff;
			buffer &= (1 << bits) - 1;
		}
	}
	return out;
}

/**
 * 随机的十六进制字符串，用作各种 ID。不涉及安全，所以直接用 Math.random。
 * @param {number} length 字符数
 * @returns {string} 小写十六进制
 */
const randomHex = length => {
	const data=new Uint8Array(Math.ceil(length/2));
	if(typeof globalThis.crypto?.getRandomValues==="function"){
		globalThis.crypto.getRandomValues(data);
		return Array.from(data,b=>b.toString(16).padStart(2,"0")).join("").slice(0,length);
	}
	return Array.from({ length }, () => Math.floor(Math.random() * 16).toString(16)).join("");
};

/** 图片格式 → 文件扩展名 */
const EXTENSIONS = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

/**
 * 看字节头识别图片格式，并读出宽高（Siri 要用它来排版）。
 * 支持 PNG、JPEG、WebP；认不出来时按 PNG、1024×1024 处理。
 * @param {Uint8Array} bytes 图片字节
 * @returns {{mime:string,ext:string,width:number,height:number,known:boolean}} 格式信息；known 为 false 表示没认出来
 */
function describeImage(bytes) {
	const be32 = i => ((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0;
	const be16 = i => (bytes[i] << 8) | bytes[i + 1];
	const le16 = i => bytes[i] | (bytes[i + 1] << 8);
	const le24 = i => bytes[i] | (bytes[i + 1] << 8) | (bytes[i + 2] << 16);
	const ascii = (i, length) => String.fromCharCode(...bytes.subarray(i, i + length));
	const result = (mime, width, height) => ({ mime, ext: EXTENSIONS[mime], width, height, known: true });

	// PNG：8 字节签名，宽高在 IHDR 里
	if (bytes.length >= 24 && bytes[0] === 0x89 && ascii(1, 3) === "PNG") return result("image/png", be32(16), be32(20));

	// JPEG：FF D8 开头，逐段找 SOF 标记（C0~CF，去掉 C4 / C8 / CC）
	if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
		let i = 2;
		while (i + 9 < bytes.length) {
			if (bytes[i] !== 0xff) {
				i++;
				continue;
			}
			const marker = bytes[i + 1];
			if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) return result("image/jpeg", be16(i + 7), be16(i + 5));
			i += marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7) ? 2 : 2 + be16(i + 2);
		}
		return result("image/jpeg", 1024, 1024);
	}

	// WebP：RIFF....WEBP，后面是 VP8X / VP8L / VP8 三种之一
	if (bytes.length >= 30 && ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") {
		const kind = ascii(12, 4);
		if (kind === "VP8X") return result("image/webp", 1 + le24(24), 1 + le24(27));
		if (kind === "VP8L") return result("image/webp", 1 + (((bytes[22] & 0x3f) << 8) | bytes[21]), 1 + (((bytes[24] & 0x0f) << 10) | (bytes[23] << 2) | ((bytes[22] & 0xc0) >> 6)));
		if (kind === "VP8 ") return result("image/webp", le16(26) & 0x3fff, le16(28) & 0x3fff);
		return result("image/webp", 1024, 1024);
	}

	return { mime: "image/png", ext: "png", width: 1024, height: 1024, known: false };
}

exports["bytesToBase64"]=bytesToBase64;
exports["base64ToBytes"]=base64ToBytes;
exports["randomHex"]=randomHex;
exports["describeImage"]=describeImage;
},
"src/platform.mjs":(exports,require)=>{
const {$app:$app}=require("src/deps.mjs");

/** 当前运行的代理工具；认不出来（Node 里跑测试、本地预览）时按 Surge */
const APP = ["Loon", "Stash", "Quantumult X"].includes($app) ? $app : "Surge";

/** 配置存放的地方：Surge 是模块参数，Loon 是插件参数，Stash 是覆写参数，Quantumult X 没有参数，只有设置面板 */
const PARAMS = { Surge: "模块参数", Loon: "插件参数", Stash: "覆写参数" }[APP] ?? "设置面板";

/** 缺配置时告诉用户去哪里补（Stash 5.0 以前没有覆写参数，所以也提设置面板） */
const FIX_HINT =
	{
		Surge: "请在 Surge 的模块参数里补上。",
		Loon: "请在 Loon 的插件参数里补上。",
		Stash: "请在 Stash 的覆写参数里补上，或在设置面板里补上（iOS 设置 > 千问 > 反馈与申诉）。",
	}[APP] ?? "请在设置面板里补上（iOS 设置 > 千问 > 反馈与申诉）。";

exports["APP"]=APP;
exports["PARAMS"]=PARAMS;
exports["FIX_HINT"]=FIX_HINT;
},
"src/state.mjs":(exports,require)=>{
const {Storage:Storage}=require("src/deps.mjs");
const {APP:APP}=require("src/platform.mjs");

/** 持久化键名：请求脚本写入，面板脚本读取（Surge 里不同脚本共享数据必须用同一个显式键名） */
const KEY = "SiriLLM";
/** 图片存在 SiriLLMImage_<id>，值是 { mime, b64 }；大图拆成几块，后面的块存在 SiriLLMImage_<id>_<序号>，值是 { b64 } */
const IMAGE_PREFIX = "SiriLLMImage_";
/** 每块 b64 的字符数（4 的倍数）。Surge 单个存储值最大 4MB，留足余量 */
const CHUNK_CHARS = 3_000_000;
/** 一张图最多拆几块 */
const MAX_CHUNKS = 4;
/** 本地最多留几张图、所有图加起来最多几块 */
const KEEP_IMAGES = 5;
const KEEP_CHUNKS = 6;
/** 请求记录最多留几条（设置面板的「最近请求」用） */
const KEEP_HISTORY = 20;

/**
 * 读取已保存的状态。
 * @returns {{last?:object,test?:object,balance?:object,images?:{id:string,n:number}[],history?:object[],ok?:number,fail?:number,passed?:number}} 没有数据时是空对象
 */
function readState() {
	const state = Storage.getItem(KEY, {});
	return state && typeof state === "object" ? state : {};
}

/**
 * 合并写入状态。
 * @param {object} patch 要更新的字段
 */
function patchState(patch) {
	Storage.setItem(KEY, { ...readState(), ...patch });
}

/**
 * 把一条记录放到请求记录的最前面，只留最近的 KEEP_HISTORY 条。
 * @param {object[]|undefined} history 现有的记录
 * @param {object} entry 新记录
 * @returns {object[]} 新的记录列表
 */
const pushHistory = (history, entry) => [entry, ...(Array.isArray(history) ? history : [])].slice(0, KEEP_HISTORY);

/**
 * 记录一次请求的结果，并累加成功 / 失败次数。
 * @param {{ok:boolean,kind:"text"|"image",feature?:"chat"|"compose"|"vision",provider?:string,label?:string,model?:string,ms:number,chars:number,error?:string}} result 本次结果
 */
function recordRequest(result) {
	const state = readState();
	const entry = { ...result, t: Date.now(), error: result.error?.slice(0, 200) };
	patchState({
		ok: (state.ok ?? 0) + (result.ok ? 1 : 0),
		fail: (state.fail ?? 0) + (result.ok ? 0 : 1),
		last: entry,
		history: pushHistory(state.history, entry),
	});
}

/**
 * 记录一次「原样交给千问」：这一类功能在设置里关掉了。不计入成功 / 失败，只累加放行次数并留一条记录。
 * @param {"chat"|"compose"|"vision"} feature 是哪一类功能的请求
 */
function recordPass(feature) {
	const state = readState();
	patchState({ passed: (state.passed ?? 0) + 1, history: pushHistory(state.history, { pass: true, feature, t: Date.now() }) });
}

/**
 * 记录一次「测试模型」的结果（不计入累计次数）。只存这几项，模型的回答不存。
 * @param {{ok:boolean,ms:number,provider?:string,model?:string,error?:string}} result 测试结果
 */
function recordTest({ ok, ms, provider, model, error }) {
	patchState({ test: { ok, ms, provider, model, t: Date.now(), error: error?.slice(0, 200) } });
}

/** 清除累计次数、放行次数、请求记录、最近一次请求和测试结果（余额缓存和已生成的图片不动） */
function resetStats() {
	patchState({ ok: 0, fail: 0, passed: 0, last: undefined, test: undefined, history: undefined });
}

/**
 * 保存余额查询结果，用于一段时间内不重复请求。
 * @param {{id:string,text:string}} balance 余额文本与它属于哪个账号（服务商 + 密钥指纹）
 */
function saveBalance(balance) {
	patchState({ balance: { ...balance, t: Date.now() } });
}

const chunkKey = (id, index) => `${IMAGE_PREFIX}${id}${index ? `_${index}` : ""}`;

/** 把图片按块存进 Surge 本地存储（有一块写失败就撤回已写的），再按张数和块数淘汰最旧的 */
function saveImage({ id, mime, b64 }) {
	const parts = Math.max(1, Math.ceil(b64.length / CHUNK_CHARS));
	const written = [];
	try {
		for (let index = 0; index < parts; index++) {
			const key = chunkKey(id, index);
			const piece = b64.slice(index * CHUNK_CHARS, (index + 1) * CHUNK_CHARS);
			written.push(key);
			if (Storage.setItem(key, index ? { b64: piece } : { mime, b64: piece, ...(parts > 1 && { parts }) }) === false) throw new Error(`图片没能写进 ${APP} 本地存储。`);
		}
	} catch (error) {
		for (const key of written) Storage.removeItem(key);
		throw error;
	}
	const kept = [...(readState().images ?? []).map(entry => (typeof entry === "string" ? { id: entry, n: 1 } : entry)), { id, n: parts }];
	let chunks = kept.reduce((sum, entry) => sum + entry.n, 0);
	while (kept.length > 1 && (kept.length > KEEP_IMAGES || chunks > KEEP_CHUNKS)) {
		const old = kept.shift();
		chunks -= old.n;
		for (let index = 0; index < old.n; index++) Storage.removeItem(chunkKey(old.id, index));
	}
	patchState({ images: kept });
}

/** 读回之前存的图片（把各块拼起来）；找不到、缺块或内容坏了返回 null */
function loadImage(id) {
	const head = Storage.getItem(chunkKey(id, 0));
	const parts = head?.parts ?? 1;
	if (typeof head?.b64 !== "string" || !Number.isInteger(parts) || parts < 1 || parts > MAX_CHUNKS) return null;
	const pieces = [head.b64];
	for (let index = 1; index < parts; index++) {
		const piece = Storage.getItem(chunkKey(id, index))?.b64;
		if (typeof piece !== "string") return null;
		pieces.push(piece);
	}
	return { mime: head.mime, b64: pieces.join("") };
}

exports["CHUNK_CHARS"]=CHUNK_CHARS;
exports["MAX_CHUNKS"]=MAX_CHUNKS;
exports["KEEP_HISTORY"]=KEEP_HISTORY;
exports["readState"]=readState;
exports["recordRequest"]=recordRequest;
exports["recordPass"]=recordPass;
exports["recordTest"]=recordTest;
exports["resetStats"]=resetStats;
exports["saveBalance"]=saveBalance;
exports["saveImage"]=saveImage;
exports["loadImage"]=loadImage;
},
"src/image.mjs":(exports,require)=>{
const {recordCost:recordCost}=require("src/cost-r5.mjs");
const {fetch:fetch}=require("src/deps.mjs");
const {secondsLeft:secondsLeft}=require("src/budget.mjs");
const {base64ToBytes:base64ToBytes,bytesToBase64:bytesToBase64,describeImage:describeImage,randomHex:randomHex}=require("src/bytes.mjs");
const {IMAGE_HOST:IMAGE_HOST,IMAGE_PATH:IMAGE_PATH,USER_AGENT:USER_AGENT}=require("src/constants.mjs");
const {headerOf:headerOf}=require("src/headers.mjs");
const {UpstreamError:UpstreamError,endpoint:endpoint,errorMessage:errorMessage,failureText:failureText,fetchWithRetry:fetchWithRetry,mergeHeaders:mergeHeaders,notJsonError:notJsonError}=require("src/llm.mjs");
const {CHUNK_CHARS:CHUNK_CHARS,MAX_CHUNKS:MAX_CHUNKS,saveImage:saveImage}=require("src/state.mjs");
const {GEMINI_ROOT:GEMINI_ROOT,isGeminiURL:isGeminiURL}=require("src/urls.mjs");

/** 图片原文件的大小上限：最多 MAX_CHUNKS 块，每块 CHUNK_CHARS 个 base64 字符（3 字节变 4 个字符） */
const MAX_IMAGE_BYTES = (MAX_CHUNKS * CHUNK_CHARS * 3) / 4;

/** 字节数 → 一位小数的 MB（向上取，免得「9.0 MB 超过了 9.0 MB」） */
const megabytes = size => (Math.ceil(size / 1e5) / 10).toFixed(1);

/** 让对话模型决定「要不要画图、画什么」的工具。模型调用它，脚本再去请求画图接口 */
const IMAGE_TOOL = {
	name: "generate_image",
	description: "根据用户的要求画一张图片。只在用户明确要求画图、生成图片、换一张图（包括换头像、壁纸）时调用。",
	parameters: {
		type: "object",
		properties: {
			prompt: { type: "string", description: "给绘图模型的详细描述，用英文写：主体、风格、构图、光线、色调。" },
			caption: { type: "string", description: "用用户的语言写一两句话，向用户说明画了什么。" },
		},
		required: ["prompt", "caption"],
	},
};

/**
 * 构造画图请求。地址是 Google 的，走 Gemini 原生的 :generateContent
 * （Nano Banana 只有这一条路；Google 的 OpenAI 兼容层会把 /images/generations 转成已经下线的 Imagen :predict，直接 404）；
 * 其余都是 OpenAI 风格的 /images/generations。
 * @param {{baseURL:string,key:string,model:string,extra:object,userAgent?:string,headers?:object}} image resolveConfig 里的 image 配置（自定义服务商的 User-Agent 和额外请求头也会带上）
 * @param {string} prompt 画图用的描述
 * @returns {{url:string,headers:Record<string,string>,body:string}} 请求
 */
function buildImageRequest(image, prompt) {
	const headers = { "Content-Type": "application/json", Accept: "application/json", "User-Agent": image.userAgent || USER_AGENT };
	if (isGeminiURL(image.baseURL)) {
		return {
			url: `${GEMINI_ROOT}/models/${encodeURIComponent(image.model.replace(/^models\//, ""))}:generateContent`,
			headers: mergeHeaders({ ...headers, ...(image.key && { "x-goog-api-key": image.key }) }, image.headers),
			body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { responseModalities: ["IMAGE"] } }),
		};
	}
	return {
		url: endpoint(image.baseURL, "/images/generations"),
		headers: mergeHeaders({ ...headers, ...(image.key && { Authorization: `Bearer ${image.key}` }) }, image.headers),
		body: JSON.stringify({ model: image.model, prompt, ...image.extra }),
	};
}

/**
 * 读 Gemini 原生接口的返回：取第一张图（跳过 thought 草图）；没有图时，把拦截原因、结束原因、模型回的文字说清楚。
 * @param {object} json 响应体
 * @returns {{b64:string}} 图片的 base64 内容
 * @throws {UpstreamError} 返回里没有图片时
 */
function geminiImage(json) {
	const candidate = json.candidates?.[0];
	const parts = candidate?.content?.parts ?? [];
	for (const part of parts) {
		const blob = part.inlineData ?? part.inline_data;
		if (!part.thought && blob?.data) return { b64: blob.data };
	}
	const blocked = json.promptFeedback?.blockReason;
	if (blocked) throw new UpstreamError(`上游拦截了这个描述（${blocked}），换个说法再试。`);
	const said = parts
		.filter(part => !part.thought && typeof part.text === "string")
		.map(part => part.text)
		.join(" ")
		.replace(/\s+/g, " ")
		.trim()
		.slice(0, 120);
	const reason = candidate?.finishReason;
	if (reason && reason !== "STOP") throw new UpstreamError(`上游没有出图（${reason}）${said ? `：${said}` : "。"}`);
	throw new UpstreamError(said ? `上游只回了文字，没有出图：${said}` : "上游没有返回图片。");
}

/**
 * 解析画图接口的返回：可能是 base64（gpt-image、Gemini），也可能是图片网址（Grok、部分中转）。
 * @param {number} status HTTP 状态码
 * @param {string} body 响应体文本
 * @param {string} [contentType] 响应的 Content-Type（只用在「内容是空的」的报错里）
 * @returns {{b64?:string,url?:string}} 图片的 base64 内容或网址
 * @throws {UpstreamError} 状态码不是 2xx、返回里没有图片时
 */
function parseImageResponse(status, body, contentType) {
	if (status < 200 || status >= 300) throw new UpstreamError(`上游返回 ${status}：${errorMessage(body)}`, status);
	let json;
	try {
		json = JSON.parse(body);
	} catch {
		throw notJsonError(status, body, contentType);
	}
	if (json.error) throw new UpstreamError(`上游报错：${errorMessage(JSON.stringify(json))}`);
	if (Array.isArray(json.candidates) || json.promptFeedback) return geminiImage(json);
	// OpenAI 风格是 data[]；硅基流动等是 images[]
	const item = json.data?.[0] ?? json.images?.[0];
	if (item?.b64_json || item?.b64) return { b64: item.b64_json ?? item.b64 };
	if (typeof item?.url === "string") return { url: item.url };
	throw new UpstreamError("上游没有返回图片。");
}

/**
 * 下载一张图片。
 * @param {string} url 图片网址
 * @param {{timeout:number,policy?:string}} options 超时（秒）和请求用的策略
 * @returns {Promise<Uint8Array>} 图片字节
 * @throws {UpstreamError} 下载失败时
 */
async function downloadImage(url, { timeout, policy }) {
	if (!/^https:\/\/[a-z0-9.-]+(?::443)?\//i.test(url) || /^(?:https:\/\/(?:localhost|(?:\d+\.){3}\d+|[^/]+\.local)[:/])/i.test(url)) throw new UpstreamError("图片地址不是受支持的 HTTPS 公网地址。");
	let response;
	try {
		response = await fetchWithRetry({ url, method: "GET", headers: { Accept: "image/*", "User-Agent": USER_AGENT }, timeout, "binary-mode": true, ...(policy && { policy }) });
	} catch (error) {
		throw new UpstreamError(`下载图片失败：${failureText(error)}`);
	}
	if (response.status < 200 || response.status >= 300) throw new UpstreamError(`下载图片失败：HTTP ${response.status}`, response.status);
	const data = response.bodyBytes ?? response.body;
	if (!ArrayBuffer.isView(data)) throw new UpstreamError("下载图片失败：拿到的不是图片数据。");
	return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
}

/**
 * 调用画图接口，拿到图片字节。
 * @param {object} image resolveConfig 里的 image 配置（ok 为 true 的那种）
 * @param {string} prompt 画图用的描述
 * @param {{timeout:number,policy?:string}} options 生成加下载一共能用多少秒，和请求用的策略
 * @returns {Promise<Uint8Array>} 图片字节
 * @throws {UpstreamError} 请求失败、返回里没有图片时
 */
async function generateImage(image, prompt, { timeout, policy }) {
	const started = Date.now();
	const request = buildImageRequest(image, prompt);
	let response;
	try {
		try { response = await fetch({ ...request, method: "POST", timeout, ...(policy && { policy }) }); }
		finally { recordCost(image,response,undefined,"image"); }
	} catch (error) {
		throw new UpstreamError(`连不上画图服务：${failureText(error)}`);
	}
	const result = parseImageResponse(response.status, typeof response.body === "string" ? response.body : "", headerOf(response.headers, "content-type"));
	// 下载只能用生成剩下的时间，两段加起来不能超过总时限
	const left = Math.max(1, secondsLeft(started, timeout));
	const bytes = result.b64 ? base64ToBytes(result.b64) : await downloadImage(result.url, { timeout: left, policy });
	if (bytes.length === 0) throw new UpstreamError("上游返回的图片是空的。");
	return bytes;
}

/**
 * 检查图片能不能真正用上：大小要放得进 Surge 的本地存储，格式要是 Siri 认的三种。
 * @param {Uint8Array} bytes 图片字节
 * @returns {{mime:string,ext:string,width:number,height:number,known:boolean}} 图片格式和尺寸
 * @throws {UpstreamError} 图片太大或格式不支持时
 */
function inspectImage(bytes) {
	if (bytes.length > MAX_IMAGE_BYTES) throw new UpstreamError(`图片太大（${megabytes(bytes.length)} MB），超过了本地能存的 ${megabytes(MAX_IMAGE_BYTES)} MB。请换更小的尺寸，或让绘图服务返回 JPEG。`);
	const info = describeImage(bytes);
	if (!info.known) throw new UpstreamError("上游返回的图片格式不支持（只支持 PNG、JPEG、WebP）。");
	return info;
}

/**
 * 把图片存进 Surge 本地存储，并给出让 Siri 来取的地址。
 * 这个地址在千问图片所在的主机名下，会被模块里的图片脚本拦下并直接返回存好的图片，不会真的访问外网。
 * @param {Uint8Array} bytes 图片字节
 * @returns {{url:string,width:number,height:number}} 本地图片地址和图片尺寸
 * @throws {UpstreamError} 图片太大或格式不支持时
 */
function publishImage(bytes) {
	const info = inspectImage(bytes);
	const id = randomHex(32);
	saveImage({ id, mime: info.mime, b64: bytesToBase64(bytes) });
	return { url: `https://${IMAGE_HOST}${IMAGE_PATH}${id}.${info.ext}`, width: info.width, height: info.height };
}

exports["MAX_IMAGE_BYTES"]=MAX_IMAGE_BYTES;
exports["IMAGE_TOOL"]=IMAGE_TOOL;
exports["buildImageRequest"]=buildImageRequest;
exports["parseImageResponse"]=parseImageResponse;
exports["generateImage"]=generateImage;
exports["inspectImage"]=inspectImage;
exports["publishImage"]=publishImage;
},
"src/notify.mjs":(exports,require)=>{
const {log:log}=require("src/log.mjs");

/**
 * 弹一条系统通知（Quantumult X 没有 $notification，用它的 $notify）。
 * 直接调用平台自己的接口：util 的通知函数会往日志里打印带 emoji 的内容。
 * 环境里没有通知接口（Surge 版本太旧）、或者弹通知时出错，都只记一条警告，
 * 不能因为一条通知而影响脚本正常结束。
 * @param {string} title 标题
 * @param {string} subtitle 副标题
 * @param {string} body 正文
 */
function notify(title, subtitle, body) {
	try {
		if (globalThis.$notification) globalThis.$notification.post(title, subtitle, body);
		else globalThis.$notify?.(title, subtitle, body);
	} catch (error) {
		log.warn(`通知没发出去：${error?.message ?? error}`);
	}
}

exports["notify"]=notify;
},
"src/siri.mjs":(exports,require)=>{
const {randomHex:randomHex}=require("src/bytes.mjs");

/**
 * Siri（千问协议）的请求解析与响应事件生成。格式依据 2026-11-05 的真实抓包样本（对话、看图、画图）。
 *
 * 内部消息格式：{ role: "user"|"assistant", parts: ({type:"text",text} | {type:"image",mime,data})[] }
 */

/** 响应里的 model 字段：沿用真实服务端的值（已知客户端能正常处理），真正用的模型记录在面板里 */
const SIRI_MODEL_ID = "qwenapp-apple-tqa";
/** 画图响应结束时，真实服务端把 model 换成了画图模型的名字 */
const SIRI_IMAGE_MODEL_ID = "zaodian";
/** 视觉智能（相机识图）的响应结束时，真实服务端把 model 换成了识图模型的名字 */
const SIRI_VISION_MODEL_ID = "qwenapp-apple-vqa-siri";

/** 图片被剥掉时替换成的说明，系统提示里要求模型据此如实回答 */
const IMAGE_NOTICE = "[图片：当前模型不支持识图，看不到图片内容]";
/** 追问时带上的前文里，之前发过的图片不再保留，换成这句说明 */
const IMAGE_GONE = "[图片：之前发送过一张图片，现在没有保留]";

/**
 * 判断请求是哪一种。Siri 的对话和 iOS 写作工具里的「撰写」发到同一个地址，区别在于要求的返回格式：
 * Siri 要的正文放在 content 里；写作工具要的正文放在 body 里，还要三条修改建议（refinements）。
 * 请求里的 response_configuration_group_id 也能看出来：Siri 是 siri.multimodal.noRTI，撰写是 compose_none。
 * 两个信号只要有一个指向「撰写」就算撰写。
 * @param {object} body 请求体 JSON
 * @returns {{mode:"chat"|"compose",contentKey:string}} mode 是请求种类；contentKey 是返回的 JSON 里放正文的键
 */
function detectRequest(body) {
	const key = body?.response_format?.json_schema?.content_property;
	const group = String(body?.configuration?.response_configuration_group_id ?? "");
	const compose = /^compose/i.test(group) || (typeof key === "string" && key !== "" && key !== "content");
	return { mode: compose ? "compose" : "chat", contentKey: typeof key === "string" && key ? key : compose ? "body" : "content" };
}

/**
 * 客户端带回来的「之前的回答」可能是我们返回过的 JSON（{"content":…,"suggestions":…} 或 {"body":…,"refinements":…}）。
 * 把它还原成正文：模型看到一团 JSON，续写时也会输出 JSON，再被我们包一层，就显示成 JSON 原文了。
 * 只有形状完全对得上的才还原，其余（包括用户让模型写 JSON 的回答）原样保留。
 * @param {string} text 之前的回答
 * @returns {string} 正文；不是我们返回过的 JSON 时原样返回
 */
function unwrapReply(text) {
	if (!text.trimStart().startsWith("{")) return text;
	try {
		const json = JSON.parse(text);
		const ours = typeof json?.body === "string" ? Array.isArray(json.refinements) : typeof json?.content === "string" && (Array.isArray(json.suggestions) || typeof json.summary === "string");
		return ours ? (json.body ?? json.content) : text;
	} catch {
		return text;
	}
}

/**
 * 用户是靠说「问千问」「让千问……」才唤起这个入口的，这些话连同「嘿 Siri」会被原样转写进请求。
 * 对你自己的模型来说它们只是噪音，还会让模型以为是要它去向千问提问，所以发给模型之前先去掉开头的这一部分。
 * 中文放在字符串里再拼成正则：打包时字符串里的中文会被转义成纯 ASCII，写在正则字面量里则不会。
 */
const NAMES = ["通义千问", "千问", "Qwen"].join("|");
const WAKE = new RegExp(`^\\s*(?:${["嘿", "hey", "hi"].join("|")})\\s*siri[,，、\\s]*`, "i");
/** 「帮我问千问」「让千问」「请千问」「用千问」：[帮我] + 动词 + 千问，后面可以跟「一下」「吧」和标点 */
const ROUTE_VERB = new RegExp(
	`^(?:${["帮我", "帮忙", "麻烦", "请", "替我", "给我", "你"].join("|")})?(?:去|来)?(?:${["问问", "问一下", "问下", "问", "请教", "询问", "告诉", "让", "叫", "请", "用", "找", "跟", "对"].join("|")})\\s*(?:${NAMES})(?:大模型)?(?:一下|下|吧|呀|啊)?[,，、:：\\s]*(?:帮我|给我|替我|来|去)?\\s*`,
	"i",
);
/** 「千问，……」「千问帮我……」：把千问当称呼放在开头 */
const ROUTE_NAME = new RegExp(`^(?:${NAMES})(?:大模型)?(?:[,，、:：]\\s*|(?:帮我|帮忙|给我|替我)\\s*[,，、:：]?\\s*)`, "i");

/**
 * 去掉一句话开头的「嘿 Siri」和「问千问」「让千问」这类唤起说法，只留下真正要问的内容。
 * 只处理开头；「千问是什么」「介绍一下千问」这种把千问当话题的句子不会被改动；去掉之后什么都不剩时保持原样。
 * @param {string} text 转写出来的用户原话
 * @returns {string} 清理后的话
 */
function cleanSpeech(text) {
	const noWake = text.replace(WAKE, "").trimStart();
	const route = ROUTE_VERB.exec(noWake) ?? ROUTE_NAME.exec(noWake);
	return (route ? noWake.slice(route[0].length) : noWake).trim() || noWake.trim() || text.trim();
}

/**
 * 解析 data URL 形式的图片。
 * @param {string} url `data:image/jpeg;base64,...`
 * @returns {{type:"image",mime:string,data:string}|null} 不是 base64 data URL 时返回 null
 */
function parseDataUrl(url) {
	const match = /^data:([^;,]+);base64,([\s\S]*)$/.exec(url);
	return match ? { type: "image", mime: match[1], data: match[2] } : null;
}

/**
 * 把请求体里的 input 转成内部消息。
 * 用户说的话会先去掉「嘿 Siri」和「问千问」这类唤起说法（见 cleanSpeech）；之前的回答如果是我们返回过的 JSON，还原成正文（见 unwrapReply）。
 * @param {object} body 请求体 JSON
 * @param {{clean?:boolean}} [options] clean 为 false 时不清理用户的话（写作工具里是打字输入的要求，不是语音）
 * @returns {{role:string,parts:object[]}[]} 没有有效内容的消息会被丢掉
 */
function parseSiriRequest(body, { clean = true } = {}) {
	const messages = [];
	for (const item of Array.isArray(body?.input) ? body.input : []) {
		if (item?.type !== "message" || !item.message) continue;
		const { role, content } = item.message;
		const parts = [];
		for (const part of typeof content === "string" ? [{ text: content }] : Array.isArray(content) ? content : []) {
			if (part?.type === "image_url") {
				const image = typeof part.image_url?.url === "string" ? parseDataUrl(part.image_url.url) : null;
				if (image) parts.push(image);
			} else if (typeof part?.text === "string" && part.text.trim()) {
				const value = role === "assistant" ? unwrapReply(part.text) : clean ? cleanSpeech(part.text) : part.text;
				if (value.trim()) parts.push({ type: "text", text: value });
			}
		}
		if (parts.length) messages.push({ role: role === "assistant" ? "assistant" : "user", parts });
	}
	return messages;
}

/**
 * 把所有图片换成文字说明（给不支持识图的模型用）。
 * @param {{role:string,parts:object[]}[]} messages 内部消息
 * @param {string} [notice] 替换成的说明（默认是「模型不支持识图」）
 * @returns {{role:string,parts:object[]}[]} 新数组，不修改入参
 */
function stripImages(messages, notice = IMAGE_NOTICE) {
	return messages.map(m => ({ ...m, parts: m.parts.map(p => (p.type === "image" ? { type: "text", text: notice } : p)) }));
}

/**
 * 追问发往 /v1/sessions/<会话号>/responses，会话号就是上一次响应里给出的那个。
 * @param {string|undefined} url 请求地址
 * @returns {string} 会话号；第一次提问（地址里没有会话号）时为空字符串
 */
function sessionIdOf(url) {
	return /\/v1\/sessions\/([^/?#]+)\/responses(?:[?#]|$)/.exec(String(url ?? ""))?.[1] ?? "";
}

/**
 * 取最后一条用户消息里的第一行文字，去掉「嘿 Siri」和「问千问」这类唤起说法。
 * @param {{role:string,parts:object[]}[]} messages 内部消息
 * @returns {string} 用户说的话；没有时为空字符串
 */
function userText(messages) {
	const last = messages.findLast(m => m.role === "user");
	const spoken = last?.parts.find(p => p.type === "text" && !p.text.startsWith("[图片："))?.text ?? "";
	return (spoken && cleanSpeech(spoken))
		.split("\n")[0]
		.trim();
}

/**
 * 从最后一条用户消息里取一个短标题，作为 Siri 响应里的 summary。
 * @param {{role:string,parts:object[]}[]} messages 内部消息
 * @returns {string} 最多 20 个字符
 */
function deriveSummary(messages) {
	return Array.from(userText(messages)).slice(0, 20).join("") || "对话";
}

/**
 * 把请求体压缩成只看结构的样子（长文本折叠），用于 DEBUG 日志，方便对照追问等新格式。
 * @param {unknown} value 任意 JSON 值
 * @returns {unknown} 结构相同、长字符串被折叠的副本
 */
function describeShape(value) {
	if (typeof value === "string") return value.length > 24 ? `${value.slice(0, 12)}…<长度 ${value.length}>` : value;
	if (Array.isArray(value)) return value.map(describeShape);
	if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, describeShape(v)]));
	return value;
}

/**
 * 按字符（而不是 UTF-16 码元）切分文本，避免把表情符号切成两半。
 * @param {string} text 文本
 * @param {number} size 每段最多多少个字符
 * @returns {string[]} 文本片段
 */
function splitText(text, size) {
	const chars = Array.from(text);
	const chunks = [];
	for (let i = 0; i < chars.length; i += size) chunks.push(chars.slice(i, i + size).join(""));
	return chunks;
}

const E = {
	sessionCreated: "session.created",
	responseCreated: "session.response.created",
	choiceAdded: "session.response.choices[].added",
	itemAdded: "session.response.choices[].items[].added",
	contentAdded: "session.response.choices[].items[].message.content[].added",
	delta: "session.response.choices[].items[].message.content[].text.value.delta",
	valueDone: "session.response.choices[].items[].message.content[].text.value.done",
	contentDone: "session.response.choices[].items[].message.content[].done",
	itemDone: "session.response.choices[].items[].done",
	choiceCompleted: "session.response.choices[].completed",
	choiceDone: "session.response.choices[].done",
	responseDone: "session.response.done",
	imageInProgress: "session.response.choices[].items[].image_generator_call.in_progress",
	imagePrompt: "session.response.choices[].items[].image_generator_call.prompt.done",
	imageGenerating: "session.response.choices[].items[].image_generator_call.generating",
	imageAdded: "session.response.choices[].items[].image_generator_call.images[].added",
	imageCompleted: "session.response.choices[].items[].image_generator_call.completed",
};

/**
 * 序列化一个 SSE 事件帧。载荷按真实格式双重包装：{"<事件名>": 载荷, "type": "<事件名>"}。
 * @param {string} name 事件名
 * @param {object} payload 载荷
 * @returns {string} 以空行结尾的 SSE 文本
 */
const frame = (name, payload) => `event: ${name}\ndata: ${JSON.stringify({ [name]: payload, type: name })}\n\n`;

/** JSON 字符串内部的转义（不含两端引号）；逐块转义再拼接，结果与整体转义等价 */
const escapeInner = text => JSON.stringify(text).slice(1, -1);

/** 生成 UUID v4 样式的 ID。Surge 的脚本环境没有可靠的 crypto.randomUUID，这里只是标识符，不涉及安全 */
const randomUUID = () => `${randomHex(8)}-${randomHex(4)}-4${randomHex(3)}-${(8 + Math.floor(Math.random() * 4)).toString(16)}${randomHex(3)}-${randomHex(12)}`;

const text = value => ({ text: { annotations: [], value }, type: "text" });
const messageItem = content => ({ type: "message", message: { role: "assistant", content } });

/**
 * 新会话的编号，样子和千问真实的一样。
 * @param {() => string} [uuid] 生成 UUID 的函数（供测试注入）
 * @returns {string} sess_ 加 UUID
 */
const newSessionId = (uuid = randomUUID) => `sess_${uuid()}`;

/**
 * 所有响应共用的外壳：开头的会话 / 响应 / choice 三个事件，和结尾的 completed / done 三个事件。
 * 追问是在已有的会话里再发一次响应：会话早就建好了，开头不再发 session.created。
 * @param {{continueUrl:string,now:()=>number,uuid:()=>string,session?:{id:string,resumed:boolean}}} options 继续对话的网址，可注入的时间 / ID 函数，以及会话（不给就新建一个）
 * @returns {{opening:()=>string,closing:(output:object[],model:string)=>string}} 开头和结尾的 SSE 文本
 */
function envelope({ continueUrl, now, uuid, session }) {
	const sessionId = session?.id ?? newSessionId(uuid);
	const responseId = `resp_${uuid().replaceAll("-", "")}`;
	const choiceId = `choice_${uuid()}`;
	const createdAt = now();
	const created = () =>
		frame(E.sessionCreated, {
			expires_at: createdAt + 600,
			expires_after: { seconds: 600, anchor: "last_active_at" },
			last_active_at: createdAt,
			created_at: createdAt,
			id: sessionId,
			object: "session",
		});
	return {
		opening: () =>
			(session?.resumed ? "" : created()) +
			frame(E.responseCreated, { notices: [], session_id: sessionId, created_at: createdAt, model: SIRI_MODEL_ID, id: responseId, choices: [], object: "session.response" }) +
			frame(E.choiceAdded, { index: 0, choice: { output: [], id: choiceId, continue_url: continueUrl, status: "incomplete" } }),
		closing: (output, model) => {
			const completed = { output, moderation: [], id: choiceId, continue_url: continueUrl, status: "completed" };
			return (
				frame(E.choiceCompleted, { index: 0, choice: completed }) +
				frame(E.choiceDone, { index: 0, choice: completed }) +
				frame(E.responseDone, { notices: [], session_id: sessionId, created_at: now(), model, id: responseId, choices: [completed], object: "session.response" })
			);
		},
	};
}

/**
 * 创建一次文字回答的事件生成器。
 * 正文以「JSON 文本的片段」形式流出：全部 delta 拼起来是 {"content":"…","suggestions":["","",""],"summary":"…"}。
 * 写作工具要的是 {"body":"…","refinements":[…]}：用 contentKey 换掉放正文的键，用 rest 换掉正文之后的其余成员。
 * @param {{continueUrl:string,summary?:string,contentKey?:string,rest?:string,model?:string,session?:{id:string,resumed:boolean},now?:()=>number,uuid?:()=>string}} options 参数；
 *   contentKey 是放正文的键（默认 content）；rest 是正文之后的 JSON 成员，以逗号开头（默认是 suggestions 和 summary）；model 是响应结束时的 model 字段（默认 qwenapp-apple-tqa，视觉智能是 qwenapp-apple-vqa-siri）；
 *   session 是这条响应所属的会话（id 是会话号，resumed 为真表示追问、不再发 session.created；不给就新建一个会话）；now/uuid 供测试注入
 * @returns {{start:()=>string,delta:(text:string)=>string,finish:()=>string}} 每个方法返回要写出的 SSE 文本
 */
function createSiriResponse({ continueUrl, summary, contentKey = "content", rest, model = SIRI_MODEL_ID, session, now = () => Math.floor(Date.now() / 1000), uuid = randomUUID }) {
	const shell = envelope({ continueUrl, now, uuid, session });
	const head = `{${JSON.stringify(contentKey)}:"`;
	const members = rest ?? `, "suggestions":["", "", ""], "summary": ${JSON.stringify(summary)}`;
	let full = "";
	let started = false;
	const deltaFrame = fragment => {
		full += fragment;
		return frame(E.delta, { item_index: 0, choice_index: 0, content_index: 0, delta: fragment });
	};

	return {
		/** 开头五个事件（会话、响应、choice、item、空内容） */
		start: () => shell.opening() + frame(E.itemAdded, { choice_index: 0, item: messageItem([]), index: 0 }) + frame(E.contentAdded, { item_index: 0, choice_index: 0, index: 0, content: text("") }),
		/** 一段模型输出文本 → 一个 delta 事件 */
		delta(chunk) {
			const prefix = started ? "" : head;
			started = true;
			return deltaFrame(prefix + escapeInner(chunk));
		},
		/** 补上 JSON 结尾，再依次发出各层 done / completed 事件 */
		finish() {
			const tail = `${started ? "" : head}"${members}}`;
			started = true;
			const tailFrame = deltaFrame(tail);
			return (
				tailFrame +
				frame(E.valueDone, { item_index: 0, choice_index: 0, content_index: 0, value: full }) +
				frame(E.contentDone, { item_index: 0, choice_index: 0, index: 0, content: text(full) }) +
				frame(E.itemDone, { choice_index: 0, item: messageItem([text(full)]), index: 0 }) +
				shell.closing([messageItem([text(full)])], model)
			);
		},
	};
}

/**
 * 一次性生成完整的文字响应体（Surge 的脚本只能一次返回整个响应，不能边生成边发）。
 * @param {{text:string,continueUrl:string,summary:string,model?:string,session?:{id:string,resumed:boolean},chunkSize?:number}} options 回答文本等参数
 * @returns {string} 完整的 SSE 文本
 */
function buildSiriBody({ text: answer, continueUrl, summary, model, session, chunkSize = 40 }) {
	const siri = createSiriResponse({ continueUrl, summary, model, session });
	return siri.start() + splitText(answer, chunkSize).map(chunk => siri.delta(chunk)).join("") + siri.finish();
}

/**
 * 生成写作工具（撰写）的响应体：事件和文字回答完全一样，只是 JSON 是 {"body":"正文","refinements":["建议","建议","建议"]}。
 * @param {{text:string,refinements:string[],continueUrl:string,contentKey?:string,session?:{id:string,resumed:boolean},chunkSize?:number}} options
 *   text 是正文；refinements 是修改建议（恰好三条）；contentKey 是请求要求的放正文的键（默认 body）
 * @returns {string} 完整的 SSE 文本
 */
function buildComposeBody({ text: body, refinements, continueUrl, contentKey = "body", session, chunkSize = 40 }) {
	const rest = `, "refinements":[${refinements.map(item => JSON.stringify(item)).join(", ")}]`;
	const siri = createSiriResponse({ continueUrl, contentKey, rest, session });
	return siri.start() + splitText(body, chunkSize).map(chunk => siri.delta(chunk)).join("") + siri.finish();
}

/**
 * 生成画图响应体：第一个 item 是 image_generator_call（排队 → 生成 → 完成的一串事件），
 * 第二个 item 是 assistant 消息，里面先是图片，再是一段文字说明。
 * @param {{url:string,width:number,height:number,prompt:string,caption:string,summary:string,continueUrl:string,session?:{id:string,resumed:boolean},now?:()=>number,uuid?:()=>string}} options
 *   url 是图片地址；prompt 是画图用的描述；caption 是显示在图片下面的文字
 * @returns {string} 完整的 SSE 文本
 */
function buildSiriImageBody({ url, width, height, prompt, caption, summary, continueUrl, session, now = () => Math.floor(Date.now() / 1000), uuid = randomUUID }) {
	const shell = envelope({ continueUrl, now, uuid, session });
	const call = (status, fields) => ({ type: "image_generator_call", image_generator_call: { ...fields, status } });
	const finished = call("completed", { tool_name: "image_generator", images: [{ url }], prompt });
	const image = { type: "image_generator_image", image_generator_image: { width, prompt, url, height } };
	const json = JSON.stringify({ content: caption, suggestions: ["", "", ""], summary });
	const message = messageItem([image, text(json)]);
	return (
		shell.opening() +
		frame(E.itemAdded, { choice_index: 0, item: call("completed", { images: [], prompt: "" }), index: 0 }) +
		frame(E.imageInProgress, { item_index: 0, choice_index: 0, item: call("in_progress", { images: [], prompt: "" }) }) +
		frame(E.imagePrompt, { item_index: 0, choice_index: 0, prompt }) +
		frame(E.imageGenerating, { item_index: 0, choice_index: 0, item: call("generating", { images: [], prompt }) }) +
		frame(E.imageAdded, { item_index: 0, image: { url }, choice_index: 0, index: 0 }) +
		frame(E.imageCompleted, { item_index: 0, choice_index: 0, item: finished }) +
		frame(E.itemDone, { choice_index: 0, item: finished, index: 0 }) +
		frame(E.itemAdded, { choice_index: 0, item: messageItem([]), index: 1 }) +
		frame(E.contentAdded, { item_index: 1, choice_index: 0, index: 0, content: image }) +
		frame(E.contentDone, { item_index: 1, choice_index: 0, index: 0, content: image }) +
		frame(E.contentAdded, { item_index: 1, choice_index: 0, index: 1, content: text("") }) +
		frame(E.delta, { item_index: 1, choice_index: 0, content_index: 1, delta: json }) +
		frame(E.valueDone, { item_index: 1, choice_index: 0, content_index: 1, value: json }) +
		frame(E.contentDone, { item_index: 1, choice_index: 0, index: 1, content: text(json) }) +
		frame(E.itemDone, { choice_index: 0, item: message, index: 1 }) +
		shell.closing([finished, message], SIRI_IMAGE_MODEL_ID)
	);
}

exports["SIRI_MODEL_ID"]=SIRI_MODEL_ID;
exports["SIRI_IMAGE_MODEL_ID"]=SIRI_IMAGE_MODEL_ID;
exports["SIRI_VISION_MODEL_ID"]=SIRI_VISION_MODEL_ID;
exports["IMAGE_NOTICE"]=IMAGE_NOTICE;
exports["IMAGE_GONE"]=IMAGE_GONE;
exports["detectRequest"]=detectRequest;
exports["cleanSpeech"]=cleanSpeech;
exports["parseSiriRequest"]=parseSiriRequest;
exports["stripImages"]=stripImages;
exports["sessionIdOf"]=sessionIdOf;
exports["userText"]=userText;
exports["deriveSummary"]=deriveSummary;
exports["describeShape"]=describeShape;
exports["splitText"]=splitText;
exports["newSessionId"]=newSessionId;
exports["createSiriResponse"]=createSiriResponse;
exports["buildSiriBody"]=buildSiriBody;
exports["buildComposeBody"]=buildComposeBody;
exports["buildSiriImageBody"]=buildSiriImageBody;
},
"src/session.mjs":(exports,require)=>{
const {Storage:Storage}=require("src/deps.mjs");
const {log:log}=require("src/log.mjs");
const {IMAGE_GONE:IMAGE_GONE}=require("src/siri.mjs");

/** 追问的请求里只有新的一句话，前文要自己记：回答之后把对话存下来，追问时按会话号取回 */
const KEY = "SiriLLMSessions";
/** 一段对话隔多久没有后续就忘掉（千问自己的会话十分钟过期，这里放宽一些） */
const KEEP_MS = 60 * 60 * 1000;
/** 最多记几段对话；每段最多几条消息、几个字（存储是整块读写，不能让它一直长） */
const KEEP_SESSIONS = 6;
const KEEP_MESSAGES = 24;
const KEEP_CHARS = 24_000;
/** 照片（base64）合计最多留几个字符：Surge 单个存储值最大 4MB，要给文字留足余量 */
const KEEP_PHOTO_CHARS = 2_400_000;

/** 读出所有已存的对话 { 会话号: { t: 最后一次回答的时间, messages } }；没有或坏了都当作空 */
function readSessions() {
	const sessions = Storage.getItem(KEY, {});
	return sessions && typeof sessions === "object" && !Array.isArray(sessions) ? sessions : {};
}

const charsOf = messages => messages.reduce((sum, message) => sum + message.parts.reduce((count, part) => count + (part.text?.length ?? 0), 0), 0);

/** 太长就从最早的开始丢，并保证开头是用户说的话 */
function fit(messages) {
	let kept = messages.slice(-KEEP_MESSAGES);
	while (kept.length && (kept[0].role !== "user" || charsOf(kept) > KEEP_CHARS)) kept = kept.slice(1);
	return kept;
}

/**
 * 照片只留最新的：从最新的一段、最新的一条往回数，合计不超过 room 个字符；更早的和放不下的换成一句说明。
 * 各段对话合起来算，纯文字的对话不占额度。不修改入参。
 */
function thinPhotos(entries, room) {
	const thin = part => {
		if (part.type !== "image") return part;
		if (part.data.length > room) return { type: "text", text: IMAGE_GONE };
		room -= part.data.length;
		return part;
	};
	const thinMessages = messages => messages.reduceRight((kept, message) => [{ ...message, parts: message.parts.map(thin) }, ...kept], []);
	return entries.reduceRight((kept, [id, entry]) => [[id, { ...entry, messages: thinMessages(entry.messages) }], ...kept], []);
}

/** 写进本地存储；没写进去就抛错 */
function save(entries) {
	if (Storage.setItem(KEY, Object.fromEntries(entries)) === false) throw new Error("写入本地存储失败");
}

/**
 * 取回一段对话的前文。
 * @param {string} id 会话号
 * @param {number} [now] 现在的时间（毫秒），供测试注入
 * @returns {{role:string,parts:object[]}[]} 前文；没存过或已过期时是空数组
 */
function recallConversation(id, now = Date.now()) {
	const entry = readSessions()[id];
	return Array.isArray(entry?.messages) && now - entry.t < KEEP_MS ? entry.messages : [];
}

/**
 * 存下一段对话（到这次回答为止）。照片跟着存，追问时模型还要看；合计放不下的从最早的开始换成一句说明。
 * 太长的前文从最早的开始丢；只留最近的几段。
 * 这是尽力而为：存不下不影响本次回答，只是追问时模型看不到前文。
 * @param {string} id 会话号
 * @param {{role:string,parts:object[]}[]} messages 到这次回答为止的全部消息
 * @param {number} [now] 现在的时间（毫秒），供测试注入
 * @returns {boolean} 是否存成功
 */
function rememberConversation(id, messages, now = Date.now()) {
	try {
		const kept = fit(messages);
		const others = Object.entries(readSessions()).filter(([key, entry]) => key !== id && now - entry?.t < KEEP_MS && Array.isArray(entry.messages));
		if (kept.length) others.push([id, { t: now, messages: kept }]);
		const entries = others.slice(-KEEP_SESSIONS);
		try {
			save(thinPhotos(entries, KEEP_PHOTO_CHARS));
		} catch {
			// 带着照片存不进去：只存文字，追问时至少还有文字前文
			save(thinPhotos(entries, 0));
		}
		return true;
	} catch (error) {
		log.warn(`没能存下这段对话，追问时模型会看不到前文：${error?.message ?? error}`);
		return false;
	}
}

// The existing bounded session cache is reused. No new transcript logging.
function latestReply(now=Date.now()){
	const entry=Object.values(readSessions()).filter(x=>Array.isArray(x?.messages)&&now-x.t>=0&&now-x.t<KEEP_MS).sort((a,b)=>b.t-a.t)[0];
	return entry?.messages.findLast(m=>m.role==="assistant")?.parts.filter(p=>p.type==="text").map(p=>p.text).join("\n").slice(0,12000) ?? "";
}

exports["KEEP_MS"]=KEEP_MS;
exports["KEEP_SESSIONS"]=KEEP_SESSIONS;
exports["KEEP_MESSAGES"]=KEEP_MESSAGES;
exports["KEEP_CHARS"]=KEEP_CHARS;
exports["KEEP_PHOTO_CHARS"]=KEEP_PHOTO_CHARS;
exports["recallConversation"]=recallConversation;
exports["rememberConversation"]=rememberConversation;
exports["latestReply"]=latestReply;
},
"src/settings.mjs":(exports,require)=>{
const {parseArgument:parseArgument}=require("src/config.mjs");
const {parseCustomName:parseCustomName,parseIds:parseIds}=require("src/custom.mjs");
const {Storage:Storage}=require("src/deps.mjs");

/**
 * 设置面板里保存的设置。键名和模块参数同名，值都是文字。
 * 面板里保存过的项优先于模块参数；没保存过的项仍然用模块参数。
 * 不同脚本之间要共享数据，必须用同一个显式键名（Surge 的限制），和 src/state.mjs 一样。
 */
const KEY = "SiriLLMSettings";

/**
 * 读出面板里保存的设置。
 * @returns {Record<string, string>} 名称 → 值；没有保存过时是空对象
 */
function readSettings() {
	const saved = Storage.getItem(KEY, {});
	if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
	return Object.fromEntries(Object.entries(saved).filter(([, value]) => typeof value === "string"));
}

/**
 * 当前生效的参数：模块参数，再用面板里保存的设置盖在上面。所有脚本都从这里取配置。
 * @returns {Record<string, string>} 交给 resolveConfig 的参数
 */
const loadArgs = () => ({ ...parseArgument(globalThis.$argument), ...readSettings() });

/**
 * 保存设置（调用前要先用 normalizeValues 校验）。
 * @param {{set?:Record<string,string>,remove?:string[]}} change set 里的项写入；remove 里的项删掉，删掉之后这一项重新用模块参数
 * @returns {Record<string, string>} 保存后的全部设置
 */
function saveSettings({ set = {}, remove = [] } = {}) {
	const next = { ...readSettings(), ...set };
	for (const name of remove) delete next[name];
	pruneCustom(next);
	if (Object.keys(next).length > 0) Storage.setItem(KEY, next);
	else Storage.removeItem(KEY);
	return next;
}

/**
 * 清掉不属于任何自定义服务商的残留：编号清单 CustomIds 里已经没有的那些，它们的设置项也一起删掉（删除服务商就是改编号清单）。
 * 编号清单空了就整项删掉。
 * @param {Record<string, string>} settings 要整理的设置（直接修改）
 */
function pruneCustom(settings) {
	const ids = new Set(parseIds(settings.CustomIds));
	if (ids.size === 0) delete settings.CustomIds;
	for (const name of Object.keys(settings)) {
		const parsed = parseCustomName(name);
		if (parsed && !ids.has(parsed.id)) delete settings[name];
	}
}

/**
 * 清掉面板里保存的设置，之后用模块参数。
 * @param {{keepCustom?:boolean}} [options] keepCustom 为 true 时保留自定义服务商（它们不是对模块参数的改动，没有模块参数可以退回，删掉就丢了）
 */
function clearSettings({ keepCustom = false } = {}) {
	const kept = keepCustom ? Object.entries(readSettings()).filter(([name]) => name === "CustomIds" || parseCustomName(name)) : [];
	if (kept.length > 0) Storage.setItem(KEY, Object.fromEntries(kept));
	else Storage.removeItem(KEY);
}

exports["readSettings"]=readSettings;
exports["loadArgs"]=loadArgs;
exports["saveSettings"]=saveSettings;
exports["clearSettings"]=clearSettings;
},
"src/main.mjs":(exports,require)=>{
const {hostedConfig:hostedConfig,searchUnavailable:searchUnavailable,sourceText:sourceText,speechSystem:speechSystem}=require("src/search-r5.mjs");
const {secondsLeft:secondsLeft}=require("src/budget.mjs");
const {BLANK_REFINEMENTS:BLANK_REFINEMENTS,composeSystem:composeSystem,splitCompose:splitCompose}=require("src/compose.mjs");
const {resolveConfig:resolveConfig}=require("src/config.mjs");
const {FEATURE_NAMES:FEATURE_NAMES,identifyFeature:identifyFeature,isEnabled:isEnabled}=require("src/features.mjs");
const {headerOf:headerOf}=require("src/headers.mjs");
const {IMAGE_TOOL:IMAGE_TOOL,generateImage:generateImage,publishImage:publishImage}=require("src/image.mjs");
const {callModel:callModel,imageRejected:imageRejected,toolsRejected:toolsRejected}=require("src/llm.mjs");
const {complete:complete,log:log,setLogLevel:setLogLevel}=require("src/log.mjs");
const {notify:notify}=require("src/notify.mjs");
const {APP:APP,FIX_HINT:FIX_HINT,PARAMS:PARAMS}=require("src/platform.mjs");
const {recallConversation:recallConversation,rememberConversation:rememberConversation}=require("src/session.mjs");
const {loadArgs:loadArgs}=require("src/settings.mjs");
const {IMAGE_GONE:IMAGE_GONE,SIRI_VISION_MODEL_ID:SIRI_VISION_MODEL_ID,buildComposeBody:buildComposeBody,buildSiriBody:buildSiriBody,buildSiriImageBody:buildSiriImageBody,deriveSummary:deriveSummary,describeShape:describeShape,detectRequest:detectRequest,newSessionId:newSessionId,parseSiriRequest:parseSiriRequest,sessionIdOf:sessionIdOf,stripImages:stripImages,userText:userText}=require("src/siri.mjs");
const {recordPass:recordPass,recordRequest:recordRequest}=require("src/state.mjs");
const {noVisionText:noVisionText,visionSummary:visionSummary}=require("src/vision.mjs");

const SSE_HEADERS = { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache" };
/** 配置有问题、拿不到服务商网址时，continue_url 用千问官网 */
const FALLBACK_SITE = "https://m.qianwen.com/";
/** 总共允许的时间用掉大半之后，剩下不足这么多秒就不再发起新的请求（画图、重试），直接说明原因 */
const MIN_SECONDS = 5;

const reasonOf = error => error?.message ?? String(error);
/** 把几行字拼成一段，空的行去掉 */
const lines = (...parts) => parts.filter(Boolean).join("\n");
/** 请求失败时显示给用户的回答（显示在 Siri 的回答里，或写作工具的正文里）。hint 是原因后面补充的一行建议 */
const failure = (cfg, reason, hint = "") => ({ ok: false, kind: "text", text: lines("请求失败", `服务商：${cfg.label} · ${cfg.model}`, `原因：${reason}`, hint), error: reason });
/** 服务商说图片有问题时，提醒用户这个模型可能不能识图 */
const imageHint = error => (imageRejected(error) ? "提示：这个模型可能不能识图，请换一个能识图的模型。" : "");
/** 日志里怎么称呼这一类请求 */
const ACTION = { chat: "对话", compose: "创作", vision: "视觉" };

/**
 * 通知里能写的出错原因。通知可能显示在锁屏上，所以不写请求的内容：
 * JSON 解析错误的说明里会带上一段原文，只说「数据格式有误」；其余的截短。
 * @param {unknown} error 捕获到的错误
 * @returns {string} 一句话
 */
const safeReason = error => (error instanceof SyntaxError ? "数据格式有误" : reasonOf(error).slice(0, 80));

/**
 * 这条请求没有用上你的模型、原样交给了千问：弹一条通知告诉你。
 * @param {string} subtitle 一句话说明发生了什么
 * @param {string} body 补充说明
 */
const notifyPassThrough = (subtitle, body) => notify("Siri 大模型", subtitle, body);

/**
 * 读出请求里的消息，并判断是 Siri 对话还是写作工具里的「撰写」（见 detectRequest）。
 * @param {string|object|undefined} raw `$request.body`
 * @param {Record<string, string>|undefined} headers `$request.headers`（里面的 User-Agent 用来认是哪一类功能，见 features.mjs）
 * @returns {{messages:{role:string,parts:object[]}[],mode:"chat"|"compose",contentKey:string,feature:"chat"|"compose"|"vision"}|null} 消息和请求种类；不是预期的格式时返回 null
 */
function readRequest(raw, headers) {
	try {
		const body = typeof raw === "string" ? JSON.parse(raw) : raw;
		log.debug("Siri 请求结构：", JSON.stringify(describeShape(body)));
		const format = { ...detectRequest(body), feature: identifyFeature(headerOf(headers, "user-agent"), body) };
		// 只有 Siri 的话是语音转写出来的，才需要去掉「问千问」这类唤起说法；写作工具里是打字输入的要求，视觉智能是照片
		const messages = parseSiriRequest(body, { clean: format.feature === "chat" });
		return messages.length ? { messages, ...format } : null;
	} catch {
		return null;
	}
}

/**
 * 请求模型。模型或中转不支持工具调用时，去掉工具再试一次（这时只能聊天，不能画图）。
 * @param {object} cfg resolveConfig 的成功结果
 * @param {object[]} input 内部消息
 * @param {object[]|undefined} tools 可以让模型调用的工具
 * @param {() => number} left 还剩多少秒
 * @returns {Promise<{text:string,toolCalls:object[]}>} 模型的回答
 */
async function askModel(cfg, input, tools, left) {
	try {
		return await callModel(cfg, input, { tools, timeout: left() });
	} catch (error) {
		if (!tools || !toolsRejected(error) || left() < MIN_SECONDS) throw error;
		log.warn("模型或中转不支持工具调用，改用普通对话（这样不能画图）");
		return callModel(cfg, input, { timeout: left() });
	}
}

/**
 * 模型决定要画图后：请求画图接口，把图片存到本地，拿到给 Siri 的图片地址。
 * @param {object} cfg resolveConfig 的成功结果
 * @param {object[]} messages 内部消息（取不到画图描述时用用户说的话）
 * @param {{arguments:{prompt?:string,caption?:string}}} call 模型的工具调用
 * @param {string} replyText 模型同时说的话（可能为空）
 * @param {() => number} left 还剩多少秒
 * @returns {Promise<object>} 本次结果
 */
async function drawImage(cfg, messages, call, replyText, left) {
	const prompt = String(call.arguments?.prompt ?? "").trim() || userText(messages);
	const caption = String(call.arguments?.caption ?? "").trim() || replyText.trim() || prompt;
	const fail = reason => ({ ok: false, kind: "image", text: lines("画图失败", `绘图：${cfg.image.label} · ${cfg.image.model}`, `原因：${reason}`), error: reason });
	if (!prompt) return fail("模型没有给出画图的描述。");
	if (left() < MIN_SECONDS) return fail(`等待时间不够了，请在${PARAMS}里把 Timeout 调大一些。`);
	try {
		const bytes = await generateImage(cfg.image, prompt, { timeout: left(), policy: cfg.policy });
		return { ok: true, kind: "image", text: caption, image: { ...publishImage(bytes), prompt } };
	} catch (error) {
		return fail(reasonOf(error));
	}
}

/**
 * 处理写作工具里的「撰写」：只请求模型写文字（不画图），回答按约定的格式拆成正文和三条修改建议。
 * @param {object} cfg resolveConfig 的成功结果
 * @param {object[]} messages 内部消息
 * @param {number} started 开始时间（毫秒），用来算还剩多少时间
 * @returns {Promise<{ok:boolean,kind:"text",text:string,refinements:string[],error?:string}>} 本次结果；失败时 text 是给用户看的说明
 */
async function compose(cfg, messages, started) {
	const input = cfg.vision ? messages : stripImages(messages);
	try {
		const reply = await callModel(cfg, input, { system: composeSystem(cfg.composePrompt), timeout: secondsLeft(started, cfg.timeout) });
		const { body, refinements } = splitCompose(reply.text);
		return body ? { ok: true, kind: "text", text: body, refinements } : { ...failure(cfg, "模型没有返回内容。"), refinements: BLANK_REFINEMENTS };
	} catch (error) {
		return { ...failure(cfg, reasonOf(error)), refinements: BLANK_REFINEMENTS };
	}
}

/**
 * 处理视觉智能（相机识图）：用户消息里只有一张照片。模型不能识图时直接说明、不去问模型；能识图就用视觉智能提示词，不带任何工具。
 * @param {object} cfg resolveConfig 的成功结果
 * @param {object[]} messages 内部消息
 * @param {number} started 开始时间（毫秒），用来算还剩多少时间
 * @returns {Promise<{ok:boolean,kind:"text",text:string,error?:string}>} 本次结果；失败时 text 是给用户看的说明
 */
async function see(cfg, messages, started) {
	if (!cfg.vision) return { ok: false, kind: "text", text: noVisionText(cfg), error: "当前模型不支持识图" };
	try {
		const reply = await callModel(cfg, messages, { system: cfg.visionPrompt, timeout: secondsLeft(started, cfg.timeout) });
		const text = reply.text.trim();
		return text ? { ok: true, kind: "text", text } : failure(cfg, "模型没有返回内容。");
	} catch (error) {
		return failure(cfg, reasonOf(error), imageHint(error));
	}
}

/**
 * 处理一次问话：先问模型，如果模型要画图再去画。
 * @param {object} cfg resolveConfig 的成功结果
 * @param {object[]} messages 内部消息
 * @param {number} started 开始时间（毫秒），用来算还剩多少时间
 * @returns {Promise<{ok:boolean,kind:"text"|"image",text:string,error?:string,image?:object}>} 本次结果；失败时 text 是给用户看的说明
 */
async function converse(cfg, messages, started) {
	const left = () => secondsLeft(started, cfg.timeout);
	const input = cfg.vision ? messages : stripImages(messages);
	const fail = reason => failure(cfg, reason);

	// Only explicit creation commands bypass planning. This avoids requiring Chat
	// Completions function calling on Sol/Astra and prevents search before drawing.
	const asked = userText(messages);
	if (cfg.image?.ok && /^(?:(?:请|帮我|给我|替我)\s*)*(?:画(?:一张|个|出)|生成(?:一张|个|幅)?(?:图片|图像|插画|照片)|绘制(?:一张|一幅)|draw\s+(?:a|an|me)\b|generate\s+(?:an?\s+)?image\b)/i.test(asked))
		return drawImage(cfg, messages, {arguments:{prompt:asked,caption:"已按你的描述生成图片。"}}, "", left);
	cfg = {...cfg,system:speechSystem(cfg)};
	let reply, fallback = false;
	const hosted = hostedConfig(cfg);
	try {
		if (hosted) {
			try { reply = await callModel(hosted,input,{tools:cfg.image?.ok ? [IMAGE_TOOL] : undefined,timeout:left()}); }
			catch (error) {
				// Only definitive request/permission rejections; never retry a timeout or 429.
				if (!searchUnavailable(error) || left() < MIN_SECONDS) throw error;
				fallback = true;
				reply = await askModel(cfg,input,cfg.image?.ok ? [IMAGE_TOOL] : undefined,left);
			}
		} else {
			fallback = cfg.webSearch === true;
			reply = await askModel(cfg, input, cfg.image?.ok ? [IMAGE_TOOL] : undefined, left);
		}
	} catch (error) {
		return failure(cfg, reasonOf(error), imageHint(error));
	}
	const call = reply.toolCalls.find(item => item.name === IMAGE_TOOL.name);
	if (call && cfg.image?.ok) return drawImage(cfg, messages, call, reply.text, left);
	const text = sourceText(reply).trim();
	return reply.text.trim() ? { ok: true, kind: "text", text: (fallback ? "（联网接口不可用，本次为非联网回答。请检查模型支持情况与 Responses 写入权限。）\n" : "") + text } : fail("模型没有返回内容。");
}

/**
 * 这条请求属于哪段会话、前文是什么。追问发往 /v1/sessions/<会话号>/responses，请求里只有新的一句话，
 * 前文要从自己存的对话里取回来，接在新的话前面；第一次提问就新开一个会话号。
 * @param {string|undefined} url `$request.url`
 * @param {object[]} asked 请求里的内部消息
 * @returns {{session:{id:string,resumed:boolean},messages:object[]}} 会话，以及要发给模型的完整消息
 */
function openSession(url, asked) {
	const id = sessionIdOf(url);
	if (!id) return { session: { id: newSessionId(), resumed: false }, messages: asked };
	// 请求里已经带着之前的回答，说明发来的就是完整的对话，不用再接
	const before = asked.some(message => message.role === "assistant") ? [] : recallConversation(id);
	const photos = before.flatMap(message => message.parts).filter(part => part.type === "image").length;
	if (before.length) log.info(`追问：带上前文 ${before.length} 条，照片 ${photos} 张`);
	else log.warn("追问：没找到这段对话的前文（已过期或没存下来），只按这一句回答");
	return { session: { id, resumed: true }, messages: [...before, ...asked] };
}

/**
 * 按请求种类把结果包成响应体：写作工具要 {body, refinements}，Siri 要文字或图片回答。
 * @param {{mode:"chat"|"compose",feature:string,contentKey:string,outcome:object,messages:object[],continueUrl:string,session:{id:string,resumed:boolean}}} options mode 是请求种类；contentKey 是请求要求的放正文的键；outcome 是本次结果；messages 用来取标题；session 是这条响应所属的会话
 * @returns {string} 完整的 SSE 文本
 */
function buildBody({ mode, feature, contentKey, outcome, messages, continueUrl, session }) {
	if (mode === "compose") return buildComposeBody({ text: outcome.text, refinements: outcome.refinements ?? BLANK_REFINEMENTS, contentKey, continueUrl, session });
	if (feature === "vision") return buildSiriBody({ text: outcome.text, continueUrl, summary: visionSummary(outcome.text), model: SIRI_VISION_MODEL_ID, session });
	const summary = deriveSummary(messages);
	return outcome.ok && outcome.kind === "image" ? buildSiriImageBody({ ...outcome.image, caption: outcome.text, summary, continueUrl, session }) : buildSiriBody({ text: outcome.text, continueUrl, summary, session });
}

/**
 * http-request 脚本入口：拦下 Siri 发往千问的请求，改调你配置的模型，再按千问的格式把结果交给 Siri。
 * 任何环节出错都保证只调用一次 `$done`：看不懂的请求原样放行（同时弹一条通知），其余错误显示在 Siri 的回答里。
 * @returns {Promise<void>} `$done` 被调用后结束
 */
async function run() {
	let finished = false;
	const finish = payload => {
		if (finished) return;
		finished = true;
		complete(payload);
	};
	try {
		const args = loadArgs();
		setLogLevel(args.LogLevel);
		const request = readRequest(globalThis.$request?.body, globalThis.$request?.headers);
		if (!request) {
			log.warn("请求体不是预期的 Siri 格式，已原样放行");
			notifyPassThrough("请求格式看不懂，已交给千问", lines("这条请求不是预期的 Siri 对话，没有用你的模型。", "把日志等级调到 DEBUG 再问一次，日志里会有请求的结构。"));
			return finish({});
		}

		const { mode, contentKey, feature } = request;
		if (!isEnabled(args, feature)) {
			log.info(`${FEATURE_NAMES[feature]}已在设置里关闭，原样放行`);
			recordPass(feature);
			return finish({});
		}
		const { session, messages } = openSession(globalThis.$request?.url, request.messages);
		const cfg = resolveConfig(args);
		const started = Date.now();
		const outcome = cfg.ok ? await (mode === "compose" ? compose : feature === "vision" ? see : converse)(cfg, messages, started) : { ok: false, kind: "text", text: lines("还没配置好", `原因：${cfg.error}`, `处理：${FIX_HINT}`), error: cfg.error };
		const ms = Date.now() - started;
		recordRequest({ ok: outcome.ok, kind: outcome.kind, feature, provider: cfg.provider, label: cfg.label, model: cfg.model, ms, chars: outcome.text.length, error: outcome.error });
		log.info(`${outcome.kind === "image" ? "绘图" : ACTION[feature]} ${cfg.label ?? "-"} ${cfg.model ?? "-"} ${outcome.ok ? "成功" : `失败：${outcome.error}`} · ${ms} 毫秒 · ${outcome.text.length} 字`);

		if (outcome.ok) {
			// 模型看不见照片就不存：存了也用不上，还占着本地存储
			const talk = cfg.vision ? messages : stripImages(messages, IMAGE_GONE);
			rememberConversation(session.id, [...talk, { role: "assistant", parts: [{ type: "text", text: outcome.text }] }]);
		}

		const continueUrl = cfg.site || FALLBACK_SITE;
		const body = buildBody({ mode, feature, contentKey, outcome, messages, continueUrl, session });
		finish({ response: { status: 200, headers: SSE_HEADERS, body } });
	} catch (error) {
		log.error(reasonOf(error));
		// 已经交出响应之后才出的错，请求并没有放行，不用通知
		if (!finished) notifyPassThrough("脚本出错，请求已交给千问", lines(`原因：${safeReason(error)}`, `详细情况看 ${APP} 的日志。`));
		finish({});
	}
}

exports["run"]=run;
},
"src/request.entry.mjs":(exports,require)=>{
const {run:run}=require("src/main.mjs");

run();


}
};
const cache=Object.create(null);function require(id){if(cache[id])return cache[id];const exports=cache[id]={};factories[id](exports,require);return exports;}
require("src/request.entry.mjs");
})();
