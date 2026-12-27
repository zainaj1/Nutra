import { BackHeader } from '@/components/design/back-header';
import { ConfirmDialog } from '@/components/design/confirm-dialog';
import { SettingsButton } from '@/components/settings-button';
import { PersonalRecipePage, useDeleteRecipe, usePersonalRecipes } from '@/src/features/recipes';
import { firstParam } from '@/src/lib/route-params';
import { useAuth } from '@clerk/expo';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function PersonalRecipe() {
    const { userId } = useAuth();
    const recipeId = firstParam(useLocalSearchParams<{ recipeId?: string | string[] }>().recipeId) ?? '';
    return <PersonalRecipeContent key={JSON.stringify([userId, recipeId])} recipeId={recipeId} />;
}

function PersonalRecipeContent({ recipeId }: { recipeId: string }) {
    const router = useRouter();
    const { state, retry } = usePersonalRecipes();
    const deletion = useDeleteRecipe(recipeId, () => router.canGoBack() ? router.back() : router.replace('/(app)/(tabs)/recipes'));
    return (
        <SafeAreaView className="flex-1 bg-studio-cream">
            <BackHeader title="Your recipe" action={<SettingsButton />} />
            <ScrollView contentContainerClassName="px-5 pt-3 pb-10 w-full max-w-3xl self-center">
                <PersonalRecipePage recipeId={recipeId} state={state} onRetry={retry} onDelete={deletion.ask} />
            </ScrollView>
            <ConfirmDialog visible={deletion.isConfirming} title="Delete this recipe?" actionName="deleting recipe"
                message="It cannot be brought back. Your plan and groceries do not change." confirmLabel="Yes, delete it" runningLabel="Deleting…"
                isRunning={deletion.isRunning} error={deletion.error} onCancel={deletion.cancel} onConfirm={deletion.confirm} />
        </SafeAreaView>
    );
}
