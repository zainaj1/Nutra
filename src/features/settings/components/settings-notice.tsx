import { Text } from 'react-native';

/** The outcome of an action, announced to screen readers. */
export function SettingsNotice({ message, error }: { message?: string | null; error?: string | null }) {
    return (
        <>
            {message && <Text accessibilityLiveRegion="polite" className="mt-3 text-supporting text-studio-muted">{message}</Text>}
            {error && <Text accessibilityRole="alert" className="mt-3 text-supporting text-studio-error">{error}</Text>}
        </>
    );
}
