import colors from '@/constants/studio-colors.json';
import type { SignInForm } from '../hooks/use-sign-in-form';
import { AuthCard } from './auth-card';
import { AuthTextField, FieldError } from './auth-text-field';

const PLACEHOLDER_COLOR = colors.textMuted;

export function SignInFields({ form }: { form: SignInForm }) {
    return (
        <AuthCard>
            <AuthTextField label="Email" icon="mail-outline" className="mb-4"
                value={form.emailAddress} onChangeText={form.setEmailAddress}
                placeholder="Enter email" placeholderTextColor={PLACEHOLDER_COLOR}
                autoCapitalize="none" keyboardType="email-address" />
            <FieldError error={form.errors.identifier} />
            <AuthTextField label="Password" icon="lock-closed-outline" className="mb-6"
                value={form.password} onChangeText={form.setPassword}
                placeholder="Enter password" placeholderTextColor={PLACEHOLDER_COLOR} secureTextEntry />
            <FieldError error={form.errors.password} />
        </AuthCard>
    );
}
