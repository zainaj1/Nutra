import { buildTargetsParams, MetricsStep } from '@/src/features/setup';
import { useRouter } from 'expo-router';

export default function UserMetrics() {
    const router = useRouter();
    return (
        <MetricsStep
            goalsHref={user => ({ pathname: '/(app)/(tabs)/(setup)/user-goals', params: user })}
            onTargetsOff={() => router.push({ pathname: '/(app)/(tabs)/(setup)/food-preferences', params: buildTargetsParams(true) })}
        />
    );
}
