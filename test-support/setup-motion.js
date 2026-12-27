// Gestures and animations need native code, which Jest does not have. These stand-ins let a test drag with
// `createGestureController`, and finish an animation after its real duration.
require('react-native-gesture-handler/jestSetup.js');

jest.mock('react-native-worklets', () => ({
    scheduleOnRN: (work, ...args) => work(...args),
    getUIRuntimeHolder: () => ({}),
}));

jest.mock('react-native-reanimated', () => {
    const { useState } = require('react');
    const { View } = require('react-native');
    const createSharedValue = initial => {
        let value = initial;
        return { get: () => value, set: next => { value = next; } };
    };
    return {
        __esModule: true,
        default: { View, createAnimatedComponent: component => component },
        isSharedValue: () => false,
        useSharedValue: initial => useState(() => createSharedValue(initial))[0],
        useAnimatedStyle: createStyle => createStyle(),
        useReducedMotion: jest.fn(() => false),
        withDelay: (_delay, value) => value,
        withTiming: (value, { duration }, onFinish) => {
            if (onFinish) setTimeout(onFinish, duration);
            return value;
        },
    };
});
