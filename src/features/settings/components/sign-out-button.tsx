import GlassSurface from '@/components/design/glass-surface';
import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';

type SignOutButtonProps = { isSigningOut: boolean; disabled: boolean; onPress: () => void };

export function SignOutButton({ isSigningOut, disabled, onPress }: SignOutButtonProps) {
    return (
        <GlassSurface style={styles.surface}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Sign out" disabled={disabled}
                accessibilityState={{ disabled }} onPress={onPress} style={styles.button}>
                {isSigningOut ? <ActivityIndicator color={colors.dark} /> : <Ionicons name="log-out-outline" size={21} color={colors.dark} />}
                <Text style={styles.label}>{isSigningOut ? 'Signing out…' : 'Sign out'}</Text>
            </TouchableOpacity>
        </GlassSurface>
    );
}

const styles = StyleSheet.create({
    surface: { marginTop: 24 },
    button: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
    label: { fontWeight: '600', color: colors.dark, fontSize: 15 },
});
