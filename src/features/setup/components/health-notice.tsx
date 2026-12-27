import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

export function HealthNotice() {
    return (
        <View className="flex-row gap-3 rounded-2xl border border-studio-border bg-studio-soft px-4 py-4 mb-2 shadow-sm shadow-studio-border">
            <Ionicons name="information-circle-outline" size={30} color={colors.primary} />
            <View className="flex-1 flex-col">
                <Text className="text-sm text-studio-primary">
                    Please note, you should consult with a healthcare professional or registered dietitian before making any significant changes to your diet or exercise routine.
                </Text>
            </View>
        </View>
    );
}
