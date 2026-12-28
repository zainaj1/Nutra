import { useAuth, useSignUp } from '@clerk/expo';
import { useState } from 'react';
import { fieldMessage, formMessage, UnfinishedAuthError } from '../domain/auth-errors';
import { useCodeEmail } from './use-code-email';
import { useFinishAuthNavigation } from './use-finish-auth-navigation';
import { usePendingAction } from './use-pending-action';

export function useSignUpForm() {
    const { signUp } = useSignUp();
    const { isSignedIn } = useAuth();
    const navigate = useFinishAuthNavigation();
    const { isBusy, error, run, clearError } = usePendingAction();
    const email = useCodeEmail(() => signUp.verifications.sendEmailCode());
    const [username, setUsername] = useState('');
    const [emailAddress, setEmailAddress] = useState('');
    const [password, setPassword] = useState('');
    const [code, setCode] = useState('');

    /** Only the email address is left to confirm. */
    function isWaitingForCode() {
        return signUp.status === 'missing_requirements'
            && signUp.unverifiedFields.includes('email_address')
            && signUp.missingFields.length === 0;
    }

    async function finish() {
        if (signUp.status === 'complete') return (await signUp.finalize({ navigate })).error;
        return new UnfinishedAuthError('Nutra cannot finish creating this account. Contact support if this keeps happening.');
    }

    async function submit() {
        const { error: refused } = await signUp.password({ username, emailAddress, password });
        if (refused) return refused;
        if (!isWaitingForCode()) return finish();
        // The verification step shows a failed email and offers another.
        await email.send();
        return null;
    }

    async function verify() {
        // Already accepted when only the last step failed and the user tries again.
        if (signUp.status !== 'complete') {
            const { error: refused } = await signUp.verifications.verifyEmailCode({ code: code.trim() });
            if (refused) return refused;
        }
        return finish();
    }

    /** Back to the form, still filled in. Clerk forgets the unconfirmed sign-up, so the next one starts clean. */
    function changeEmail() {
        setCode('');
        clearError();
        void signUp.reset();
    }

    return {
        username, setUsername,
        emailAddress, setEmailAddress,
        password, setPassword,
        code, setCode,
        email, error, isBusy,
        usernameError: fieldMessage(error, 'username'),
        emailError: fieldMessage(error, 'email_address'),
        passwordError: fieldMessage(error, 'password'),
        formError: formMessage(error, ['username', 'email_address', 'password']),
        pendingEmailAddress: signUp.emailAddress,
        canSubmit: emailAddress !== '' && password !== '' && !isBusy,
        isFinished: Boolean(isSignedIn),
        // "complete" stays here until the session opens, so that step can be tried again if it fails.
        needsCode: isWaitingForCode() || signUp.status === 'complete',
        submit: () => { run(submit); },
        verify: () => { run(verify); },
        changeEmail,
    };
}

export type SignUpForm = ReturnType<typeof useSignUpForm>;
