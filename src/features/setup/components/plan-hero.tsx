import { Text, View } from 'react-native';

export function PlanHero({ calories }: { calories: number }) {
    return (
        <View className="rounded-hero bg-studio-primary p-6 mb-6">
            <Text className="text-studio-protein text-xs font-bold tracking-widest uppercase mb-3">Your personal plan</Text>
            <Text accessibilityRole="header" className="text-white text-3xl font-bold mb-2">Ready to go.</Text>
            <Text className="text-studio-onPrimaryMuted text-sm leading-6 mb-5">Daily targets, tailored to your body and your goals.</Text>
            <Text className="text-white text-3xl font-bold">{calories.toFixed(0)}</Text>
            <Text className="text-studio-onPrimaryMuted text-xs font-semibold mt-1">kcal per day</Text>
        </View>
    );
}
