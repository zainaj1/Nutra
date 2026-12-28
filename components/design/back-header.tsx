import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

/** The top bar of a page that opens above the tabs. */
export function BackHeader({ title, action }: { title?: string; action?: ReactNode }) {
    const router = useRouter();
    // A page opened from a link has nothing behind it.
    const goBack = () => router.canGoBack() ? router.back() : router.replace('/(app)/(tabs)/home');
    return (
        <View className="flex-row items-center px-5 py-1">
            <View className="flex-1 items-start">
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={goBack}
                    className="flex-row items-center gap-1 min-h-[44px] pr-4">
                    <Ionicons name="chevron-back" size={22} color={colors.link} />
                    <Text className="text-label font-semibold text-studio-link">Back</Text>
                </TouchableOpacity>
            </View>
            {title && <Text accessibilityRole="header" className="text-label font-semibold text-studio-main">{title}</Text>}
            <View className="flex-1 items-end">{action}</View>
        </View>
    );
}
