import { BackPage } from '@/components/design/back-page';
import { AppPreferencesForm } from '@/src/features/settings';
import { useAuth } from '@clerk/expo';
import { useRouter } from 'expo-router';

export default function AppSettings() {
    const { userId } = useAuth();
    const router = useRouter();
    return (
        <BackPage>
            {userId && <AppPreferencesForm key={userId} userId={userId} onSaved={() => router.back()} />}
        </BackPage>
    );
}
