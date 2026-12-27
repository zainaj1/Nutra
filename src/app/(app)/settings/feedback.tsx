import { BackPage } from '@/components/design/back-page';
import { FeedbackForm } from '@/src/features/feedback';
import { useAuth } from '@clerk/expo';
import { useRouter } from 'expo-router';

export default function FeedbackSettings() {
    const { userId } = useAuth();
    const router = useRouter();
    return (
        <BackPage>
            <FeedbackForm key={userId} onDone={() => router.canGoBack() ? router.back() : router.replace('/(app)/settings')} />
        </BackPage>
    );
}
