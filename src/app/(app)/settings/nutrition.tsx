import { BackPage } from '@/components/design/back-page';
import { PageHeader } from '@/components/design/page-header';
import { SetupPage } from '@/components/design/setup-page';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingScreen } from '@/components/loading-screen';
import { SetupContinueButton } from '@/components/setup-continue-button';
import { FoodPreferencesForm, PreferencesReviewSheet, usePreferencesReview } from '@/src/features/preferences';
import { useDailyTargets } from '@/src/features/progress';
import { SavedTargetsCard, SaveError } from '@/src/features/setup';
import { useAuth } from '@clerk/expo';
import { useRouter } from 'expo-router';
import { Text, TouchableOpacity } from 'react-native';

export default function NutritionSettings() {
    const { userId } = useAuth();
    return <NutritionContent key={userId} />;
}

function NutritionContent() {
    const router = useRouter();
    const { state, change, retry, canReview, isChecking, checkError, openReview, review, save, closeReview } = usePreferencesReview(() => router.back());
    if (state.kind === 'loading') return <LoadingScreen />;

    const isEditing = state.kind === 'editing';
    const footer = isEditing && (
        <>
            <SaveError message={checkError} />
            <SetupContinueButton label={isChecking ? 'Checking your meals...' : 'Review changes'} disabled={!canReview} onPress={openReview} />
        </>
    );
    return (
        <BackPage>
            <SetupPage footer={footer}>
                <PageHeader title="Nutrition & diet" subtitle="Review your daily targets and food preferences." />
                <Targets onCalculate={() => router.push('/(app)/settings/targets')} />
                {isEditing
                    ? <FoodPreferencesForm draft={state.draft} onChange={change} />
                    : <ErrorNotice title="Food preferences unavailable" message={state.error} action={{ label: 'Try again', onPress: retry }} />}
            </SetupPage>
            {isEditing && review && (
                <PreferencesReviewSheet review={review} isSaving={state.isSaving} error={state.error} onSave={save} onCancel={closeReview} />
            )}
        </BackPage>
    );
}

function Targets({ onCalculate }: { onCalculate: () => void }) {
    const { state, retry } = useDailyTargets();
    return (
        <>
            {state.kind === 'ready' && <SavedTargetsCard targets={state.targets} />}
            {state.kind === 'error' && (
                <ErrorNotice title="Targets unavailable" message="Could not load your daily targets." action={{ label: 'Load targets again', onPress: retry }} />
            )}
            <TouchableOpacity accessibilityRole="button" onPress={onCalculate}
                className="mt-4 mb-8 min-h-[53px] items-center justify-center rounded-button bg-studio-soft px-5 py-3">
                <Text className="text-body font-semibold text-studio-primary">Calculate my targets</Text>
            </TouchableOpacity>
        </>
    );
}
