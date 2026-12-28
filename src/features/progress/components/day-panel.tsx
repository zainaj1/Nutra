import { ErrorNotice } from '@/components/error-notice';
import colors from '@/constants/studio-colors.json';
import type { CalendarDay } from '@/src/lib/calendar-day';
import { ActivityIndicator, View } from 'react-native';
import { totalFor } from '../domain/daily-totals';
import type { DailyTargetsState } from '../hooks/use-daily-targets';
import type { MealLogsState } from '../hooks/use-meal-logs';
import { NutritionPanel } from './nutrition-panel';

type DayPanelProps = {
    day: CalendarDay;
    logs: MealLogsState;
    targets: DailyTargetsState;
    onRetry: () => void;
    onPress?: () => void;
};

/** The nutrition of one day once both its logs and the targets are known. Until then nothing is claimed about it. */
export function DayPanel({ day, logs, targets, onRetry, onPress }: DayPanelProps) {
    if (logs.kind === 'error' || targets.kind === 'error') {
        const message = logs.kind === 'error' ? logs.message : 'Could not load your targets. Please try again.';
        return <ErrorNotice title="Progress unavailable" message={message} action={{ label: 'Retry', onPress: onRetry }} />;
    }
    if (logs.kind === 'loading' || targets.kind === 'loading') {
        return (
            <View accessibilityLabel="Loading progress" className="rounded-hero bg-studio-primary h-[168px] items-center justify-center">
                <ActivityIndicator color={colors.card} />
            </View>
        );
    }
    return <NutritionPanel total={totalFor(day, logs.logs)} targets={targets.targets} onPress={onPress} />;
}
