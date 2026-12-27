import { useRef, useState } from 'react';
import { useCountdown } from './use-countdown';

const RESEND_WAIT_SECONDS = 30;

export type SendStatus = 'idle' | 'sending' | 'sent' | 'failed';

/** Emails a code, one at a time, and makes the user wait before the next one. A failed email can be tried again at once. */
export function useCodeEmail(requestEmail: () => Promise<{ error: unknown }>) {
    const { secondsLeft, start: startCountdown } = useCountdown();
    const [sendStatus, setSendStatus] = useState<SendStatus>('idle');
    const isSendingRef = useRef(false);

    /** Returns the problem, or null when the email is on its way. */
    async function send(): Promise<unknown> {
        if (isSendingRef.current) return null;
        isSendingRef.current = true;
        setSendStatus('sending');
        // Clerk returns most errors, but throws when a step is missing.
        const { error } = await requestEmail().catch((thrown: unknown) => ({ error: thrown }));
        isSendingRef.current = false;
        setSendStatus(error ? 'failed' : 'sent');
        if (!error) startCountdown(RESEND_WAIT_SECONDS);
        return error;
    }

    return {
        sendStatus,
        secondsUntilResend: secondsLeft,
        canResend: sendStatus !== 'sending' && secondsLeft === 0,
        send,
        sendNewCode: () => { void send(); },
    };
}

export type CodeEmail = ReturnType<typeof useCodeEmail>;
