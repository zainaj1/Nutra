import { useGroceriesToBuy } from '@/src/features/pantry';
import { HomeHeader, HomeRecipesView, useHomeRecipes, useStartPlan } from '@/src/features/recipes';
import { buildTargetsParams } from '@/src/features/setup';
import type { CalendarDay } from '@/src/lib/calendar-day';
import { useToday } from '@/src/lib/use-today';
import { useAuth, useUser } from '@clerk/expo';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, Text } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

export default function Home() {
    const { generationId } = useLocalSearchParams<{ generationId?: string }>();
    const { userId } = useAuth();
    const today = useToday();
    // Finishing a new plan, or a new day, starts a new page load even if the tab stayed mounted.
    return <HomeContent key={JSON.stringify([userId, generationId, today])} requestedPlanId={generationId} today={today} />;
}

function HomeContent({ requestedPlanId, today }: { requestedPlanId?: string; today: CalendarDay }) {
    const { user } = useUser();
    const router = useRouter();
    const { state, retry } = useHomeRecipes(requestedPlanId);
    const groceriesDescription = useGroceriesToBuy(state.kind === 'ready' ? state.result.generationId : null);
    const { startPlan, startError } = useStartPlan();

    return (
        <SafeAreaProvider>
            <SafeAreaView className="flex-1 bg-studio-cream">
                <ScrollView className="flex-1" contentContainerClassName="px-5 pt-2 pb-4" showsVerticalScrollIndicator={false}>
                    <HomeHeader firstName={user?.firstName} isWelcome={state.kind === 'ready' && !state.result.planSetup} />
                    {startError && <Text accessibilityRole="alert" className="text-studio-error mb-4">{startError}</Text>}
                    <HomeRecipesView
                        state={state}
                        today={today}
                        groceriesDescription={groceriesDescription}
                        onOpenRecipe={(planId, recipeId, meal) => router.push({
                            pathname: '/(app)/recipes/[planId]/[recipeId]', params: { planId, recipeId, ...(meal && { meal }) },
                        })}
                        onOpenProgress={day => router.push({ pathname: '/(app)/progress', params: { day } })}
                        onSetUp={() => startPlan(() => router.replace('/(app)/(tabs)/(setup)/user-metrics'))}
                        onPlanWeek={withoutTargets => startPlan(() => router.push({
                            pathname: '/(app)/(tabs)/(setup)/food-preferences', params: buildTargetsParams(withoutTargets),
                        }))}
                        onContinuePlan={planId => router.push({ pathname: '/(app)/(tabs)/(setup)/select-meals', params: { generationId: planId } })}
                        onReviewPlan={planId => router.push({ pathname: '/(app)/(tabs)/(setup)/plan-review', params: { generationId: planId } })}
                        onRetry={retry}
                        onViewGroceries={planId => router.push({ pathname: '/(app)/(tabs)/plan', params: { generationId: planId } })}
                    />
                </ScrollView>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}
