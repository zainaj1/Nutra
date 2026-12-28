import colors from '@/constants/studio-colors.json';
import { RecipePhoto } from '@/components/recipe-photo';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { PlannedMeal } from '../domain/dated-week';
import { describeTimeAndCalories, mealLabel } from '../domain/format-recipe';

/** The meal to think about now, with a large photo. */
export function NextMealCard({ meal: { occurrence, recipe }, onPress }: { meal: PlannedMeal; onPress: () => void }) {
    const protein = Math.round(recipe.nutritionPerServing.protein);
    return (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${mealLabel(occurrence.meal)}: ${recipe.name}`}
            accessibilityHint="Opens ingredients, nutrition, and cooking instructions" onPress={onPress}
            className="rounded-group border border-studio-border bg-studio-card overflow-hidden">
            <RecipePhoto image={recipe.image} recipeName={recipe.name} style={styles.photo} iconSize={52} captioned />
            <View className="absolute top-3 left-3 rounded-full bg-studio-card px-3 py-1.5">
                <Text className="text-caption font-semibold text-studio-main">{mealLabel(occurrence.meal)}</Text>
            </View>
            <View className="flex-row items-center gap-3 p-4">
                <View className="flex-1 gap-1">
                    <Text className="text-headline font-bold text-studio-main">{recipe.name}</Text>
                    <Text className="text-supporting text-studio-muted">{`${describeTimeAndCalories(recipe)} · ${protein} g protein`}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({ photo: { width: '100%', height: 174 } });
