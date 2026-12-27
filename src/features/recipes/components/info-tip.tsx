import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Text, View } from 'react-native';

type InfoTipProps = { label: string; description: string; icon: ComponentProps<typeof Ionicons>['name'] };

export function InfoTip({ label, description, icon }: InfoTipProps) {
    return (
        <View className="flex-row items-center gap-4 rounded-2xl border border-studio-border bg-white p-4">
            <View className="w-11 h-11 rounded-xl bg-studio-soft items-center justify-center">
                <Ionicons name={icon} size={22} color={colors.primary} />
            </View>
            {/* flex-1 wraps long text inside the card. */}
            <View className="flex-1">
                <Text className="text-sm font-bold text-studio-main">{label}</Text>
                <Text className="text-xs text-studio-muted mt-1">{description}</Text>
            </View>
        </View>
    );
}
