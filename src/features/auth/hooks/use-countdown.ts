import { useEffect, useState } from 'react';

const MS_PER_SECOND = 1000;

/** Counts whole seconds down to 0. Uses the clock, so time spent with the app in the background counts. */
export function useCountdown() {
    const [endsAt, setEndsAt] = useState<number | null>(null);
    const [secondsLeft, setSecondsLeft] = useState(0);

    useEffect(() => {
        if (endsAt === null) return;
        const timer = setInterval(() => {
            const remaining = Math.max(0, Math.ceil((endsAt - Date.now()) / MS_PER_SECOND));
            setSecondsLeft(remaining);
            if (remaining === 0) clearInterval(timer);
        }, MS_PER_SECOND);
        return () => clearInterval(timer);
    }, [endsAt]);

    function start(seconds: number) {
        setSecondsLeft(seconds);
        setEndsAt(Date.now() + seconds * MS_PER_SECOND);
    }

    return { secondsLeft, start };
}
