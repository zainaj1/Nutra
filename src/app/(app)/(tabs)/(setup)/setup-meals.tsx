import { PageHeading } from '@/components/design/setup-chrome';
import { SetupPage } from '@/components/design/setup-page';
import { SetupContinueButton } from '@/components/setup-continue-button';
import {
    buildMealParams, CookingDaysCard, MealOptionList, PeopleStepper, useMealPreferences, WeekSummary,
} from '@/src/features/setup';
import { Text } from 'react-native';

export default function SetupMeals() {
    const form = useMealPreferences();
    const preferences = { cookDayCount: form.cookingDays.length, people: form.people, meals: form.meals };

    const continueButton = (
        <SetupContinueButton
            href={{ pathname: '/(app)/(tabs)/(setup)/select-meals', params: buildMealParams(preferences) }}
            label="Find my recipes"
            disabled={!form.canContinue}
        />
    );
    return (
        <SetupPage footer={continueButton}>
            <PageHeading title="Make room for good food" subtitle="A plan that fits your week, your table, and the meals you love." />
            <SectionLabel text="Cooking days" />
            <CookingDaysCard selectedDays={form.cookingDays} onToggle={form.toggleCookingDay} />
            <SectionLabel text="Around your table" />
            <PeopleStepper people={form.people} onAdd={form.addPerson} onRemove={form.removePerson} />
            <SectionLabel text="Meals to plan" />
            <MealOptionList selectedMeals={form.meals} onToggle={form.toggleMeal} />
            <WeekSummary {...preferences} />
        </SetupPage>
    );
}

function SectionLabel({ text }: { text: string }) {
    return <Text className="text-xs uppercase tracking-widest font-semibold text-studio-muted mb-3">{text}</Text>;
}
