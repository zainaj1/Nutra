import { BackHeader } from '@/components/design/back-header';
import { SettingsButton } from '@/components/settings-button';
import { LogMealBar } from '@/src/features/progress';
import { findPageMeal, RecipePage, useRecipe } from '@/src/features/recipes';
import { firstParam } from '@/src/lib/route-params';
import { useToday } from '@/src/lib/use-today';
import { useAuth } from '@clerk/expo';
import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Recipe() {
    const params = useLocalSearchParams<{ planId?: string | string[]; recipeId?: string | string[]; meal?: string | string[] }>();
    const { userId } = useAuth();
    const planId = firstParam(params.planId) ?? '';
    const recipeId = firstParam(params.recipeId) ?? '';
    return (
        <RecipeContent key={JSON.stringify([userId, planId, recipeId])} planId={planId} recipeId={recipeId}
            occurrenceId={firstParam(params.meal)} />
    );
}

type RecipeContentProps = { planId: string; recipeId: string; occurrenceId?: string };

function RecipeContent({ planId, recipeId, occurrenceId }: RecipeContentProps) {
    const { state, retry, showChanged, refresh } = useRecipe(planId, recipeId);
    const today = useToday();
    const meal = state.kind === 'ready' ? findPageMeal(state.meals, occurrenceId, today) : undefined;
    return (
        <SafeAreaView className="flex-1 bg-studio-cream">
            <BackHeader title="Recipe" action={<SettingsButton />} />
            <RecipePage planId={planId} state={state} onRetry={retry} onChanged={showChanged} onOutdated={refresh} renderBar={cookingButton => meal ? (
                <LogMealBar key={meal.occurrence_id} action={cookingButton}
                    meal={{ generation_id: planId, occurrence_id: meal.occurrence_id, day: meal.day }} />
            ) : (
                // Nothing to log today, but the user can still cook ahead.
                <View className="flex-row border-t border-studio-border bg-studio-card px-5 py-3">{cookingButton}</View>
            )} />
        </SafeAreaView>
    );
}
