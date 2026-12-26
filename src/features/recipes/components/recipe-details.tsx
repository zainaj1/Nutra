import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatNumber, mealLabel } from '../domain/format-recipe';
import type { Recipe } from '../types';
import { NutritionRow } from './nutrition-row';
import { RecipeImage } from './recipe-image';

export function RecipeDetails({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
    return (
        <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
            <SafeAreaView style={styles.detailPage}>
                <View style={styles.detailHeader}>
                    <Text style={styles.eyebrow}>RECIPE DETAILS</Text>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close recipe details"
                        onPress={onClose} style={styles.closeButton}>
                        <Ionicons name="close" size={24} color={colors.textHeading} />
                    </TouchableOpacity>
                </View>
                <ScrollView contentContainerStyle={styles.detailContent}>
                    <RecipeImage recipe={recipe} large />
                    <Text style={styles.mealSlot}>{mealLabel(recipe.meal_slot)}</Text>
                    <Text accessibilityRole="header" style={styles.detailTitle}>{recipe.name}</Text>
                    <Text style={styles.detailMeta}>{recipe.cookingDetails.cookTime} · Serves {recipe.serving_size} · Difficulty {recipe.cookingDetails.difficulty}</Text>
                    <Text accessibilityRole="header" style={styles.sectionTitle}>Nutrition per serving</Text>
                    <View style={styles.panel}><NutritionRow macros={recipe.nutritionPerServing} /></View>
                    <Text accessibilityRole="header" style={styles.sectionTitle}>Ingredients</Text>
                    <View style={styles.panel}>
                        {recipe.ingridents.map((ingredient, index) => (
                            <IngredientRow key={`${ingredient.name}-${index}`} ingredient={ingredient} />
                        ))}
                        {!recipe.ingridents.length && <Text style={styles.emptyText}>No ingredients provided.</Text>}
                    </View>
                    <Text accessibilityRole="header" style={styles.sectionTitle}>Let’s cook</Text>
                    {[...recipe.instructions].sort((a, b) => a.step - b.step).map((instruction, index) => (
                        <View key={`${instruction.step}-${index}`} style={styles.instruction}>
                            <View style={styles.stepCircle}><Text style={styles.stepNumber}>{instruction.step}</Text></View>
                            <Text style={styles.instructionText}>{instruction.description}</Text>
                        </View>
                    ))}
                    {!recipe.instructions.length && <Text style={styles.muted}>No instructions provided.</Text>}
                </ScrollView>
            </SafeAreaView>
        </Modal>
    );
}

function IngredientRow({ ingredient }: { ingredient: Recipe['ingridents'][number] }) {
    const { calories, protein, carbohydrates, fat } = ingredient.nutritionPerServing;
    return (
        <View style={styles.ingredient}>
            <View style={styles.ingredientHeading}>
                <Text style={styles.ingredientName}>{ingredient.name}</Text>
                <Text style={styles.quantity}>{formatNumber(ingredient.quantity)} {ingredient.unit ?? 'count'}</Text>
            </View>
            <Text style={styles.ingredientNutrition}>
                Per serving: {calories == null ? '—' : formatNumber(calories)} kcal · {formatNumber(protein)}g protein · {formatNumber(carbohydrates)}g carbs · {formatNumber(fat)}g fat
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    muted: { color: colors.textSubtle, fontSize: 12 },
    detailPage: { flex: 1, backgroundColor: '#fcfbf9' },
    detailHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 },
    eyebrow: { fontSize: 13, fontWeight: '700', letterSpacing: 1, color: colors.textSubtle },
    closeButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#eeeee9', alignItems: 'center', justifyContent: 'center' },
    detailContent: { padding: 20, paddingBottom: 40 },
    mealSlot: { fontSize: 12, fontWeight: '700', color: colors.primary, textTransform: 'uppercase', marginTop: 20, marginBottom: 8 },
    detailTitle: { fontSize: 28, lineHeight: 35, fontWeight: '800', color: colors.textHeading },
    detailMeta: { color: colors.textSubtle, marginTop: 12, lineHeight: 22 },
    sectionTitle: { fontSize: 20, fontWeight: '700', color: colors.textHeading, marginTop: 28, marginBottom: 14 },
    panel: { backgroundColor: colors.card, borderRadius: 20, borderWidth: 1, borderColor: colors.borderSoft, overflow: 'hidden' },
    ingredient: { padding: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSoft, gap: 8 },
    ingredientHeading: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
    ingredientName: { flex: 1, fontSize: 16, color: colors.textHeading, fontWeight: '600' },
    quantity: { color: colors.primary, fontSize: 14, flexShrink: 1 },
    ingredientNutrition: { fontSize: 12, lineHeight: 18, color: colors.textSubtle },
    emptyText: { padding: 16, color: colors.textSubtle },
    instruction: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, marginBottom: 22 },
    stepCircle: { minWidth: 34, minHeight: 34, padding: 6, borderRadius: 17, backgroundColor: '#e6efdf', alignItems: 'center', justifyContent: 'center' },
    stepNumber: { color: colors.primary, fontWeight: '700' },
    instructionText: { flex: 1, fontSize: 16, lineHeight: 25, color: '#39443b', paddingTop: 3 },
});
