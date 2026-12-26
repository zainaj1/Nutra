import CandidatePreview from '@/components/design/candidate-preview';
import { SetupFooter } from '@/components/design/setup-chrome';
import setupColors from '@/constants/studio-colors.json';
import { authenticatedFetch, SessionExpiredError } from '@/src/lib/authenticated-fetch';
import { getPlanIntent, saveIntentPlan, type PlanRequirements } from '@/src/lib/plan-creation-intent';
import { useAuth } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import SetupContinueButton from './components/setup-continue-button';


function isCompletedPlan(plan: any): boolean {
    return plan?.status ? plan.status === 'COMPLETED'
        : !!plan && plan.accepted_recipe_count >= plan.required_recipe_count;
}

// Backend errors whose own explanation is too technical to show.
const ERROR_MESSAGES = new Map([
    ['idempotency_key_conflict', 'This request key was already used with different requirements. Please start a new plan.'],
    ['candidate_generation_failed', 'We couldn’t create a recipe this time. Please try again shortly.'],
    ['batch_allocation_conflict', 'This recipe no longer fits your plan’s nutrition targets. Skip it to get another one.'],
    ['no_active_candidate', 'That recipe is no longer available. Your accepted recipes are saved.'],
]);

async function responseError(response: Response, fallback: string) {
    return (await readError(response, fallback)).message;
}

async function readError(response: Response, fallback: string): Promise<{ code?: string; message: string }> {
    let code: string | undefined;
    if (response.status === 401) return { message: 'Your session has expired. Please sign in again.' };
    // APIs may return JSON errors, validation arrays, or a non-JSON error page.
    try {
        const body = await response.json();
        if (typeof body.error === 'string') code = body.error;
        const knownMessage = ERROR_MESSAGES.get(body.error);
        if (knownMessage) return { code, message: knownMessage };
        // body.error is a code for the app, never text for the user.
        const detail = body.detail ?? body.message ?? (response.status < 500 ? body.reason : undefined);
        if (typeof detail === 'string' && detail.trim()) return { code, message: detail };
        if (Array.isArray(detail)) {
            const messages = detail
                .map((item) => typeof item?.msg === 'string' ? item.msg : null)
                .filter(Boolean);
            if (messages.length) return { code, message: messages.join('\n') };
        }
    } catch {
        // Keep the fallback when the server does not provide a usable message.
    }
    if (response.status === 429) return { code, message: 'Too many requests. Please wait a moment and try again.' };
    if (response.status >= 500) return { code, message: 'The recipe service is temporarily unavailable. Please try again shortly.' };
    return { code, message: fallback };
}

/** Return the plan's active recipe, or create one if it has none. */
async function requestCandidate(getToken: Parameters<typeof authenticatedFetch>[0], generationId: string): Promise<any> {
    const url = `https://${process.env.EXPO_PUBLIC_ADDRESS}/api/plan_generations/${encodeURIComponent(generationId)}/candidates`;
    const response = await authenticatedFetch(getToken, url, { method: 'POST' });
    if (!response.ok) throw new Error(await responseError(response, 'Could not load your recipe.'));
    const candidate = await response.json();
    if (!candidate?.recipe_id) throw new Error('The server did not return a valid recipe.');
    return candidate;
}


// Share the entire lookup/create operation across mounts, including slow saved-plan lookups.
const pendingPlanCreations = new Map<string, Promise<any>>();

async function loadPlanOnce(
    getToken: Parameters<typeof authenticatedFetch>[0],
    baseUrl: string,
    userId: string | null | undefined,
    requirements: PlanRequirements,
): Promise<any> {
    if (!userId) return Promise.reject(new SessionExpiredError());
    let intent;
    try {
        intent = await getPlanIntent(baseUrl, userId, requirements);
    } catch (error) {
        return Promise.reject(error);
    }
    const key = JSON.stringify([baseUrl, userId, intent.key]);
    const existing = pendingPlanCreations.get(key);
    if (existing) return existing;
    const pending = (async () => {
        const savedId = intent.planId;
        if (savedId) {
            const savedResponse = await authenticatedFetch(getToken, `${baseUrl}/${encodeURIComponent(savedId)}`);
            if (savedResponse.ok) {
                const savedPlan = await savedResponse.json();
                if (!savedPlan?.generation_id) throw new Error('The server did not return a valid meal plan.');
                return savedPlan;
            }
            if (savedResponse.status !== 404) {
                throw new Error(await responseError(savedResponse, 'Could not load your saved plan.'));
            }
        }
        const response = await authenticatedFetch(getToken, baseUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Idempotency-Key': intent.key },
            body: JSON.stringify(requirements),
        });
        if (!response.ok) {
            throw new Error(await responseError(response, 'Could not create your meal plan.'));
        }
        const plan = await response.json();
        if (!plan?.generation_id) throw new Error('The server did not return a valid meal plan.');
        // Persist before releasing the shared promise, so later mounts resume it.
        await saveIntentPlan(baseUrl, userId, intent, plan.generation_id);
        return plan;
    })();
    pendingPlanCreations.set(key, pending);
    const release = () => { pendingPlanCreations.delete(key); };
    void pending.then(release, release);
    return pending;
}

export default function SelectMeals() {
    const { generationId } = useLocalSearchParams<{ generationId?: string }>();
    const { userId } = useAuth();
    return <SelectMealsContent key={JSON.stringify([userId, generationId])} />;
}

function SelectMealsContent() {
    const params = useLocalSearchParams();
    const getParamValue = (value: string | string[] | undefined) => (
        Array.isArray(value) ? value[0] : value
    );
    const cookDayCount = Number(getParamValue(params.cookDayCount));
    const people = Number(getParamValue(params.people));
    const meals = getParamValue(params.meals) || '';
    const generationId = getParamValue(params.generationId);

    const { getToken, isLoaded, isSignedIn, userId } = useAuth();
    const initializationStarted = useRef(false);
    const [planResponse, setPlanResponse] = useState<any>(null);
    const [currentRecipe, setCurrentRecipe] = useState<any>(null);
    const [isUpdatingRecipe, setIsUpdatingRecipe] = useState(false);
    const [recipeError, setRecipeError] = useState<string | null>(null);
    const recipeRequestInFlight = useRef(false);
    const [needsRefresh, setNeedsRefresh] = useState(false);
    // The plan has no recipe to show; the user must ask for one.
    const [needsRecipe, setNeedsRecipe] = useState(false);
    const pendingRefresh = useRef<{ nextRecipe: any } | null>(null);
    const isPlanComplete = isCompletedPlan(planResponse);
    async function refreshPlan(url: string) {
        const planResult = await authenticatedFetch(getToken, url);
        if (!planResult.ok) {
            throw new Error(await responseError(planResult, 'Could not refresh your plan. Please try again.'));
        }
        const updatedPlan = await planResult.json();
        setPlanResponse(updatedPlan);
        const nextRecipe = isCompletedPlan(updatedPlan) ? null : pendingRefresh.current?.nextRecipe ?? null;
        setCurrentRecipe(nextRecipe);
        if (!nextRecipe && !isCompletedPlan(updatedPlan)) {
            setNeedsRecipe(true);
            setRecipeError('Your choice was saved, but the next recipe isn’t ready yet.');
        }
        pendingRefresh.current = null;
        setNeedsRefresh(false);
    }

    async function updateRecipe(action: 'accept' | 'reject') {
        if (!planResponse || !currentRecipe || isPlanComplete || recipeRequestInFlight.current) return;

        recipeRequestInFlight.current = true;
        setIsUpdatingRecipe(true);
        setRecipeError(null);
        try {
            const url = `https://${process.env.EXPO_PUBLIC_ADDRESS}/api/plan_generations/${encodeURIComponent(planResponse.generation_id)}`;
            const response = await authenticatedFetch(getToken, `${url}/candidates/${action}`, {
                method: 'POST',
            });
            if (!response.ok) {
                const { code, message } = await readError(response, `Could not ${action} this recipe. Please try again.`);
                setRecipeError(message);
                // A rejection is saved before its replacement is generated, so the
                // old recipe may already be gone when the server fails.
                if (code === 'no_active_candidate' || (action === 'reject' && response.status >= 500)) {
                    setCurrentRecipe(null);
                    setNeedsRecipe(true);
                }
                return;
            }

            // The action succeeded. Never offer the old candidate for submission again.
            pendingRefresh.current = { nextRecipe: null };
            setNeedsRefresh(true);
            setCurrentRecipe(null);
            const nextRecipe = await response.json();
            // The server returns the accepted recipe itself when the next one is unavailable.
            pendingRefresh.current.nextRecipe = nextRecipe?.status === 'ACCEPTED' ? null : nextRecipe;
            await refreshPlan(url);
        } catch (error) {
            setRecipeError(
                error instanceof SessionExpiredError
                    ? error.message
                    : pendingRefresh.current
                        ? 'Your recipe was updated, but we could not load your plan. Refresh to continue.'
                        : error instanceof TypeError
                            ? 'Could not connect to the recipe service. Check your connection and try again.'
                            : 'Could not update your recipe. Please try again.'
            );
        } finally {
            recipeRequestInFlight.current = false;
            setIsUpdatingRecipe(false);
        }
    }

    async function retryRecipe() {
        if (!planResponse || recipeRequestInFlight.current) return;
        recipeRequestInFlight.current = true;
        setIsUpdatingRecipe(true);
        setRecipeError(null);
        try {
            setCurrentRecipe(await requestCandidate(getToken, planResponse.generation_id));
            setNeedsRecipe(false);
        } catch (error) {
            setRecipeError(error instanceof TypeError
                ? 'Could not connect to the recipe service. Check your connection and try again.'
                : error instanceof Error ? error.message : 'Could not load your recipe.');
        } finally {
            recipeRequestInFlight.current = false;
            setIsUpdatingRecipe(false);
        }
    }

    async function retryRefresh() {
        if (!pendingRefresh.current || recipeRequestInFlight.current) return;
        recipeRequestInFlight.current = true;
        setIsUpdatingRecipe(true);
        setRecipeError(null);
        try {
            const url = `https://${process.env.EXPO_PUBLIC_ADDRESS}/api/plan_generations/${encodeURIComponent(planResponse.generation_id)}`;
            await refreshPlan(url);
        } catch (error) {
            setRecipeError(error instanceof SessionExpiredError
                ? error.message
                : 'Your recipe was updated, but we could not load your plan. Refresh to continue.');
        } finally {
            recipeRequestInFlight.current = false;
            setIsUpdatingRecipe(false);
        }
    }

    useEffect(() => {
        if (!isLoaded || !isSignedIn || !userId || initializationStarted.current) return;
        // Reserve synchronously before starting async work. Renders, auth updates,
        // and StrictMode effect replay must not create additional plans.
        initializationStarted.current = true;
        const baseUrl = `https://${process.env.EXPO_PUBLIC_ADDRESS}/api/plan_generations`;

        async function initializePlan() {
            try {
                // Direct links resume this exact plan without creating a new intent.
                const loadRequestedPlan = async () => {
                    const response = await authenticatedFetch(getToken, `${baseUrl}/${encodeURIComponent(generationId!)}`);
                    if (!response.ok) throw new Error(await responseError(response, 'This plan is unavailable.'));
                    const data = await response.json();
                    return { ...data, generation_id: generationId };
                };
                const plan = generationId ? await loadRequestedPlan() : await loadPlanOnce(getToken, baseUrl, userId, {
                    cook_days: cookDayCount,
                    number_of_people: people,
                    meals: ['breakfast', 'lunch', 'dinner', 'dessert'].filter(meal => meals.includes(meal)),
                });
                if (!plan?.generation_id) throw new Error('The server did not return a valid meal plan.');
                setPlanResponse(plan);
                if (plan.status === 'CANCELLED') throw new Error('This plan has been cancelled.');
                if (isCompletedPlan(plan)) return;

                // Cleared on success, so a failure below offers a retry.
                setNeedsRecipe(true);
                setCurrentRecipe(await requestCandidate(getToken, plan.generation_id));
                setNeedsRecipe(false);
            } catch (error) {
                // Keep the guard set: failures require user action, never a render retry.
                setRecipeError(error instanceof Error ? error.message : 'Could not load your recipes.');
            }
        }
        void initializePlan();
    }, [isLoaded, isSignedIn, userId, getToken, cookDayCount, people, meals, generationId]);


    return (
        <SafeAreaProvider>
            <SafeAreaView edges={['left', 'right', 'bottom']} className="flex-1 bg-studio-cream">
                <ScrollView
                    className="flex-1"
                    contentContainerClassName="px-5 pt-4 pb-6"
                    showsVerticalScrollIndicator={false}
                >

                    {/* Header Text */}
                    <View className="items-start mb-6">
                        <Text className="text-3xl font-bold text-studio-main mb-2 tracking-tight">
                            Pick your recipes
                        </Text>
                        <Text className="text-sm leading-6 text-studio-muted">
                            {planResponse ? `${planResponse.accepted_recipe_count} out of ${planResponse.required_recipe_count}` : 'Loading...'}
                        </Text>
                    </View>

                    {
                        currentRecipe && !isUpdatingRecipe ? (
                            <View className="flex-col items-center justify-center">
                                <CandidatePreview key={currentRecipe.recipe_id} recipe={currentRecipe} />
                                <Text className="text-xs text-studio-muted mt-5">Keep what you love. We’ll find another for the rest.</Text>
                                <View className="flex-row gap-8 mt-6">

                                    <TouchableOpacity
                                        accessibilityRole="button"
                                        accessibilityLabel="Accept recipe"
                                        accessibilityState={{ disabled: isUpdatingRecipe }}
                                        activeOpacity={0.75}
                                        disabled={isUpdatingRecipe}
                                        onPress={() => { void updateRecipe('accept'); }}
                                        className="bg-studio-primary w-20 h-20 rounded-full items-center justify-center shadow-sm"
                                    >
                                        <Ionicons name="checkmark" size={28} color="white" />
                                        <Text className="text-white text-xs font-semibold">Accept</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        accessibilityRole="button"
                                        accessibilityLabel="Reject recipe"
                                        accessibilityState={{ disabled: isUpdatingRecipe }}
                                        activeOpacity={0.75}
                                        disabled={isUpdatingRecipe}
                                        onPress={() => updateRecipe('reject')}
                                        className="bg-white border border-studio-border w-20 h-20 rounded-full items-center justify-center shadow-sm"
                                    >
                                        <Ionicons name="close" size={28} color="#e8693a" />
                                        <Text className="text-studio-muted text-xs font-semibold">Skip</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ) : (
                            <View
                                className="min-h-80 rounded-2xl bg-studio-card items-center justify-center border border-studio-border px-5 py-6"
                                accessibilityLiveRegion="polite"
                                accessibilityState={{ busy: isUpdatingRecipe || (!isPlanComplete && !recipeError) }}
                            >
                                {(isUpdatingRecipe || (!isPlanComplete && !recipeError)) && (
                                    <View className="w-20 h-20 rounded-full bg-studio-soft items-center justify-center mb-4">
                                        <ActivityIndicator size="large" color={setupColors.primary} />
                                    </View>
                                )}
                                <Text className="text-lg font-semibold text-studio-main text-center">
                                    {isUpdatingRecipe ? 'Preparing your next recipe...' : isPlanComplete ? 'All recipes accepted!' : recipeError ? 'Recipe unavailable.' : 'Loading your recipes...'}
                                </Text>
                                {(isUpdatingRecipe || (!isPlanComplete && !recipeError)) && (
                                    <Text className="text-sm leading-6 text-studio-muted mt-2">
                                        This may take a moment. Your recipe will appear here when it’s ready.
                                    </Text>
                                )}
                            </View>
                        )
                    }
                    {recipeError && (
                        <View
                            accessibilityRole="alert"
                            accessibilityLiveRegion="polite"
                            className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4"
                        >
                            <View className="flex-row items-center gap-2 mb-2">
                                <Ionicons name="alert-circle-outline" size={22} color="#b91c1c" />
                                <Text className="font-semibold text-red-800">Could not complete your request</Text>
                            </View>
                            <Text className="text-red-800">{recipeError}</Text>
                            {needsRefresh ? (
                                <TouchableOpacity
                                    accessibilityRole="button"
                                    disabled={isUpdatingRecipe}
                                    onPress={retryRefresh}
                                    className="mt-3 self-start rounded-xl bg-red-100 px-4 py-3"
                                >
                                    <Text className="font-semibold text-red-800">Refresh plan</Text>
                                </TouchableOpacity>
                            ) : needsRecipe ? (
                                <TouchableOpacity
                                    accessibilityRole="button"
                                    disabled={isUpdatingRecipe}
                                    onPress={retryRecipe}
                                    className="mt-3 self-start rounded-xl bg-red-100 px-4 py-3"
                                >
                                    <Text className="font-semibold text-red-800">Try again</Text>
                                </TouchableOpacity>
                            ) : currentRecipe ? (
                                <Text className="mt-2 text-red-800">Your recipe is still here. You can try accepting or rejecting it again.</Text>
                            ) : null}
                        </View>
                    )}
                </ScrollView>

                {isPlanComplete && !isUpdatingRecipe && <SetupFooter>
                    <SetupContinueButton
                        href={{
                            pathname: "/(app)/(tabs)/home",
                            params: { generationId: planResponse?.generation_id },
                        }}
                        label="Confirm plan"
                        replace={true}
                    />
                </SetupFooter>}
            </SafeAreaView>
        </SafeAreaProvider>
    )
}
