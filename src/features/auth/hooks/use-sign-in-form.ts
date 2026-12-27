import { useSignIn } from '@clerk/expo';
import { useState } from 'react';
import { fieldMessage, formMessage, UnfinishedAuthError } from '../domain/auth-errors';
import { needsSignInCode } from '../domain/sign-in-status';
import { useFinishAuthNavigation } from './use-finish-auth-navigation';
import { usePendingAction } from './use-pending-action';

export function useSignInForm() {
    const { signIn } = useSignIn();
    const navigate = useFinishAuthNavigation();
    const { isBusy, error, run } = usePendingAction();
    const [emailAddress, setEmailAddress] = useState('');
    const [password, setPassword] = useState('');

    async function submit() {
        const { error: refused } = await signIn.password({ emailAddress, password });
        if (refused) return refused;
        if (signIn.status === 'complete') return (await signIn.finalize({ navigate })).error;
        // `SignInVerification` takes over and emails a code.
        if (needsSignInCode(signIn.status)) return null;
        if (signIn.status === 'needs_new_password') {
            return new UnfinishedAuthError('This account needs a new password. Choose “Forgot password?” to set one.');
        }
        return new UnfinishedAuthError('Nutra cannot finish signing you in this way. Try another way to sign in.');
    }

    return {
        emailAddress, setEmailAddress,
        password, setPassword,
        emailError: fieldMessage(error, 'identifier'),
        passwordError: fieldMessage(error, 'password'),
        formError: formMessage(error, ['identifier', 'password']),
        isBusy,
        needsCode: needsSignInCode(signIn.status),
        submit: () => { run(submit); },
    };
}

export type SignInForm = ReturnType<typeof useSignInForm>;
