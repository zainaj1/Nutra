import colors from '@/constants/studio-colors.json';
import GlassSurface from '@/components/design/glass-surface';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

export function PlanHero({ calories }: { calories: number }) {
    return (
        <LinearGradient colors={[colors.primary, colors.primaryLight]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <View pointerEvents="none" style={styles.orb} />
            <Text className="text-white/70 text-xs font-bold tracking-widest uppercase mb-3">Your personal plan</Text>
            <Text accessibilityRole="header" className="text-white text-3xl font-bold mb-2">Ready to go.</Text>
            <Text className="text-white/80 text-sm leading-6 mb-5">Daily targets, tailored to your body and your goals.</Text>
            <GlassSurface style={styles.calories}>
                <Text className="text-studio-main text-3xl font-bold">{calories.toFixed(0)}</Text>
                <Text className="text-studio-dark text-xs font-semibold mt-1">kcal per day</Text>
            </GlassSurface>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    hero: { borderRadius: 24, padding: 24, marginBottom: 24, overflow: 'hidden' },
    orb: { position: 'absolute', right: -24, top: -30, width: 150, height: 150, borderRadius: 75, backgroundColor: '#ffffff12' },
    calories: { padding: 16, backgroundColor: 'transparent', borderColor: '#ffffff55' },
});
