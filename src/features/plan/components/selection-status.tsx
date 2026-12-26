import colors from '@/constants/studio-colors.json';
import { ActivityIndicator, Text, View } from 'react-native';

/** Takes the recipe's place while there is none to show. */
export function SelectionStatus({ title, isBusy = false }: { title: string; isBusy?: boolean }) {
    return (
        <View
            className="min-h-80 rounded-2xl bg-studio-card items-center justify-center border border-studio-border px-5 py-6"
            accessibilityLiveRegion="polite"
            accessibilityState={{ busy: isBusy }}
        >
            {isBusy && (
                <View className="w-20 h-20 rounded-full bg-studio-soft items-center justify-center mb-4">
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            )}
            <Text className="text-lg font-semibold text-studio-main text-center">{title}</Text>
            {isBusy && (
                <Text className="text-sm leading-6 text-studio-muted mt-2">
                    This may take a moment. Your recipe will appear here when it’s ready.
                </Text>
            )}
        </View>
    );
}
