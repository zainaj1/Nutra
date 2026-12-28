import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

/** Replaces the pace and timeline when there is no weight to lose or gain. */
export function MaintenanceCard() {
    return (
        <View className="flex-row gap-3 rounded-2xl border border-studio-border bg-studio-card px-4 py-4 mb-4 shadow-sm shadow-studio-border">
            <Ionicons name="scale-outline" size={30} color={colors.primary} />
            <View className="flex-1">
                <Text className="text-lg font-bold text-studio-main mb-0.5">Maintain your weight</Text>
                <Text className="text-sm leading-5 text-studio-muted">
                    Your weights match. We use maintenance calories and leave out the weekly adjustment.
                </Text>
            </View>
        </View>
    );
}
