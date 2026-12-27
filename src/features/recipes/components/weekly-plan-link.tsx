import { ListGroup } from '@/components/design/list-group';
import { ListRow } from '@/components/design/list-row';
import { Text, View } from 'react-native';
import type { HomeRecipesState } from '../hooks/use-home-recipes';

type WeeklyPlanLinkProps = {
    state: HomeRecipesState;
    onReviewPlan: (planId: string) => void;
    onContinuePlan: (planId: string) => void;
};

/** Says whether the current plan is locked, and opens it. Shows nothing without a plan. */
export function WeeklyPlanLink({ state, onReviewPlan, onContinuePlan }: WeeklyPlanLinkProps) {
    if (state.kind !== 'ready') return null;
    const { generationId, unfinishedPlanId, isUnfinishedPlanInReview } = state.result;
    const planId = generationId ?? unfinishedPlanId;
    if (!planId) return null;
    return (
        <View className="gap-3">
            <Text accessibilityRole="header" className="text-section font-bold text-studio-main">Weekly plan</Text>
            <ListGroup>
                {!generationId && !isUnfinishedPlanInReview
                    ? <ListRow icon="lock-open-outline" title="Plan not finished" description="Continue choosing recipes" showChevron onPress={() => onContinuePlan(planId)} />
                    : <ListRow icon={generationId ? 'lock-closed-outline' : 'lock-open-outline'} title={generationId ? 'Plan locked' : 'Plan not locked'}
                        description={generationId ? 'Review before changing' : 'Review and lock it'} showChevron onPress={() => onReviewPlan(planId)} />}
            </ListGroup>
        </View>
    );
}
