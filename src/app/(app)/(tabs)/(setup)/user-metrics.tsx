import { PageHeading } from '@/components/design/setup-chrome';
import { SetupPage } from '@/components/design/setup-page';
import { LoadingScreen } from '@/components/loading-screen';
import { SetupContinueButton } from '@/components/setup-continue-button';
import {
    ActivitySelector, AGE_LIMITS, buildTargetsParams, GenderSelector, HeightPicker, isMinor, PlanBlockedNotice,
    PlanWithoutTargetsButton, SaveError, useFinalizePlan, useUserMetricsForm, WeightPicker,
} from '@/src/features/setup';
import { useAuth } from '@clerk/expo';
import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

const AGE_OPTIONS = Array.from({ length: AGE_LIMITS.max - AGE_LIMITS.min + 1 }, (_, index) => `${AGE_LIMITS.min + index}`);

export default function UserMetrics() {
    const { isLoaded } = useAuth();
    const router = useRouter();
    const form = useUserMetricsForm();
    const { planWithoutTargets, isSaving, isTurningOff, saveError } = useFinalizePlan(withoutTargets => router.push({
        pathname: '/(app)/(tabs)/(setup)/food-preferences', params: buildTargetsParams(withoutTargets),
    }));
    if (!isLoaded) return <LoadingScreen />;

    const isUnderage = isMinor(form.user.age);
    const footer = (
        <>
            <SaveError message={saveError} />
            {isUnderage ? (
                <SetupContinueButton label={isSaving ? 'Saving...' : 'Continue without targets'} disabled={isSaving} onPress={planWithoutTargets} />
            ) : (
                <>
                    <SetupContinueButton
                        href={{ pathname: '/(app)/(tabs)/(setup)/user-goals', params: form.user }}
                        disabled={!form.canContinue || isSaving}
                    />
                    <PlanWithoutTargetsButton isSaving={isSaving} isTurningOff={isTurningOff} onPress={planWithoutTargets} />
                </>
            )}
        </>
    );
    return (
        <SetupPage footer={footer}>
            <PageHeading title="A little about you" subtitle="A few details to make your plan feel like you." />
            <View className="flex-row items-center justify-between gap-2 mb-6">
                <WeightPicker weight={form.weight} setWeight={form.setWeight} className="flex-1 h-48 min-w-0" />
                <WeightPicker title="Age" weight={form.age} setWeight={form.setAge} options={AGE_OPTIONS} pickerWidth={95} className="flex-1 h-48 min-w-0" />
                <HeightPicker
                    heightFeet={form.heightFeet}
                    heightInches={form.heightInches}
                    setHeightFeet={form.setHeightFeet}
                    setHeightInches={form.setHeightInches}
                    className="flex-1 h-48 min-w-0"
                />
            </View>
            {isUnderage && <View className="mb-6"><PlanBlockedNotice reason="minor" /></View>}
            <View className="mb-6">
                <SectionLabel text="Gender" />
                <GenderSelector value={form.user.gender} onChange={form.setGender} />
                {form.user.gender === 'OTHER' && (
                    <Text className="mt-2 px-1 text-sm leading-5 text-studio-muted">
                        The estimate needs one of two formulas. “Prefer not to say” uses the one for Male.
                    </Text>
                )}
            </View>
            <View className="mb-2">
                <SectionLabel text="Activity Level" />
                <ActivitySelector value={form.user.activityLevel} onChange={form.setActivityLevel} />
            </View>
        </SetupPage>
    );
}

function SectionLabel({ text }: { text: string }) {
    return <Text className="px-1 text-xs tracking-widest uppercase font-semibold text-studio-muted mb-3">{text}</Text>;
}
