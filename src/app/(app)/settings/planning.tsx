import { BackPage } from '@/components/design/back-page';
import { PageHeader } from '@/components/design/page-header';
import { SetupPage } from '@/components/design/setup-page';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingScreen } from '@/components/loading-screen';
import { SetupContinueButton } from '@/components/setup-continue-button';
import { MealOptionList, MealsPerDayStepper, PeopleStepper, SaveError, usePlanningDefaults } from '@/src/features/setup';
import { useAuth } from '@clerk/expo';
import { useRouter } from 'expo-router';
import { Text } from 'react-native';

export default function PlanningSettings() {
    const { userId } = useAuth();
    return <PlanningContent key={userId} />;
}

function PlanningContent() {
    const router = useRouter();
    const form = usePlanningDefaults(() => router.back());
    const { state, answers } = form;
    if (state.kind === 'loading') return <LoadingScreen />;
    if (state.kind === 'unavailable') {
        return (
            <BackPage>
                <SetupPage>
                    <ErrorNotice title="Planning defaults unavailable" message={state.error} action={{ label: 'Try again', onPress: form.retry }} />
                </SetupPage>
            </BackPage>
        );
    }

    const footer = (
        <>
            <SaveError message={form.saveError} />
            <SetupContinueButton label={form.isSaving ? 'Saving...' : 'Save defaults'} icon="checkmark" disabled={form.isSaving} onPress={form.save} />
        </>
    );
    return (
        <BackPage>
            <SetupPage footer={footer}>
                <PageHeader title="Planning defaults" subtitle="New plans start with these answers. Plans you already have stay as they are." />
                <PeopleStepper people={answers.people} onAdd={form.addPerson} onRemove={form.removePerson} />
                <MealsPerDayStepper mealsPerDay={answers.mealsPerDay} plannedMealCount={answers.meals.length}
                    onAdd={form.addMealPerDay} onRemove={form.removeMealPerDay} />
                <Text className="mb-3 text-base font-semibold text-studio-main">Meals to plan</Text>
                <MealOptionList selectedMeals={answers.meals} onToggle={form.toggleMeal} />
            </SetupPage>
        </BackPage>
    );
}
