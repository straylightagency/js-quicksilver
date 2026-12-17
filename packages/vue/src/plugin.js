import {
    registerQuicksilver,
    destroyQuicksilver,
} from '@straylightagency/quicksilver';

/**
 * Quicksilver Vue plugin.
 */
const Quicksilver = {
    /**
     * @param {import('vue').App} app
     * @param {Object} options
     * @return {void}
     */
    install(app, options = {}) {
        if (typeof window === 'undefined') return;

        registerQuicksilver(options);

        if (typeof app.onUnmount === 'function') {
            app.onUnmount(() => destroyQuicksilver());
        }
    },
};

export default Quicksilver;
