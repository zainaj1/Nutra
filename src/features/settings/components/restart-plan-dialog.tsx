import colors from '@/constants/studio-colors.json';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SettingsNotice } from './settings-notice';
import { settingsStyles } from './settings-styles';

type RestartPlanDialogProps = {
    visible: boolean;
    isRestarting: boolean;
    error: string | null;
    onCancel: () => void;
    onConfirm: () => void;
};

export function RestartPlanDialog({ visible, isRestarting, error, onCancel, onConfirm }: RestartPlanDialogProps) {
    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
            <View style={styles.backdrop}>
                <View accessibilityViewIsModal style={styles.card}>
                    <Text accessibilityRole="header" style={settingsStyles.heading}>Restart your plan?</Text>
                    <Text style={settingsStyles.rowDescription}>
                        This will remove all your current plan details, recipes, and saved setup progress. This cannot be undone. You’ll return to Home and can start a new plan from the first setup step.
                    </Text>
                    <SettingsNotice error={error} />
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Cancel restart" disabled={isRestarting}
                        accessibilityState={{ disabled: isRestarting }} style={settingsStyles.row} onPress={onCancel}>
                        <Text style={settingsStyles.rowTitle}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Confirm restart" disabled={isRestarting}
                        accessibilityState={{ disabled: isRestarting, busy: isRestarting }} style={settingsStyles.row} onPress={onConfirm}>
                        {isRestarting && <ActivityIndicator color={colors.primary} />}
                        <Text style={settingsStyles.rowTitle}>{isRestarting ? 'Restarting…' : 'Yes, restart my plan'}</Text>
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
