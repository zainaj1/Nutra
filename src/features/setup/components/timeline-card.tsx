import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

export function TimelineCard({ weeks, pace }: { weeks: number; pace: number }) {
    return (
        <View className="flex-row gap-3 rounded-2xl border border-studio-border bg-studio-card px-4 py-4 mb-4 shadow-sm shadow-studio-border">
            <View className="mr-2 w-16 h-16 shrink-0 rounded-full bg-studio-soft items-center justify-center">
                <Ionicons name="calendar-outline" size={30} color={colors.primary} />
            </View>
            <View className="flex-1 flex-col">
                <Text className="text-md font-bold text-studio-main">Expected Timeline</Text>
                <Text className="text-xl font-bold text-studio-main mb-0.5">~{weeks.toFixed()} weeks to goal</Text>
                <Text className="text-studio-muted">Based on ~{pace.toFixed(1)} lb per week</Text>
            </View>
        </View>
    );
}
