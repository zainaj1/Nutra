import { useClerk } from '@clerk/expo';
import { useNewPasswordTask } from '../hooks/use-new-password-task';
import { usePendingAction } from '../hooks/use-pending-action';
import { formMessage } from '../domain/auth-errors';
import { AuthLinkButton } from './auth-link-button';
import { AuthPage } from './auth-page';
import { AuthError } from './auth-text-field';
import { AuthTitle } from './auth-title';
import { NewPasswordForm } from './new-password-form';

/** What Clerk still wants from a signed-in user before it lets them in. `taskKey` names it. */
export function SessionTask({ taskKey }: { taskKey: string }) {
    const { signOut } = useClerk();
    const { isBusy, error, run } = usePendingAction();

    return (
        <AuthPage>
            {taskKey === 'reset-password' ? <NewPasswordTask /> : (
                <AuthTitle title="One more step"
                    description="Your account needs a step that Nutra does not offer yet. Sign out, or contact support for help." />
            )}
            <AuthError message={formMessage(error, [])} />
            <AuthLinkButton label="Sign out" disabled={isBusy} onPress={() => { run(() => signOut()); }} />
        </AuthPage>
    );
}

function NewPasswordTask() {
    const { savePassword } = useNewPasswordTask();
    return <NewPasswordForm description="Your account needs a new password before you continue." savePassword={savePassword} />;
}
