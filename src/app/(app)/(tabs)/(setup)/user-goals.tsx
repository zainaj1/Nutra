import { buildTargetsParams, GoalsStep, parseUser } from '@/src/features/setup';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function UserGoals() {
    const metrics = parseUser(useLocalSearchParams());
    const router = useRouter();
    return (
        <GoalsStep metrics={metrics} onSaved={withoutTargets => router.push({
            pathname: '/(app)/(tabs)/(setup)/food-preferences', params: buildTargetsParams(withoutTargets),
        })} />
    );
}
