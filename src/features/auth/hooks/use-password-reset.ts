import { useSignIn } from '@clerk/expo';
import { useState } from 'react';
import { UnfinishedAuthError } from '../domain/auth-errors';
import { needsSignInCode } from '../domain/sign-in-status';
import { useCodeEmail } from './use-code-email';
import { useFinishAuthNavigation } from './use-finish-auth-navigation';
import { usePendingAction } from './use-pending-action';

type ResetStep = 'email' | 'code' | 'password';

/** Email, then code, then new password. It works on a Clerk sign-in, never a sign-up, so it cannot create an account. */
export function usePasswordReset() {
    const { signIn } = useSignIn();
    const navigate = useFinishAuthNavigation();
    const { isBusy, error, run, clearError } = usePendingAction();
    const email = useCodeEmail(() => signIn.resetPasswordEmailCode.sendCode());
    const [step, setStep] = useState<ResetStep>('email');
    const [emailAddress, setEmailAddress] = useState('');
    const [code, setCode] = useState('');

    async function requestCode() {
        const { error: refused } = await signIn.create({ identifier: emailAddress.trim() });
        if (refused) return refused;
        const sendError = await email.send();
        if (sendError) return sendError;
        setStep('code');
        return null;
    }

    async function verify() {
        const { error: refused } = await signIn.resetPasswordEmailCode.verifyCode({ code: code.trim() });
        if (refused) return refused;
        if (signIn.status !== 'needs_new_password') {
            return new UnfinishedAuthError('This account cannot reset its password here. Go back and sign in another way.');
        }
        setStep('password');
        return null;
    }

    /** Returns the problem, or null when the password is saved. */
    async function savePassword(password: string): Promise<unknown> {
        // Already saved when only opening the session failed and the user tries again.
        if (signIn.status !== 'complete') {
            const { error: refused } = await signIn.resetPasswordEmailCode.submitPassword({
                password, signOutOfOtherSessions: true,
            });
            if (refused) return refused;
        }
        if (signIn.status === 'complete') return (await signIn.finalize({ navigate })).error;
        // `needsSignInCode` brings up the emailed second step.
        if (needsSignInCode(signIn.status)) return null;
        return new UnfinishedAuthError('Your password is saved, but we could not sign you in. Go back and sign in with it.');
    }

    function goToEmail() {
        setCode('');
        clearError();
        setStep('email');
    }

    return {
        step, emailAddress, setEmailAddress, code, setCode, email, error, isBusy,
        needsSignInCode: step === 'password' && needsSignInCode(signIn.status),
        requestCode: () => { run(requestCode); },
        verify: () => { run(verify); },
        savePassword,
        goToEmail,
        /** Forget the unfinished reset, so sign-in starts clean. */
        cancel: () => { void signIn.reset(); },
    };
}

export type PasswordReset = ReturnType<typeof usePasswordReset>;
