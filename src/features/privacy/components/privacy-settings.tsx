import { PageHeader } from '@/components/design/page-header';
import { SetupPage } from '@/components/design/setup-page';
import { LoadingScreen } from '@/components/loading-screen';
import { SetupContinueButton } from '@/components/setup-continue-button';
import { Text, View } from 'react-native';
import { useAiPermission } from '../hooks/use-ai-permission';
import { AiDataUse } from './ai-data-use';

/** Shows the permission for AI recipes, and lets the user give or withdraw it. */
export function PrivacySettings() {
    const permission = useAiPermission();
    if (permission.isLoading) return <LoadingScreen />;

    const change = permission.isAllowed
        ? { label: 'Stop using AI', icon: 'close', onPress: permission.withdraw } as const
        : { label: 'Allow AI recipes', icon: 'checkmark', onPress: permission.allow } as const;
    const footer = (
        <>
            {permission.error && <Text accessibilityRole="alert" className="mb-3 text-sm text-studio-error">{permission.error}</Text>}
            <SetupContinueButton {...change} label={permission.isSaving ? 'Saving...' : change.label} disabled={permission.isSaving} />
        </>
    );
    return (
        <SetupPage footer={footer}>
            <PageHeader title="Privacy & AI" />
            <View accessibilityLiveRegion="polite" className="mb-5 rounded-2xl bg-studio-soft p-4">
                <Text className="text-base font-semibold text-studio-primary">{permission.isAllowed ? 'AI recipes are on' : 'AI recipes are off'}</Text>
                <Text className="mt-1 text-sm leading-5 text-studio-primary">
                    {permission.isAllowed
                        ? 'OpenAI makes your recipes from the choices below. If you stop, your current recipes stay.'
                        : 'Nothing is sent to OpenAI. Your current recipes stay, but Nutra cannot make new ones.'}
                </Text>
            </View>
            <AiDataUse />
        </SetupPage>
    );
}
