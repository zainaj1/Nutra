import { useSignIn } from '@clerk/expo';
import { useState } from 'react';
import { useFinishAuthNavigation } from './use-finish-auth-navigation';

export function useSignInForm() {
    const { signIn, errors, fetchStatus } = useSignIn();
    const navigate = useFinishAuthNavigation();
    const [emailAddress, setEmailAddress] = useState('');
    const [password, setPassword] = useState('');
    const [code, setCode] = useState('');

    async function submit() {
        const { error } = await signIn.password({ emailAddress, password });
        if (error) {
            console.error('Sign-in failed:', error.message);
            return;
        }
        if (signIn.status === 'complete') {
            await signIn.finalize({ navigate });
        } else if (signIn.status === 'needs_client_trust') {
            // A new device: confirm it with a code sent by email.
            const canEmailCode = signIn.supportedSecondFactors.some(factor => factor.strategy === 'email_code');
            if (canEmailCode) await signIn.mfa.sendEmailCode();
        } else if (signIn.status !== 'needs_second_factor') {
            console.error('Sign-in is not complete:', signIn.status);
        }
    }

    async function verify() {
        await signIn.mfa.verifyEmailCode({ code });
        if (signIn.status === 'complete') await signIn.finalize({ navigate });
        else console.error('Sign-in is not complete:', signIn.status);
    }

    return {
        emailAddress, setEmailAddress,
        password, setPassword,
        code, setCode,
        errors: errors.fields,
        isFetching: fetchStatus === 'fetching',
        needsCode: signIn.status === 'needs_client_trust' || signIn.status === 'needs_second_factor',
        submit: () => { void submit(); },
        verify: () => { void verify(); },
        sendNewCode: () => { void signIn.mfa.sendEmailCode(); },
        startOver: () => { void signIn.reset(); },
    };
}

export type SignInForm = ReturnType<typeof useSignInForm>;
