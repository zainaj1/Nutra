import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

type PageHeaderProps = { title: string; subtitle?: string; action?: ReactNode };

/** The large title of a tab, with an optional button on the right. */
export function PageHeader({ title, subtitle, action }: PageHeaderProps) {
    return (
        <View className="flex-row items-start justify-between gap-3 mb-6">
            <View className="flex-1 gap-1">
                <Text accessibilityRole="header" className="text-large-title font-bold text-studio-main">{title}</Text>
                {Boolean(subtitle) && <Text className="text-supporting text-studio-muted">{subtitle}</Text>}
            </View>
            {action}
        </View>
    );
}
