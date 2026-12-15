import { ref, onMounted, onUnmounted } from 'vue';
import { offScroll, onScroll, scrollTo } from "@straylightagency/quicksilver";

/**
 * @return {{scroll: Ref<UnwrapRef<number>, UnwrapRef<number> | number>, velocity: Ref<UnwrapRef<number>, UnwrapRef<number> | number>, direction: Ref<UnwrapRef<number>, UnwrapRef<number> | number>, progress: Ref<UnwrapRef<number>, UnwrapRef<number> | number>, isScrolling: Ref<UnwrapRef<boolean>, UnwrapRef<boolean> | boolean>, isSmooth: Ref<UnwrapRef<boolean>, UnwrapRef<boolean> | boolean>, scrollTo: (function(HTMLElement, Object=): (Animation|null))|*, start: start, stop: stop}}
 */
export default function useQuicksilver() {
    const scroll = ref(0);
    const velocity = ref(0);
    const direction = ref(0);
    const progress = ref(0);

    const isScrolling = ref(false);
    const isSmooth = ref(false);

    let started = false;

    function handleScroll(data) {
        scroll.value = data.scroll;
        velocity.value = data.velocity;
        direction.value = data.direction;
        progress.value = data.progress;

        isScrolling.value = data.isScrolling;
        isSmooth.value = data.isSmooth;
    }

    function start() {
        if ( started ) return;

        started = true;
        onScroll( handleScroll );
    }

    function stop() {
        if ( ! started ) return;

        started = false;
        offScroll( handleScroll );
    }

    onMounted( start );
    onUnmounted( stop );

    return {
        scroll,
        velocity,
        direction,
        progress,

        isScrolling,
        isSmooth,

        scrollTo,
        start,
        stop
    };
}