import colors from '@/constants/studio-colors.json';
import { Fragment, type ComponentProps } from 'react';
import { Text, View } from 'react-native';
import type { UserPlan } from '../domain/user-plan';
import { TargetDivider } from './target-divider';
import { TargetRow } from './target-row';

type Target = { label: string; value: number; unit: string; icon: ComponentProps<typeof TargetRow>['iconName']; color: string };

export function DailyTargetsCard({ plan }: { plan: UserPlan }) {
    const targets: Target[] = [
        { label: 'Calories', value: plan.planCalories, unit: 'kcal/day', icon: 'flame', color: colors.planIcons.calories },
        { label: 'Protein', value: plan.proteinGrams, unit: 'g/day', icon: 'fish', color: colors.planIcons.protein },
        { label: 'Carbs', value: plan.carbGrams, unit: 'g/day', icon: 'leaf', color: colors.planIcons.carbs },
        { label: 'Fat', value: plan.fatGrams, unit: 'g/day', icon: 'water', color: colors.planIcons.fat },
    ];
    return (
        <View className="flex-col gap-3 justify-center rounded-2xl border border-studio-border bg-studio-card px-4 py-4 mb-4 shadow-sm shadow-studio-border">
            <View className="flex-row items-center">
                <Text className="font-bold text-studio-main"> Daily Targets </Text>
                <Text className="text-studio-muted text-sm"> (rough estimate ) </Text>
            </View>
            {targets.map((target, index) => (
                <Fragment key={target.label}>
                    {index > 0 && <TargetDivider />}
                    <TargetRow iconName={target.icon} iconColor={target.color} targetLabel={target.label}
                        targetValue={target.value.toFixed(0)} targetSubValue={target.unit} />
                </Fragment>
            ))}
        </View>
    );
}
