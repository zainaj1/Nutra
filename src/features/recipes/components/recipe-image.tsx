import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { Recipe } from '../types';

export function RecipeImage({ recipe, large = false }: { recipe: Recipe; large?: boolean }) {
    const [failed, setFailed] = useState(false);
    return recipe.image.trim() && !failed ? (
        <Image source={{ uri: recipe.image }} accessibilityLabel={recipe.name}
            style={large ? styles.largeImage : styles.thumbnail} onError={() => setFailed(true)} />
    ) : (
        <View style={[large ? styles.largeImage : styles.thumbnail, styles.imageFallback]}>
            <Ionicons name="restaurant-outline" size={large ? 64 : 36} color="#d7ead9" />
        </View>
    );
}

const styles = StyleSheet.create({
    thumbnail: { width: 80, height: 80, borderRadius: 40 },
    largeImage: { width: '100%', height: 220, borderRadius: 20 },
    imageFallback: { backgroundColor: '#467e53', justifyContent: 'center', alignItems: 'center' },
});
