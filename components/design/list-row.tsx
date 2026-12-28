import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

type ListRowProps = {
    title: string;
    description: string;
    icon?: ComponentProps<typeof Ionicons>['name'];
    /** Shown instead of an icon, such as a photo. */
    leading?: ReactNode;
    /** Leave out for a row that only shows information. */
    onPress?: () => void;
    /** Set when the title changes while the action runs, or does not say what a press does. */
    accessibilityLabel?: string;
    accessibilityHint?: string;
    disabled?: boolean;
    /** Replaces the icon with a spinner. */
    busy?: boolean;
    /** Set when a press opens another page. */
    showChevron?: boolean;
};

const ROW = 'flex-row items-center gap-3 px-4 py-3.5 min-h-[58px]';

/** A row of a ListGroup. */
export function ListRow({
    title, description, icon, leading, onPress, accessibilityLabel, accessibilityHint, disabled = false, busy = false, showChevron,
}: ListRowProps) {
    const content = (
        <>
            {leading}
            {icon && <RowIcon icon={icon} busy={busy} />}
            <View className="flex-1 gap-0.5">
                <Text className="text-label font-semibold text-studio-main">{title}</Text>
                <Text className="text-supporting text-studio-muted">{description}</Text>
            </View>
            {showChevron && <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />}
        </>
    );
    if (!onPress) return <View className={ROW}>{content}</View>;
    return (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityHint={accessibilityHint}
            disabled={disabled} accessibilityState={{ disabled, busy }} onPress={onPress} className={ROW}>
            {content}
        </TouchableOpacity>
    );
}

function RowIcon({ icon, busy }: { icon: ComponentProps<typeof Ionicons>['name']; busy: boolean }) {
    return (
        <View className="w-[38px] h-[38px] rounded-control bg-studio-soft items-center justify-center">
            {busy ? <ActivityIndicator color={colors.primary} /> : <Ionicons name={icon} size={21} color={colors.primary} />}
        </View>
    );
}
