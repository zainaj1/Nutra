import { BackHeader } from '@/components/design/back-header';
import { ConfirmDialog } from '@/components/design/confirm-dialog';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingScreen } from '@/components/loading-screen';
import { SetupContinueButton } from '@/components/setup-continue-button';
import { isPlanComplete, needsRecipe } from '@/src/features/plan';
import { useSyncRecipesOnLeave } from '@/src/features/recipes';
import { PlanReview, usePlanReview } from '@/src/features/review';
import { clearPrepDraft } from '@/src/features/setup';
import { firstParam } from '@/src/lib/route-params';
import { useToday } from '@/src/lib/use-today';
import { useAuth } from '@clerk/expo';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function PlanReviewPage() {
    const { userId } = useAuth();
    const planId = firstParam(useLocalSearchParams<{ generationId?: string | string[] }>().generationId) ?? '';
    return (
        <SafeAreaView className="flex-1 bg-studio-cream">
            <BackHeader title="Meal plan" />
            <ReviewContent key={JSON.stringify([userId, planId])} planId={planId} />
        </SafeAreaView>
    );
}

function ReviewContent({ planId }: { planId: string }) {
    const router = useRouter();
    const { userId } = useAuth();
    const today = useToday();
    const { state, retry, lock, unlock, undo } = usePlanReview(planId);
    const [isConfirmingUnlock, setIsConfirmingUnlock] = useState(false);
    // Today and Groceries show this plan only while it is locked.
    useSyncRecipesOnLeave();

    if (state.kind === 'loading') return <LoadingScreen />;
    if (state.kind === 'error') {
        return (
            <View className="px-5 pt-3">
                <ErrorNotice title="Plan unavailable" message={state.message} action={{ label: 'Try again', onPress: retry }} />
            </View>
        );
    }

    const chooseRecipes = (replace?: string) => router.push({
        pathname: '/(app)/(tabs)/(setup)/select-meals', params: { generationId: planId, ...(replace && { replace }) },
    });
    const isLocked = isPlanComplete(state.plan);
    const isChoosing = needsRecipe(state.plan) && !state.plan.replacing_recipe_id;

    function renderButton() {
        if (isLocked) {
            return <SetupContinueButton label="View grocery list" href={{ pathname: '/(app)/(tabs)/plan', params: { generationId: planId } }} />;
        }
        if (isChoosing) return <SetupContinueButton label="Continue choosing" onPress={() => chooseRecipes()} />;
        const isLocking = state.kind === 'ready' && state.running === 'lock';
        const isBusy = state.kind === 'ready' && state.running !== undefined;
        return (
            <SetupContinueButton label={isLocking ? 'Locking...' : 'Lock plan'} icon="lock-closed-outline" disabled={isBusy}
                onPress={() => lock(() => { if (userId) void clearPrepDraft(userId); })} />
        );
    }

    return (
        <>
            <ScrollView contentContainerClassName="px-5 pt-3 pb-8 w-full max-w-3xl self-center">
                <PlanReview review={state} today={today}
                    onOpenRecipe={recipeId => router.push({ pathname: '/(app)/recipes/[planId]/[recipeId]', params: { planId, recipeId } })}
                    onChangeRecipe={chooseRecipes}
                    onUndo={() => undo(() => chooseRecipes())}
                    onUnlock={() => setIsConfirmingUnlock(true)} />
            </ScrollView>
            <View className="border-t border-studio-border bg-studio-card px-5 py-3 gap-2">
                {state.error && !isConfirmingUnlock && <Text accessibilityRole="alert" className="text-supporting text-studio-error">{state.error}</Text>}
                {renderButton()}
            </View>
            <ConfirmDialog visible={isConfirmingUnlock && isLocked} title="Unlock this plan?" actionName="unlock"
                message="Its grocery list is hidden, and Today won’t show this plan, until you lock it again. Your recipes, logged meals and bought items stay."
                confirmLabel="Unlock plan" runningLabel="Unlocking…" isRunning={state.running === 'unlock'} error={state.error ?? null}
                onCancel={() => setIsConfirmingUnlock(false)} onConfirm={unlock} />
        </>
    );
}
