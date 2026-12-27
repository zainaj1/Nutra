import { SetupPage } from '@/components/design/setup-page';
import { useUser } from '@clerk/expo';
import { NewPasswordForm } from './new-password-form';

/** For a signed-in user. An account made without a password can set its first one. */
export function ChangePassword({ onSaved }: { onSaved: () => void }) {
    const { user } = useUser();
    const hasPassword = user?.passwordEnabled ?? false;

    async function savePassword(newPassword: string, currentPassword: string): Promise<unknown> {
        if (!user) return new Error('There is no signed-in user.');
        await user.updatePassword({ newPassword, signOutOfOtherSessions: true, ...(hasPassword && { currentPassword }) });
        onSaved();
        return null;
    }

    return (
        <SetupPage>
            <NewPasswordForm title={hasPassword ? 'Change password' : undefined} needsCurrentPassword={hasPassword}
                description={'This signs you out on your other devices.'
                    + (hasPassword ? ' If you forgot your current password, sign out and reset it by email.' : '')}
                savePassword={savePassword} />
        </SetupPage>
    );
}
