import { PageHeader } from '@/components/design/page-header';
import { SegmentedControl } from '@/components/design/segmented-control';
import { SetupPage } from '@/components/design/setup-page';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingScreen } from '@/components/loading-screen';
import { SetupContinueButton } from '@/components/setup-continue-button';
import { canRemind } from '@/src/features/reminders';
import { Linking, Text, View } from 'react-native';
import { useAppPreferences } from '../hooks/use-app-preferences';

const HEADING = 'mb-3 text-base font-semibold text-studio-main';

/** Units and prep reminders. City and usage data are left out until something uses them (decision D12). */
export function AppPreferencesForm({ userId, onSaved }: { userId: string; onSaved: () => void }) {
    const form = useAppPreferences(userId, onSaved);
    if (form.reminders === 'loading') return <LoadingScreen />;

    const footer = (
        <>
            {form.saveError && <Text accessibilityRole="alert" className="mb-3 text-sm text-studio-error">{form.saveError}</Text>}
            <SetupContinueButton label={form.isSaving ? 'Saving...' : 'Save changes'} icon="checkmark" disabled={form.isSaving} onPress={form.save} />
        </>
    );
    return (
        <SetupPage footer={footer}>
            <PageHeader title="App preferences" />
            <Text className={HEADING}>Units</Text>
            <SegmentedControl question="Units" selected={form.units} onSelect={form.setUnits} options={[
                { value: 'us', label: 'US (lb, ft)', accessibilityLabel: 'US, pounds and feet' },
                { value: 'metric', label: 'Metric (kg, cm)', accessibilityLabel: 'Metric, kilograms and centimeters' },
            ]} />
            <Text className="mt-2 mb-8 text-sm leading-5 text-studio-muted">
                For your weight, height and pace. Recipes and groceries keep the units they were written in.
            </Text>

            <Text className={HEADING}>Prep reminders</Text>
            {canRemind ? <ReminderChoice isOn={form.reminders === 'on'} isBlocked={form.reminders === 'blocked'} onChoose={form.chooseReminders} /> : (
                <Text className="text-sm leading-5 text-studio-muted">Reminders work in the Nutra app on a phone, not in a browser.</Text>
            )}
        </SetupPage>
    );
}

type ReminderChoiceProps = { isOn: boolean; isBlocked: boolean; onChoose: (isOn: boolean) => void };

function ReminderChoice({ isOn, isBlocked, onChoose }: ReminderChoiceProps) {
    return (
        <>
            <SegmentedControl question="Prep reminders" selected={isOn ? 'on' : 'off'} onSelect={choice => onChoose(choice === 'on')} options={[
                { value: 'off', label: 'Off', accessibilityLabel: 'Reminders off' },
                { value: 'on', label: 'On', accessibilityLabel: 'Reminders on' },
            ]} />
            <View className="mt-4 mb-4 rounded-2xl bg-studio-soft p-4">
                <Text className="text-sm leading-5 text-studio-primary">
                    At 9 am on each cooking day of a locked plan, on this phone. It asks for permission when you turn them on.
                </Text>
            </View>
            {isBlocked && (
                <ErrorNotice title="Notifications are not allowed" message="Reminders stay off until you allow notifications for Nutra in your phone’s settings."
                    action={{ label: 'Open settings', onPress: () => { void Linking.openSettings(); } }} />
            )}
        </>
    );
}
