import { describeDay, formatDay, type CalendarDay } from '@/src/lib/calendar-day';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

type WeekStripProps = {
    days: CalendarDay[];
    selectedDays: CalendarDay[];
    onPress: (day: CalendarDay) => void;
    isDisabled?: (day: CalendarDay) => boolean;
    /** Days to mark with a dot, and what the dot means to a screen reader. */
    marked?: { days: CalendarDay[]; meaning: string };
};

/** Seven days in a row, to choose from. It scrolls where seven full-size buttons do not fit. */
export function WeekStrip({ days, selectedDays, onPress, isDisabled, marked }: WeekStripProps) {
    return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="flex-grow">
            {days.map(day => {
                const isMarked = Boolean(marked?.days.includes(day));
                return (
                    <DayButton key={day} day={day} selected={selectedDays.includes(day)} disabled={Boolean(isDisabled?.(day))}
                        isMarked={isMarked} label={isMarked ? `${describeDay(day)}, ${marked?.meaning}` : describeDay(day)}
                        onPress={() => onPress(day)} />
                );
            })}
        </ScrollView>
    );
}

type DayButtonProps = {
    day: CalendarDay; label: string; selected: boolean; disabled: boolean; isMarked: boolean; onPress: () => void;
};

function DayButton({ day, label, selected, disabled, isMarked, onPress }: DayButtonProps) {
    const isMuted = disabled && !selected;
    return (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected, disabled }}
            disabled={disabled} onPress={onPress}
            className={`flex-1 min-w-[44px] h-16 rounded-[19px] items-center justify-center ${selected ? 'bg-studio-primary' : ''} ${isMuted ? 'opacity-40' : ''}`}>
            <Text className={`text-caption ${selected ? 'text-white' : 'text-studio-muted'}`}>{formatDay(day, { weekday: 'short' })}</Text>
            <Text className={`text-label font-bold ${selected ? 'text-white' : 'text-studio-main'}`}>{formatDay(day, { day: 'numeric' })}</Text>
            {isMarked && <View className={`absolute bottom-1.5 w-1 h-1 rounded-full ${selected ? 'bg-white' : 'bg-studio-primary'}`} />}
        </TouchableOpacity>
    );
}
