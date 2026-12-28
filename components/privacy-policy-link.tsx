import { PRIVACY_POLICY_URL } from '@/constants/legal-links';
import { Linking, Text } from 'react-native';

/** Opens the policy in the browser. Can stand inside a sentence. */
export function PrivacyPolicyLink({ className = '' }: { className?: string }) {
    return (
        <Text accessibilityRole="link" className={`text-studio-link underline ${className}`}
            // With no browser to open, there is nothing better to offer here.
            onPress={() => { Linking.openURL(PRIVACY_POLICY_URL).catch(() => {}); }}>
            Privacy Policy
        </Text>
    );
}
