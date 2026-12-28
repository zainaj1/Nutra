import { PageHeader } from '@/components/design/page-header';
import { SettingsButton } from '@/components/settings-button';
import colors from '@/constants/studio-colors.json';
import { GroceriesLoading, GroceriesUnavailable, NoPlanCard, PlanGroceries, useGroceries } from '@/src/features/pantry';
import { firstParam } from '@/src/lib/route-params';
import { useAuth, useClerk } from '@clerk/expo';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Plan() {
    const { generationId } = useLocalSearchParams<{ generationId?: string | string[] }>();
    const planId = firstParam(generationId);
    const { userId, isLoaded, isSignedIn } = useAuth();
    if (!isLoaded || !isSignedIn || !userId) return <ActivityIndicator accessibilityLabel="Loading session" color={colors.primary} />;
    // A user/plan change discards all previous results and pending UI updates.
    return <GroceriesPage key={JSON.stringify([userId, planId])} planId={planId} />;
}

function GroceriesPage({ planId }: { planId?: string }) {
    const { signOut } = useClerk();
    const router = useRouter();
    const groceries = useGroceries(planId);
    const { state, activePlanId, retry } = groceries;

    async function signInAgain() {
        await signOut();
        router.replace('/');
    }

    function renderGroceries() {
        switch (state.kind) {
            case 'loading': return <GroceriesLoading />;
            case 'no-plan': return <NoPlanCard onGoHome={() => router.push('/(app)/(tabs)/home')} />;
            case 'ready': return (
                <PlanGroceries key={state.planId} list={state} groceries={groceries} onOpenRecipe={(recipePlanId, recipeId) => router.push({
                    pathname: '/(app)/recipes/[planId]/[recipeId]', params: { planId: recipePlanId, recipeId },
                })} />
            );
            default: return <GroceriesUnavailable state={state} onRetry={retry} onSignInAgain={signInAgain} />;
        }
    }

    return (
        <SafeAreaView className="flex-1 bg-studio-cream">
            <ScrollView contentContainerClassName="px-5 pt-2 pb-6 w-full max-w-3xl self-center">
                {Boolean(activePlanId) && (
                    <TouchableOpacity
                        accessibilityRole="button"
                        className="self-start py-3 mb-4"
                        onPress={() => router.push({ pathname: '/(app)/(tabs)/(setup)/select-meals', params: { generationId: activePlanId } })}
                    >
                        <Text className="font-semibold text-studio-primary">Back to plan</Text>
                    </TouchableOpacity>
                )}
                <PageHeader title="Groceries" subtitle="Everything you need for your selected recipes." action={<SettingsButton />} />
                {renderGroceries()}
            </ScrollView>
        </SafeAreaView>
    );
}
