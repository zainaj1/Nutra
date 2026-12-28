import { SetupPage } from '@/components/design/setup-page';
import colors from '@/constants/studio-colors.json';
import { RecipeSelection, useRecipeSelection } from '@/src/features/plan';
import { usePreferencesChange } from '@/src/features/preferences';
import { AiPermissionGate } from '@/src/features/privacy';
import { useSyncRecipesOnLeave } from '@/src/features/recipes';
import { parseMealPreferences } from '@/src/features/setup';
import { mondayOf } from '@/src/lib/calendar-day';
import { firstParam } from '@/src/lib/route-params';
import { useAuth } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

export default function SelectMeals() {
    const { generationId, replace } = useLocalSearchParams<{ generationId?: string; replace?: string }>();
    const { userId } = useAuth();
    const router = useRouter();
    return (
        <AiPermissionGate key={userId} onDecline={() => router.canGoBack() ? router.back() : router.replace('/')}>
            <SelectMealsContent key={JSON.stringify([userId, generationId, replace])} />
        </AiPermissionGate>
    );
}

function SelectMealsContent() {
    const router = useRouter();
    const params = useLocalSearchParams();
    useSyncRecipesOnLeave();
    const { cookDayCount, cookingDates, people, meals, mealsPerDay, withoutTargets } = parseMealPreferences(params);
    const { state, accept, skip, undo, keepCurrentRecipe, recover, recheck } = useRecipeSelection({
        planId: firstParam(params.generationId),
        replaceRecipeId: firstParam(params.replace),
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

    const chosenPlanId = state.kind === 'complete' ? state.plan.generation_id : undefined;
    useEffect(() => {
        // Goes back to a review that is already open, as when one recipe was changed, or takes this page's place.
        if (chosenPlanId) router.dismissTo({ pathname: '/(app)/(tabs)/(setup)/plan-review', params: { generationId: chosenPlanId } });
    }, [chosenPlanId, router]);

    const isIdle = state.kind === 'choosing' || state.kind === 'needs-recipe';
    const isReplacing = Boolean(state.plan?.replacing_recipe_id);
    return (
        <SetupPage>
            <View className="mb-6">
                <View className="flex-row items-center justify-between gap-3">
                    <Text accessibilityRole="header" className="flex-1 text-3xl font-bold text-studio-main tracking-tight">
                        {isReplacing ? 'Choose another recipe' : 'Pick your recipes'}
                    </Text>
                    {isIdle && state.plan.undoable_recipe_id && <UndoButton onPress={undo} />}
                </View>
                <Text className="text-sm leading-6 text-studio-muted mt-2">{describeProgress()}</Text>
            </View>
            <RecipeSelection state={state} onAccept={accept} onSkip={skip} onRecover={recover}
                onEditPreferences={() => router.push({ pathname: '/(app)/(tabs)/(setup)/food-preferences', params: { edit: 'true' } })} />
            {isReplacing && isIdle && (
                <TouchableOpacity accessibilityRole="button" onPress={keepCurrentRecipe} className="self-center min-h-[44px] px-4 justify-center mt-2">
                    <Text className="text-label font-semibold text-studio-link">Keep my current recipe</Text>
                </TouchableOpacity>
            )}
        </SetupPage>
    );

    function describeProgress(): string {
        if (!state.plan) return 'Loading...';
        if (isReplacing) return 'Your current recipe stays in the plan until you accept another.';
        return `${state.plan.accepted_recipe_count} of ${state.plan.required_recipe_count} selected`;
    }
}

function UndoButton({ onPress }: { onPress: () => void }) {
    return (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Undo last choice" onPress={onPress}
            className="flex-row items-center gap-1.5 min-h-[44px]">
            <Ionicons name="arrow-undo-outline" size={18} color={colors.link} />
            <Text className="text-label font-semibold text-studio-link">Undo</Text>
        </TouchableOpacity>
    );
}
