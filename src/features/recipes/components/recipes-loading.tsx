import colors from '@/constants/studio-colors.json';
import { ActivityIndicator, Text, View } from 'react-native';

export function RecipesLoading() {
    return (
        <View className="items-center py-16 gap-4" accessibilityState={{ busy: true }}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text className="text-studio-muted">Loading your recipes...</Text>
        </View>
    );
}
