import colors from '@/constants/studio-colors.json';
import { describeDay } from '@/src/lib/calendar-day';
import { useToday } from '@/src/lib/use-today';
import { Ionicons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';
import { isSameMeal } from '../api/meal-log-store';
import { useLogActions } from '../hooks/use-log-actions';
import { useMealLogs } from '../hooks/use-meal-logs';
import type { LoggableMeal } from '../types';

/** Logs one meal as eaten, or undoes it. Stays at the bottom of the meal's page. */
export function LogMealBar({ meal }: { meal: LoggableMeal }) {
    const today = useToday();
    const { state, retry } = useMealLogs([meal.day]);
    const { isSaving, error, log, undo } = useLogActions();
    const day = describeDay(meal.day);
    const isLogged = state.kind === 'ready' && state.logs.some(item => isSameMeal(item, meal));
    const message = error ?? (state.kind === 'error' ? state.message : null);
    return (
        <View className="border-t border-studio-border bg-studio-card px-5 py-3 gap-2">
            {message && <Text accessibilityRole="alert" className="text-supporting text-studio-error">{message}</Text>}
            {meal.day > today && !isLogged ? (
                <Text className="text-supporting text-studio-muted text-center py-3">{`You can log this meal on ${day}.`}</Text>
            ) : (
                <>
                    <Text accessibilityLiveRegion="polite" className="text-supporting text-studio-muted text-center">
                        {isLogged ? `Logged for ${day}` : day}
                    </Text>
                    <BarButton {...describeButton()} isBusy={isSaving || state.kind === 'loading'} />
                </>
            )}
        </View>
    );

    function describeButton(): Pick<BarButtonProps, 'label' | 'icon' | 'onPress'> {
        if (state.kind === 'error') return { label: 'Retry', icon: 'refresh', onPress: retry };
        if (isLogged) return { label: 'Undo log', icon: 'arrow-undo-outline', onPress: () => undo(meal) };
        return { label: 'Log meal', icon: 'checkmark', onPress: () => log(meal) };
    }
}

type BarButtonProps = { label: string; icon: 'refresh' | 'arrow-undo-outline' | 'checkmark'; isBusy: boolean; onPress: () => void };

function BarButton({ label, icon, isBusy, onPress }: BarButtonProps) {
    return (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: isBusy, busy: isBusy }}
            disabled={isBusy} onPress={onPress}
            className={`flex-row items-center justify-center gap-2 min-h-[52px] rounded-button bg-studio-soft ${isBusy ? 'opacity-60' : ''}`}>
            <Ionicons name={icon} size={20} color={colors.primary} />
            <Text className="text-label font-semibold text-studio-primary">{label}</Text>
        </TouchableOpacity>
    );
}
