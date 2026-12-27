import { Sheet } from '@/components/design/sheet';
import { ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { SettingsNotice } from './settings-notice';

type ConfirmDialogProps = {
    visible: boolean;
    title: string;
    message: string;
    /** Completes the accessibility labels "Cancel …" and "Confirm …". */
    actionName: string;
    confirmLabel: string;
    runningLabel: string;
    isRunning: boolean;
    error: string | null;
    onCancel: () => void;
    onConfirm: () => void;
};

const BUTTON = 'min-h-[53px] flex-row items-center justify-center gap-3 rounded-button px-5 py-3';

export function ConfirmDialog({
    visible, title, message, actionName, confirmLabel, runningLabel, isRunning, error, onCancel, onConfirm,
}: ConfirmDialogProps) {
    return (
        <Sheet visible={visible} title={title} onClose={onCancel} closeDisabled={isRunning}>
            <Text className="text-body text-studio-muted">{message}</Text>
            <SettingsNotice error={error} />
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Confirm ${actionName}`} disabled={isRunning}
                accessibilityState={{ disabled: isRunning, busy: isRunning }} className={`${BUTTON} mt-6 bg-studio-primary`} onPress={onConfirm}>
                {isRunning && <ActivityIndicator color="white" />}
                <Text className="text-body font-semibold text-white">{isRunning ? runningLabel : confirmLabel}</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Cancel ${actionName}`} disabled={isRunning}
                accessibilityState={{ disabled: isRunning }} className={`${BUTTON} mt-3 bg-studio-soft`} onPress={onCancel}>
                <Text className="text-body font-semibold text-studio-primary">Cancel</Text>
            </TouchableOpacity>
        </Sheet>
    );
}
