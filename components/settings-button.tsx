import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { TouchableOpacity } from 'react-native';

/** Opens Settings above the current page, which stays mounted and keeps its scroll position. */
export function SettingsButton() {
    const router = useRouter();
    return (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/(app)/settings')}
            className="w-11 h-11 rounded-full border border-studio-border bg-studio-card items-center justify-center">
            <Ionicons name="settings-outline" size={22} color={colors.textMain} />
        </TouchableOpacity>
    );
}
