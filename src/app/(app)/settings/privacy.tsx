import { BackPage } from '@/components/design/back-page';
import { PrivacySettings } from '@/src/features/privacy';
import { useAuth } from '@clerk/expo';

export default function PrivacySettingsPage() {
    const { userId } = useAuth();
    return (
        <BackPage>
            <PrivacySettings key={userId} />
        </BackPage>
    );
}
