import { Text, View } from 'react-native';
import { CALORIE_SHARE } from '../domain/calculate-user-macros';
import { calculateUserPlan, DAILY_CALORIES_PER_WEEKLY_POUND, isMaintenanceGoal } from '../domain/calculate-user-plan';
import { formatWhole } from '@/src/lib/format-whole';
import { activityMultiplier, type User, type UserGoal } from '../domain/user';
import { InfoSheet } from './info-sheet';

type CalculationSheetProps = { user: User; goal: UserGoal; onClose: () => void };

const TEXT = 'mt-4 text-sm leading-5 text-studio-main';
const percent = (share: number) => `${Math.round(share * 100)}%`;

/** Where the estimate comes from. Only for answers that `assessPlan` accepts. */
export function CalculationSheet({ user, goal, onClose }: CalculationSheetProps) {
    const { bmr, tdee, adjustment, planCalories } = calculateUserPlan(user, goal);
    const steps = [
        { label: 'Resting calories', value: `${formatWhole(bmr)} kcal` },
        { label: 'Activity factor', value: `× ${activityMultiplier[user.activityLevel]}` },
        { label: 'Maintenance', value: `${formatWhole(tdee)} kcal` },
        { label: 'Daily adjustment', value: formatAdjustment(adjustment) },
        { label: 'Daily estimate', value: `${formatWhole(planCalories)} kcal` },
    ];
    return (
        <InfoSheet title="How we estimate" onClose={onClose}>
            <Text className="mb-2 text-sm leading-5 text-studio-main">
                We estimate resting energy with the Mifflin–St Jeor equation, then account for activity.
            </Text>
            {steps.map(({ label, value }, index) => (
                <View key={label} accessible
                    className={'flex-row justify-between gap-3 py-3 ' + (index > 0 ? 'border-t border-studio-border' : '')}>
                    <Text className="text-base font-semibold text-studio-main">{label}</Text>
                    <Text className="text-base text-studio-main">{value}</Text>
                </View>
            ))}
            <Text className={TEXT}>{describeTimeline(user, goal)}</Text>
            <Text className={TEXT}>
                Protein and carbs supply 4 kcal per gram, fat supplies 9. We split calories {percent(CALORIE_SHARE.protein)} protein,{' '}
                {percent(CALORIE_SHARE.carbs)} carbs and {percent(CALORIE_SHARE.fat)} fat, then round the results.
            </Text>
            <View className="my-4 rounded-2xl bg-studio-soft p-4">
                <Text className="text-sm leading-5 text-studio-primary">{describeGender(user)}</Text>
            </View>
        </InfoSheet>
    );
}

function formatAdjustment(adjustment: number) {
    if (adjustment === 0) return 'None';
    return `${adjustment < 0 ? '−' : '+'}${formatWhole(Math.abs(adjustment))} kcal`;
}

function describeTimeline(user: User, goal: UserGoal) {
    if (isMaintenanceGoal(user, goal)) return 'Your weights match, so there is no daily adjustment.';
    const pounds = Math.abs(user.weight - goal.goalWeight);
    const weeks = formatWhole(Math.max(1, pounds / goal.pace));
    return `The daily adjustment is ${DAILY_CALORIES_PER_WEEKLY_POUND} kcal per pound of weekly change. Dividing ${pounds} lb by `
        + `${goal.pace.toFixed(1)} lb a week gives about ${weeks} ${weeks === '1' ? 'week' : 'weeks'}. Actual progress varies.`;
}

function describeGender({ gender }: User) {
    if (gender === 'OTHER') return 'You chose “Prefer not to say”, which uses the +5 adjustment, the same as Male.';
    return gender === 'FEMALE' ? 'Your selection uses the −161 adjustment for Female.' : 'Your selection uses the +5 adjustment for Male.';
}
