import { ListGroup } from '@/components/design/list-group';
import { ListRow } from '@/components/design/list-row';
import { Text, View } from 'react-native';
import { describeMeal } from '../domain/format-recipe';
import type { Recipe } from '../types';
import { RecipeRows } from './recipe-rows';

type MealPlanProps = { recipes: Recipe[]; onOpenRecipe: (recipeId: string) => void; onViewGroceries: () => void };

/** Today's view of the current plan. */
export function MealPlan({ recipes, onOpenRecipe, onViewGroceries }: MealPlanProps) {
    return (
        <View className="gap-3">
            <Text accessibilityRole="header" className="text-section font-bold text-studio-main">Meal plan</Text>
            <RecipeRows recipes={recipes} describe={describeMeal} onOpenRecipe={onOpenRecipe} />
            <Text accessibilityRole="header" className="text-section font-bold text-studio-main mt-4">Kitchen check</Text>
            <ListGroup>
                <ListRow icon="bag-outline" title="Groceries" description="Everything your recipes need"
                    accessibilityLabel="View groceries" showChevron onPress={onViewGroceries} />
            </ListGroup>
        </View>
    );
}
