import { SegmentedControl } from '@/components/design/segmented-control';
import { WeekStrip } from '@/components/design/week-strip';
import { formatDay, type CalendarDay } from '@/src/lib/calendar-day';
import { Text, View } from 'react-native';
import type { CookingWeek } from '../hooks/use-meal-preferences';

const WEEKS: { value: CookingWeek; label: string }[] = [
    { value: 'this', label: 'This week' },
    { value: 'next', label: 'Next week' },
];

type CookingDaysCardProps = {
    cookingWeek: { week: CookingWeek; days: CalendarDay[]; today: CalendarDay; selectedDates: CalendarDay[] };
    onSelectWeek: (week: CookingWeek) => void;
    onToggle: (day: CalendarDay) => void;
};

export function CookingDaysCard({ cookingWeek, onSelectWeek, onToggle }: CookingDaysCardProps) {
    const { week, days, today, selectedDates } = cookingWeek;
    const names = selectedDates.map(day => formatDay(day, { weekday: 'short', month: 'short', day: 'numeric' }));
    return (
        <View className="mb-6 gap-3">
            <SegmentedControl options={WEEKS} selected={week} onSelect={onSelectWeek} />
            <WeekStrip days={days} selectedDays={selectedDates} onPress={onToggle} isDisabled={day => day < today} />
            <Text className="text-supporting text-studio-muted">
                {names.length ? `Cooking on ${names.join(' · ')}` : 'Choose the days you’d like to cook.'}
            </Text>
        </View>
    );
}
