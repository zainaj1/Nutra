import { AuthPage } from '@/src/features/auth';
import { Link } from 'expo-router';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function Welcome() {
    return (
        <AuthPage>
            <View className="flex-1">
                <Text className="text-3xl font-bold text-studio-primary mb-6">Nutra</Text>
                {/* Decorative, so screen readers skip it. */}
                <Image source={require('@/assets/images/meal-chicken.jpg')} accessible={false} className="rounded-3xl mb-6" style={styles.photo} resizeMode="cover" />
                <Text accessibilityRole="header" className="text-3xl font-bold text-studio-main mb-3">A week of meals, made simple.</Text>
                <Text className="text-base leading-6 text-studio-muted mb-8">
                    Choose recipes you like. Nutra brings your meals and grocery list together.
                </Text>
                <View className="mt-auto gap-3">
                    <Link href="/sign-up" asChild>
                        <TouchableOpacity accessibilityRole="button" className="items-center rounded-2xl bg-studio-primary px-6 py-4">
                            <Text className="font-semibold text-base text-white">Create account</Text>
                        </TouchableOpacity>
                    </Link>
                    <Link href="/sign-in" asChild>
                        <TouchableOpacity accessibilityRole="button" className="items-center rounded-2xl bg-studio-selected px-6 py-4">
                            <Text className="font-semibold text-base text-studio-primary">Log in</Text>
                        </TouchableOpacity>
                    </Link>
                </View>
            </View>
        </AuthPage>
    );
}

// Sized here, not with classes: on web a bundled image's own size overrides size classes.
const styles = StyleSheet.create({ photo: { width: '100%', height: 240 } });
