import { describeUseSoon, findUseSoon, useGroceriesToBuy, useStock, UseSoonSheet } from '@/src/features/pantry';
import { HomeHeader, HomeRecipesView, useHomeRecipes, useStartPlan } from '@/src/features/recipes';
import { useRefreshReminders } from '@/src/features/reminders';
import { buildTargetsParams } from '@/src/features/setup';
import type { CalendarDay } from '@/src/lib/calendar-day';
import { useToday } from '@/src/lib/use-today';
import { useAuth, useUser } from '@clerk/expo';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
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
    const plan = state.kind === 'ready' ? state.result : null;
    useRefreshReminders(plan);
    const stock = useStock({ isPaused: !plan?.generationId });
    const useSoon = findUseSoon(stock.items, today);
    const [isUseSoonOpen, setIsUseSoonOpen] = useState(false);
    const { startPlan, startError } = useStartPlan();

    const openRecipe = (planId: string, recipeId: string, meal?: string) => router.push({
        pathname: '/(app)/recipes/[planId]/[recipeId]', params: { planId, recipeId, ...(meal && { meal }) },
    });
    const openGroceries = (planId: string) => router.push({ pathname: '/(app)/(tabs)/plan', params: { generationId: planId } });
    /** The sheet would cover the page it leads to. */
    function leaveSheet(open: (planId: string) => void) {
        setIsUseSoonOpen(false);
        if (plan?.generationId) open(plan.generationId);
    }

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
                        useSoon={useSoon.length > 0 ? { description: describeUseSoon(useSoon, today), onPress: () => setIsUseSoonOpen(true) } : undefined}
                        onOpenRecipe={openRecipe}
                        onOpenProgress={day => router.push({ pathname: '/(app)/progress', params: { day } })}
                        onSetUp={() => startPlan(() => router.replace('/(app)/(tabs)/(setup)/user-metrics'))}
                        onPlanWeek={withoutTargets => startPlan(() => router.push({
                            pathname: '/(app)/(tabs)/(setup)/food-preferences', params: buildTargetsParams(withoutTargets),
                        }))}
                        onContinuePlan={planId => router.push({ pathname: '/(app)/(tabs)/(setup)/select-meals', params: { generationId: planId } })}
                        onReviewPlan={planId => router.push({ pathname: '/(app)/(tabs)/(setup)/plan-review', params: { generationId: planId } })}
                        onRetry={retry}
                        onViewGroceries={openGroceries}
                    />
                </ScrollView>
                {isUseSoonOpen && plan && (
                    <UseSoonSheet foods={useSoon} stock={stock} plan={plan} onClose={() => setIsUseSoonOpen(false)}
                        onOpenRecipe={recipeId => leaveSheet(planId => openRecipe(planId, recipeId))} onOpenGroceries={() => leaveSheet(openGroceries)} />
                )}
            </SafeAreaView>
        </SafeAreaProvider>
    );
}
