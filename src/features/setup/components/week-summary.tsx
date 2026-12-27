import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { MEAL_OPTIONS } from '../domain/meal-options';
import type { MealPreferences } from '../domain/setup-params';

export function WeekSummary({ cookDayCount, people, meals }: Pick<MealPreferences, 'cookDayCount' | 'people' | 'meals'>) {
    const mealNames = MEAL_OPTIONS.map(option => option.name).filter(name => meals.includes(name)).join(', ');
    return (
        <View className="flex-row gap-3 bg-studio-soft border border-studio-border rounded-2xl p-4">
            <Ionicons name="calendar-outline" size={22} color={colors.primary} />
            <Text className="flex-1 text-sm text-studio-primary leading-5">
                {cookDayCount && mealNames
                    ? `${cookDayCount} days of ${mealNames} for ${people}. Your week is taking shape.`
                    : 'Choose your cooking days and meals to start building your week.'}
            </Text>
        </View>
    );
}
