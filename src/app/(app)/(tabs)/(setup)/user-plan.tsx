import { SetupPage } from '@/components/design/setup-page';
import { LoadingScreen } from '@/components/loading-screen';
import { SetupContinueButton } from '@/components/setup-continue-button';
import {
    createUserPlan, DailyTargetsCard, HealthNotice, parseGoal, parseUser, PlanHero, TimelineCard, useFinalizePlan,
} from '@/src/features/setup';
import { useAuth } from '@clerk/expo';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text } from 'react-native';

export default function FinalizePlan() {
    const params = useLocalSearchParams();
    const router = useRouter();
    const { isLoaded } = useAuth();
    const { finalizePlan, isSaving, saveError } = useFinalizePlan(() => router.push('/(app)/(tabs)/(setup)/setup-meals'));
    if (!isLoaded) return <LoadingScreen />;

    const user = parseUser(params);
    const goal = parseGoal(params);
    const plan = createUserPlan(user, goal);

    const footer = (
        <>
            {saveError && <Text accessibilityRole="alert" className="text-red-800 mb-3">{saveError}</Text>}
            <SetupContinueButton
                disabled={isSaving}
                label={isSaving ? 'Saving...' : 'Setup my Meals'}
                onPress={() => finalizePlan(user, goal, plan)}
            />
        </>
    );
    return (
        <SetupPage footer={footer}>
            <PlanHero calories={plan.planCalories} />
            <DailyTargetsCard plan={plan} />
            <TimelineCard weeks={plan.totalWeeksToReachGoal} pace={goal.pace} />
            <HealthNotice />
        </SetupPage>
    );
}
