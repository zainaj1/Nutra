import { useAuth, useSignUp } from '@clerk/expo';
import { useState } from 'react';
import { useFinishAuthNavigation } from './use-finish-auth-navigation';

export function useSignUpForm() {
    const { signUp, errors, fetchStatus } = useSignUp();
    const { isSignedIn } = useAuth();
    const navigate = useFinishAuthNavigation();
    const [username, setUsername] = useState('');
    const [emailAddress, setEmailAddress] = useState('');
    const [password, setPassword] = useState('');
    const [code, setCode] = useState('');

    async function submit() {
        const { error } = await signUp.password({ username, emailAddress, password });
        if (error) {
            console.error('Sign-up failed:', error.message);
            return;
        }
        await signUp.verifications.sendEmailCode();
    }

    async function verify() {
        await signUp.verifications.verifyEmailCode({ code });
        if (signUp.status === 'complete') await signUp.finalize({ navigate });
        else console.error('Sign-up is not complete:', signUp.status);
    }

    const isFetching = fetchStatus === 'fetching';
    return {
        username, setUsername,
        emailAddress, setEmailAddress,
        password, setPassword,
        code, setCode,
        errors: errors.fields,
        isFetching,
        canSubmit: emailAddress !== '' && password !== '' && !isFetching,
        isFinished: signUp.status === 'complete' || Boolean(isSignedIn),
        // Only the email address is left to confirm.
        needsCode: signUp.status === 'missing_requirements'
            && signUp.unverifiedFields.includes('email_address')
            && signUp.missingFields.length === 0,
        submit: () => { void submit(); },
        verify: () => { void verify(); },
        sendNewCode: () => { void signUp.verifications.sendEmailCode(); },
    };
}

export type SignUpForm = ReturnType<typeof useSignUpForm>;
