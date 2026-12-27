import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { CALORIE_SHARE } from '../domain/calculate-user-macros';
import { formatWhole } from '@/src/lib/format-whole';
import type { UserPlan } from '../domain/user-plan';

/** The daily targets for the answers on screen. `isMaintenance` leaves out the timeline: there is nothing to reach. */
export function EstimateCard({ plan, isMaintenance }: { plan: UserPlan; isMaintenance: boolean }) {
    const macros = [
        { label: 'Protein', grams: plan.proteinGrams, share: CALORIE_SHARE.protein },
        { label: 'Carbs', grams: plan.carbGrams, share: CALORIE_SHARE.carbs },
        { label: 'Fat', grams: plan.fatGrams, share: CALORIE_SHARE.fat },
    ];
    return (
        <View className="mb-4 rounded-hero bg-studio-primary p-5">
            <View className="mb-4 flex-row flex-wrap items-center justify-between gap-2">
                <View>
                    <Text className="text-sm text-studio-onPrimaryMuted">Daily estimate</Text>
                    <Text className="text-3xl font-bold text-white">
                        {formatWhole(plan.planCalories)}<Text className="text-base font-normal"> kcal</Text>
                    </Text>
                </View>
                {!isMaintenance && (
                    <View className="flex-row items-center gap-2 rounded-full bg-studio-protein px-3 py-2">
                        <Ionicons name="calendar-outline" size={16} color={colors.primary} />
                        <Text className="text-sm font-semibold text-studio-primary">{describeWeeks(plan.totalWeeksToReachGoal)}</Text>
                    </View>
                )}
            </View>
            <View className="flex-row">
                {macros.map(({ label, grams, share }, index) => (
                    <View key={label} className={'flex-1 ' + (index > 0 ? 'border-l border-studio-onPrimaryTrack pl-3' : '')}>
                        <Text className="text-lg font-bold text-white">{formatWhole(grams)} g</Text>
                        <Text className="text-xs text-studio-onPrimaryMuted">{label} · {Math.round(share * 100)}%</Text>
                    </View>
                ))}
            </View>
        </View>
    );
}

function describeWeeks(weeks: number) {
    const wholeWeeks = Math.max(1, Math.round(weeks));
    return `≈ ${wholeWeeks} ${wholeWeeks === 1 ? 'week' : 'weeks'}`;
}
