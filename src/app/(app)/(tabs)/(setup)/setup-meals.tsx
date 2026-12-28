import { PageHeading } from '@/components/design/setup-chrome';
import { SetupPage } from '@/components/design/setup-page';
import { SetupContinueButton } from '@/components/setup-continue-button';
import {
    buildMealParams, CookingDaysCard, MealOptionList, MealsPerDayStepper, parseWithoutTargets, PeopleStepper,
    useMealPreferences, WeekSummary,
} from '@/src/features/setup';
import { useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

export default function SetupMeals() {
    const withoutTargets = parseWithoutTargets(useLocalSearchParams());
    const form = useMealPreferences();
    const preferences = {
        cookDayCount: form.cookingDates.length, cookingDates: form.cookingDates, people: form.people, meals: form.meals,
        mealsPerDay: form.mealsPerDay, withoutTargets,
    };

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
            <SectionLabel text="When will you cook?" />
            <CookingDaysCard cookingWeek={form.cookingWeek} onSelectWeek={form.selectWeek} onToggle={form.toggleCookingDate} />
            <SectionLabel text="Around your table" />
            <PeopleStepper people={form.people} onAdd={form.addPerson} onRemove={form.removePerson} />
            <SectionLabel text="Meals to plan" />
            <MealOptionList selectedMeals={form.meals} onToggle={form.toggleMeal} />
            <SectionLabel text="Your usual day" />
            <MealsPerDayStepper mealsPerDay={form.mealsPerDay} plannedMealCount={form.meals.length}
                onAdd={form.addMealPerDay} onRemove={form.removeMealPerDay} />
            <WeekSummary cookingDates={form.cookingDates} people={form.people} meals={form.meals} />
        </SetupPage>
    );
}

function SectionLabel({ text }: { text: string }) {
    return <Text className="text-xs uppercase tracking-widest font-semibold text-studio-muted mb-3">{text}</Text>;
}
