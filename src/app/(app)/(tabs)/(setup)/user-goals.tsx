import { PageHeading } from '@/components/design/setup-chrome';
import { SetupPage } from '@/components/design/setup-page';
import { LoadingScreen } from '@/components/loading-screen';
import { SetupContinueButton } from '@/components/setup-continue-button';
import colors from '@/constants/studio-colors.json';
import {
    buildPlanParams, buildTargetsParams, EditBox, ExpectedPaceCard, MaintenanceCard, PaceSlider, parseUser, PlanBlockedNotice, PlanWithoutTargetsButton,
    SaveError, useFinalizePlan, useGoalsForm,
} from '@/src/features/setup';
import { useAuth } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';

export default function UserGoals() {
    const metrics = parseUser(useLocalSearchParams());
    const { isLoaded } = useAuth();
    const router = useRouter();
    const form = useGoalsForm(metrics);
    const { planWithoutTargets, isSaving, saveError } = useFinalizePlan(withoutTargets => router.push({
        pathname: '/(app)/(tabs)/(setup)/food-preferences', params: buildTargetsParams(withoutTargets),
    }));
    if (!isLoaded) return <LoadingScreen />;

    const footer = (
        <>
            <SaveError message={saveError} />
            <SetupContinueButton
                href={{ pathname: '/(app)/(tabs)/(setup)/user-plan', params: buildPlanParams(metrics, form) }}
                disabled={form.blockReason !== null || isSaving}
            />
            <PlanWithoutTargetsButton isSaving={isSaving} onPress={planWithoutTargets} />
        </>
    );
    return (
        <SetupPage footer={footer}>
            <PageHeading title="What's your goal?" subtitle="Choose what you’d like to work towards. Small steps, at your pace." />
            <View className="flex-row items-center justify-between gap-2 mb-6">
                <EditBox title="Current Weight" value={form.weight} setValue={form.setWeight} specialCharacters="lb" className="flex-1 min-w-0" />
                <View className="rounded-full bg-studio-soft p-2">
                    <Ionicons name="arrow-forward-outline" size={24} color={colors.textOlive} />
                </View>
                <EditBox title="Goal Weight" value={form.goalWeight} setValue={form.setGoalWeight} specialCharacters="lb" className="flex-1 min-w-0" />
            </View>
            {form.isMaintenance ? <MaintenanceCard /> : (
                <View className="mb-4">
                    <View className="rounded-2xl bg-studio-card px-4 pt-3 pb-4 shadow-sm shadow-studio-border">
                        <Text className="text-lg font-bold text-studio-main mb-1">Pace</Text>
                        <View className="px-2">
                            <PaceSlider value={form.pace} onValueChange={form.setPace} />
                        </View>
                    </View>
                </View>
            )}
            {/* Below the slider, so it does not move while being dragged into a blocked pace. */}
            {form.blockReason && <PlanBlockedNotice reason={form.blockReason} />}
            {!form.blockReason && !form.isMaintenance && <ExpectedPaceCard pace={form.pace} isWeightLoss={form.isWeightLoss} />}
        </SetupPage>
    );
}
