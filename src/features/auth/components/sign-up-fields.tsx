import { PrivacyPolicyLink } from '@/components/privacy-policy-link';
import { useRef } from 'react';
import { Text, type TextInputInstance } from 'react-native';
import { useFocusFirstError } from '@/src/lib/use-focus-first-error';
import type { SignUpForm } from '../hooks/use-sign-up-form';
import { AuthButton } from './auth-button';
import { AuthCard } from './auth-card';
import { AuthError, AuthTextField } from './auth-text-field';

export function SignUpFields({ form }: { form: SignUpForm }) {
    const usernameInput = useRef<TextInputInstance>(null);
    const emailInput = useRef<TextInputInstance>(null);
    const passwordInput = useRef<TextInputInstance>(null);
    useFocusFirstError([
        { message: form.usernameError, input: usernameInput },
        { message: form.emailError, input: emailInput },
        { message: form.passwordError, input: passwordInput },
    ]);

    return (
        <AuthCard className="mb-4">
            <Text className="text-xl text-studio-main font-bold text-center mb-4">Create your account</Text>
            <AuthTextField ref={usernameInput} label="Username" icon="person-outline" className="mb-2" error={form.usernameError}
                value={form.username} onChangeText={form.setUsername} placeholder="Create a username"
                autoCapitalize="none" autoCorrect={false} autoComplete="username-new" />
            <AuthTextField ref={emailInput} label="Email" icon="mail-outline" className="mb-2" error={form.emailError}
                value={form.emailAddress} onChangeText={form.setEmailAddress} placeholder="Enter your email"
                autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" />
            <AuthTextField ref={passwordInput} label="Password" icon="lock-closed-outline" className="mb-2" error={form.passwordError}
                value={form.password} onChangeText={form.setPassword} placeholder="Create a password"
                secureTextEntry autoComplete="new-password" />
            <Text className="text-xs text-studio-muted mb-4">Create a strong password</Text>
            <AuthError message={form.formError} className="mb-4" />
            <AuthButton label="Create Account" icon="person-add-outline" onPress={form.submit}
                disabled={!form.canSubmit} isBusy={form.isBusy} className="mb-1" />
            <Text className="text-xs text-studio-muted py-4">
                By signing up, you agree to our Terms of Service and <PrivacyPolicyLink />.
            </Text>
        </AuthCard>
    );
}
