import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { settingsStyles } from './settings-styles';

type SettingsRowProps = {
    icon: ComponentProps<typeof Ionicons>['name'];
    title: string;
    description: string;
    /** Leave out for a row that only shows information. */
    onPress?: () => void;
    /** Set when the title changes while the action runs. */
    accessibilityLabel?: string;
    disabled?: boolean;
    /** Replaces the icon with a spinner. */
    busy?: boolean;
    showChevron?: boolean;
};

export function SettingsRow({ icon, title, description, onPress, accessibilityLabel, disabled = false, busy = false, showChevron }: SettingsRowProps) {
    const content = (
        <>
            <View style={styles.icon}>
                {busy ? <ActivityIndicator color={colors.primary} /> : <Ionicons name={icon} size={22} color={colors.primary} />}
            </View>
            <View style={styles.copy}>
                <Text style={settingsStyles.rowTitle}>{title}</Text>
                <Text style={settingsStyles.rowDescription}>{description}</Text>
            </View>
            {showChevron && <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />}
        </>
    );
    return (
        <View style={styles.card}>
            {onPress ? (
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={accessibilityLabel} disabled={disabled}
                    accessibilityState={{ disabled, busy }} onPress={onPress} style={settingsStyles.row}>
                    {content}
                </TouchableOpacity>
            ) : <View style={settingsStyles.row}>{content}</View>}
        </View>
    );
}

const styles = StyleSheet.create({
    card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 20 },
    icon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
    copy: { flex: 1 },
});
