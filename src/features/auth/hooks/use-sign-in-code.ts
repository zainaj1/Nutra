import { useSignIn } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';
import { useCountdown } from './use-countdown';
import { useFinishAuthNavigation } from './use-finish-auth-navigation';

const RESEND_WAIT_SECONDS = 30;

/** Emails a sign-in code as soon as the verification page opens, then checks what the user types. */
export function useSignInCode() {
    const { signIn, errors, fetchStatus } = useSignIn();
    const navigate = useFinishAuthNavigation();
    const { secondsLeft, start: startCountdown } = useCountdown();
    const [code, setCode] = useState('');
    const [sendStatus, setSendStatus] = useState<'sending' | 'sent' | 'failed'>('sending');
    const isSendingRef = useRef(false);

    async function sendCode() {
        if (isSendingRef.current) return;
        isSendingRef.current = true;
        setSendStatus('sending');
        // Clerk returns errors instead of throwing them.
        const { error } = await signIn.mfa.sendEmailCode();
        isSendingRef.current = false;
        if (error) {
            console.error('Could not send the sign-in code:', error.message);
            setSendStatus('failed');
            return;
        }
        setSendStatus('sent');
        startCountdown(RESEND_WAIT_SECONDS);
    }

    // The page can open after the password step or when the app reopens mid-sign-in, so the page itself asks for the code.
    // The ref keeps it to one email when the effect runs again.
    const hasRequestedRef = useRef(false);
    useEffect(() => {
        if (hasRequestedRef.current) return;
        hasRequestedRef.current = true;
        void sendCode();
    });

    async function verify() {
        await signIn.mfa.verifyEmailCode({ code });
        if (signIn.status === 'complete') await signIn.finalize({ navigate });
        else console.error('Sign-in is not complete:', signIn.status);
    }

    return {
        code, setCode,
        codeError: errors.fields.code,
        isFetching: fetchStatus === 'fetching',
        sendStatus,
        secondsUntilResend: secondsLeft,
        canResend: sendStatus !== 'sending' && secondsLeft === 0,
        sendNewCode: () => { void sendCode(); },
        verify: () => { void verify(); },
        startOver: () => { void signIn.reset(); },
    };
}
