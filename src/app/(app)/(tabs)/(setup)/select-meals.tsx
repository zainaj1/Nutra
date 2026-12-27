import { SetupPage } from '@/components/design/setup-page';
import { SetupContinueButton } from '@/components/setup-continue-button';
import { RecipeSelection, useRecipeSelection } from '@/src/features/plan';
import { usePreferencesChange } from '@/src/features/preferences';
import { useSyncRecipesOnLeave } from '@/src/features/recipes';
import { parseMealPreferences } from '@/src/features/setup';
import { mondayOf } from '@/src/lib/calendar-day';
import { firstParam } from '@/src/lib/route-params';
import { useAuth } from '@clerk/expo';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';

export default function SelectMeals() {
    const { generationId } = useLocalSearchParams<{ generationId?: string }>();
    const { userId } = useAuth();
    return <SelectMealsContent key={JSON.stringify([userId, generationId])} />;
}

function SelectMealsContent() {
    const router = useRouter();
    const params = useLocalSearchParams();
    useSyncRecipesOnLeave();
    const { cookDayCount, cookingDates, people, meals, mealsPerDay, withoutTargets } = parseMealPreferences(params);
    const { state, accept, skip, recover, recheck } = useRecipeSelection({
        planId: firstParam(params.generationId),
        requirements: {
            cook_days: cookDayCount,
            number_of_people: people,
            meals,
            meals_per_day: mealsPerDay,
            without_targets: withoutTargets || undefined,
            // Left out for links made before the app asked for dates.
            ...(cookingDates && { week_start: mondayOf(cookingDates[0]), cooking_dates: cookingDates }),
        },
    });

    usePreferencesChange(recheck);

    const confirmButton = state.kind === 'complete' && (
        <SetupContinueButton
            href={{ pathname: '/(app)/(tabs)/home', params: { generationId: state.plan.generation_id } }}
            label="Confirm plan"
            replace
        />
    );
    return (
        <SetupPage footer={confirmButton}>
            <View className="items-start mb-6">
                <Text className="text-3xl font-bold text-studio-main mb-2 tracking-tight">Pick your recipes</Text>
                <Text className="text-sm leading-6 text-studio-muted">
                    {state.plan ? `${state.plan.accepted_recipe_count} out of ${state.plan.required_recipe_count}` : 'Loading...'}
                </Text>
            </View>
            <RecipeSelection state={state} onAccept={accept} onSkip={skip} onRecover={recover}
                onEditPreferences={() => router.push({ pathname: '/(app)/(tabs)/(setup)/food-preferences', params: { edit: 'true' } })} />
        </SetupPage>
    );
}
