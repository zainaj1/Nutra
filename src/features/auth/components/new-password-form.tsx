import { useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';
import { fieldMessage, formMessage } from '../domain/auth-errors';
import { useFocusFirstError } from '@/src/lib/use-focus-first-error';
import { usePendingAction } from '../hooks/use-pending-action';
import { AuthButton } from './auth-button';
import { AuthCard } from './auth-card';
import { AuthError, AuthTextField } from './auth-text-field';
import { AuthTitle } from './auth-title';

const MISMATCH_MESSAGE = 'The passwords do not match.';

type NewPasswordFormProps = {
    title?: string;
    description: string;
    needsCurrentPassword?: boolean;
    /** Returns the problem, or null when the password is saved. The current one is empty unless it is needed. */
    savePassword: (password: string, currentPassword: string) => Promise<unknown>;
};

export function NewPasswordForm({ title = 'Set a password', description, needsCurrentPassword = false, savePassword }: NewPasswordFormProps) {
    const [currentPassword, setCurrentPassword] = useState('');
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [hasTriedMismatch, setHasTriedMismatch] = useState(false);
    const { isBusy, error, run } = usePendingAction();
    const currentInput = useRef<TextInputInstance>(null);
    const passwordInput = useRef<TextInputInstance>(null);
    const confirmationInput = useRef<TextInputInstance>(null);

    const currentError = fieldMessage(error, 'current_password');
    // Clerk names the field differently for a forgotten password and for a signed-in user.
    const passwordError = fieldMessage(error, 'password', 'new_password');
    const confirmationError = hasTriedMismatch && password !== confirmation ? MISMATCH_MESSAGE : null;
    useFocusFirstError([
        { message: currentError, input: currentInput },
        { message: passwordError, input: passwordInput },
        { message: confirmationError, input: confirmationInput },
    ]);

    function save() {
        const isMismatch = password !== confirmation;
        setHasTriedMismatch(isMismatch);
        if (!isMismatch) run(() => savePassword(password, currentPassword));
    }

    return (
        <>
            <AuthTitle title={title} description={description} />
            <AuthCard>
                {needsCurrentPassword && (
                    <AuthTextField ref={currentInput} label="Current password" icon="lock-closed-outline" className="mb-4"
                        error={currentError} value={currentPassword} onChangeText={setCurrentPassword} placeholder="Enter your current password"
                        secureTextEntry autoComplete="current-password" />
                )}
                <AuthTextField ref={passwordInput} label="New password" icon="lock-closed-outline" className="mb-4"
                    error={passwordError} value={password} onChangeText={setPassword} placeholder="Enter a new password"
                    secureTextEntry autoComplete="new-password" />
                <AuthTextField ref={confirmationInput} label="Confirm password" icon="lock-closed-outline" className="mb-4"
                    error={confirmationError} value={confirmation} onChangeText={setConfirmation} placeholder="Enter it again"
                    secureTextEntry autoComplete="new-password" />
                <AuthError message={formMessage(error, ['current_password', 'password', 'new_password'])} className="mb-4" />
                <AuthButton label="Save password" icon="checkmark-circle-outline" onPress={save}
                    disabled={password === '' || confirmation === '' || (needsCurrentPassword && currentPassword === '')} isBusy={isBusy} />
            </AuthCard>
        </>
    );
}
