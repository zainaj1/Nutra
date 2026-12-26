import colors from '@/constants/studio-colors.json';
import { ActivityIndicator, View } from 'react-native';

/** Fills the screen while something the whole page needs, such as the session, is loading. */
export function LoadingScreen() {
    return (
        <View className="flex-1 items-center justify-center bg-studio-cream">
            <ActivityIndicator size="large" color={colors.primary} />
        </View>
    );
}
