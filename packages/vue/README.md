# @straylightagency/quicksilver

A lightweight and configurable smooth scrolling engine for browser applications.

Quicksilver provides smooth scrolling based on interpolation or timed animations, with support for vertical and horizontal scrolling, mouse wheel and touch input, nested scrollable elements, and programmatic scrolling.

It also includes a dedicated Vue.js integration through `@straylightagency/quicksilver-vue`.

## Features

- Native ES modules.
- Configurable smooth scrolling using linear interpolation.
- Vertical and horizontal scrolling.
- Mouse wheel and touch input handling.
- Support for nested scrollable elements.
- Programmatic scrolling to elements, selectors, or coordinates.
- Scroll progress, velocity, and direction tracking.
- Configurable scroll behavior and input multipliers.
- Automatic dimension recalculation and manual refresh.
- Support for `prefers-reduced-motion`.
- Optional manual animation frame control.
- Dedicated Vue.js integration through `@straylightagency/quicksilver-vue`.

## Table of contents

- [Installation](#installation)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Updating dimensions](#updating-dimensions)
- [Scrolling programmatically](#scrolling-programmatically)
- [Scroll events](#scroll-events)
- [Manual animation frame](#manual-animation-frame)
- [API reference](#api-reference)
- [Vue.js integration](#vuejs-integration)
- [Contributing](#contributing)
- [License](#license)

## Installation

Install the core package using npm:

```bash
npm install @straylightagency/quicksilver
```

## Quick start

Register Quicksilver with your preferred configuration:

```js
import {
    registerQuicksilver,
    destroyQuicksilver,
} from '@straylightagency/quicksilver';

registerQuicksilver({
    lerp: 0.1,
    smoothWheel: true,
    smoothTouch: true,
});

// Destroy the engine when it is no longer needed
destroyQuicksilver();
```

Quicksilver uses the browser window as its default scrolling container.

You can also provide a custom wrapper:

```js
registerQuicksilver({
    wrapper: document.querySelector('#scroll-container'),
    orientation: 'vertical',
    lerp: 0.1,
});
```

## Configuration

Quicksilver accepts an options object when registering the engine. Options can also be updated later using `configureQuicksilver()`.

### Available options

| Option | Default | Description |
|---|---|---|
| `wrapper` | `window` | Element used as the scrolling container. |
| `orientation` | `'vertical'` | Scroll direction: `'vertical'` or `'horizontal'`. |
| `smoothWheel` | `true` | Enables smooth scrolling for mouse wheel input. |
| `smoothTouch` | `true` | Enables smooth scrolling for touch input. |
| `wheelMultiplier` | `1` | Multiplier applied to mouse wheel input. |
| `touchMultiplier` | `1` | Multiplier applied to touch input. |
| `lerp` | `0.1` | Interpolation factor controlling scroll smoothness. Values are clamped between `0.001` and `1`. |
| `autoRaf` | `true` | Automatically schedules animation frames while scrolling. |
| `anchors` | `true` | Enables smooth scrolling for same-page anchor links. |
| `updateHash` | `false` | Updates the URL hash when navigating to an anchor. |
| `respectReducedMotion` | `true` | Respects the user's `prefers-reduced-motion` preference. |
| `prevent` | `null` | Selector or callback used to prevent Quicksilver from handling specific input events. |
| `virtualScroll` | `null` | Callback invoked with the input event and its deltas. Returning `false` prevents the engine from handling that input. |
| `onScroll` | `null` | Callback invoked whenever the scroll state changes. |

### Updating configuration

Use `configureQuicksilver()` to update the engine after registration:

```js
import { configureQuicksilver } from '@straylightagency/quicksilver';

configureQuicksilver({
    lerp: 0.15,
    wheelMultiplier: 1.2,
});
```

The engine automatically handles changes to its wrapper, orientation, and input listeners when necessary.

## Updating dimensions

Quicksilver automatically observes window and wrapper resize events.

However, when the content changes dynamically without a corresponding resize event, you can manually recalculate the scrolling dimensions using `refreshQuicksilver()`:

```js
import { refreshQuicksilver } from '@straylightagency/quicksilver';

// Call after updating the page content
refreshQuicksilver();
```

This is particularly useful when working with page transitions, dynamically rendered content, or applications that replace parts of the DOM.

`refreshQuicksilver()` returns `true` when the dimensions have changed and the engine has been updated. Otherwise, it returns `false`.

## Scrolling programmatically

Use `scrollTo()` to scroll to a specific position or element.

### Scroll to an element

```js
import { scrollTo } from '@straylightagency/quicksilver';

scrollTo('#about');

scrollTo(document.querySelector('#contact'));
```

### Scroll to a position

```js
scrollTo(500);

scrollTo('bottom');
scrollTo('top');
```

### Scroll options

`scrollTo()` accepts an optional configuration object:

| Option | Default | Description |
|---|---|---|
| `offset` | `0` | Additional offset applied to the destination. |
| `duration` | `1000` | Animation duration in milliseconds. |
| `easing` | `'easeOutCubic'` | Easing function used by the animation. |
| `immediate` | `false` | Immediately moves to the destination without animation. |
| `onStart` | `undefined` | Callback invoked when the animation starts. |
| `onComplete` | `undefined` | Callback invoked when the animation completes. |

Example:

```js
scrollTo('#contact', {
    offset: -100,
    duration: 1500,
    easing: 'easeOutCubic',
    onComplete() {
        console.log('Scroll completed');
    },
});
```

## Scroll events

Quicksilver provides an event system to observe scrolling activity.

### onScroll()

Subscribe to scroll events:

```js
import { onScroll } from '@straylightagency/quicksilver';

const unsubscribe = onScroll((data) => {
    console.log(data.scroll);
    console.log(data.velocity);
    console.log(data.direction);
    console.log(data.progress);
});
```

The callback receives an object containing the following properties:

| Property | Description |
|---|---|
| `scroll` | Current scroll position. |
| `target` | Target scroll position. |
| `limit` | Maximum scroll position. |
| `progress` | Scroll progress between `0` and `1`. |
| `velocity` | Current scroll velocity. |
| `direction` | Scroll direction (`-1`, `0`, or `1`). |
| `isScrolling` | Whether the interpolation-based scrolling is active. |
| `isSmooth` | Whether a smooth scrolling operation or animation is active. |

You can unsubscribe using the returned function or `offScroll()`:

```js
unsubscribe();
```

```js
import { onScroll, offScroll } from '@straylightagency/quicksilver';

function handleScroll(data) {
    console.log(data.scroll);
}

onScroll(handleScroll);

// Remove the listener
offScroll(handleScroll);
```

### onceScroll()

Subscribe to the next scroll event only:

```js
import { onceScroll } from '@straylightagency/quicksilver';

onceScroll((data) => {
    console.log('First scroll:', data.scroll);
});
```

## Manual animation frame

By default, Quicksilver automatically schedules animation frames while scrolling.

You can disable this behavior by setting `autoRaf` to `false`:

```js
registerQuicksilver({
    autoRaf: false,
});
```

In this mode, you are responsible for calling `raf()` on every animation frame:

```js
import { raf } from '@straylightagency/quicksilver';

function animate(time) {
    raf(time);

    requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
```

This allows you to synchronize Quicksilver with an existing animation loop.

## API reference

### Engine

| Function | Parameters | Description |
|---|---|---|
| `registerQuicksilver(options?)` | Optional configuration object. | Initializes the engine. |
| `configureQuicksilver(options?)` | Configuration object. | Updates the engine configuration. |
| `refreshQuicksilver()` | None. | Recalculates dimensions and synchronizes the current scroll position. |
| `startQuicksilver()` | None. | Resumes the entire engine. |
| `stopQuicksilver()` | None. | Stops the entire engine and its input handling. |
| `destroyQuicksilver()` | None. | Destroys the engine and removes its listeners. |
| `raf(time)` | Animation frame timestamp. | Advances the scrolling engine by one frame. |

### Getters

| Function | Description |
|---|---|
| `wrapper()` | Returns the current scrolling container. |
| `options()` | Returns the current configuration. |
| `viewport()` | Returns the viewport dimension on the active axis. |
| `content()` | Returns the content dimension on the active axis. |
| `limit()` | Returns the maximum scroll position. |
| `scroll()` | Returns the current scroll position. |
| `isRunning()` | Checks whether the engine is running. |
| `isDestroyed()` | Checks whether the engine has been destroyed. |
| `isScrolling()` | Checks whether interpolation-based scrolling is active. |
| `isSmooth()` | Checks whether a smooth scrolling operation is active. |

### Scrolling and events

| Function | Description |
|---|---|
| `scrollTo(target, options?)` | Scrolls to a position or element. |
| `onScroll(callback)` | Subscribes to scroll events. |
| `onceScroll(callback)` | Subscribes to the next scroll event only. |
| `offScroll(callback)` | Removes a scroll event listener. |
| `onInput(delta)` | Sends an input delta to the scrolling engine. |
| `canScrollNested(event, delta?)` | Checks whether a nested element can handle the scroll input. |


## Vue.js integration

For Vue.js applications, install the dedicated [`@straylightagency/quicksilver-vue`](https://www.npmjs.com/package/@straylightagency/quicksilver-vue) package:

```bash
npm install @straylightagency/quicksilver-vue
```

The Vue package includes a Vue plugin, the `useQuicksilver()` composable, and re-exports the core API.

### Plugin installation

The plugin initializes the Quicksilver engine when the Vue application is installed. Pass the engine configuration as the second argument to `app.use()`:

```js
import { createApp } from 'vue';
import Quicksilver from '@straylightagency/quicksilver-vue';

import App from './App.vue';

const app = createApp(App);

app.use(Quicksilver, {
    lerp: 0.1,
    smoothWheel: true,
    smoothTouch: true,
});

app.mount('#app');
```

The plugin automatically destroys the engine when the Vue application is unmounted, provided the Vue version supports the `app.onUnmount()` lifecycle hook. Otherwise, call `destroyQuicksilver()` manually when the application is disposed.

### useQuicksilver()

Use the `useQuicksilver()` composable in any component to access reactive scroll information and methods:

```vue
<script setup>
    import { useQuicksilver } from '@straylightagency/quicksilver-vue';

    const {
        scroll,
        velocity,
        direction,
        progress,
        isScrolling,
        isSmooth,
        scrollTo,
        start,
        stop,
    } = useQuicksilver();
</script>

<template>
    <div>
        <p>Scroll position: {{ scroll }}</p>
        <p>Velocity: {{ velocity }}</p>
        <p>Direction: {{ direction }}</p>
        <p>Progress: {{ Math.round(progress * 100) }}%</p>

        <p v-if="isScrolling">
            Scrolling...
        </p>

        <button @click="scrollTo('#contact')">
            Go to contact
        </button>
    </div>
</template>
```

The composable returns:

| Property | Description |
|---|---|
| `scroll` | Reactive current scroll position. |
| `velocity` | Reactive scroll velocity. |
| `direction` | Reactive scroll direction. |
| `progress` | Reactive scroll progress. |
| `isScrolling` | Reactive interpolation-based scrolling state. |
| `isSmooth` | Reactive smooth scrolling state. |
| `scrollTo` | Programmatic scrolling function. |
| `start` | Starts listening to scroll events for the current composable instance. |
| `stop` | Stops listening to scroll events for the current composable instance. |

The composable automatically subscribes to scroll events when its component is mounted and removes its listener when the component is unmounted.

Its `start()` and `stop()` methods only control the composable's own event subscription. They do not start or stop the global Quicksilver engine.

### Using the core API

The Vue package also re-exports the core API. You can initialize and control the engine manually instead of installing the plugin:

```js
import {
    registerQuicksilver,
    destroyQuicksilver,
    scrollTo,
} from '@straylightagency/quicksilver-vue';

registerQuicksilver({
    lerp: 0.1,
    smoothWheel: true,
    smoothTouch: true,
});

// Use the core API...
scrollTo('#contact');

// Destroy the engine when it is no longer needed.
destroyQuicksilver();
```

The composable does not initialize the engine automatically. When using `useQuicksilver()` without the plugin, make sure to call `registerQuicksilver()` before expecting scroll events.

## Contributing

Contributions, bug reports, and feature requests are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Test the scrolling behavior in a browser.
5. Submit a pull request.

Repository: https://github.com/straylightagency/js-quicksilver

Report issues: https://github.com/straylightagency/js-quicksilver/issues

## License

`@straylightagency/quicksilver` is released under the MIT License.

See the [LICENSE](LICENSE) file for details.