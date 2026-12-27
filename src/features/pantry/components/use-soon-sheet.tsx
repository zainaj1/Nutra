import { Sheet } from '@/components/design/sheet';
import { describeTimeAndCalories, RecipeRows, type MealOccurrence, type Recipe } from '@/src/features/recipes';
import { Text, TouchableOpacity, View } from 'react-native';
import { isPastDate, recipesUsing } from '../domain/food-at-home';
import type { Stock } from '../hooks/use-stock';
import type { StockItem } from '../types';
import { StockError, StockRows } from './stock-rows';

type UseSoonSheetProps = {
    foods: StockItem[];
    stock: Stock;
    /** The recipes and days of the current plan. */
    plan: { recipes: Recipe[]; meals: MealOccurrence[] };
    onOpenRecipe: (recipeId: string) => void;
    onOpenGroceries: () => void;
    onClose: () => void;
};

/** Food at home that is best used now, with the coming recipes that use it. */
export function UseSoonSheet({ foods, stock, plan, onOpenRecipe, onOpenGroceries, onClose }: UseSoonSheetProps) {
    return (
        <Sheet visible title="Use soon" onClose={onClose}>
            <View className="gap-5">
                <StockError stock={stock} />
                {foods.length === 0 && <Text className="text-supporting text-studio-muted">Nothing to use soon.</Text>}
                {foods.map(food => {
                    const recipes = recipesUsing(food, plan.recipes, plan.meals, stock.today);
                    return (
                        <View key={food.id} className="gap-3">
                            <StockRows foods={[food]} stock={stock} />
                            {recipes.length > 0
                                ? <RecipeRows recipes={recipes} describe={describeTimeAndCalories} onOpenRecipe={onOpenRecipe} />
                                : <Text className="text-supporting text-studio-muted">{describeNoRecipes(isPastDate(food, stock.today))}</Text>}
                        </View>
                    );
                })}
                <TouchableOpacity accessibilityRole="button" onPress={onOpenGroceries}
                    className="min-h-[52px] items-center justify-center rounded-button bg-studio-primary">
                    <Text className="text-label font-semibold text-studio-card">Open grocery list</Text>
                </TouchableOpacity>
            </View>
        </Sheet>
    );
}

function describeNoRecipes(isPast: boolean): string {
    return isPast ? 'Its date has passed, so your list does not count it. Check the package before you use it.'
        : 'None of your coming recipes uses this in time.';
}
