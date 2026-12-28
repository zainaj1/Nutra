import { ErrorNotice } from '@/components/error-notice';
import { Sheet } from '@/components/design/sheet';
import colors from '@/constants/studio-colors.json';
import { describeTimeAndCalories, RecipeRows } from '@/src/features/recipes';
import { ActivityIndicator, Text, View } from 'react-native';
import { groceryQuantity } from '../domain/grocery-quantity';
import { useLinkedRecipes } from '../hooks/use-linked-recipes';
import type { Stock } from '../hooks/use-stock';
import type { GroceryItem } from '../types';
import { FoodAtHome } from './food-at-home';

type GroceryItemSheetProps = {
    planId: string;
    item: GroceryItem;
    stock: Stock;
    /** Opens with the form for food at home. */
    startsAdding: boolean;
    onClose: () => void;
    onOpenRecipe: (recipeId: string) => void;
};

/** How much of one grocery to buy, and which recipes need it. */
export function GroceryItemSheet({ planId, item, stock, startsAdding, onClose, onOpenRecipe }: GroceryItemSheetProps) {
    const quantity = groceryQuantity(item);
    return (
        <Sheet visible title={item.name} onClose={onClose} closeDisabled={stock.isSaving}>
            <View className="gap-4">
                <View className="rounded-button bg-studio-soft p-4 gap-1">
                    <Text className="text-label text-studio-primary">{quantity.label} for this plan</Text>
                    {quantity.original && <Text className="text-supporting text-studio-primary">Recipe total: {quantity.original}</Text>}
                </View>
                <FoodAtHome planId={planId} item={item} stock={stock} startsAdding={startsAdding} />
                <Text accessibilityRole="header" className="text-section font-bold text-studio-main">Linked recipes</Text>
                <LinkedRecipes planId={planId} recipeIds={item.recipe_ids} onOpenRecipe={onOpenRecipe} />
            </View>
        </Sheet>
    );
}

function LinkedRecipes({ planId, recipeIds, onOpenRecipe }: { planId: string; recipeIds: string[]; onOpenRecipe: (recipeId: string) => void }) {
    const { state, retry } = useLinkedRecipes(planId, recipeIds);
    if (state.kind === 'loading') return <ActivityIndicator accessibilityLabel="Loading recipes" color={colors.primary} />;
    if (state.kind === 'error') {
        return <ErrorNotice title="Recipes unavailable" message="Could not load these recipes." action={{ label: 'Retry', onPress: retry }} />;
    }
    if (state.recipes.length === 0) return <Text className="text-supporting text-studio-muted">These recipes are no longer in your plan.</Text>;
    return <RecipeRows recipes={state.recipes} describe={describeTimeAndCalories} onOpenRecipe={onOpenRecipe} />;
}
