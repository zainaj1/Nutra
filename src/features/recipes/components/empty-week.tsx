import { Ionicons } from '@expo/vector-icons';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type EmptyWeekProps = { onPlanWeek: () => void; onSetUp: () => void };

/** Shown to users who finished setup and have no plan for this week. */
export function EmptyWeek({ onPlanWeek, onSetUp }: EmptyWeekProps) {
    return (
        <View>
            {/* Decorative, so screen readers skip it. */}
            <Image source={require('@/assets/images/meal-oats.jpg')} accessible={false} className="rounded-3xl mb-5" style={styles.photo} resizeMode="cover" />
            <Text accessibilityRole="header" className="text-2xl font-bold text-studio-main mb-2">Plan your week</Text>
            <Text className="text-base leading-6 text-studio-muted mb-5">Start with your cooking days and the meals you want to prep.</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="New prep" onPress={onPlanWeek}
                className="flex-row items-center justify-center gap-2 rounded-2xl bg-studio-primary px-6 py-4">
                <Ionicons name="add" size={20} color="white" />
                <Text className="font-semibold text-white">New prep</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" onPress={onSetUp} className="mt-2 items-center px-6 py-4">
                <Text className="font-semibold text-studio-primary">Update my details and goals first</Text>
            </TouchableOpacity>
        </View>
    );
}

// Sized here, not with classes: on web a bundled image's own size overrides size classes.
const styles = StyleSheet.create({ photo: { width: '100%', height: 224 } });
