import { Text } from 'react-native';
import { settingsStyles } from './settings-styles';

/** The outcome of an action, announced to screen readers. */
export function SettingsNotice({ message, error }: { message?: string | null; error?: string | null }) {
    return (
        <>
            {message && <Text accessibilityLiveRegion="polite" style={settingsStyles.rowDescription}>{message}</Text>}
            {error && <Text accessibilityRole="alert" style={settingsStyles.error}>{error}</Text>}
        </>
    );
}
