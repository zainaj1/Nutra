import { ListGroup } from '@/components/design/list-group';
import { ListRow } from '@/components/design/list-row';
import { formatDay } from '@/src/lib/calendar-day';
import { Text, TouchableOpacity, View } from 'react-native';
import type { PlannedMeal } from '../domain/dated-week';
import { describeMeal, mealLabel } from '../domain/format-recipe';
import { RecipeImage } from './recipe-image';

type DayMealsProps = {
    meals: PlannedMeal[];
    isLogged: (meal: PlannedMeal) => boolean;
    canSwap: (meal: PlannedMeal) => boolean;
    onOpenMeal: (meal: PlannedMeal) => void;
    onSwap: (meal: PlannedMeal) => void;
};

/** The meals of one day. After a swap, one recipe can be there twice. */
export function DayMeals({ meals, isLogged, canSwap, onOpenMeal, onSwap }: DayMealsProps) {
    if (meals.length === 0) return <Text className="text-supporting text-studio-muted">No meals planned for this day.</Text>;
    // Every meal of a day comes from the same cooking day.
    const { day, cooking_date: cookingDate } = meals[0].occurrence;
    return (
        <>
            <Text className="text-supporting text-studio-muted">
                {cookingDate === day ? 'Cooking day' : `Cooked on ${formatDay(cookingDate, { weekday: 'long' })}`}
            </Text>
            <ListGroup>
                {meals.map(meal => (
                    <MealRow key={meal.occurrence.occurrence_id} meal={meal} isLogged={isLogged(meal)} onOpen={() => onOpenMeal(meal)}
                        onSwap={canSwap(meal) ? () => onSwap(meal) : undefined} />
                ))}
            </ListGroup>
        </>
    );
}

type MealRowProps = {
    meal: PlannedMeal;
    isLogged: boolean;
    onOpen: () => void;
    /** Left out when no other meal can take its place. */
    onSwap?: () => void;
};

function MealRow({ meal: { occurrence, recipe }, isLogged, onOpen, onSwap }: MealRowProps) {
    const label = mealLabel(occurrence.meal);
    return (
        <View className="flex-row items-center">
            <View className="flex-1">
                <ListRow title={recipe.name} description={isLogged ? `${label} · Logged` : describeMeal(recipe, occurrence.meal)}
                    leading={<RecipeImage recipe={recipe} />} accessibilityLabel={`View recipe: ${recipe.name}`}
                    accessibilityHint="Opens ingredients, nutrition, and cooking instructions" showChevron={!onSwap} onPress={onOpen} />
            </View>
            {onSwap && (
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Swap ${occurrence.meal}: ${recipe.name}`} onPress={onSwap}
                    className="min-h-[44px] pl-2 pr-4 justify-center">
                    <Text className="text-supporting font-semibold text-studio-link">Swap</Text>
                </TouchableOpacity>
            )}
        </View>
    );
}
