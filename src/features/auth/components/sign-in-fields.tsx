import { useRef } from 'react';
import type { TextInputInstance } from 'react-native';
import { useFocusFirstError } from '@/src/lib/use-focus-first-error';
import type { SignInForm } from '../hooks/use-sign-in-form';
import { AuthCard } from './auth-card';
import { AuthError, AuthTextField } from './auth-text-field';

export function SignInFields({ form }: { form: SignInForm }) {
    const emailInput = useRef<TextInputInstance>(null);
    const passwordInput = useRef<TextInputInstance>(null);
    useFocusFirstError([
        { message: form.emailError, input: emailInput },
        { message: form.passwordError, input: passwordInput },
    ]);

    return (
        <AuthCard>
            <AuthTextField ref={emailInput} label="Email" icon="mail-outline" className="mb-4" error={form.emailError}
                value={form.emailAddress} onChangeText={form.setEmailAddress} placeholder="Enter email"
                autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" />
            <AuthTextField ref={passwordInput} label="Password" icon="lock-closed-outline" className="mb-2" error={form.passwordError}
                value={form.password} onChangeText={form.setPassword} placeholder="Enter password"
                secureTextEntry autoComplete="current-password" />
            <AuthError message={form.formError} />
        </AuthCard>
    );
}
