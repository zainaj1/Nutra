import { PageHeader } from '@/components/design/page-header';
import { SetupPage } from '@/components/design/setup-page';
import { LoadingScreen } from '@/components/loading-screen';
import { SetupContinueButton } from '@/components/setup-continue-button';
import type { PropsWithChildren } from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { useAiPermission } from '../hooks/use-ai-permission';
import { AiDataUse } from './ai-data-use';

/**
 * Asks before anything is sent to OpenAI, as App Store guideline 5.1.2(i) requires. The children are not mounted until the user
 * agrees, because a page that makes recipes starts as soon as it opens.
 */
export function AiPermissionGate({ children, onDecline }: PropsWithChildren<{ onDecline: () => void }>) {
    const permission = useAiPermission();
    if (permission.isLoading) return <LoadingScreen />;
    if (permission.isAllowed) return children;

    const footer = (
        <>
            {permission.error && <Text accessibilityRole="alert" className="mb-3 text-sm text-studio-error">{permission.error}</Text>}
            <SetupContinueButton label={permission.isSaving ? 'Saving...' : 'Allow and continue'} icon="checkmark"
                disabled={permission.isSaving} onPress={permission.allow} />
            <TouchableOpacity accessibilityRole="button" onPress={onDecline} disabled={permission.isSaving}
                className="mt-1 min-h-[44px] items-center justify-center">
                <Text className="text-label font-semibold text-studio-link">Not now</Text>
            </TouchableOpacity>
        </>
    );
    return (
        <SetupPage footer={footer}>
            <PageHeader title="Can we use AI for your recipes?" />
            <Text className="mb-5 text-base leading-6 text-studio-main">
                Nutra makes your recipes with OpenAI, a company in the United States. To fit them to you, we need to share some of your choices with it.
            </Text>
            <AiDataUse />
            <Text className="mt-4 text-sm leading-5 text-studio-muted">
                Without it, Nutra cannot make a plan, but you can still write your own recipes. You can change this in Settings at any time.
            </Text>
        </SetupPage>
    );
}
