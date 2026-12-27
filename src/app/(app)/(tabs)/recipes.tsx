import { PageHeader } from '@/components/design/page-header';
import { SettingsButton } from '@/components/settings-button';
import { PersonalRecipes, RecipeLibrary, useHomeRecipes, usePersonalRecipes, WeeklyPlanLink } from '@/src/features/recipes';
import { useAuth } from '@clerk/expo';
import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/** The key resets the page when the account changes. */
export default function Recipes() {
    const { userId } = useAuth();
    return <RecipesContent key={userId ?? 'signed-out'} />;
}

function RecipesContent() {
    const router = useRouter();
    const { state, retry } = useHomeRecipes();
    const personal = usePersonalRecipes();
    return (
        <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-studio-cream">
            <ScrollView contentContainerClassName="px-5 pt-2 pb-6 w-full max-w-3xl self-center">
                <PageHeader title="Recipes" action={<SettingsButton />} />
                <View className="gap-6">
                    <RecipeLibrary state={state} onRetry={retry} onGoToToday={() => router.push('/(app)/(tabs)/home')}
                        onOpenRecipe={(planId, recipeId) => router.push({ pathname: '/(app)/recipes/[planId]/[recipeId]', params: { planId, recipeId } })} />
                    <PersonalRecipes state={personal.state} onRetry={personal.retry} onCreate={() => router.push('/(app)/recipes/new')}
                        onOpenRecipe={recipeId => router.push({ pathname: '/(app)/recipes/personal/[recipeId]', params: { recipeId } })} />
                    <WeeklyPlanLink state={state}
                        onReviewPlan={planId => router.push({ pathname: '/(app)/(tabs)/(setup)/plan-review', params: { generationId: planId } })}
                        onContinuePlan={planId => router.push({ pathname: '/(app)/(tabs)/(setup)/select-meals', params: { generationId: planId } })} />
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
