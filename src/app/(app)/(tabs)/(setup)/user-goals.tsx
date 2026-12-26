import { PageHeading } from '@/components/design/setup-chrome';
import { SetupPage } from '@/components/design/setup-page';
import { LoadingScreen } from '@/components/loading-screen';
import { SetupContinueButton } from '@/components/setup-continue-button';
import colors from '@/constants/studio-colors.json';
import { buildPlanParams, EditBox, ExpectedPaceCard, PaceSlider, parseUser, useGoalsForm } from '@/src/features/setup';
import { firstParam } from '@/src/lib/route-params';
import { useAuth } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

export default function UserGoals() {
    const params = useLocalSearchParams();
    const { isLoaded } = useAuth();
    const form = useGoalsForm(firstParam(params.weight) ?? '');
    if (!isLoaded) return <LoadingScreen />;

    const continueButton = (
        <SetupContinueButton
            href={{ pathname: '/(app)/(tabs)/(setup)/user-plan', params: buildPlanParams(parseUser(params), form) }}
            disabled={!form.canContinue}
        />
    );
    return (
        <SetupPage footer={continueButton}>
            <PageHeading title="What's your goal?" subtitle="Choose what you’d like to work towards. Small steps, at your pace." />
            <View className="flex-row items-center justify-between gap-2 mb-6">
                <EditBox title="Current Weight" value={form.weight} setValue={form.setWeight} specialCharacters="lb" className="flex-1 min-w-0" />
                <View className="rounded-full bg-studio-soft p-2">
                    <Ionicons name="arrow-forward-outline" size={24} color={colors.textOlive} />
                </View>
                <EditBox title="Goal Weight" value={form.goalWeight} setValue={form.setGoalWeight} specialCharacters="lb" className="flex-1 min-w-0" />
            </View>
            <View className="mb-4">
                <View className="rounded-2xl bg-studio-card px-4 pt-3 pb-4 shadow-sm shadow-studio-border">
                    <Text className="text-lg font-bold text-studio-main mb-1">Pace</Text>
                    <View className="px-2">
                        <PaceSlider value={form.pace} onValueChange={form.setPace} />
                    </View>
                </View>
            </View>
            <ExpectedPaceCard pace={form.pace} isWeightLoss={form.isWeightLoss} />
        </SetupPage>
    );
}
