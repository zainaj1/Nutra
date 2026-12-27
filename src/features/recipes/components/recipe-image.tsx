import { RecipePhoto } from '@/components/recipe-photo';
import { StyleSheet } from 'react-native';
import type { Recipe } from '../types';

/** A recipe's photo as a small square, or as the cover of its page. */
export function RecipeImage({ recipe, large = false }: { recipe: Pick<Recipe, 'name' | 'image'>; large?: boolean }) {
    return (
        <RecipePhoto image={recipe.image} recipeName={recipe.name} style={large ? styles.cover : styles.thumbnail}
            iconSize={large ? 56 : 26} captioned={large} />
    );
}

const styles = StyleSheet.create({
    thumbnail: { width: 62, height: 62, borderRadius: 14 },
    cover: { width: '100%', height: 233, borderRadius: 24 },
});
