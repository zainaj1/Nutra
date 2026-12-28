import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { useState, type ComponentProps } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { isMaintenanceGoal } from '../domain/calculate-user-plan';
import { ESTIMATE_DISCLAIMER } from '../domain/health-copy';
import type { PlanAssessment } from '../domain/plan-eligibility';
import type { User, UserGoal } from '../domain/user';
import { CalculationSheet } from './calculation-sheet';
import { EstimateCard } from './estimate-card';
import { HealthRangesSheet } from './health-ranges-sheet';
import { PaceAdviceCard } from './pace-advice-card';
import { PaceSheet } from './pace-sheet';
import { PlanBlockedNotice } from './plan-blocked-notice';

type GoalEstimateProps = { user: User; goal: UserGoal; assessment: PlanAssessment };

/** What the answers above it lead to: targets and how they are made, or why there are none. */
export function GoalEstimate({ user, goal, assessment }: GoalEstimateProps) {
    const [sheet, setSheet] = useState<'paces' | 'calculation' | 'health' | null>(null);
    const close = () => setSheet(null);
    const isReady = assessment.status === 'ready';
    const isMaintenance = isMaintenanceGoal(user, goal);
    const isWeightLoss = goal.goalWeight < user.weight;

    return (
        <>
            {isReady ? (
                <>
                    {/* First, so a phone shows it change while the pace slider moves. */}
                    <EstimateCard plan={assessment.plan} isMaintenance={isMaintenance} />
                    {!isMaintenance && <PaceAdviceCard pace={goal.pace} isWeightLoss={isWeightLoss} onCompare={() => setSheet('paces')} />}
                </>
            ) : <PlanBlockedNotice reason={assessment.reason} />}
            <View className="flex-row flex-wrap justify-between gap-x-4">
                {isReady && <DetailsButton label="Calculation" icon="information-circle-outline" onPress={() => setSheet('calculation')} />}
                <DetailsButton label="Health ranges" icon="warning-outline" onPress={() => setSheet('health')} />
            </View>
            <Text className="mb-2 text-sm leading-5 text-studio-muted">{ESTIMATE_DISCLAIMER}</Text>

            {sheet === 'paces' && <PaceSheet pace={goal.pace} isWeightLoss={isWeightLoss} onClose={close} />}
            {sheet === 'calculation' && <CalculationSheet user={user} goal={goal} onClose={close} />}
            {sheet === 'health' && <HealthRangesSheet user={user} goal={goal} onClose={close} />}
        </>
    );
}

type DetailsButtonProps = { label: string; icon: ComponentProps<typeof Ionicons>['name']; onPress: () => void };

function DetailsButton({ label, icon, onPress }: DetailsButtonProps) {
    return (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
            className="min-h-[44px] flex-row items-center gap-2">
            <Ionicons name={icon} size={18} color={colors.link} />
            <Text className="text-sm font-semibold text-studio-link">{label}</Text>
        </TouchableOpacity>
    );
}
