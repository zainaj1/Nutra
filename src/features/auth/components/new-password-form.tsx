import { useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';
import { fieldMessage, formMessage } from '../domain/auth-errors';
import { useFocusFirstError } from '../hooks/use-focus-first-error';
import { usePendingAction } from '../hooks/use-pending-action';
import { AuthButton } from './auth-button';
import { AuthCard } from './auth-card';
import { AuthError, AuthTextField } from './auth-text-field';
import { AuthTitle } from './auth-title';

const MISMATCH_MESSAGE = 'The passwords do not match.';

type NewPasswordFormProps = {
    description: string;
    /** Returns the problem, or null when the password is saved. */
    savePassword: (password: string) => Promise<unknown>;
};

export function NewPasswordForm({ description, savePassword }: NewPasswordFormProps) {
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [hasTriedMismatch, setHasTriedMismatch] = useState(false);
    const { isBusy, error, run } = usePendingAction();
    const passwordInput = useRef<TextInputInstance>(null);
    const confirmationInput = useRef<TextInputInstance>(null);

    // Clerk names the field differently for a forgotten password and for a signed-in user.
    const passwordError = fieldMessage(error, 'password', 'new_password');
    const confirmationError = hasTriedMismatch && password !== confirmation ? MISMATCH_MESSAGE : null;
    useFocusFirstError([
        { message: passwordError, input: passwordInput },
        { message: confirmationError, input: confirmationInput },
    ]);

    function save() {
        const isMismatch = password !== confirmation;
        setHasTriedMismatch(isMismatch);
        if (!isMismatch) run(() => savePassword(password));
    }

    return (
        <>
            <AuthTitle title="Set a password" description={description} />
            <AuthCard>
                <AuthTextField ref={passwordInput} label="New password" icon="lock-closed-outline" className="mb-4"
                    error={passwordError} value={password} onChangeText={setPassword} placeholder="Enter a new password"
                    secureTextEntry autoComplete="new-password" />
                <AuthTextField ref={confirmationInput} label="Confirm password" icon="lock-closed-outline" className="mb-4"
                    error={confirmationError} value={confirmation} onChangeText={setConfirmation} placeholder="Enter it again"
                    secureTextEntry autoComplete="new-password" />
                <AuthError message={formMessage(error, ['password', 'new_password'])} className="mb-4" />
                <AuthButton label="Save password" icon="checkmark-circle-outline" onPress={save}
                    disabled={password === '' || confirmation === ''} isBusy={isBusy} />
            </AuthCard>
        </>
    );
}
