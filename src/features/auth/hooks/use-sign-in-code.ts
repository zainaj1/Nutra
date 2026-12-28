import { useSignIn } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';
import { UnfinishedAuthError } from '../domain/auth-errors';
import { useCodeEmail } from './use-code-email';
import { useFinishAuthNavigation } from './use-finish-auth-navigation';
import { usePendingAction } from './use-pending-action';

/** Emails a sign-in code as soon as the verification page opens, then checks what the user types. */
export function useSignInCode() {
    const { signIn } = useSignIn();
    const navigate = useFinishAuthNavigation();
    const { isBusy, error, run } = usePendingAction();
    const email = useCodeEmail(() => signIn.mfa.sendEmailCode());
    const [code, setCode] = useState('');

    // The page can open after the password step or when the app reopens mid-sign-in, so the page itself asks for the code.
    // The ref keeps it to one email when the effect runs again.
    const hasRequestedRef = useRef(false);
    useEffect(() => {
        if (hasRequestedRef.current) return;
        hasRequestedRef.current = true;
        email.sendNewCode();
    });

    async function verify() {
        // Already accepted when only the last step failed and the user tries again.
        if (signIn.status !== 'complete') {
            const { error: refused } = await signIn.mfa.verifyEmailCode({ code: code.trim() });
            if (refused) return refused;
        }
        if (signIn.status === 'complete') return (await signIn.finalize({ navigate })).error;
        return new UnfinishedAuthError('Nutra cannot finish signing you in this way. Start over and try another way.');
    }

    return {
        email, code, setCode, error, isBusy,
        emailAddress: signIn.identifier,
        verify: () => { run(verify); },
        startOver: () => { void signIn.reset(); },
    };
}
