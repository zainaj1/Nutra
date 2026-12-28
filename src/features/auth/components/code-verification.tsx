import { useRef } from 'react';
import { Text, type TextInputInstance } from 'react-native';
import { fieldMessage, formMessage } from '../domain/auth-errors';
import type { CodeEmail, SendStatus } from '../hooks/use-code-email';
import { useFocusFirstError } from '@/src/lib/use-focus-first-error';
import { AuthButton } from './auth-button';
import { AuthCard } from './auth-card';
import { AuthLinkButton } from './auth-link-button';
import { AuthError, AuthTextField } from './auth-text-field';
import { AuthTitle } from './auth-title';

type CodeVerificationProps = {
    email: CodeEmail;
    /** Where the code went. Clerk does not always know it. */
    emailAddress: string | null;
    code: string;
    setCode: (code: string) => void;
    error: unknown;
    isBusy: boolean;
    verify: () => void;
    /** The way out of this step. */
    leaveLabel: string;
    onLeave: () => void;
};

/** Enter an emailed code: for a new account, a new device or a forgotten password. */
export function CodeVerification(props: CodeVerificationProps) {
    const { email, code, setCode, error, isBusy, verify, leaveLabel, onLeave } = props;
    const { sendStatus, secondsUntilResend, canResend, sendNewCode } = email;
    const codeError = fieldMessage(error, 'code');
    const codeInput = useRef<TextInputInstance>(null);
    useFocusFirstError([{ message: codeError, input: codeInput }]);

    return (
        <>
            <AuthTitle title="Check your email" />
            <Text accessibilityLiveRegion="polite"
                className={'text-base mb-6 ' + (sendStatus === 'failed' ? 'text-studio-error' : 'text-studio-muted')}>
                {describeSend(sendStatus, props.emailAddress || 'your email')}
            </Text>
            <AuthCard>
                <AuthTextField ref={codeInput} label="Verification code" icon="mail-outline" className="mb-4"
                    value={code} onChangeText={setCode} error={codeError} placeholder="Enter your verification code"
                    keyboardType="number-pad" autoComplete="one-time-code" />
                <AuthError message={formMessage(error, ['code'])} className="mb-4" />
                <AuthButton label="Verify" icon="checkmark-circle-outline" onPress={verify} isBusy={isBusy} />
                <AuthLinkButton
                    label={secondsUntilResend > 0 ? `New code in ${formatTime(secondsUntilResend)}` : 'I need a new code'}
                    accessibilityLabel="I need a new code"
                    disabled={!canResend}
                    onPress={sendNewCode}
                />
                <AuthLinkButton label={leaveLabel} disabled={isBusy} onPress={onLeave} />
            </AuthCard>
        </>
    );
}

function describeSend(status: SendStatus, address: string) {
    switch (status) {
        // The app reopened on this step, so an earlier email may still be good.
        case 'idle': return `Enter the code we sent to ${address}, or ask for a new one.`;
        case 'sending': return `Sending a code to ${address}…`;
        case 'sent': return `We sent a code to ${address}. It can take a minute to arrive.`;
        case 'failed': return 'We could not send a code. Wait a moment, then ask for a new one.';
    }
}

/** 65 becomes "1:05". */
function formatTime(seconds: number) {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
