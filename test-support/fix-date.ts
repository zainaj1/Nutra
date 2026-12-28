/** Stop the clock at a local time such as "2026-01-12T09:00", leaving timers real. Undo with `jest.useRealTimers()`. */
export function fixDate(localTime: string): void {
    jest.useFakeTimers({
        now: new Date(localTime),
        doNotFake: [
            'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate',
            'nextTick', 'queueMicrotask', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame',
        ],
    });
}
