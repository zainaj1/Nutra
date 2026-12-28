import { useRef } from 'react';
import type { TextInputInstance } from 'react-native';
import { fieldMessage, formMessage } from '../domain/auth-errors';
import { useFocusFirstError } from '@/src/lib/use-focus-first-error';
import type { PasswordReset } from '../hooks/use-password-reset';
import { AuthButton } from './auth-button';
import { AuthCard } from './auth-card';
import { AuthError, AuthTextField } from './auth-text-field';
import { AuthTitle } from './auth-title';

export function ResetEmailForm({ reset }: { reset: PasswordReset }) {
    const emailError = fieldMessage(reset.error, 'identifier');
    const emailInput = useRef<TextInputInstance>(null);
    useFocusFirstError([{ message: emailError, input: emailInput }]);

    return (
        <>
            <AuthTitle title="Reset password" description="We’ll send a code to your email." />
            <AuthCard>
                <AuthTextField ref={emailInput} label="Email" icon="mail-outline" className="mb-4" error={emailError}
                    value={reset.emailAddress} onChangeText={reset.setEmailAddress} placeholder="Enter your email"
                    autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" />
                <AuthError message={formMessage(reset.error, ['identifier'])} className="mb-4" />
                <AuthButton label="Send reset code" icon="send-outline" onPress={reset.requestCode}
                    disabled={reset.emailAddress.trim() === ''} isBusy={reset.isBusy} />
            </AuthCard>
        </>
    );
}
