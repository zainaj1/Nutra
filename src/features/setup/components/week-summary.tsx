import colors from '@/constants/studio-colors.json';
import { addDays, DAYS_IN_WEEK, describeDay, type CalendarDay } from '@/src/lib/calendar-day';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { MEAL_OPTIONS } from '../domain/meal-options';

type WeekSummaryProps = { cookingDates: CalendarDay[]; people: number; meals: string[] };

/** Says which seven days the plan covers. They start on the first cooking day, not always on a Monday. */
export function WeekSummary({ cookingDates, people, meals }: WeekSummaryProps) {
    const mealNames = MEAL_OPTIONS.map(option => option.name).filter(name => meals.includes(name)).join(', ');
    const [firstDay] = cookingDates;
    return (
        <View className="flex-row gap-3 bg-studio-soft border border-studio-border rounded-2xl p-4">
            <Ionicons name="calendar-outline" size={22} color={colors.primary} />
            <Text className="flex-1 text-sm text-studio-primary leading-5">
                {firstDay && mealNames
                    ? `Every ${mealNames} for ${people}, from ${describeDay(firstDay)} to ${describeDay(addDays(firstDay, DAYS_IN_WEEK - 1))}.`
                    : 'Choose your cooking days and meals to start building your week.'}
            </Text>
        </View>
    );
}
