import { BackHeader } from '@/components/design/back-header';
import { SettingsButton } from '@/components/settings-button';
import { RecipePage, useRecipe } from '@/src/features/recipes';
import { firstParam } from '@/src/lib/route-params';
import { useAuth } from '@clerk/expo';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Recipe() {
    const params = useLocalSearchParams<{ planId?: string | string[]; recipeId?: string | string[] }>();
    const { userId } = useAuth();
    const planId = firstParam(params.planId) ?? '';
    const recipeId = firstParam(params.recipeId) ?? '';
    return <RecipeContent key={JSON.stringify([userId, planId, recipeId])} planId={planId} recipeId={recipeId} />;
}

function RecipeContent({ planId, recipeId }: { planId: string; recipeId: string }) {
    const { state, retry } = useRecipe(planId, recipeId);
    return (
        <SafeAreaView className="flex-1 bg-studio-cream">
            <BackHeader title="Recipe" action={<SettingsButton />} />
            <RecipePage state={state} onRetry={retry} />
        </SafeAreaView>
    );
}
