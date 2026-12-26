import colors from '@/constants/studio-colors.json';
import { StyleSheet } from 'react-native';

/** Text and row styles shared by the settings page and its restart dialog. */
export const settingsStyles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
    rowTitle: { fontSize: 15, fontWeight: '600', color: colors.textMain },
    rowDescription: { fontSize: 12, lineHeight: 18, color: colors.textMuted, marginTop: 4 },
    heading: { fontSize: 23, fontWeight: '800', color: colors.textMain },
    error: { color: colors.error, marginTop: 12 },
});
