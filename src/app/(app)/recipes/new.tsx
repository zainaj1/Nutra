import { BackPage } from '@/components/design/back-page';
import { RecipeForm } from '@/src/features/recipes';
import { useAuth } from '@clerk/expo';
import { useRouter } from 'expo-router';

export default function NewRecipe() {
    const { userId } = useAuth();
    const router = useRouter();
    // Recipes loads its list again on each visit, so the new recipe is there. A page opened from a link has nothing behind it.
    const showLibrary = () => router.canGoBack() ? router.back() : router.replace('/(app)/(tabs)/recipes');
    return (
        <BackPage>
            <RecipeForm key={userId} onSaved={showLibrary} />
        </BackPage>
    );
}
