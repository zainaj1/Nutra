import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { formatAmount, shareOf, type Nutrition } from '../domain/daily-totals';
import { ProgressRing } from './progress-ring';

type NutritionPanelProps = {
    /** Null when nothing is logged. */
    total: Nutrition | null;
    /** Null when the user plans without targets. */
    targets: Nutrition | null;
    /** Opens the week. Leave out where the week is already on the page. */
    onPress?: () => void;
};

/** A day's logged nutrition against the daily targets. */
export function NutritionPanel({ total, targets, onPress }: NutritionPanelProps) {
    const target = targets ? formatAmount(targets.calories) : '—';
    const macros = [
        { label: 'Protein', eaten: total?.protein, target: targets?.protein, color: colors.protein },
        { label: 'Carbs', eaten: total?.carbohydrates, target: targets?.carbohydrates, color: colors.carbs },
        { label: 'Fat', eaten: total?.fat, target: targets?.fat, color: colors.fat },
    ];
    return (
        <PanelFrame label={describePanel(total, targets)} onPress={onPress}>
            <View className="flex-row items-center gap-4">
                <ProgressRing share={shareOf(targets?.calories, total?.calories)}>
                    <Ionicons name="flame-outline" size={24} color={colors.protein} />
                </ProgressRing>
                <View className="flex-1">
                    <Text className="text-supporting text-studio-onPrimaryMuted">Calories eaten</Text>
                    <Text className="text-recipe-title font-bold text-white">
                        {total ? formatAmount(total.calories) : 'No logs'}
                        <Text className="text-supporting font-normal text-studio-onPrimaryMuted">{` / ${target} kcal`}</Text>
                    </Text>
                </View>
                {onPress && <Ionicons name="chevron-forward" size={20} color={colors.card} />}
            </View>
            <View className="flex-row gap-4 mt-4">
                {macros.map(macro => <MacroBar key={macro.label} {...macro} />)}
            </View>
        </PanelFrame>
    );
}

function PanelFrame({ label, onPress, children }: { label: string; onPress?: () => void; children: ReactNode }) {
    const frame = 'rounded-hero bg-studio-primary px-[18px] py-4';
    if (!onPress) return <View accessible accessibilityLabel={label} className={frame}>{children}</View>;
    return (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} accessibilityHint="Opens your week"
            onPress={onPress} className={frame}>
            {children}
        </TouchableOpacity>
    );
}

type MacroBarProps = { label: string; eaten?: number; target?: number; color: string };

function MacroBar({ label, eaten, target, color }: MacroBarProps) {
    return (
        <View className="flex-1 gap-1">
            <Text className="text-caption text-studio-onPrimaryMuted">{label}</Text>
            <Text className="text-label font-bold text-white">
                {eaten === undefined ? '—' : formatAmount(eaten)}
                <Text className="text-caption font-normal text-studio-onPrimaryMuted">{` / ${target === undefined ? '—' : formatAmount(target)} g`}</Text>
            </Text>
            <View className="h-1.5 rounded-full bg-studio-onPrimaryTrack overflow-hidden mt-1">
                <View className="h-full rounded-full" style={{ width: `${shareOf(target, eaten) * 100}%`, backgroundColor: color }} />
            </View>
        </View>
    );
}

/** The whole panel is one element to a screen reader, so its label says everything on it. */
function describePanel(total: Nutrition | null, targets: Nutrition | null): string {
    const goal = targets ? `of ${formatAmount(targets.calories)} calories` : 'calories, no target set';
    if (!total) return targets ? `No meals logged. Target ${formatAmount(targets.calories)} calories` : 'No meals logged. No target set';
    const macros = `${formatAmount(total.protein)} grams of protein, ${formatAmount(total.carbohydrates)} of carbs, ${formatAmount(total.fat)} of fat`;
    return `${formatAmount(total.calories)} ${goal}. ${macros}`;
}
