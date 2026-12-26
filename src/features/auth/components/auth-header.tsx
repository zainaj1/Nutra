import { Ionicons } from '@expo/vector-icons';
import { Dimensions, Text, View } from 'react-native';

const TALL_SCREEN_HEIGHT = 700;

export function AuthHeader({ title }: { title: string }) {
    const iconSize = Dimensions.get('window').height > TALL_SCREEN_HEIGHT ? 40 : 30;
    return (
        <View className="items-center mb-6" style={{ flexShrink: 1 }}>
            <View className="w-20 h-20 bg-studio-primary rounded-2xl items-center justify-center mb-2 shadow-sm">
                <Ionicons name="restaurant-outline" size={iconSize} color="white" />
            </View>
            <Text className="text-3xl font-bold text-studio-main mb-2">{title}</Text>
            <Text className="text-lg text-studio-muted text-center">
                A nutrition and meal planning app{'\n'} to help you stay on track
            </Text>
        </View>
    );
}
