import type { DailyTargets } from '@/src/lib/daily-targets';
import { formatWhole } from '@/src/lib/format-whole';
import { Text, View } from 'react-native';

/** The targets in use now. Null means the user plans without any, or has not chosen yet. */
export function SavedTargetsCard({ targets }: { targets: DailyTargets | null }) {
    return (
        <View className="rounded-group border border-studio-border bg-studio-card p-4">
            <Text className="text-supporting text-studio-muted">Current daily targets</Text>
            <Text className="mt-1 text-section font-bold text-studio-main">{targets ? `${formatWhole(targets.calories)} kcal` : 'Off'}</Text>
            <Text className="mt-2 text-supporting text-studio-muted">
                {targets
                    ? `${formatWhole(targets.protein)} g protein · ${formatWhole(targets.carbohydrates)} g carbs · ${formatWhole(targets.fat)} g fat`
                    : 'You plan meals without calorie or macro targets.'}
            </Text>
        </View>
    );
}
