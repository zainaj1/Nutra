import { BackHeader } from '@/components/design/back-header';
import { ConfirmDialog } from '@/components/design/confirm-dialog';
import { ListGroup } from '@/components/design/list-group';
import { ListRow } from '@/components/design/list-row';
import { PageHeader } from '@/components/design/page-header';
import { LoadingScreen } from '@/components/loading-screen';
import { SettingsNotice, SignOutButton, useSettingsActions } from '@/src/features/settings';
import { useAuth, useUser } from '@clerk/expo';
import { useNavigation, useRouter } from 'expo-router';
import type { NavigationProp } from 'expo-router/react-navigation';
import { ScrollView, Text } from 'react-native';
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
    const navigation = useNavigation<NavigationProp<{ '(tabs)': undefined }>>();
    const actions = useSettingsActions({
        // Start the tabs again on Today, discarding nested setup pages, open recipes and all old params.
        // The router ignores a reset without the complete state. A new key makes it build new tabs.
        onPlanCleared: () => navigation.reset({
            ...navigation.getState(), index: 0, routes: [{ key: `(tabs)-${Date.now()}`, name: '(tabs)' }],
        }),
        onSignedOut: () => router.replace('/'),
    });
    if (!isLoaded) return <LoadingScreen />;

    return (
        <SafeAreaView className="flex-1 bg-studio-cream">
            <BackHeader />
            <ScrollView contentContainerClassName="px-5 pt-3 pb-8 w-full max-w-[600px] self-center">
                <PageHeader title="Settings" />
                <Text accessibilityRole="header" className="text-section font-bold text-studio-main mb-3">Meal planning</Text>
                <ListGroup>
                    <ListRow icon="sync-outline" title={actions.isSyncing ? 'Syncing recipes…' : 'Sync recipes'} accessibilityLabel="Sync recipes"
                        description="Refresh your recipes from the server"
                        disabled={!actions.canChangePlan} busy={actions.isSyncing} onPress={actions.sync} />
                    <ListRow icon="flag-outline" title="End current plan" accessibilityLabel="End current plan"
                        description="Finish this week early and plan a new one"
                        disabled={!actions.canChangePlan} onPress={actions.endPlan.ask} />
                    <ListRow icon="refresh-outline" title="Restart plan" accessibilityLabel="Restart plan"
                        description="Remove your current plan and start setup again"
                        disabled={!actions.canChangePlan} onPress={actions.restart.ask} />
                </ListGroup>
                <SettingsNotice message={actions.syncMessage} error={actions.syncError} />

                <Text accessibilityRole="header" className="text-section font-bold text-studio-main mt-8 mb-3">Personal</Text>
                <ListGroup>
                    <ListRow icon="person-outline" title={user?.firstName || user?.username || 'Your account'}
                        description={user?.primaryEmailAddress?.emailAddress || 'No email address added'} />
                </ListGroup>
                <SignOutButton isSigningOut={actions.isSigningOut} disabled={!actions.canSignOut} onPress={actions.signOut} />
                <SettingsNotice error={actions.signOutError} />
            </ScrollView>
            <ConfirmDialog visible={actions.endPlan.isConfirming} title="End this week’s plan?" actionName="ending plan"
                message="Today and Groceries will no longer show this plan. You’ll return to Today and can start a new one."
                confirmLabel="Yes, end my plan" runningLabel="Ending…"
                isRunning={actions.endPlan.isRunning} error={actions.endPlan.error}
                onCancel={actions.endPlan.cancel} onConfirm={actions.endPlan.confirm} />
            <ConfirmDialog visible={actions.restart.isConfirming} title="Restart your plan?" actionName="restart"
                message="This will remove all your current plan details, recipes, and saved setup progress. This cannot be undone. You’ll return to Today and can start a new plan from the first setup step."
                confirmLabel="Yes, restart my plan" runningLabel="Restarting…"
                isRunning={actions.restart.isRunning} error={actions.restart.error}
                onCancel={actions.restart.cancel} onConfirm={actions.restart.confirm} />
        </SafeAreaView>
    );
}
