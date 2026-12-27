import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { Recipe } from '../types';

/** A recipe's photo, or a neutral placeholder of the same size. */
export function RecipeImage({ recipe, large = false }: { recipe: Recipe; large?: boolean }) {
    const [failed, setFailed] = useState(false);
    const size = large ? styles.cover : styles.thumbnail;
    return recipe.image.trim() && !failed ? (
        <Image source={{ uri: recipe.image }} accessibilityLabel={recipe.name} style={size} onError={() => setFailed(true)} />
    ) : (
        <View style={[size, styles.placeholder]}>
            <Ionicons name="restaurant-outline" size={large ? 56 : 26} color={colors.primary} />
        </View>
    );
}

const styles = StyleSheet.create({
    thumbnail: { width: 62, height: 62, borderRadius: 14 },
    cover: { width: '100%', height: 233, borderRadius: 24 },
    placeholder: { backgroundColor: colors.soft, justifyContent: 'center', alignItems: 'center' },
});
