import { PageHeader } from '@/components/design/page-header';
import { SetupPage } from '@/components/design/setup-page';
import { SetupContinueButton } from '@/components/setup-continue-button';
import { useRef, type PropsWithChildren } from 'react';
import { Text, type TextInputInstance } from 'react-native';
import { fieldMessage, formMessage } from '../domain/auth-errors';
import { useAccountForm } from '../hooks/use-account-form';
import { useFocusFirstError } from '@/src/lib/use-focus-first-error';
import { AuthLinkButton } from './auth-link-button';
import { AuthError, AuthTextField } from './auth-text-field';
import { CodeVerification } from './code-verification';

type AccountFormProps = PropsWithChildren<{ onSaved: () => void; onChangePassword: () => void }>;

/** The user's name and email address. A new address asks for the code sent to it. `children` go below the form. */
export function AccountForm({ onSaved, onChangePassword, children }: AccountFormProps) {
    const form = useAccountForm(onSaved);
    if (form.isVerifying) {
        return (
            <SetupPage>
                <CodeVerification email={form.codeEmail} emailAddress={form.emailAddress.trim()} code={form.code} setCode={form.setCode}
                    error={form.error} isBusy={form.isBusy} verify={form.verify} leaveLabel="Use a different email" onLeave={form.editEmail} />
            </SetupPage>
        );
    }
    return <AccountDetails form={form} onChangePassword={onChangePassword}>{children}</AccountDetails>;
}

type AccountDetailsProps = PropsWithChildren<{ form: ReturnType<typeof useAccountForm>; onChangePassword: () => void }>;

function AccountDetails({ form, onChangePassword, children }: AccountDetailsProps) {
    const { error, isBusy } = form;
    const nameError = fieldMessage(error, 'first_name');
    const emailError = fieldMessage(error, 'email_address');
    const nameInput = useRef<TextInputInstance>(null);
    const emailInput = useRef<TextInputInstance>(null);
    useFocusFirstError([{ message: nameError, input: nameInput }, { message: emailError, input: emailInput }]);

    const footer = (
        <>
            <AuthError message={formMessage(error, ['first_name', 'email_address'])} className="mb-3" />
            <SetupContinueButton label={isBusy ? 'Saving...' : 'Save changes'} icon="checkmark" disabled={!form.canSave} onPress={form.save} />
        </>
    );
    return (
        <SetupPage footer={footer}>
            <PageHeader title="Account" />
            <AuthTextField ref={nameInput} label="First name" icon="person-outline" className="mb-5" error={nameError}
                value={form.firstName} onChangeText={form.setFirstName} editable={!isBusy} placeholder="Enter your first name"
                autoCapitalize="words" autoComplete="given-name" />
            <AuthTextField ref={emailInput} label="Email" icon="mail-outline" className="mb-3" error={emailError}
                value={form.emailAddress} onChangeText={form.setEmailAddress} editable={!isBusy} placeholder="Enter your email"
                autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" />
            <Text className="mb-2 text-sm leading-5 text-studio-muted">
                We send a code to a new address and switch once you enter it. You can still sign in with the old one.
            </Text>
            <AuthLinkButton label={form.hasPassword ? 'Change password' : 'Set a password'} disabled={isBusy} onPress={onChangePassword} />
            {children}
        </SetupPage>
    );
}
