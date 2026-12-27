import { BackPage } from '@/components/design/back-page';
import { ChangePassword } from '@/src/features/auth';
import { useRouter } from 'expo-router';

export default function PasswordSettings() {
    const router = useRouter();
    return (
        <BackPage>
            <ChangePassword onSaved={() => router.back()} />
        </BackPage>
    );
}
