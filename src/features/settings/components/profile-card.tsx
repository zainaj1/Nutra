import GlassSurface from '@/components/design/glass-surface';
import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { settingsStyles } from './settings-styles';

export function ProfileCard({ name, email }: { name: string; email?: string }) {
    return (
        <LinearGradient colors={[colors.soft, '#e1eee2', colors.cream]} style={styles.card}>
            <View pointerEvents="none" style={styles.orb} />
            <GlassSurface style={styles.avatar}><Text style={styles.initial}>{name.charAt(0).toUpperCase()}</Text></GlassSurface>
            <Text style={settingsStyles.heading}>{name}</Text>
            <Text style={styles.email}>{email || 'Signed in to Nutra'}</Text>
            <View style={styles.member}>
                <Ionicons name="leaf-outline" size={14} color={colors.primary} />
                <Text style={styles.memberText}>Your everyday nutrition companion</Text>
            </View>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    card: { padding: 24, borderRadius: 26, alignItems: 'center', overflow: 'hidden', borderWidth: 1, borderColor: '#dfebdd' },
    orb: { position: 'absolute', right: -40, top: -40, width: 170, height: 170, borderRadius: 85, backgroundColor: '#c6dfc94d' },
    avatar: { height: 76, width: 76, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
    initial: { color: colors.primary, fontSize: 32, fontWeight: '800' },
    email: { fontSize: 13, color: colors.textMuted, marginTop: 6, textAlign: 'center' },
    member: { flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 18 },
    memberText: { color: colors.dark, fontSize: 11, flexShrink: 1 },
});
