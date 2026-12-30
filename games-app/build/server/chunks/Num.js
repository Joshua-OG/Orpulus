import { At as escape_html, Et as noop, G as _classPrivateMethodInitSpec, H as state, Ot as run, T as render_effect, V as set, _t as EFFECT_TRANSPARENT, gt as EFFECT_PRESERVED, h as get, i as derived, t as attr_class, xt as _defineProperty } from "./server2.js";
import { i as _classPrivateFieldInitSpec, n as _classPrivateFieldSet2, r as _assertClassBrand, t as _classPrivateFieldGet2 } from "./classPrivateFieldGet2.js";
import "./index-server.js";
// node_modules/svelte/src/easing/index.js
/**
* Returns value as is.
*
* @param {number} t
* @returns {number}
*/
function linear(t) {
	return t;
}
/**
* Cubic scaling, decelerate towards end.
*
* @param {number} t
* @returns {number}
*/
function cubicOut(t) {
	const f = t - 1;
	return f * f * f + 1;
}
globalThis.Date;
globalThis.Set;
globalThis.Map;
globalThis.URL;
globalThis.URLSearchParams;
// node_modules/svelte/src/internal/client/timing.js
/** @import { Raf } from '#client' */
var now = () => Date.now();
/** @type {Raf} */
var raf = {
	tick: /** @param {any} _ */ (_) => {
		return noop(_);
	},
	now: () => now(),
	tasks: /* @__PURE__ */ new Set()
};
// node_modules/svelte/src/internal/client/loop.js
/** @import { TaskCallback, Task, TaskEntry } from '#client' */
/**
* @returns {void}
*/
function run_tasks() {
	const now = raf.now();
	raf.tasks.forEach((task) => {
		if (!task.c(now)) {
			raf.tasks.delete(task);
			task.f();
		}
	});
	if (raf.tasks.size !== 0) raf.tick(run_tasks);
}
/**
* Creates a new task that runs on each raf frame
* until it returns a falsy value or is aborted
* @param {TaskCallback} callback
* @returns {Task}
*/
function loop(callback) {
	/** @type {TaskEntry} */
	let task;
	if (raf.tasks.size === 0) raf.tick(run_tasks);
	return {
		promise: new Promise((fulfill) => {
			raf.tasks.add(task = {
				c: callback,
				f: fulfill
			});
		}),
		abort() {
			raf.tasks.delete(task);
		}
	};
}
// node_modules/svelte/src/motion/utils.js
/**
* @param {any} obj
* @returns {obj is Date}
*/
function is_date(obj) {
	return Object.prototype.toString.call(obj) === "[object Date]";
}
// node_modules/svelte/src/internal/client/dom/reconciler.js
var _globalThis;
(_globalThis = globalThis) !== null && _globalThis !== void 0 && (_globalThis = _globalThis.window) !== null && _globalThis !== void 0 && _globalThis.trustedTypes;
EFFECT_TRANSPARENT | EFFECT_PRESERVED;
// node_modules/svelte/src/internal/client/dom/elements/bindings/size.js
var _ResizeObserverSingleton;
var _listeners = /* @__PURE__ */ new WeakMap();
var _observer = /* @__PURE__ */ new WeakMap();
var _options = /* @__PURE__ */ new WeakMap();
var _ResizeObserverSingleton_brand = /* @__PURE__ */ new WeakSet();
/**
* We create one listener for all elements
* @see {@link https://groups.google.com/a/chromium.org/g/blink-dev/c/z6ienONUb5A/m/F5-VcUZtBAAJ Explanation}
*/
var ResizeObserverSingleton = class {
	/** @param {ResizeObserverOptions} options */
	constructor(options) {
		_classPrivateMethodInitSpec(this, _ResizeObserverSingleton_brand);
		_classPrivateFieldInitSpec(this, _listeners, /* @__PURE__ */ new WeakMap());
		_classPrivateFieldInitSpec(this, _observer, void 0);
		_classPrivateFieldInitSpec(this, _options, void 0);
		_classPrivateFieldSet2(_options, this, options);
	}
	/**
	* @param {Element} element
	* @param {(entry: ResizeObserverEntry) => any} listener
	*/
	observe(element, listener) {
		var listeners = _classPrivateFieldGet2(_listeners, this).get(element) || /* @__PURE__ */ new Set();
		listeners.add(listener);
		_classPrivateFieldGet2(_listeners, this).set(element, listeners);
		_assertClassBrand(_ResizeObserverSingleton_brand, this, _getObserver).call(this).observe(element, _classPrivateFieldGet2(_options, this));
		return () => {
			var listeners = _classPrivateFieldGet2(_listeners, this).get(element);
			listeners.delete(listener);
			if (listeners.size === 0) {
				_classPrivateFieldGet2(_listeners, this).delete(element);
				/** @type {ResizeObserver} */ _classPrivateFieldGet2(_observer, this).unobserve(element);
			}
		};
	}
};
_ResizeObserverSingleton = ResizeObserverSingleton;
function _getObserver() {
	var _this$observer;
	return (_this$observer = _classPrivateFieldGet2(_observer, this)) !== null && _this$observer !== void 0 ? _this$observer : _classPrivateFieldSet2(_observer, this, new ResizeObserver(
		/** @param {any} entries */
		(entries) => {
			for (var entry of entries) {
				_ResizeObserverSingleton.entries.set(entry.target, entry);
				for (var listener of _classPrivateFieldGet2(_listeners, this).get(entry.target) || []) listener(entry);
			}
		}
	));
}
_defineProperty(ResizeObserverSingleton, "entries", /* @__PURE__ */ new WeakMap());
if (typeof HTMLElement === "function");
// node_modules/svelte/src/motion/tweened.js
/**
* @template T
* @param {T} a
* @param {T} b
* @returns {(t: number) => T}
*/
function get_interpolator(a, b) {
	if (a === b || a !== a) return () => a;
	const type = typeof a;
	if (type !== typeof b || Array.isArray(a) !== Array.isArray(b)) throw new Error("Cannot interpolate values of different type");
	if (Array.isArray(a)) {
		const arr = b.map((bi, i) => {
			return get_interpolator(
				/** @type {Array<any>} */
				a[i],
				bi
			);
		});
		return (t) => arr.map((fn) => fn(t));
	}
	if (type === "object") {
		if (!a || !b) throw new Error("Object cannot be null");
		if (is_date(a) && is_date(b)) {
			const an = a.getTime();
			const delta = b.getTime() - an;
			return (t) => new Date(an + t * delta);
		}
		const keys = Object.keys(b);
		/** @type {Record<string, (t: number) => T>} */
		const interpolators = {};
		keys.forEach((key) => {
			interpolators[key] = get_interpolator(a[key], b[key]);
		});
		return (t) => {
			/** @type {Record<string, any>} */
			const result = {};
			keys.forEach((key) => {
				result[key] = interpolators[key](t);
			});
			return result;
		};
	}
	if (type === "number") {
		const delta = b - a;
		return (t) => a + t * delta;
	}
	return () => b;
}
var _current = /* @__PURE__ */ new WeakMap();
var _target = /* @__PURE__ */ new WeakMap();
var _defaults = /* @__PURE__ */ new WeakMap();
var _task = /* @__PURE__ */ new WeakMap();
/**
* A wrapper for a value that tweens smoothly to its target value. Changes to `tween.target` will cause `tween.current` to
* move towards it over time, taking account of the `delay`, `duration` and `easing` options.
*
* ```svelte
* <script>
* 	import { Tween } from 'svelte/motion';
*
* 	const tween = new Tween(0);
* <\/script>
*
* <input type="range" bind:value={tween.target} />
* <input type="range" value={tween.current} disabled />
* ```
* @template T
* @since 5.8.0
*/
var Tween = class Tween {
	/**
	* @param {T} value
	* @param {TweenOptions<T>} options
	*/
	constructor(value, options = {}) {
		_classPrivateFieldInitSpec(this, _current, void 0);
		_classPrivateFieldInitSpec(this, _target, void 0);
		_classPrivateFieldInitSpec(this, _defaults, void 0);
		_classPrivateFieldInitSpec(this, _task, null);
		_classPrivateFieldSet2(_current, this, /* @__PURE__ */ state(value));
		_classPrivateFieldSet2(_target, this, /* @__PURE__ */ state(value));
		_classPrivateFieldSet2(_defaults, this, options);
	}
	/**
	* Create a tween whose value is bound to the return value of `fn`. This must be called
	* inside an effect root (for example, during component initialisation).
	*
	* ```svelte
	* <script>
	* 	import { Tween } from 'svelte/motion';
	*
	* 	let { number } = $props();
	*
	* 	const tween = Tween.of(() => number);
	* <\/script>
	* ```
	* @template U
	* @param {() => U} fn
	* @param {TweenOptions<U>} [options]
	*/
	static of(fn, options) {
		const tween = new Tween(fn(), options);
		render_effect(() => {
			tween.set(fn());
		});
		return tween;
	}
	/**
	* Sets `tween.target` to `value` and returns a `Promise` that resolves if and when `tween.current` catches up to it.
	*
	* If `options` are provided, they will override the tween's defaults.
	* @param {T} value
	* @param {TweenOptions<T>} [options]
	* @returns
	*/
	set(value, options) {
		set(_classPrivateFieldGet2(_target, this), value);
		let { delay = 0, duration = 400, easing = linear, interpolate = get_interpolator } = {
			..._classPrivateFieldGet2(_defaults, this),
			...options
		};
		if (duration === 0) {
			var _classPrivateFieldGet2$1;
			(_classPrivateFieldGet2$1 = _classPrivateFieldGet2(_task, this)) === null || _classPrivateFieldGet2$1 === void 0 || _classPrivateFieldGet2$1.abort();
			set(_classPrivateFieldGet2(_current, this), value);
			return Promise.resolve();
		}
		const start = raf.now() + delay;
		/** @type {(t: number) => T} */
		let fn;
		let started = false;
		let previous_task = _classPrivateFieldGet2(_task, this);
		_classPrivateFieldSet2(_task, this, loop((now) => {
			if (now < start) return true;
			if (!started) {
				started = true;
				const prev = _classPrivateFieldGet2(_current, this).v;
				fn = interpolate(prev, value);
				if (typeof duration === "function") duration = duration(prev, value);
				previous_task === null || previous_task === void 0 || previous_task.abort();
				previous_task = null;
			}
			const elapsed = now - start;
			if (elapsed > duration) {
				set(_classPrivateFieldGet2(_current, this), value);
				return false;
			}
			set(_classPrivateFieldGet2(_current, this), fn(easing(elapsed / duration)));
			return true;
		}));
		return _classPrivateFieldGet2(_task, this).promise;
	}
	get current() {
		return get(_classPrivateFieldGet2(_current, this));
	}
	get target() {
		return get(_classPrivateFieldGet2(_target, this));
	}
	set target(v) {
		this.set(v);
	}
};
// src/lib/games/ui/common/Num.svelte
function Num($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { value = 0, duration = 650, delta = true } = $$props;
		const num = (x) => Number.isFinite(+x) ? +x : 0;
		const t = new Tween(run(() => num(value)), {
			duration: run(() => duration),
			easing: cubicOut
		});
		run(() => num(value));
		const isInt = derived(() => Number.isInteger(num(value)));
		$$renderer.push(`<span${attr_class("num svelte-12dfkow", void 0, { "bump": false })}><!---->`);
		$$renderer.push(`<span${attr_class("val svelte-12dfkow", void 0, { "flash": false })}>${escape_html(isInt() ? Math.round(t.current) : t.current.toFixed(1))}</span>`);
		$$renderer.push(`<!----> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></span>`);
	});
}
export { Num as t };

//# sourceMappingURL=Num.js.map