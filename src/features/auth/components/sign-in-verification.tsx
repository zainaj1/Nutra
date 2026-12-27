import colors from '@/constants/studio-colors.json';
import { Pressable, Text, TextInput } from 'react-native';
import { useSignInCode } from '../hooks/use-sign-in-code';
import { FieldError } from './auth-text-field';

const SEND_MESSAGES = {
    sending: 'Sending a code to your email…',
    sent: 'We sent a code to your email. It can take a minute to arrive.',
    failed: 'We could not send a code. Wait a moment, then ask for a new one.',
};

export function SignInVerification() {
    const {
        code, setCode, codeError, isFetching, sendStatus, secondsUntilResend, canResend, sendNewCode, verify, startOver,
    } = useSignInCode();
    const messageColor = sendStatus === 'failed' ? 'text-studio-error' : 'text-studio-muted';

    return (
        <>
            <Text className="text-2xl font-bold py-3 px-6">Verify your account</Text>
            <Text accessibilityLiveRegion="polite" className={'text-sm mb-4 px-6 ' + messageColor}>{SEND_MESSAGES[sendStatus]}</Text>
            <TextInput
                className="border border-studio-inputBorder rounded-lg p-3 text-base bg-white mb-2"
                value={code}
                placeholder="Enter your verification code"
                placeholderTextColor={colors.textMuted}
                onChangeText={setCode}
                keyboardType="numeric"
            />
            <FieldError error={codeError} />
            <Pressable
                className={'bg-studio-primary py-3 px-6 rounded-lg items-center mt-2 ' + (isFetching ? 'opacity-50' : '')}
                onPress={verify}
                disabled={isFetching}
            >
                <Text className="text-white font-semibold">Verify</Text>
            </Pressable>
            <LinkButton
                label={secondsUntilResend > 0 ? `New code in ${formatTime(secondsUntilResend)}` : 'I need a new code'}
                accessibilityLabel="I need a new code"
                disabled={!canResend}
                onPress={sendNewCode}
            />
            <LinkButton label="Start over" onPress={startOver} />
        </>
    );
}

/** 65 becomes "1:05". */
function formatTime(seconds: number) {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

type LinkButtonProps = { label: string; accessibilityLabel?: string; disabled?: boolean; onPress: () => void };

function LinkButton({ label, accessibilityLabel, disabled = false, onPress }: LinkButtonProps) {
    return (
        <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled }}
            disabled={disabled} onPress={onPress} className="py-3 px-6 rounded-lg items-center mt-2">
            <Text className={'font-semibold ' + (disabled ? 'text-studio-muted' : 'text-studio-primary')}>{label}</Text>
        </Pressable>
    );
}
