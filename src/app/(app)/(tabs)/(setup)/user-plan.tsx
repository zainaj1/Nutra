import { SetupPage } from '@/components/design/setup-page';
import { LoadingScreen } from '@/components/loading-screen';
import { SetupContinueButton } from '@/components/setup-continue-button';
import {
    assessPlan, buildTargetsParams, DailyTargetsCard, HealthNotice, isMaintenanceGoal, MaintenanceCard, parseGoal, parseUser,
    PlanBlockedNotice, PlanHero, PlanWithoutTargetsButton, SaveError, TimelineCard, useFinalizePlan,
} from '@/src/features/setup';
import { useAuth } from '@clerk/expo';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function FinalizePlan() {
    const params = useLocalSearchParams();
    const router = useRouter();
    const { isLoaded } = useAuth();
    const { finalizePlan, planWithoutTargets, isSaving, saveError } = useFinalizePlan(withoutTargets => router.push({
        pathname: '/(app)/(tabs)/(setup)/food-preferences', params: buildTargetsParams(withoutTargets),
    }));
    if (!isLoaded) return <LoadingScreen />;

    const user = parseUser(params);
    const goal = parseGoal(params);
    const assessment = assessPlan(user, goal);
    if (assessment.status === 'blocked') {
        const blockedFooter = (
            <>
                <SaveError message={saveError} />
                <SetupContinueButton label="Change my answers" disabled={isSaving}
                    onPress={() => router.dismissTo('/(app)/(tabs)/(setup)/user-metrics')} />
                <PlanWithoutTargetsButton isSaving={isSaving} onPress={planWithoutTargets} />
            </>
        );
        return <SetupPage footer={blockedFooter}><PlanBlockedNotice reason={assessment.reason} /></SetupPage>;
    }

    const { plan } = assessment;

    const footer = (
        <>
            <SaveError message={saveError} />
            <SetupContinueButton
                disabled={isSaving}
                label={isSaving ? 'Saving...' : 'Setup my Meals'}
                onPress={() => finalizePlan(user, goal)}
            />
        </>
    );
    return (
        <SetupPage footer={footer}>
            <PlanHero calories={plan.planCalories} />
            <DailyTargetsCard plan={plan} />
            {isMaintenanceGoal(user, goal)
                ? <MaintenanceCard />
                : <TimelineCard weeks={plan.totalWeeksToReachGoal} pace={goal.pace} />}
            <HealthNotice />
        </SetupPage>
    );
}
