import { ListGroup } from '@/components/design/list-group';
import { ListRow } from '@/components/design/list-row';
import { Sheet } from '@/components/design/sheet';
import { useState } from 'react';
import { Text, View } from 'react-native';
import type { IngredientSubstitutes, PlanChange, PlanChangePreview, SubstituteOption } from '../api/plan-changes-api';
import { describeCalories, describePurchases, describeSwapAmounts } from '../domain/describe-plan-change';
import { usePlanChange, type PlanChangeCallbacks } from '../hooks/use-plan-change';
import { ChangeNotes, GroceryChanges, PlanChangeSheet } from './plan-change-sheet';

type SwapSheetProps = PlanChangeCallbacks & { planId: string; substitutes: IngredientSubstitutes; onClose: () => void };

/** Replaces an ingredient in every recipe that uses it: first the choice, then what it changes. */
export function SwapSheet({ planId, substitutes, onClose, ...callbacks }: SwapSheetProps) {
    // The options on screen load again after a change, so keep the ones the user is choosing from.
    const [{ ingredient, options }] = useState(substitutes);
    const [change, setChange] = useState<PlanChange | null>(null);
    const [chosen, setChosen] = useState('');
    const progress = usePlanChange({ planId, change, ...callbacks });

    function choose(option: SubstituteOption) {
        setChosen(option.name_after);
        setChange({ kind: 'substitute', ingredient, substitute: option.name_after });
    }

    if (!change) return <SubstituteChoice ingredient={ingredient} options={options} onChoose={choose} onClose={onClose} />;
    return (
        <PlanChangeSheet title={`${ingredient} → ${chosen}`} progress={progress} onClose={onClose}
            confirmLabel={describeConfirmation(progress.state.kind === 'ready' ? progress.state.preview.recipes.length : 1)}
            renderPreview={preview => (
                <View className="gap-5">
                    <ChangedRecipes recipes={preview.recipes} />
                    <View>
                        <GroceryChanges groceries={preview.groceries} />
                        <ChangeNotes notes={describeSwap(preview, ingredient)} />
                    </View>
                </View>
            )} />
    );
}

type SubstituteChoiceProps = Pick<IngredientSubstitutes, 'ingredient' | 'options'> & {
    onChoose: (option: SubstituteOption) => void;
    onClose: () => void;
};

function SubstituteChoice({ ingredient, options, onChoose, onClose }: SubstituteChoiceProps) {
    return (
        <Sheet visible title={`Swap ${ingredient}`} onClose={onClose}>
            <Text className="mb-4 text-supporting text-studio-muted">
                Choose a substitute to see what would change. Foods you avoid are left out, but always check labels.
            </Text>
            <ListGroup>
                {options.map(option => (
                    <ListRow key={option.name_after} title={option.name_after} icon={option.is_original ? 'arrow-undo-outline' : 'swap-horizontal'}
                        description={`${option.is_original ? 'The original' : 'Whole plan'}: ${describeSwapAmounts(option)}`}
                        accessibilityLabel={`Swap for ${option.name_after}`} showChevron onPress={() => onChoose(option)} />
                ))}
            </ListGroup>
        </Sheet>
    );
}

function ChangedRecipes({ recipes }: Pick<PlanChangePreview, 'recipes'>) {
    return (
        <ListGroup>
            {recipes.map(recipe => (
                <ListRow key={recipe.recipe_id} title={recipe.name}
                    description={`${recipe.swaps.map(describeSwapAmounts).join(', ')}\n${describeCalories(recipe.calories_before, recipe.calories_after)}`} />
            ))}
        </ListGroup>
    );
}

function describeConfirmation(recipeCount: number): string {
    if (recipeCount === 1) return 'Update recipe';
    return recipeCount === 2 ? 'Update both recipes' : `Update ${recipeCount} recipes`;
}

function describeSwap(preview: PlanChangePreview, ingredient: string): string[] {
    return [
        ...(preview.recipes.length > 1 ? ['These recipes change together. Your plan stays locked.'] : []),
        ...describePurchases(preview),
        `The cooking steps will still mention ${ingredient}. Times may differ, so check that the food is cooked through.`,
    ];
}
