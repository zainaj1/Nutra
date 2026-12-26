import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { cssInterop } from 'nativewind';
import type { ComponentProps } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { InfoTip } from './info-tip';

cssInterop(LinearGradient, { className: 'style' });

const PLAN_BENEFITS: ComponentProps<typeof InfoTip>[] = [
    { label: 'Personalized Macros', description: 'Calorie and nutrient targets based on your body and goals', icon: 'golf-outline', color: 'red' },
    { label: 'Custom recipes', description: 'Handpicked meals that match your taste and dietary needs', icon: 'fast-food-outline', color: 'black' },
    { label: 'Grocery list', description: 'Automated weekly shopping list synced to your plan', icon: 'list-outline', color: 'grey' },
    { label: 'Progress tracking', description: 'Daily check-ins to keep you on track toward your goal', icon: 'bar-chart-outline', color: 'grey' },
];

/** Shown on Home until the user has a plan with recipes. */
export function NoPlanIntro({ onStart }: { onStart: () => void }) {
    return (
        <>
            <LinearGradient
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                colors={[colors.primary, colors.primaryLight]}
                className="flex-col w-full rounded-2xl items-start gap-4 px-5 py-5 mb-4"
            >
                <Text className="font-bold text-white/70 text-base">Ready to start?</Text>
                <Text className="font-bold text-white text-xl">No meal plan yet? {'\n'}Let&apos;s build yours</Text>
                <Text className="text-left font-bold text-white/70 text-sm">
                    Answer a few quick questions and we&apos;ll create a personalized plan with recipes matched to your goals.
                </Text>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Create My Plan" onPress={onStart}>
                    <View className="flex-row rounded-2xl items-center shadow-sm bg-white gap-2 px-4 py-3 mb-4">
                        <Text className="text-left font-bold text-studio-primary text-sm"> Create My Plan</Text>
                        <Ionicons name="arrow-forward" size={16} color={colors.primary} />
                    </View>
                </TouchableOpacity>
            </LinearGradient>

            <Text className="text-lg text-gray-600 mb-5"> What you&apos;ll get </Text>
            <View className="flex-col gap-2">
                {PLAN_BENEFITS.map(benefit => <InfoTip key={benefit.label} {...benefit} />)}
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Get Started" onPress={onStart}>
                    <View className="flex-row rounded-2xl items-center justify-center shadow-sm bg-studio-primary gap-2 px-2 py-4">
                        <Text className="font-bold text-white"> Get Started</Text>
                    </View>
                </TouchableOpacity>
            </View>
        </>
    );
}
