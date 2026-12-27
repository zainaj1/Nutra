import { BackPage } from '@/components/design/back-page';
import { AccountForm } from '@/src/features/auth';
import { DeleteAccount } from '@/src/features/settings';
import { useAuth } from '@clerk/expo';
import { useRouter } from 'expo-router';

export default function AccountSettings() {
    const { userId } = useAuth();
    const router = useRouter();
    return (
        <BackPage>
            <AccountForm key={userId} onSaved={() => router.back()} onChangePassword={() => router.push('/(app)/settings/password')}>
                <DeleteAccount onDeleted={() => router.replace('/')} />
            </AccountForm>
        </BackPage>
    );
}
