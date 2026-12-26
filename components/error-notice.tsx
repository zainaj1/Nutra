import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

type ErrorNoticeProps = {
    title: string;
    message: string;
    /** What the user can do about it: a button, or advice when there is nothing to press. */
    action?: { label: string; onPress: () => void; disabled?: boolean };
    hint?: string;
};

export function ErrorNotice({ title, message, action, hint }: ErrorNoticeProps) {
    return (
        <View
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            className="rounded-2xl border border-red-200 bg-red-50 p-4"
        >
            <View className="flex-row items-center gap-2 mb-2">
                <Ionicons name="alert-circle-outline" size={22} color={colors.error} />
                <Text className="font-semibold text-red-800">{title}</Text>
            </View>
            <Text className="text-red-800">{message}</Text>
            {action && (
                <TouchableOpacity
                    accessibilityRole="button"
                    disabled={action.disabled}
                    onPress={action.onPress}
                    className="mt-3 self-start rounded-xl bg-red-100 px-4 py-3"
                >
                    <Text className="font-semibold text-red-800">{action.label}</Text>
                </TouchableOpacity>
            )}
            {hint && <Text className="mt-2 text-red-800">{hint}</Text>}
        </View>
    );
}
