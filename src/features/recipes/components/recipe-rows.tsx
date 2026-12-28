import { ListGroup } from '@/components/design/list-group';
import { ListRow } from '@/components/design/list-row';
import type { Recipe } from '../types';
import { RecipeImage } from './recipe-image';

type RecipeRowsProps = {
    recipes: Recipe[];
    /** The line under each recipe's name. */
    describe: (recipe: Recipe) => string;
    onOpenRecipe: (recipeId: string) => void;
};

export function RecipeRows({ recipes, describe, onOpenRecipe }: RecipeRowsProps) {
    return (
        <ListGroup>
            {recipes.map((recipe, index) => (
                <ListRow key={`${recipe.recipe_id}-${index}`} title={recipe.name} description={describe(recipe)}
                    leading={<RecipeImage recipe={recipe} />} accessibilityLabel={`View recipe: ${recipe.name}`}
                    accessibilityHint="Opens ingredients, nutrition, and cooking instructions"
                    showChevron onPress={() => onOpenRecipe(recipe.recipe_id)} />
            ))}
        </ListGroup>
    );
}
