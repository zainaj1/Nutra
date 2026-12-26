import { HomeHeader, HomeRecipesView, RecipeDetails, useHomeRecipes, useStartPlan } from '@/src/features/recipes';
import { useAuth, useUser } from '@clerk/expo';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, Text } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

export default function Home() {
    const { generationId } = useLocalSearchParams<{ generationId?: string }>();
    const { userId } = useAuth();
    // Finishing a new plan starts a new page load even if the tab stayed mounted.
    return <HomeContent key={JSON.stringify([userId, generationId])} requestedPlanId={generationId} />;
}

function HomeContent({ requestedPlanId }: { requestedPlanId?: string }) {
    const { user } = useUser();
    const router = useRouter();
    const { state, selectedRecipe, openRecipe, closeRecipe } = useHomeRecipes(requestedPlanId);
    const { startPlan, startError } = useStartPlan(() => router.replace('/(app)/(tabs)/(setup)/user-metrics'));

    return (
        <SafeAreaProvider>
            <SafeAreaView className="flex-1 bg-studio-cream">
                <ScrollView className="flex-1" contentContainerClassName="px-5 pt-2 pb-4" showsVerticalScrollIndicator={false}>
                    <HomeHeader username={user?.username} />
                    {startError && <Text accessibilityRole="alert" className="text-red-800 mb-4">{startError}</Text>}
                    <HomeRecipesView
                        state={state}
                        onOpenRecipe={openRecipe}
                        onStartPlan={startPlan}
                        onViewGroceries={planId => router.push({ pathname: '/(app)/(tabs)/plan', params: { generationId: planId } })}
                    />
                </ScrollView>
                {selectedRecipe && <RecipeDetails recipe={selectedRecipe} onClose={closeRecipe} />}
            </SafeAreaView>
        </SafeAreaProvider>
    );
}
