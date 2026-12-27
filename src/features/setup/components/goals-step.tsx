import { PageHeading } from '@/components/design/setup-chrome';
import { SetupPage } from '@/components/design/setup-page';
import { LoadingScreen } from '@/components/loading-screen';
import { SetupContinueButton } from '@/components/setup-continue-button';
import colors from '@/constants/studio-colors.json';
import { useUnits, type Units } from '@/src/lib/units';
import { useAuth } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { formatPace, WEIGHT_FORMS } from '../domain/body-units';
import type { User } from '../domain/user';
import { useFinalizePlan } from '../hooks/use-finalize-plan';
import { useGoalsForm } from '../hooks/use-goals-form';
import { EditBox } from './edit-box';
import { GoalEstimate } from './goal-estimate';
import { MaintenanceCard } from './maintenance-card';
import { PaceSlider } from './pace-slider';
import { PlanWithoutTargetsButton } from './plan-without-targets-button';
import { SaveError } from './save-error';
import { TargetReviewSheet } from './target-review-sheet';

type GoalsStepProps = {
    /** The answers from the metrics step. */
    metrics: User;
    onSaved: (withoutTargets: boolean) => void;
};

/** The second half of calculating targets. Setup and Settings both open it. */
export function GoalsStep(props: GoalsStepProps) {
    const units = useUnits();
    return <GoalsForm key={units} units={units} {...props} />;
}

function GoalsForm({ units, metrics, onSaved }: GoalsStepProps & { units: Units }) {
    const { isLoaded } = useAuth();
    const form = useGoalsForm(metrics, units);
    const { finalizePlan, planWithoutTargets, isSaving, isTurningOff, saveError, changes, confirmReview, cancelReview } = useFinalizePlan(onSaved);
    if (!isLoaded) return <LoadingScreen />;

    const footer = (
        <>
            {/* The review shows its own error. */}
            {!changes && <SaveError message={saveError} />}
            <SetupContinueButton
                label={isSaving && !isTurningOff ? 'Saving...' : 'Use these targets'}
                disabled={form.assessment.status === 'blocked' || isSaving}
                onPress={() => finalizePlan(form.user, form.goal)}
            />
            <PlanWithoutTargetsButton isSaving={isSaving} isTurningOff={isTurningOff} onPress={planWithoutTargets} />
        </>
    );
    return (
        <SetupPage footer={footer}>
            <PageHeading title="What's your goal?" subtitle="Adjust your weight and pace to see the estimate." />
            <View className="flex-row items-center justify-between gap-2 mb-6">
                <EditBox title="Current Weight" value={form.weight} setValue={form.setWeight} units={units} className="flex-1 min-w-0" />
                <View className="rounded-full bg-studio-soft p-2">
                    <Ionicons name="arrow-forward-outline" size={24} color={colors.primary} />
                </View>
                <EditBox title="Goal Weight" value={form.goalWeight} setValue={form.setGoalWeight} units={units} className="flex-1 min-w-0" />
            </View>
            {form.isMaintenance ? <MaintenanceCard /> : (
                <View className="mb-4 rounded-2xl bg-studio-card px-4 pt-3 pb-4 shadow-sm shadow-studio-border">
                    <View className="flex-row items-baseline justify-between">
                        <Text className="text-lg font-bold text-studio-main">Pace</Text>
                        <Text className="text-lg font-bold text-studio-main">{formatPace(form.pace, units)} {WEIGHT_FORMS[units].unit}/week</Text>
                    </View>
                    <View className="px-2">
                        <PaceSlider units={units} value={form.pace} onValueChange={form.setPace} />
                    </View>
                </View>
            )}
            {/* Below the slider, so it does not move while being dragged into a blocked pace. */}
            <GoalEstimate user={form.user} goal={form.goal} assessment={form.assessment} />
            {changes && (
                <TargetReviewSheet changes={changes} isSaving={isSaving} error={saveError} onConfirm={confirmReview} onCancel={cancelReview} />
            )}
        </SetupPage>
    );
}
