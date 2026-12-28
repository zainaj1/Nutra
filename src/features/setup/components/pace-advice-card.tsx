import { Text, TouchableOpacity, View } from 'react-native';
import { findPaceBand } from '../domain/pace-bands';

type PaceAdviceCardProps = { pace: number; isWeightLoss: boolean; onCompare: () => void };

export function PaceAdviceCard({ pace, isWeightLoss, onCompare }: PaceAdviceCardProps) {
    const band = findPaceBand(pace);
    return (
        <View className="mb-2 rounded-2xl bg-studio-soft p-4">
            <View className="flex-row flex-wrap items-center justify-between gap-x-3">
                <Text className="text-base font-bold text-studio-primary">{`${band.name} ${isWeightLoss ? 'loss' : 'gain'}`}</Text>
                <TouchableOpacity accessibilityRole="button" onPress={onCompare} className="min-h-[44px] justify-center">
                    <Text className="text-sm font-semibold text-studio-link">Compare paces</Text>
                </TouchableOpacity>
            </View>
            <Text className="text-sm leading-5 text-studio-primary">{isWeightLoss ? band.loss : band.gain}</Text>
        </View>
    );
}
