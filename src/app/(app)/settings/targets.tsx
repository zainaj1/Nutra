import { BackPage } from '@/components/design/back-page';
import { MetricsStep } from '@/src/features/setup';
import { useRouter } from 'expo-router';

export default function SettingsTargets() {
    const router = useRouter();
    return (
        <BackPage>
            <MetricsStep
                goalsHref={user => ({ pathname: '/(app)/settings/goals', params: user })}
                onTargetsOff={() => router.dismissTo('/(app)/settings/nutrition')}
            />
        </BackPage>
    );
}
