import { BackHeader } from '@/components/design/back-header';
import { ConfirmDialog } from '@/components/design/confirm-dialog';
import { ListGroup } from '@/components/design/list-group';
import { ListRow } from '@/components/design/list-row';
import { PageHeader } from '@/components/design/page-header';
import { LoadingScreen } from '@/components/loading-screen';
import { describeRestrictions, loadFoodPreferences } from '@/src/features/preferences';
import { SettingsNotice, SignOutButton, useSettingsActions } from '@/src/features/settings';
import { describeMealAnswers, loadPlanningDefaults } from '@/src/features/setup';
import { loadDailyTargets } from '@/src/lib/daily-targets';
import { formatWhole } from '@/src/lib/format-whole';
import { useValueOnVisit } from '@/src/lib/use-value-on-visit';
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
    const nutrition = useNutritionSummary();
    const planning = usePlanningSummary();
    if (!isLoaded) return <LoadingScreen />;

    return (
        <SafeAreaView className="flex-1 bg-studio-cream">
            <BackHeader />
            <ScrollView contentContainerClassName="px-5 pt-3 pb-8 w-full max-w-[600px] self-center">
                <PageHeader title="Settings" />
                <Text accessibilityRole="header" className="text-section font-bold text-studio-main mb-3">Meal planning</Text>
                <ListGroup>
                    <ListRow icon="leaf-outline" title="Nutrition & diet" description={nutrition} showChevron
                        onPress={() => router.push('/(app)/settings/nutrition')} />
                    <ListRow icon="calendar-outline" title="Planning defaults" description={planning} showChevron
                        onPress={() => router.push('/(app)/settings/planning')} />
                </ListGroup>

                <Text accessibilityRole="header" className="text-section font-bold text-studio-main mt-8 mb-3">Your plan</Text>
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
                    <ListRow icon="options-outline" title="App preferences" description="Units and prep reminders" showChevron
                        onPress={() => router.push('/(app)/settings/app')} />
                    <ListRow icon="person-outline" title={user?.firstName || user?.username || 'Your account'}
                        accessibilityHint="Opens your account" showChevron
                        description={user?.primaryEmailAddress?.emailAddress || 'No email address added'}
                        onPress={() => router.push('/(app)/settings/account')} />
                    <ListRow icon="shield-checkmark-outline" title="Privacy & AI" description="What we share to make your recipes" showChevron
                        onPress={() => router.push('/(app)/settings/privacy')} />
                    <ListRow icon="chatbubble-outline" title="Give feedback" description="Tell us what could be better" showChevron
                        onPress={() => router.push('/(app)/settings/feedback')} />
                </ListGroup>
                <SignOutButton disabled={!actions.canSignOut} onPress={actions.signOut.ask} />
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
            <ConfirmDialog visible={actions.signOut.isConfirming} title="Sign out?" actionName="signing out"
                message="Your plans and preferences stay in your account. Sign in again to see them."
                confirmLabel="Yes, sign out" runningLabel="Signing out…"
                isRunning={actions.signOut.isRunning} error={actions.signOut.error}
                onCancel={actions.signOut.cancel} onConfirm={actions.signOut.confirm} />
        </SafeAreaView>
    );
}

/** Each part is left out until it is known. */
function useNutritionSummary(): string {
    const targets = useValueOnVisit(loadDailyTargets);
    const preferences = useValueOnVisit(loadFoodPreferences);
    const parts = [
        targets && `${formatWhole(targets.calories)} kcal`,
        targets === null && 'No daily targets',
        preferences && describeRestrictions(preferences),
    ];
    return parts.filter(Boolean).join(' · ') || 'Daily targets, allergies and diets';
}

function usePlanningSummary(): string {
    const defaults = useValueOnVisit(loadPlanningDefaults);
    return defaults ? describeMealAnswers(defaults) : 'What new plans start with';
}
