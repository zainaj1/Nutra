import { SetupPage } from '@/components/design/setup-page';
import { SetupContinueButton } from '@/components/setup-continue-button';
import { RecipeSelection, useRecipeSelection } from '@/src/features/plan';
import { parseMealPreferences } from '@/src/features/setup';
import { firstParam } from '@/src/lib/route-params';
import { useAuth } from '@clerk/expo';
import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

export default function SelectMeals() {
    const { generationId } = useLocalSearchParams<{ generationId?: string }>();
    const { userId } = useAuth();
    return <SelectMealsContent key={JSON.stringify([userId, generationId])} />;
}

function SelectMealsContent() {
    const params = useLocalSearchParams();
    const { cookDayCount, people, meals } = parseMealPreferences(params);
    const { state, accept, skip, retry } = useRecipeSelection({
        planId: firstParam(params.generationId),
        requirements: { cook_days: cookDayCount, number_of_people: people, meals },
    });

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
            <RecipeSelection state={state} onAccept={accept} onSkip={skip} onRetry={retry} />
        </SetupPage>
    );
}
