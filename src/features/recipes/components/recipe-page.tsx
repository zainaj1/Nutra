import { ErrorNotice } from '@/components/error-notice';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ScrollView } from 'react-native';
import { useCookingSteps } from '../hooks/use-cooking-steps';
import type { ReadyRecipe, RecipeState } from '../hooks/use-recipe';
import { CookingButton } from './cooking-button';
import { RecipeDetails, type RecipeSection } from './recipe-details';
import { RecipesLoading } from './recipes-loading';

const PAGE_CLASS = 'px-5 pt-3 pb-10 w-full max-w-3xl self-center';

type RecipePageProps = {
    planId: string;
    state: RecipeState;
    onRetry: () => void;
    /** Makes the bar below the page, around the button that switches between ingredients and steps. */
    renderBar: (cookingButton: ReactNode) => ReactNode;
};

export function RecipePage({ planId, state, onRetry, renderBar }: RecipePageProps) {
    if (state.kind === 'ready') return <CookableRecipe planId={planId} ready={state} renderBar={renderBar} />;
    return <ScrollView contentContainerClassName={PAGE_CLASS}><RecipeNotice state={state} onRetry={onRetry} /></ScrollView>;
}

function RecipeNotice({ state, onRetry }: { state: Exclude<RecipeState, ReadyRecipe>; onRetry: () => void }) {
    switch (state.kind) {
        case 'loading': return <RecipesLoading />;
        case 'error': return <ErrorNotice title="Recipe unavailable" message={state.message} action={{ label: 'Retry', onPress: onRetry }} />;
        case 'missing': return <ErrorNotice title="Recipe not found" message="This recipe is no longer in your plan." />;
    }
}

type CookableRecipeProps = Pick<RecipePageProps, 'planId' | 'renderBar'> & { ready: ReadyRecipe };

function CookableRecipe({ planId, ready: { recipe, otherRecipes }, renderBar }: CookableRecipeProps) {
    const cooking = useCookingSteps(planId, recipe.recipe_id, recipe.instructions.length);
    const [section, setSection] = useState<RecipeSection>('ingredients');
    const scrollView = useRef<ComponentRef<typeof ScrollView>>(null);
    const sectionTop = useRef(0);
    const shouldShowSection = useRef(false);

    useEffect(() => {
        // The new section has to be on the page before the page can scroll to it.
        if (shouldShowSection.current) scrollView.current?.scrollTo({ y: sectionTop.current, animated: false });
        shouldShowSection.current = false;
    }, [section]);

    /** The button is far from the section, which can be out of sight. */
    function openSection(next: RecipeSection) {
        shouldShowSection.current = true;
        setSection(next);
    }

    const startLabel = cooking.checkedSteps.length > 0 ? 'Keep cooking' : 'Start cooking';
    return (
        <>
            <ScrollView ref={scrollView} contentContainerClassName={PAGE_CLASS}>
                <RecipeDetails recipe={recipe} otherRecipes={otherRecipes} cooking={cooking} section={section} onSelectSection={setSection}
                    onSectionLayout={top => { sectionTop.current = top; }} />
            </ScrollView>
            {renderBar(section === 'ingredients'
                ? <CookingButton label={startLabel} onPress={() => openSection('steps')} />
                : <CookingButton label="Ingredients" onPress={() => openSection('ingredients')} />)}
        </>
    );
}
