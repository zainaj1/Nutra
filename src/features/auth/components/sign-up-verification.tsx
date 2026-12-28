import type { SignUpForm } from '../hooks/use-sign-up-form';
import { CodeVerification } from './code-verification';

export function SignUpVerification({ form }: { form: SignUpForm }) {
    return (
        <CodeVerification
            email={form.email} emailAddress={form.pendingEmailAddress}
            code={form.code} setCode={form.setCode}
            error={form.error} isBusy={form.isBusy} verify={form.verify}
            leaveLabel="Use a different email" onLeave={form.changeEmail}
        />
    );
}
