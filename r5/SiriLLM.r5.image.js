/* Siri LLM 1.6.2-r5; MIT. See LICENSE and licenses/. */
(()=>{"use strict";
const __SIRI_LLM_VERSION__="1.6.2-r5";
const factories={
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
"src/serve-image.mjs":(exports,require)=>{
const {PATTERNS:PATTERNS}=require("src/constants.mjs");
const {base64ToBytes:base64ToBytes}=require("src/bytes.mjs");
const {complete:complete,log:log,setLogLevel:setLogLevel}=require("src/log.mjs");
const {loadArgs:loadArgs}=require("src/settings.mjs");
const {loadImage:loadImage}=require("src/state.mjs");

/** 返回给 Surge 的 404 内容（binary-body-mode 下响应体要是字节） */
const NOT_FOUND = Uint8Array.from("Not Found", char => char.charCodeAt(0));

/**
 * http-request 脚本入口：Siri 来取我们生成的图片时，直接把存在本地的图片返回给它，不访问外网。
 * @returns {void}
 */
function run() {
	try {
		setLogLevel(loadArgs().LogLevel);
		const request = globalThis.$request ?? {};
		const id = (request.method ?? "GET") === "GET" && new RegExp(PATTERNS.image).test(request.url ?? "") ? /\/([0-9a-f]{32})\.(?:png|jpg|webp)(?:\?.*)?$/.exec(request.url)?.[1] : null;
		const image = id ? loadImage(id) : null;
		if (!image || !["image/png","image/jpeg","image/webp"].includes(image.mime)) {
			log.warn(`本地没有这张图片：${id ?? "地址格式不对"}`);
			return complete({ response: { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }, body: NOT_FOUND } });
		}
		const bytes = base64ToBytes(image.b64);
		log.info(`返回本地图片 ${id} · ${bytes.length} 字节`);
		complete({ response: { status: 200, headers: { "Content-Type": image.mime, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }, body: bytes } });
	} catch (error) {
		log.error(error?.message ?? error);
		complete({ response: { status: 404, headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" }, body: NOT_FOUND } });
	}
}

exports["run"]=run;
},
"src/image.entry.mjs":(exports,require)=>{
const {run:run}=require("src/serve-image.mjs");

run();


}
};
const cache=Object.create(null);function require(id){if(cache[id])return cache[id];const exports=cache[id]={};factories[id](exports,require);return exports;}
require("src/image.entry.mjs");
})();
