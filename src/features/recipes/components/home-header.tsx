import { Text, View } from 'react-native';
import { formatGreeting } from '../domain/greeting';

export function HomeHeader({ firstName }: { firstName?: string | null }) {
    const now = new Date();
    return (
        <View className="gap-1 pb-6">
            <Text className="text-base text-studio-muted">
                {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </Text>
            <Text accessibilityRole="header" className="text-3xl font-bold text-studio-main">{formatGreeting(now, firstName)}</Text>
        </View>
    );
}
