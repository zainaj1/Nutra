import colors from '@/constants/studio-colors.json';
import { ActivityIndicator, Text, View } from 'react-native';

export function GroceriesLoading() {
    return (
        <View accessibilityState={{ busy: true }} accessibilityLiveRegion="polite" className="items-center py-12 gap-4">
            <ActivityIndicator color={colors.primary} size="large" />
            <Text className="text-studio-muted">Loading your groceries...</Text>
        </View>
    );
}
