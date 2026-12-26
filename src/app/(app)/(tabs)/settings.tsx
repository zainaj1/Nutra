import GlassSurface from '@/components/design/glass-surface';
import { PageHeading } from '@/components/design/setup-chrome';
import colors from '@/constants/studio-colors.json';
import { restartPlan } from '@/src/features/settings/api/restart-plan';
import { syncRecipes } from '@/src/features/recipes';
import { useAuth, useClerk, useUser } from '@clerk/expo';
import type { NavigationProp } from 'expo-router/react-navigation';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Settings() {
    const { userId } = useAuth();
    return <SettingsContent key={userId ?? 'signed-out'} />;
}

function SettingsContent() {
    const { isLoaded, isSignedIn, userId, getToken } = useAuth();
    const { user } = useUser();
    const { signOut } = useClerk();
    const router = useRouter();
    const navigation = useNavigation<NavigationProp<{ home: undefined }>>();
    const [confirmRestart, setConfirmRestart] = useState(false);
    const [restarting, setRestarting] = useState(false);
    const [restartError, setRestartError] = useState<string | null>(null);
    const restartBusy = useRef(false);
    const [signingOut, setSigningOut] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [syncing, setSyncing] = useState(false);
    const [syncMessage, setSyncMessage] = useState<string | null>(null);
    const [syncError, setSyncError] = useState<string | null>(null);
    const syncLifecycle = useRef({ active: true, busy: false });
    useEffect(() => {
        const lifecycle = syncLifecycle.current;
        lifecycle.active = true;
        return () => { lifecycle.active = false; };
    }, []);

    const handleSync = async () => {
        const lifecycle = syncLifecycle.current;
        if (!userId || !isSignedIn || lifecycle.busy || restartBusy.current) return;
        lifecycle.busy = true;
        setSyncing(true);
        setSyncMessage(null);
        setSyncError(null);
        try {
            const result = await syncRecipes(userId, getToken);
            if (lifecycle.active) setSyncMessage(result.recipes.length
                ? 'Recipes synced. Your Home cards are up to date.'
                : 'No recipes found. Home now shows the setup page.');
        } catch {
            if (lifecycle.active) setSyncError('Could not sync recipes. Your current cards have been kept. Please try again.');
        } finally {
            if (lifecycle.active) {
                lifecycle.busy = false;
                setSyncing(false);
            }
        }
    };
    const handleRestart = async () => {
        if (!confirmRestart || !userId || !isSignedIn || restartBusy.current || syncLifecycle.current.busy) return;
        restartBusy.current = true;
        setRestarting(true);
        setRestartError(null);
        try {
            await restartPlan(userId, getToken);
            if (!syncLifecycle.current.active) return;
            setConfirmRestart(false);
            // Reset the tab navigator, discarding nested setup stacks and all old params.
            navigation.reset({ index: 0, routes: [{ name: 'home' }] });
        } catch (error) {
            if (syncLifecycle.current.active) setRestartError(error instanceof Error ? error.message : 'Could not restart your plan. Please try again.');
        } finally {
            if (syncLifecycle.current.active) {
                restartBusy.current = false;
                setRestarting(false);
            }
        }
    };
    const name = user?.firstName || user?.username || 'Your account';

    const handleSignOut = async () => {
        if (signingOut || restartBusy.current) return;
        setSigningOut(true);
        setError(null);
        try {
            await signOut();
            router.replace('/');
        } catch {
            setError('Could not sign out. Please try again.');
            setSigningOut(false);
        }
    };

    if (!isLoaded) return <View style={styles.loading}><ActivityIndicator color={colors.primary} /></View>;

    return <SafeAreaView style={styles.page}>
        <ScrollView contentContainerStyle={styles.content}>
            <PageHeading eyebrow="Your space" title="Settings" subtitle="A little more about you and your Nutra account." />
            <LinearGradient colors={['#edf5ef', '#e1eee2', '#fafaf7']} style={styles.profile}>
                <View pointerEvents="none" style={styles.orb} />
                <GlassSurface style={styles.avatar}><Text style={styles.initial}>{name.charAt(0).toUpperCase()}</Text></GlassSurface>
                <Text style={styles.name}>{name}</Text>
                <Text style={styles.email}>{user?.primaryEmailAddress?.emailAddress || 'Signed in to Nutra'}</Text>
                <View style={styles.member}><Ionicons name="leaf-outline" size={14} color={colors.primary} /><Text style={styles.memberText}>Your everyday nutrition companion</Text></View>
            </LinearGradient>
            <Text style={styles.section}>YOUR NUTRA</Text>
            <View style={styles.card}>
                <TouchableOpacity accessibilityRole="button" onPress={() => router.replace('/(app)/(tabs)/home')} style={styles.row}>
                    <View style={styles.icon}><Ionicons name="restaurant-outline" size={22} color={colors.primary} /></View>
                    <View style={styles.rowCopy}><Text style={styles.rowTitle}>Your meal plan</Text><Text style={styles.rowDescription}>Recipes and daily inspiration, all in one place.</Text></View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </TouchableOpacity>
            </View>
            <View style={styles.card}>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Sync recipes"
                    disabled={syncing || signingOut || restarting || !isSignedIn || !userId}
                    accessibilityState={{ disabled: syncing || signingOut || restarting || !isSignedIn || !userId, busy: syncing }}
                    onPress={() => { void handleSync(); }} style={styles.row}>
                    <View style={styles.icon}>{syncing ? <ActivityIndicator color={colors.primary} />
                        : <Ionicons name="sync-outline" size={22} color={colors.primary} />}</View>
                    <View style={styles.rowCopy}><Text style={styles.rowTitle}>{syncing ? 'Syncing recipes…' : 'Sync recipes'}</Text>
                        <Text style={styles.rowDescription}>Refresh Home with the recipes currently saved on the server.</Text></View>
                </TouchableOpacity>
            </View>
            {syncMessage && <Text accessibilityLiveRegion="polite" style={styles.rowDescription}>{syncMessage}</Text>}
            {syncError && <Text accessibilityRole="alert" style={styles.error}>{syncError}</Text>}
            <View style={styles.card}>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Restart plan"
                    disabled={restarting || syncing || signingOut || !isSignedIn || !userId}
                    accessibilityState={{ disabled: restarting || syncing || signingOut || !isSignedIn || !userId }}
                    onPress={() => { setRestartError(null); setConfirmRestart(true); }} style={styles.row}>
                    <View style={styles.icon}><Ionicons name="refresh-outline" size={22} color={colors.primary} /></View>
                    <View style={styles.rowCopy}><Text style={styles.rowTitle}>Restart plan</Text>
                        <Text style={styles.rowDescription}>Remove your current plan and start setup again.</Text></View>
                </TouchableOpacity>
            </View>
            <Text style={styles.section}>ACCOUNT</Text>
            <View style={styles.card}>
                <View style={styles.row}>
                    <View style={styles.icon}><Ionicons name="mail-outline" size={22} color={colors.primary} /></View>
                    <View style={styles.rowCopy}><Text style={styles.rowTitle}>Email address</Text><Text style={styles.rowDescription}>{user?.primaryEmailAddress?.emailAddress || 'No email address added'}</Text></View>
                </View>
            </View>
            <GlassSurface style={styles.signOutSurface}>
                <TouchableOpacity onPress={handleSignOut} accessibilityRole="button" accessibilityLabel="Sign out" disabled={signingOut || restarting} accessibilityState={{ disabled: signingOut || restarting }} style={styles.signOut}>
                    {signingOut ? <ActivityIndicator color={colors.dark} /> : <Ionicons name="log-out-outline" size={21} color={colors.dark} />}
                    <Text style={styles.signOutText}>{signingOut ? 'Signing out…' : 'Sign out'}</Text>
                </TouchableOpacity>
            </GlassSurface>
            {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
            <View style={styles.footer}><Ionicons name="leaf" size={20} color={colors.primary} /><Text style={styles.brand}>nutra</Text><Text style={styles.tagline}>Small choices. A healthier everyday.</Text></View>
        </ScrollView>
        <Modal visible={confirmRestart} transparent animationType="fade"
            onRequestClose={() => { if (!restartBusy.current) setConfirmRestart(false); }}>
            <View style={styles.modalBackdrop}>
                <View accessibilityViewIsModal style={styles.modalCard}>
                    <Text accessibilityRole="header" style={styles.name}>Restart your plan?</Text>
                    <Text style={styles.rowDescription}>This will remove all your current plan details, recipes, and saved setup progress. This cannot be undone. You’ll return to Home and can start a new plan from the first setup step.</Text>
                    {restartError && <Text accessibilityRole="alert" style={styles.error}>{restartError}</Text>}
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Cancel restart" disabled={restarting}
                        accessibilityState={{ disabled: restarting }} style={styles.row} onPress={() => setConfirmRestart(false)}>
                        <Text style={styles.rowTitle}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Confirm restart" disabled={restarting}
                        accessibilityState={{ disabled: restarting, busy: restarting }} style={styles.row}
                        onPress={() => { void handleRestart(); }}>
                        {restarting && <ActivityIndicator color={colors.primary} />}
                        <Text style={styles.rowTitle}>{restarting ? 'Restarting…' : 'Yes, restart my plan'}</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    </SafeAreaView>;
}

const styles = StyleSheet.create({
    modalBackdrop: { flex: 1, backgroundColor: '#00000066', justifyContent: 'center', alignItems: 'center', padding: 24 },
    modalCard: { width: '100%', maxWidth: 440, backgroundColor: '#fff', borderRadius: 20, padding: 24 },
    page: { flex: 1, backgroundColor: colors.cream },
    loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cream },
    content: { padding: 24, paddingBottom: 32, width: '100%', maxWidth: 600, alignSelf: 'center' },
    profile: { padding: 24, borderRadius: 26, alignItems: 'center', overflow: 'hidden', borderWidth: 1, borderColor: '#dfebdd' },
    orb: { position: 'absolute', right: -40, top: -40, width: 170, height: 170, borderRadius: 85, backgroundColor: '#c6dfc94d' },
    avatar: { height: 76, width: 76, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
    initial: { color: colors.primary, fontSize: 32, fontWeight: '800' },
    name: { fontSize: 23, fontWeight: '800', color: colors.textMain },
    email: { fontSize: 13, color: colors.textMuted, marginTop: 6, textAlign: 'center' },
    member: { flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 18 },
    memberText: { color: colors.dark, fontSize: 11, flexShrink: 1 },
    section: { marginTop: 28, marginBottom: 12, fontSize: 11, fontWeight: '700', letterSpacing: 1.5, color: colors.textMuted },
    card: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 20 },
    row: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
    icon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
    rowCopy: { flex: 1 },
    rowTitle: { fontSize: 15, fontWeight: '600', color: colors.textMain },
    rowDescription: { fontSize: 12, lineHeight: 18, color: colors.textMuted, marginTop: 4 },
    signOutSurface: { marginTop: 24 },
    signOut: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
    signOutText: { fontWeight: '600', color: colors.dark, fontSize: 15 },
    error: { color: '#b91c1c', marginTop: 12 },
    footer: { marginTop: 36, alignItems: 'center', gap: 5 },
    brand: { fontSize: 22, fontWeight: '800', letterSpacing: -1, color: colors.primary },
    tagline: { fontSize: 11, color: colors.textMuted, marginTop: 3 },
});
