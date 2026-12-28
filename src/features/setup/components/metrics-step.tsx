import { PageHeading } from '@/components/design/setup-chrome';
import { SetupPage } from '@/components/design/setup-page';
import { LoadingScreen } from '@/components/loading-screen';
import { SetupContinueButton } from '@/components/setup-continue-button';
import { useUnits, type Units } from '@/src/lib/units';
import { useAuth } from '@clerk/expo';
import type { Href } from 'expo-router';
import { Text, View } from 'react-native';
import { HEIGHT_CM_OPTIONS, weightOptions } from '../domain/body-units';
import { isMinor } from '../domain/plan-eligibility';
import { AGE_LIMITS } from '../domain/setup-limits';
import type { User } from '../domain/user';
import { useFinalizePlan } from '../hooks/use-finalize-plan';
import { useUserMetricsForm } from '../hooks/use-user-metrics-form';
import { ActivitySelector } from './activity-selector';
import { GenderSelector } from './gender-selector';
import { HeightPicker } from './height-picker';
import { PlanBlockedNotice } from './plan-blocked-notice';
import { PlanWithoutTargetsButton } from './plan-without-targets-button';
import { SaveError } from './save-error';
import { WeightPicker } from './weight-picker';

const AGE_OPTIONS = Array.from({ length: AGE_LIMITS.max - AGE_LIMITS.min + 1 }, (_, index) => `${AGE_LIMITS.min + index}`);

type MetricsStepProps = {
    /** The goals page that continues with these answers. */
    goalsHref: (user: User) => Href;
    /** The user chose to plan without targets, and that is saved. */
    onTargetsOff: () => void;
};

/** The first half of calculating targets. Setup and Settings both open it. */
export function MetricsStep(props: MetricsStepProps) {
    const units = useUnits();
    return <MetricsForm key={units} units={units} {...props} />;
}

function MetricsForm({ units, goalsHref, onTargetsOff }: MetricsStepProps & { units: Units }) {
    const { isLoaded } = useAuth();
    const form = useUserMetricsForm(units);
    const { planWithoutTargets, isSaving, isTurningOff, saveError } = useFinalizePlan(onTargetsOff);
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
                        href={goalsHref(form.user)}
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
                <WeightPicker weight={form.weight} setWeight={form.setWeight} options={weightOptions(units)} className="flex-1 h-48 min-w-0" />
                <WeightPicker title="Age" weight={form.age} setWeight={form.setAge} options={AGE_OPTIONS} pickerWidth={95} className="flex-1 h-48 min-w-0" />
                {units === 'metric' ? (
                    <WeightPicker title="Height" weight={form.heightCm} setWeight={form.setHeightCm} options={HEIGHT_CM_OPTIONS} className="flex-1 h-48 min-w-0" />
                ) : (
                    <HeightPicker
                        heightFeet={form.heightFeet}
                        heightInches={form.heightInches}
                        setHeightFeet={form.setHeightFeet}
                        setHeightInches={form.setHeightInches}
                        className="flex-1 h-48 min-w-0"
                    />
                )}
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
