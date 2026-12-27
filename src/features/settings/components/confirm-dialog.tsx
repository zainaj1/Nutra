import colors from '@/constants/studio-colors.json';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SettingsNotice } from './settings-notice';
import { settingsStyles } from './settings-styles';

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

export function ConfirmDialog({
    visible, title, message, actionName, confirmLabel, runningLabel, isRunning, error, onCancel, onConfirm,
}: ConfirmDialogProps) {
    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
            <View style={styles.backdrop}>
                <View accessibilityViewIsModal style={styles.card}>
                    <Text accessibilityRole="header" style={settingsStyles.heading}>{title}</Text>
                    <Text style={settingsStyles.rowDescription}>{message}</Text>
                    <SettingsNotice error={error} />
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Cancel ${actionName}`} disabled={isRunning}
                        accessibilityState={{ disabled: isRunning }} style={settingsStyles.row} onPress={onCancel}>
                        <Text style={settingsStyles.rowTitle}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Confirm ${actionName}`} disabled={isRunning}
                        accessibilityState={{ disabled: isRunning, busy: isRunning }} style={settingsStyles.row} onPress={onConfirm}>
                        {isRunning && <ActivityIndicator color={colors.primary} />}
                        <Text style={settingsStyles.rowTitle}>{isRunning ? runningLabel : confirmLabel}</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: '#00000066', justifyContent: 'center', alignItems: 'center', padding: 24 },
    card: { width: '100%', maxWidth: 440, backgroundColor: colors.card, borderRadius: 20, padding: 24 },
});
