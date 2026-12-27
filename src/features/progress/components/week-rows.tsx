import { describeDay, formatDay, type CalendarDay } from '@/src/lib/calendar-day';
import { Text, TouchableOpacity, View } from 'react-native';
import { formatAmount, shareOf, totalFor } from '../domain/daily-totals';
import type { MealLog } from '../types';

type WeekRowsProps = {
    days: CalendarDay[];
    selectedDay: CalendarDay;
    logs: readonly MealLog[];
    /** Missing when the user plans without targets, so there is nothing to fill a bar towards. */
    calorieTarget?: number;
    onSelectDay: (day: CalendarDay) => void;
};

/** Each day's calories. */
export function WeekRows({ days, selectedDay, logs, calorieTarget, onSelectDay }: WeekRowsProps) {
    return (
        <View>
            {days.map(day => {
                const total = totalFor(day, logs);
                const amount = total ? `${formatAmount(total.calories)} kcal` : 'No logs';
                const isSelected = day === selectedDay;
                return (
                    <TouchableOpacity key={day} accessibilityRole="button" accessibilityLabel={`${describeDay(day)}: ${amount}`}
                        accessibilityState={{ selected: isSelected }} onPress={() => onSelectDay(day)}
                        className={`flex-row items-center gap-3 min-h-[44px] px-2 rounded-control ${isSelected ? 'bg-studio-soft' : ''}`}>
                        <Text className="w-11 text-label font-semibold text-studio-main">{formatDay(day, { weekday: 'short' })}</Text>
                        <View className="flex-1 h-1.5 rounded-full bg-studio-border overflow-hidden">
                            <View className="h-full rounded-full bg-studio-link" style={{ width: `${shareOf(calorieTarget, total?.calories) * 100}%` }} />
                        </View>
                        <Text className="w-[84px] text-right text-supporting text-studio-muted">{amount}</Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}
