import colors from '@/constants/studio-colors.json';
import { Text } from 'react-native';
import type { SignUpForm } from '../hooks/use-sign-up-form';
import { AuthButton } from './auth-button';
import { AuthCard } from './auth-card';
import { AuthTextField, FieldError } from './auth-text-field';

const PLACEHOLDER_COLOR = colors.textMuted;

export function SignUpFields({ form }: { form: SignUpForm }) {
    return (
        <AuthCard className="mb-4">
            <Text className="text-xl text-studio-main font-bold text-center mb-4">Create your account</Text>
            <AuthTextField label="Username" icon="person-outline" className="mb-2"
                value={form.username} onChangeText={form.setUsername}
                placeholder="Create a username" placeholderTextColor={PLACEHOLDER_COLOR}
                autoCapitalize="none" keyboardType="email-address">
                <FieldError error={form.errors.emailAddress} />
            </AuthTextField>
            <AuthTextField label="Email" icon="mail-outline" className="mb-2"
                value={form.emailAddress} onChangeText={form.setEmailAddress}
                placeholder="Enter your email" placeholderTextColor={PLACEHOLDER_COLOR}
                autoCapitalize="none" keyboardType="email-address">
                <FieldError error={form.errors.emailAddress} />
            </AuthTextField>
            <AuthTextField label="Password" icon="lock-closed-outline" className="mb-2"
                value={form.password} onChangeText={form.setPassword}
                placeholder="Create a password" placeholderTextColor={PLACEHOLDER_COLOR} secureTextEntry>
                <FieldError error={form.errors.password} />
            </AuthTextField>
            <Text className="text-xs text-studio-muted mb-4">Create a strong password</Text>
            <AuthButton label="Create Account" icon="person-add-outline" onPress={form.submit} disabled={!form.canSubmit} className="mb-1" />
            <Text className="text-xs text-studio-muted py-4">
                By signing up, you agree to our Terms of Service and Privacy Policy.
            </Text>
        </AuthCard>
    );
}
