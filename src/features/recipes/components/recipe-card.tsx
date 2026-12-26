import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { mealLabel } from '../domain/format-recipe';
import type { Recipe } from '../types';
import { NutritionRow } from './nutrition-row';
import { RecipeImage } from './recipe-image';

export function RecipeCard({ recipe, onPress }: { recipe: Recipe; onPress: () => void }) {
    return (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={`View recipe: ${recipe.name}`}
            accessibilityHint="Opens ingredients, nutrition, and cooking instructions" activeOpacity={0.85}
            onPress={onPress} style={styles.card}>
            <LinearGradient colors={[colors.primary, colors.primaryLight]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cardHeader}>
                <View style={styles.cardCopy}>
                    <Text style={styles.badge}>{mealLabel(recipe.meal_slot)}</Text>
                    <Text style={styles.cardTitle}>{recipe.name}</Text>
                    <Text style={styles.cardMeta}>{recipe.cookingDetails.cookTime} · {recipe.ingridents.length} ingredients</Text>
                </View>
                <RecipeImage recipe={recipe} />
            </LinearGradient>
            <NutritionRow macros={recipe.nutritionPerServing} />
            <View style={styles.cardFooter}>
                <Text style={styles.muted}>Per serving · Serves {recipe.serving_size}</Text>
                <Ionicons name="arrow-forward" size={18} color={colors.primary} />
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: { backgroundColor: colors.card, borderRadius: 24, marginBottom: 20, overflow: 'hidden', borderWidth: 1, borderColor: colors.borderSoft },
    cardHeader: { padding: 20, flexDirection: 'row', alignItems: 'center', gap: 12 },
    cardCopy: { flex: 1 },
    badge: { color: 'white', backgroundColor: '#ffffff26', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', overflow: 'hidden', marginBottom: 12 },
    cardTitle: { color: 'white', fontSize: 22, fontWeight: '800', lineHeight: 28 },
    cardMeta: { color: '#e0eee2', fontSize: 13, lineHeight: 20, marginTop: 8 },
    muted: { color: colors.textSubtle, fontSize: 12 },
    cardFooter: { borderTopWidth: 1, borderTopColor: '#f0f1ed', paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
