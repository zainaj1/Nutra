import { useSignIn } from '@clerk/expo';
import { useState } from 'react';
import { useFinishAuthNavigation } from './use-finish-auth-navigation';

/** A new device, or two-step verification: `SignInVerification` takes over and emails a code. */
function needsCode(status: string) {
    return status === 'needs_client_trust' || status === 'needs_second_factor';
}

export function useSignInForm() {
    const { signIn, errors } = useSignIn();
    const navigate = useFinishAuthNavigation();
    const [emailAddress, setEmailAddress] = useState('');
    const [password, setPassword] = useState('');

    async function submit() {
        const { error } = await signIn.password({ emailAddress, password });
        if (error) {
            console.error('Sign-in failed:', error.message);
            return;
        }
        if (signIn.status === 'complete') {
            await signIn.finalize({ navigate });
        } else if (!needsCode(signIn.status)) {
            console.error('Sign-in is not complete:', signIn.status);
        }
    }

    return {
        emailAddress, setEmailAddress,
        password, setPassword,
        errors: errors.fields,
        needsCode: needsCode(signIn.status),
        submit: () => { void submit(); },
    };
}

export type SignInForm = ReturnType<typeof useSignInForm>;
