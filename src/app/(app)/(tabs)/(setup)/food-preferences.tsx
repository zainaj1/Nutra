import { PageHeading } from '@/components/design/setup-chrome';
import { SetupPage } from '@/components/design/setup-page';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingScreen } from '@/components/loading-screen';
import { SetupContinueButton } from '@/components/setup-continue-button';
import { FoodPreferencesForm, useFoodPreferences } from '@/src/features/preferences';
import { buildTargetsParams, parseWithoutTargets, SaveError } from '@/src/features/setup';
import { firstParam } from '@/src/lib/route-params';
import { useAuth } from '@clerk/expo';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function FoodPreferences() {
    const { userId } = useAuth();
    return <FoodPreferencesContent key={userId} />;
}

function FoodPreferencesContent() {
    const params = useLocalSearchParams();
    const router = useRouter();
    // Opened while choosing recipes, rather than as a setup step.
    const isEditing = firstParam(params.edit) === 'true';
    const { state, canSave, change, save, retry } = useFoodPreferences(() => {
        if (isEditing && router.canGoBack()) router.back();
        else router.push({ pathname: '/(app)/(tabs)/(setup)/setup-meals', params: buildTargetsParams(parseWithoutTargets(params)) });
    });

    if (state.kind === 'loading') return <LoadingScreen />;
    if (state.kind === 'unavailable') {
        return (
            <SetupPage>
                <ErrorNotice title="Food preferences unavailable" message={state.error} action={{ label: 'Try again', onPress: retry }} />
            </SetupPage>
        );
    }

    const saveLabel = isEditing ? 'Save preferences' : 'Choose my meals';
    const footer = (
        <>
            <SaveError message={state.error ?? null} />
            <SetupContinueButton label={state.isSaving ? 'Saving...' : saveLabel} disabled={!canSave} onPress={save} />
        </>
    );
    return (
        <SetupPage footer={footer}>
            <PageHeading title="Food preferences" subtitle="Choose what to include and what to avoid." />
            <FoodPreferencesForm draft={state.draft} onChange={change} />
        </SetupPage>
    );
}
