import { SetupFooter } from '@/components/design/setup-chrome';
import { RecipeSelection, useRecipeSelection } from '@/src/features/plan';
import { firstParam } from '@/src/lib/route-params';
import { useAuth } from '@clerk/expo';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import SetupContinueButton from '@/components/setup-continue-button';

const MEALS = ['breakfast', 'lunch', 'dinner', 'dessert'];

export default function SelectMeals() {
    const { generationId } = useLocalSearchParams<{ generationId?: string }>();
    const { userId } = useAuth();
    return <SelectMealsContent key={JSON.stringify([userId, generationId])} />;
}

function SelectMealsContent() {
    const params = useLocalSearchParams();
    const selectedMeals = firstParam(params.meals) ?? '';
    const { state, accept, skip, retry } = useRecipeSelection({
        planId: firstParam(params.generationId),
        requirements: {
            cook_days: Number(firstParam(params.cookDayCount)),
            number_of_people: Number(firstParam(params.people)),
            meals: MEALS.filter(meal => selectedMeals.includes(meal)),
        },
    });

    return (
        <SafeAreaProvider>
            <SafeAreaView edges={['left', 'right', 'bottom']} className="flex-1 bg-studio-cream">
                <ScrollView className="flex-1" contentContainerClassName="px-5 pt-4 pb-6" showsVerticalScrollIndicator={false}>
                    <View className="items-start mb-6">
                        <Text className="text-3xl font-bold text-studio-main mb-2 tracking-tight">Pick your recipes</Text>
                        <Text className="text-sm leading-6 text-studio-muted">
                            {state.plan ? `${state.plan.accepted_recipe_count} out of ${state.plan.required_recipe_count}` : 'Loading...'}
                        </Text>
                    </View>
                    <RecipeSelection state={state} onAccept={accept} onSkip={skip} onRetry={retry} />
                </ScrollView>
                {state.kind === 'complete' && (
                    <SetupFooter>
                        <SetupContinueButton
                            href={{ pathname: '/(app)/(tabs)/home', params: { generationId: state.plan.generation_id } }}
                            label="Confirm plan"
                            replace
                        />
                    </SetupFooter>
                )}
            </SafeAreaView>
        </SafeAreaProvider>
    );
}
