import colors from '@/constants/studio-colors.json';
import { addDays, DAYS_IN_WEEK, describeDay, formatDay, mondayOf, weekFrom, type CalendarDay } from '@/src/lib/calendar-day';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { logsOn } from '../domain/daily-totals';
import { useDailyTargets } from '../hooks/use-daily-targets';
import { useMealLogs } from '../hooks/use-meal-logs';
import { DayPanel } from './day-panel';
import { LoggedMeals } from './logged-meals';
import { WeekRows } from './week-rows';

type WeeklyProgressProps = { initialDay: CalendarDay; today: CalendarDay; onEditTargets: () => void };

/** The logged nutrition of one Monday-to-Sunday week, and of the chosen day in it. */
export function WeeklyProgress({ initialDay, today, onEditTargets }: WeeklyProgressProps) {
    const [day, setDay] = useState(initialDay);
    const days = weekFrom(mondayOf(day));
    const { state: logs, retry: retryLogs } = useMealLogs(days);
    const { state: targets, retry: retryTargets } = useDailyTargets();
    const isThisWeek = days.includes(today);
    const retry = () => { retryLogs(); retryTargets(); };
    return (
        <View className="gap-4">
            <View>
                <Text accessibilityRole="header" className="text-large-title font-bold text-studio-main">Your progress</Text>
                <Text className="text-supporting text-studio-muted">{`${describeDay(day)} · Logged meals`}</Text>
            </View>
            <DayPanel day={day} logs={logs} targets={targets} onRetry={retry} />
            <View className="flex-row items-center justify-between">
                <Text accessibilityRole="header" className="text-section font-bold text-studio-main">{isThisWeek ? 'This week' : describeWeek(days)}</Text>
                <View className="flex-row">
                    <WeekButton label="Previous week" icon="chevron-back" onPress={() => setDay(addDays(day, -DAYS_IN_WEEK))} />
                    {/* Nothing can be logged in a week that has not started. */}
                    <WeekButton label="Next week" icon="chevron-forward" disabled={days[DAYS_IN_WEEK - 1] >= today}
                        onPress={() => setDay(addDays(day, DAYS_IN_WEEK))} />
                </View>
            </View>
            {logs.kind === 'ready' && (
                <>
                    <WeekRows days={days} selectedDay={day} logs={logs.logs} onSelectDay={setDay}
                        calorieTarget={targets.kind === 'ready' ? targets.targets?.calories : undefined} />
                    <Text accessibilityRole="header" className="text-section font-bold text-studio-main mt-2">{describeDay(day)}</Text>
                    <LoggedMeals logs={logsOn(day, logs.logs)} />
                </>
            )}
            <TouchableOpacity accessibilityRole="button" onPress={onEditTargets} className="flex-row items-center gap-2 min-h-[44px] self-start">
                <Ionicons name="settings-outline" size={20} color={colors.link} />
                <Text className="text-label font-semibold text-studio-link">Edit targets</Text>
            </TouchableOpacity>
        </View>
    );
}

function describeWeek(days: CalendarDay[]): string {
    const options = { month: 'short', day: 'numeric' } as const;
    return `${formatDay(days[0], options)} – ${formatDay(days[DAYS_IN_WEEK - 1], options)}`;
}

type WeekButtonProps = { label: string; icon: 'chevron-back' | 'chevron-forward'; disabled?: boolean; onPress: () => void };

function WeekButton({ label, icon, disabled = false, onPress }: WeekButtonProps) {
    return (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled}
            onPress={onPress} className={`w-11 h-11 items-center justify-center ${disabled ? 'opacity-30' : ''}`}>
            <Ionicons name={icon} size={22} color={colors.link} />
        </TouchableOpacity>
    );
}
