import { ErrorNotice } from '@/components/error-notice';
import { ScrollView } from 'react-native';
import type { RecipeState } from '../hooks/use-recipe';
import { RecipeDetails } from './recipe-details';
import { RecipesLoading } from './recipes-loading';

export function RecipePage({ state, onRetry }: { state: RecipeState; onRetry: () => void }) {
    return (
        <ScrollView contentContainerClassName="px-5 pt-3 pb-10 w-full max-w-3xl self-center">
            <RecipeContent state={state} onRetry={onRetry} />
        </ScrollView>
    );
}

function RecipeContent({ state, onRetry }: { state: RecipeState; onRetry: () => void }) {
    switch (state.kind) {
        case 'loading': return <RecipesLoading />;
        case 'error': return <ErrorNotice title="Recipe unavailable" message={state.message} action={{ label: 'Retry', onPress: onRetry }} />;
        case 'missing': return <ErrorNotice title="Recipe not found" message="This recipe is no longer in your plan." />;
        case 'ready': return <RecipeDetails recipe={state.recipe} />;
    }
}
