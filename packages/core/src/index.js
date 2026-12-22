import { animate } from '@straylightagency/animate';
import { EventsEmitter } from '@straylightagency/events';
import { clamp } from '@straylightagency/utils/number';
import { whenResize, whenScroll } from "@straylightagency/utils/dom";
import InputHandler from './InputHandler.js';

const defaultOptions = {
    wrapper: typeof window !== 'undefined' ? window : null,
    orientation: 'vertical',
    smoothWheel: true,
    smoothTouch: true,
    wheelMultiplier: 1,
    touchMultiplier: 1,
    lerp: 0.1,
    duration: 1_000,
    easing: 'easeOutCubic',
    autoRaf: true,
    anchors: true,
    updateHash: false,
    respectReducedMotion: true,
    prevent: null,
    virtualScroll: null,
    onScroll: null,
};

const emitter = new EventsEmitter();
const input = new InputHandler();

let currentOptions = Object.assign({}, defaultOptions);
let lerp;
let reducedMotion;
let animatedScroll;
let targetScroll;
let currentWrapper = typeof window !== 'undefined' ? window : null;
let isWindow = typeof window !== 'undefined' && currentWrapper === window;
let axis = 'y';
let velocity = 0;
let direction = 0;
let registered = false;
let running = true;
let destroyed = false;
let scrolling = false;
let rafId = null;
let animation;
let lastTime = 0;

let width = 0;
let height = 0;
let scrollWidth = 0;
let scrollHeight = 0;

let removeResizeListener;
let removeScrollListener;
let registeredOnScroll;

/**
 * @param {Object} options
 * @return {void}
 */
export function registerQuicksilver(options = {}) {
    if (registered) return;

    destroyed = false;
    running = true;

    configureQuicksilver(options);

    addListeners();
    resize();

    animatedScroll = readScroll();
    targetScroll = animatedScroll;

    input.start();

    registeredOnScroll = currentOptions.onScroll;

    if (typeof registeredOnScroll === 'function') {
        emitter.on('scroll', registeredOnScroll);
    }

    registered = true;

    emitScroll();
}

/**
 * @param {Object} options
 * @return {void}
 */
export function configureQuicksilver(options = {}) {
    if ( destroyed ) return;

    const previousOptions = currentOptions;
    const previousWrapper = currentWrapper;
    const previousAxis = axis;

    currentOptions = Object.assign(
        {},
        defaultOptions,
        currentOptions,
        options
    );

    currentWrapper = currentOptions.wrapper ?? window;
    isWindow = currentWrapper === window;

    lerp = clamp( Number( currentOptions.lerp ), 0.001, 1 );
    axis = currentOptions.orientation === 'vertical' ? 'y' : 'x';

    reducedMotion = currentOptions.respectReducedMotion && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const wrapperChanged = previousWrapper !== currentWrapper;
    const axisChanged = previousAxis !== axis;

    const inputOptionsChanged =
        previousOptions.smoothWheel !== currentOptions.smoothWheel ||
        previousOptions.smoothTouch !== currentOptions.smoothTouch ||
        previousOptions.anchors !== currentOptions.anchors;

    const engineChanged = wrapperChanged || axisChanged;

    if ( registered && previousOptions.onScroll !== currentOptions.onScroll ) {
        if ( registeredOnScroll ) {
            emitter.off('scroll', registeredOnScroll );
        }

        registeredOnScroll = currentOptions.onScroll;

        if ( typeof registeredOnScroll === 'function' ) {
            emitter.on('scroll', registeredOnScroll );
        }
    }

    if ( registered && ( engineChanged || inputOptionsChanged ) ) {
        input.stop();

        if ( engineChanged ) {
            removeListeners();

            cancelAnimation();
            cancelRaf();

            scrolling = false;
            velocity = 0;
            direction = 0;

            resize();

            animatedScroll = readScroll();
            targetScroll = animatedScroll;

            addListeners();
        }

        if ( running ) {
            input.start();
        }

        if ( engineChanged ) {
            emitScroll();
        }
    }
}

/**
 * @return {Window}
 */
export function wrapper() {
    return currentWrapper;
}

/**
 * @return {{wrapper: Window|null, orientation: string, smoothWheel: boolean, smoothTouch: boolean, wheelMultiplier: number, touchMultiplier: number, lerp: number, duration: number, easing: string, autoRaf: boolean, anchors: boolean, updateHash: boolean, respectReducedMotion: boolean, prevent: null, virtualScroll: null, onScroll: null}}
 */
export function options() {
    return currentOptions;
}

/**
 * @return {Number}
 */
export function viewport() {
    return axis === 'y' ? height : width;
}

/**
 * @return {Number}
 */
export function content() {
    return axis === 'y' ? scrollHeight : scrollWidth;
}

/**
 * @return {Number}
 */
export function limit() {
    return Math.max(0, content() - viewport());
}

/**
 * @return {Object}
 */
export function scroll() {
    return animatedScroll;
}

/**
 * @return {Boolean}
 */
export function isSmooth() {
    return scrolling || animation !== null;
}

/**
 * @return {Boolean}
 */
export function isScrolling() {
    return scrolling;
}

/**
 * @return {Boolean}
 */
export function isRunning() {
    return running;
}

/**
 * @return {Boolean}
 */
export function isDestroyed() {
    return destroyed;
}

/**
 * @param {Function} callback
 * @return {Function}
 */
export function onScroll(callback) {
    emitter.on('scroll', callback);

    return () => offScroll( callback );
}

/**
 * @param {Function} callback
 * @return {Function}
 */
export function onceScroll(callback) {
    emitter.once('scroll', callback);

    return () => offScroll( callback );
}

/**
 * @param {Function} callback
 * @return {void}
 */
export function offScroll(callback) {
    emitter.off('scroll', callback);
}

/**
 * @return {void}
 */
export function stopQuicksilver() {
    if ( ! running || destroyed ) return;

    velocity = 0;
    running = false;
    scrolling = false;
    input.stop();
    cancelRaf();
    cancelAnimation();
}

/**
 * @return {void}
 */
export function startQuicksilver() {
    if ( running || destroyed ) return;

    running = true;
    animatedScroll = readScroll();
    targetScroll = animatedScroll;

    if ( registered ) {
        input.start();
    }

    emitScroll();
}

/**
 * @return {void}
 */
export function destroyQuicksilver() {
    if ( destroyed ) return;

    stopQuicksilver();
    destroyed = true;

    removeListeners();

    if ( registeredOnScroll ) {
        emitter.off('scroll', registeredOnScroll );
        registeredOnScroll = null;
    }

    emitter.clear();

    registered = false;
}

/**
 * @return {Boolean}
 */
export function refreshQuicksilver() {
    if (destroyed || !registered) return false;

    if (!resize()) return false;

    cancelAnimation();
    cancelRaf();

    animatedScroll = clamp(readScroll(), 0, limit());
    targetScroll = animatedScroll;

    scrolling = false;
    velocity = 0;
    direction = 0;

    emitScroll();

    return true;
}

/**
 * @param {Number} delta
 * @return {void}
 */
export function onInput(delta) {
    if ( ! running || destroyed ) return;

    if (!Number.isFinite(animatedScroll) || !Number.isFinite(targetScroll)) {
        animatedScroll = readScroll();
        targetScroll = animatedScroll;
    }

    cancelAnimation();
    targetScroll = clamp(targetScroll + delta, 0, limit() );
    scrolling = Math.abs( targetScroll - animatedScroll ) > 0.1;

    if (reducedMotion || lerp >= 1) {
        animatedScroll = targetScroll;
        writeScroll(animatedScroll);
        scrolling = false;
        velocity = 0;
        emitScroll();
        return;
    }

    if (scrolling) startRaf();
}

/**
 * @param {WheelEvent} event
 * @param {Number} suppliedDelta
 * @return {Boolean}
 */
export function canScrollNested(event, suppliedDelta = null) {
    const path = typeof event.composedPath === 'function' ? event.composedPath() : getEventPath( event.target );

    const delta = suppliedDelta ?? ( axis === 'y' ? ( event.deltaY ?? 0 ) : ( event.deltaX ?? event.deltaY ?? 0 ) );

    const positive = delta > 0;

    for (const node of path) {
        if ( ! ( node instanceof HTMLElement ) ) continue;

        if ( node === currentWrapper || node === document.documentElement || node === document.body ) break;

        const style = window.getComputedStyle( node );

        const overflow = axis === 'y' ? style.overflowY : style.overflowX;

        if ( ! ['auto', 'scroll', 'overlay'].includes( overflow ) ) continue;

        const current = axis === 'y' ? node.scrollTop : node.scrollLeft;

        const maximum = axis === 'y' ? node.scrollHeight - node.clientHeight : node.scrollWidth - node.clientWidth;

        if ( maximum <= 0 ) continue;

        if ( positive ? current < maximum - 1 : current > 1 ) return true;
    }

    return false;
}

/**
 * @param {HTMLElement} target
 * @param {Object} options
 * @return {Animation|null}
 */
export function scrollTo(target, options = {}) {
    if ( ! running || destroyed ) return null;

    const settings = {
        offset: 0,
        duration: 1000,
        easing: 'easeOutCubic',
        immediate: false,
        ...options,
    };

    const destination = resolveTarget( target, settings.offset );
    if ( destination === null || Number.isNaN( destination ) ) return null;

    const to = clamp( destination, 0, limit() );

    cancelAnimation();
    cancelRaf();

    scrolling = false;

    const immediate = settings.immediate || settings.duration <= 0 || reducedMotion

    if ( immediate ) {
        targetScroll = to;
        animatedScroll = to;
        velocity = 0;
        direction = 0;
        writeScroll(to);
        emitScroll();

        settings.onComplete?.()

        return null;
    }

    const from = readScroll();
    targetScroll = to;
    scrolling = true;

    let instance = animate({
        from,
        to,
        duration: settings.duration,
        easing: settings.easing,
        update: value => {
            const previous = animatedScroll;
            animatedScroll = clamp( value, 0, limit() );
            velocity = animatedScroll - previous;
            direction = Math.sign( velocity );
            writeScroll( animatedScroll );
            emitScroll();
        },
        onStart: () => settings.onStart?.(),
        onComplete: () => {
            if ( animation !== instance ) return;

            animatedScroll = to;
            targetScroll = to;
            velocity = 0;
            scrolling = false;
            writeScroll( to );
            animation = null;
            emitScroll();
            settings.onComplete?.()
        },
        onAbort: () => {
            if (animation === instance) animation = null;
        },
    });

    animation = instance;
    return instance;
}

/**
 * @param {Number} time
 * @return {void}
 */
export function raf(time) {
    rafId = null;
    if ( ! running || destroyed || !scrolling ) return;

    const deltaTime = lastTime ? Math.min(time - lastTime, 64) : 16.667;
    lastTime = time;

    const factor = 1 - Math.pow(1 - lerp, deltaTime / 16.667);
    const previous = animatedScroll;

    animatedScroll += (targetScroll - animatedScroll) * factor;

    if ( Math.abs( targetScroll - animatedScroll ) < 0.1 ) {
        animatedScroll = targetScroll;
        scrolling = false;
    }

    velocity = animatedScroll - previous;
    direction = Math.sign(velocity);
    writeScroll(animatedScroll);
    emitScroll();

    if ( scrolling && currentOptions.autoRaf ) {
        rafId = requestAnimationFrame( raf );
    } else if ( ! scrolling ) {
        velocity = 0;
        lastTime = 0;
    }
}

/**
 * @return {void}
 */
function removeListeners() {
    removeResizeListener?.();
    removeScrollListener?.();

    removeResizeListener = null;
    removeScrollListener = null;
}

/**
 * @return {void}
 */
function addListeners() {
    removeScrollListener = whenScroll(
        onNativeScroll, false, currentWrapper
    );

    removeResizeListener = whenResize(
        onResize, true, currentWrapper
    );
}

/**
 * @return {void}
 */
function onNativeScroll() {
    const value = readScroll();

    if (Math.abs(value - animatedScroll) < 1) return;

    cancelAnimation();
    cancelRaf();

    const difference = value - animatedScroll;
    direction = Math.sign(difference);
    velocity = difference;
    animatedScroll = value;
    targetScroll = value;
    scrolling = false;

    emitScroll();
}

/**
 * @return {void}
 */
function onResize() {
    if ( ! resize() ) return;

    cancelAnimation();
    cancelRaf();

    targetScroll = clamp(targetScroll, 0, limit());
    animatedScroll = clamp(readScroll(), 0, limit());

    scrolling = false;
    velocity = 0;

    emitScroll();
}

/**
 * @return {Boolean}
 */
function resize() {
    const newWidth = isWindow
        ? window.innerWidth
        : currentWrapper.clientWidth;

    const newHeight = isWindow
        ? window.innerHeight
        : currentWrapper.clientHeight;

    const newScrollWidth = isWindow
        ? document.documentElement.scrollWidth
        : currentWrapper.scrollWidth;

    const newScrollHeight = isWindow
        ? document.documentElement.scrollHeight
        : currentWrapper.scrollHeight;

    const changed =
        width !== newWidth ||
        height !== newHeight ||
        scrollWidth !== newScrollWidth ||
        scrollHeight !== newScrollHeight;

    width = newWidth;
    height = newHeight;
    scrollWidth = newScrollWidth;
    scrollHeight = newScrollHeight;

    return changed;
}

/**
 * @param {Number} value
 * @return {Number}
 */
function writeScroll(value) {
    const scroll = clamp(value, 0, limit());

    if (isWindow) {
        window.scrollTo({
            left: axis === 'x' ? scroll : window.scrollX,
            top: axis === 'y' ? scroll : window.scrollY,
            behavior: 'instant',
        });
    } else if (axis === 'y') {
        currentWrapper.scrollTop = scroll;
    } else {
        currentWrapper.scrollLeft = scroll;
    }

    return scroll;
}

/**
 * @return {Number}
 */
function readScroll() {
    if (isWindow) {
        return axis === 'y' ? window.scrollY : window.scrollX;
    }

    return axis === 'y' ? currentWrapper.scrollTop : currentWrapper.scrollLeft;
}

/**
 * @return {void}
 */
function emitScroll() {
    const dimensionsLimit = limit();

    const progress = dimensionsLimit === 0 ? 0 : animatedScroll / dimensionsLimit;

    const data = {
        scroll: animatedScroll,
        target: targetScroll,
        limit: dimensionsLimit,
        isScrolling: scrolling,
        isSmooth: isSmooth(),
        progress,
        velocity,
        direction,
    };

    emitter.emit('scroll', data);
}

/**
 * @return {void}
 */
function cancelAnimation() {
    if ( ! animation ) return;

    const animateInstance = animation;
    animation = null;
    animateInstance.abort();
}

/**
 * @return {void}
 */
function startRaf() {
    if ( ! currentOptions.autoRaf || rafId !== null || !running ) return;

    lastTime = 0;
    rafId = requestAnimationFrame( raf );
}

/**
 * @return {void}
 */
function cancelRaf() {
    if ( rafId !== null ) cancelAnimationFrame( rafId );

    rafId = null;
    lastTime = 0;
}

/**
 * @param {HTMLElement|Number|String|Object} target
 * @param {Number} offset
 * @return {Number|null}
 */
function resolveTarget(target, offset = 0) {
    if ( typeof target === 'number' ) return target + offset;

    if ( typeof target === 'string' ) {
        if ( target === 'top' ) return offset;

        if ( target === 'bottom' ) return limit() + offset;

        let element;

        try {
            element = document.querySelector( target );
        } catch {
            return null;
        }

        if ( ! element ) return null;

        target = element;
    }

    if ( typeof HTMLElement !== 'undefined' && target instanceof HTMLElement ) {
        const rect = target.getBoundingClientRect();

        let position;

        if ( isWindow ) {
            position = axis === 'y' ? rect.top + window.scrollY : rect.left + window.scrollX;
        } else {
            const wrapperRect = currentWrapper.getBoundingClientRect();

            position = axis === 'y' ? rect.top - wrapperRect.top + currentWrapper.scrollTop : rect.left - wrapperRect.left + currentWrapper.scrollLeft;
        }

        return position + offset;
    }

    if ( target && typeof target === 'object' ) {
        const value = axis === 'y' ? target.top : target.left;

        if ( typeof value === 'number' ) return value + offset;
    }

    return null;
}

/**
 * @param {HTMLElement} target
 * @return {Array}
 */
function getEventPath(target) {
    const path = [];

    let node = target;

    while ( node ) {
        path.push( node );

        if ( node === currentWrapper ) break;

        node = node.parentNode;
    }

    return path;
}