import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { paceAdvice } from '../domain/pace-advice';

export function ExpectedPaceCard({ pace, isWeightLoss }: { pace: number; isWeightLoss: boolean }) {
    return (
        <View className="flex-row mb-2 w-full rounded-2xl bg-studio-soft px-4 py-4 gap-2 shadow-sm shadow-studio-border">
            <View className="mr-2 w-16 h-16 shrink-0 self-center rounded-full items-center justify-center">
                <Ionicons name={isWeightLoss ? 'trending-down-outline' : 'trending-up-outline'} size={30} color={colors.primary} />
            </View>
            <View className="flex-1">
                <Text className="text-lg font-bold text-studio-main mb-0.5">Expected Pace:</Text>
                <Text className="mb-2 text-base font-semibold text-studio-main">
                    {isWeightLoss ? '-' : ''} {pace.toFixed(1)} lb/week
                </Text>
                <View className="flex-row items-start">
                    <Text className="text-sm leading-5 text-studio-muted">{paceAdvice(pace, isWeightLoss)}</Text>
                </View>
            </View>
        </View>
    );
}
