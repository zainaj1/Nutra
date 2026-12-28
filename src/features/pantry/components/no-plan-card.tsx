import { Text, TouchableOpacity, View } from 'react-native';

export function NoPlanCard({ onGoHome }: { onGoHome: () => void }) {
    return (
        <View className="bg-white rounded-3xl border border-studio-border p-6">
            <Text className="text-lg font-semibold text-studio-main mb-3">No meal plan yet</Text>
            <Text className="text-studio-muted leading-6">Create a meal plan to see your groceries here.</Text>
            <TouchableOpacity accessibilityRole="button" className="self-start mt-5 rounded-2xl bg-studio-primary px-6 py-4" onPress={onGoHome}>
                <Text className="text-white font-semibold">Go to Today</Text>
            </TouchableOpacity>
        </View>
    );
}
