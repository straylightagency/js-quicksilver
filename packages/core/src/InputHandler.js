import {wrapper, options, viewport, canScrollNested, isRunning, onInput, scrollTo} from './index.js';

export default class InputHandler {
    constructor() {
        this.started = false;
        this.touchY = 0;
        this.touchX = 0;

        this.onWheel = this.onWheel.bind(this);
        this.onTouchStart = this.onTouchStart.bind(this);
        this.onTouchMove = this.onTouchMove.bind(this);
        this.onClick = this.onClick.bind(this);
    }

    /**
     * @return {void}
     */
    start() {
        if (this.started) return;
        this.started = true;
        this.wrapper = wrapper();

        const { smoothWheel, smoothTouch, anchors } = options();

        if ( smoothWheel ) {
            this.wrapper.addEventListener('wheel', this.onWheel, { passive: false });
        }

        if ( smoothTouch ) {
            this.wrapper.addEventListener('touchstart', this.onTouchStart, { passive: true });
            this.wrapper.addEventListener('touchmove', this.onTouchMove, { passive: false });
        }

        if ( anchors ) {
            this.wrapper.addEventListener('click', this.onClick );
        }
    }

    /**
     * @return {void}
     */
    stop() {
        if ( ! this.started ) return;

        this.touchY = 0;
        this.touchX = 0;

        this.started = false;

        this.wrapper.removeEventListener( 'wheel', this.onWheel );
        this.wrapper.removeEventListener( 'touchstart', this.onTouchStart );
        this.wrapper.removeEventListener( 'touchmove', this.onTouchMove );
        this.wrapper.removeEventListener( 'click', this.onClick );

        this.wrapper = null;
    }

    /**
     * @param {WheelEvent} event
     * @param {Number} delta
     * @return {Boolean}
     */
    shouldIgnore(event, delta = null) {
        const { prevent } = options();

        if (typeof prevent === 'function' && prevent(event)) return true;
        if (typeof prevent === 'string' && event.target?.closest?.(prevent)) return true;
        if (event.defaultPrevented) return true;
        if (event.ctrlKey) return true;

        const target = event.target;
        if (target?.closest?.('input, textarea, select, [contenteditable="true"]')) return true;

        return canScrollNested( event, delta );
    }

    /**
     * @param {WheelEvent} event
     * @return {void}
     */
    onWheel(event) {
        if ( ! isRunning() ) return;

        const { wheelMultiplier, orientation, virtualScroll } = options();

        let deltaX = event.deltaX;
        let deltaY = event.deltaY;

        if (event.deltaMode === 1) {
            deltaX *= 16;
            deltaY *= 16;
        } else if (event.deltaMode === 2) {
            deltaX *= viewport();
            deltaY *= viewport();
        }

        deltaX *= wheelMultiplier;
        deltaY *= wheelMultiplier;

        const delta = orientation === 'horizontal' ? ( deltaX || deltaY ) : deltaY;

        if ( ! delta || this.shouldIgnore( event, delta ) ) return;

        const accepted = virtualScroll?.( { event, deltaX, deltaY } );

        if ( accepted === false ) return;

        event.preventDefault();

        onInput(delta);
    }

    /**
     * @param {TouchEvent} event
     * @return {void}
     */
    onTouchStart(event) {
        if ( event.touches.length !== 1 ) return;

        this.touchY = event.touches[0].clientY;
        this.touchX = event.touches[0].clientX;
    }

    /**
     * @param {TouchEvent} event
     * @return {void}
     */
    onTouchMove(event) {
        if ( ! isRunning() || event.touches.length !== 1) return;

        const { touchMultiplier, orientation, virtualScroll } = options();

        const touch = event.touches[0];
        const deltaY = this.touchY - touch.clientY;
        const deltaX = this.touchX - touch.clientX;

        this.touchY = touch.clientY;
        this.touchX = touch.clientX;

        const delta = orientation === 'horizontal' ? deltaX : deltaY;

        if ( ! delta || this.shouldIgnore( event, delta ) ) return;

        const accepted = virtualScroll?.( { event, deltaX, deltaY } );

        if ( accepted === false ) return;

        event.preventDefault();

        onInput(delta * touchMultiplier);
    }

    /**
     * @param {MouseEvent} event
     * @return {void}
     */
    onClick(event) {
        if ( ! isRunning() || event.defaultPrevented || event.button !== 0 ) return;

        if ( event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ) return;

        const anchor = event.target?.closest?.('a[href^="#"]');

        if (!anchor || anchor.target || anchor.hasAttribute('download')) return;

        const href = anchor.getAttribute('href');

        if ( ! href || href === '#' ) return;

        let id;

        try {
            id = decodeURIComponent( href.slice( 1 ) );
        } catch {
            return;
        }

        const target = document.getElementById( id) ;

        if ( ! target ) return;

        event.preventDefault();

        scrollTo( target );

        const { updateHash } = options();

        if ( updateHash ) {
            history.pushState(null, '', `#${encodeURIComponent( id )}`);
        }
    }
}
