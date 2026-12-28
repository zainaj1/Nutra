import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { InfoTip } from './info-tip';

const PLAN_BENEFITS: ComponentProps<typeof InfoTip>[] = [
    { label: 'Daily nutrition targets', description: 'See calories and macros based on your goals, or plan without them.', icon: 'golf-outline' },
    { label: 'Recipes for you', description: 'Pick meals that fit your tastes and diet.', icon: 'restaurant-outline' },
    { label: 'One grocery list', description: 'Get combined quantities for every recipe.', icon: 'basket-outline' },
    { label: 'Portions for your table', description: 'Cook the right amount for everyone you feed.', icon: 'people-outline' },
];

/** Shown on Home to accounts that have not been through setup. */
export function FirstPlanIntro({ onStart }: { onStart: () => void }) {
    return (
        <>
            <View className="rounded-hero bg-studio-primary overflow-hidden mb-6">
                {/* Decorative, so screen readers skip it. */}
                <Image source={require('@/assets/images/meal-chicken.jpg')} accessible={false} style={styles.photo} resizeMode="cover" />
                <View className="p-5 items-start">
                    <Text className="text-xs uppercase tracking-widest font-bold text-studio-protein mb-2">Welcome to Nutra</Text>
                    <Text accessibilityRole="header" className="text-2xl font-bold text-white mb-2">Let’s plan your first week.</Text>
                    <Text className="text-base leading-6 text-white mb-5">
                        Tell us about your goals and the foods you love. We’ll put together your meals and grocery list.
                    </Text>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Create my plan" onPress={onStart}
                        className="flex-row items-center gap-2 rounded-button bg-studio-protein px-5 py-4">
                        <Text className="font-bold text-studio-primary">Create my plan</Text>
                        <Ionicons name="arrow-forward" size={18} color={colors.primary} />
                    </TouchableOpacity>
                </View>
            </View>
            <Text accessibilityRole="header" className="text-xl font-bold text-studio-main mb-3">What you’ll get</Text>
            <View className="gap-2">
                {PLAN_BENEFITS.map(benefit => <InfoTip key={benefit.label} {...benefit} />)}
            </View>
        </>
    );
}

// Sized here, not with classes: on web a bundled image's own size overrides size classes.
const styles = StyleSheet.create({ photo: { width: '100%', height: 160 } });
