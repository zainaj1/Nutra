import {
    AuthLinkButton, AuthPage, CodeVerification, NewPasswordForm, ResetEmailForm, SignInVerification, usePasswordReset,
} from '@/src/features/auth';
import { useRouter } from 'expo-router';

export default function ResetPassword() {
    const reset = usePasswordReset();
    const router = useRouter();

    function cancel() {
        reset.cancel();
        router.dismissTo('/sign-in');
    }

    // Accounts with two-step verification also need a sign-in code after the new password.
    if (reset.needsSignInCode) return <AuthPage><SignInVerification onStartOver={reset.goToEmail} /></AuthPage>;

    return (
        <AuthPage>
            {reset.step === 'email' && <ResetEmailForm reset={reset} />}
            {reset.step === 'code' && (
                <CodeVerification
                    email={reset.email} emailAddress={reset.emailAddress}
                    code={reset.code} setCode={reset.setCode}
                    error={reset.error} isBusy={reset.isBusy} verify={reset.verify}
                    leaveLabel="Use a different email" onLeave={reset.goToEmail}
                />
            )}
            {reset.step === 'password' && (
                <NewPasswordForm description="Choose one you don’t use anywhere else. Other devices will be signed out."
                    savePassword={reset.savePassword} />
            )}
            <AuthLinkButton label="Back to sign in" disabled={reset.isBusy} onPress={cancel} />
        </AuthPage>
    );
}
