import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

export function HomeHeader({ username }: { username?: string | null }) {
    const displayName = username ? username.charAt(0).toUpperCase() + username.slice(1) : '';
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

    return (
        <View className="flex-col items-start gap-2 pb-8">
            <Text className="text-lg text-gray-400 font-bold"> {today} </Text>
            <View className="flex-row">
                <Text className="text-2xl font-bold"> Good Morning {displayName}</Text>
                <Ionicons name="hand-right" color={colors.yellow} size={24} />
            </View>
        </View>
    );
}
