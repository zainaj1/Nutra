import { PageHeading } from '@/components/design/setup-chrome';
import { LoadingScreen } from '@/components/loading-screen';
import colors from '@/constants/studio-colors.json';
import {
    ConfirmDialog, ProfileCard, SettingsNotice, SettingsRow, SignOutButton, useSettingsActions,
} from '@/src/features/settings';
import { useAuth, useUser } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRouter } from 'expo-router';
import type { NavigationProp } from 'expo-router/react-navigation';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/** The key resets the page when the account changes, so one account never sees another's messages. */
export default function Settings() {
    const { userId } = useAuth();
    return <SettingsContent key={userId ?? 'signed-out'} />;
}

function SettingsContent() {
    const { isLoaded } = useAuth();
    const { user } = useUser();
    const router = useRouter();
    const navigation = useNavigation<NavigationProp<{ home: undefined }>>();
    const actions = useSettingsActions({
        // Reset the tab navigator, discarding nested setup stacks and all old params.
        onPlanCleared: () => navigation.reset({ index: 0, routes: [{ name: 'home' }] }),
        onSignedOut: () => router.replace('/'),
    });
    if (!isLoaded) return <LoadingScreen />;

    const email = user?.primaryEmailAddress?.emailAddress;
    return (
        <SafeAreaView style={styles.page}>
            <ScrollView contentContainerStyle={styles.content}>
                <PageHeading eyebrow="Your space" title="Settings" subtitle="A little more about you and your Nutra account." />
                <ProfileCard name={user?.firstName || user?.username || 'Your account'} email={email} />

                <Text style={styles.section}>YOUR NUTRA</Text>
                <SettingsRow icon="restaurant-outline" title="Your meal plan" description="Recipes and daily inspiration, all in one place."
                    showChevron onPress={() => router.replace('/(app)/(tabs)/home')} />
                <SettingsRow icon="sync-outline" title={actions.isSyncing ? 'Syncing recipes…' : 'Sync recipes'} accessibilityLabel="Sync recipes"
                    description="Refresh Home with the recipes currently saved on the server."
                    disabled={!actions.canChangePlan} busy={actions.isSyncing} onPress={actions.sync} />
                <SettingsNotice message={actions.syncMessage} error={actions.syncError} />
                <SettingsRow icon="flag-outline" title="End current plan" accessibilityLabel="End current plan"
                    description="Finish this week early and choose recipes for a new plan."
                    disabled={!actions.canChangePlan} onPress={actions.endPlan.ask} />
                <SettingsRow icon="refresh-outline" title="Restart plan" accessibilityLabel="Restart plan"
                    description="Remove your current plan and start setup again."
                    disabled={!actions.canChangePlan} onPress={actions.restart.ask} />

                <Text style={styles.section}>ACCOUNT</Text>
                <SettingsRow icon="mail-outline" title="Email address" description={email || 'No email address added'} />
                <SignOutButton isSigningOut={actions.isSigningOut} disabled={!actions.canSignOut} onPress={actions.signOut} />
                <SettingsNotice error={actions.signOutError} />
                <Footer />
            </ScrollView>
            <ConfirmDialog visible={actions.endPlan.isConfirming} title="End this week’s plan?" actionName="ending plan"
                message="Home and Groceries will no longer show this plan. You’ll return to Home and can start a new one."
                confirmLabel="Yes, end my plan" runningLabel="Ending…"
                isRunning={actions.endPlan.isRunning} error={actions.endPlan.error}
                onCancel={actions.endPlan.cancel} onConfirm={actions.endPlan.confirm} />
            <ConfirmDialog visible={actions.restart.isConfirming} title="Restart your plan?" actionName="restart"
                message="This will remove all your current plan details, recipes, and saved setup progress. This cannot be undone. You’ll return to Home and can start a new plan from the first setup step."
                confirmLabel="Yes, restart my plan" runningLabel="Restarting…"
                isRunning={actions.restart.isRunning} error={actions.restart.error}
                onCancel={actions.restart.cancel} onConfirm={actions.restart.confirm} />
        </SafeAreaView>
    );
}

function Footer() {
    return (
        <View style={styles.footer}>
            <Ionicons name="leaf" size={20} color={colors.primary} />
            <Text style={styles.brand}>nutra</Text>
            <Text style={styles.tagline}>Small choices. A healthier everyday.</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.cream },
    content: { padding: 24, paddingBottom: 32, width: '100%', maxWidth: 600, alignSelf: 'center' },
    section: { marginTop: 28, marginBottom: 12, fontSize: 11, fontWeight: '700', letterSpacing: 1.5, color: colors.textMuted },
    footer: { marginTop: 36, alignItems: 'center', gap: 5 },
    brand: { fontSize: 22, fontWeight: '800', letterSpacing: -1, color: colors.primary },
    tagline: { fontSize: 11, color: colors.textMuted, marginTop: 3 },
});
