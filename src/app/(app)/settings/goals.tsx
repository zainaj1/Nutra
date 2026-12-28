import { BackPage } from '@/components/design/back-page';
import { GoalsStep, parseUser } from '@/src/features/setup';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function SettingsGoals() {
    const metrics = parseUser(useLocalSearchParams());
    const router = useRouter();
    return (
        <BackPage>
            {/* Not a new page: the one below may hold food preferences that are not saved yet. */}
            <GoalsStep metrics={metrics} onSaved={() => router.dismissTo('/(app)/settings/nutrition')} />
        </BackPage>
    );
}
