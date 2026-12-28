import { useUser } from '@clerk/expo';
import { useRef, useState } from 'react';
import { UnfinishedAuthError } from '../domain/auth-errors';
import { isSameEmail } from '../domain/is-same-email';
import { useCodeEmail } from './use-code-email';
import { usePendingAction } from './use-pending-action';

type User = NonNullable<ReturnType<typeof useUser>['user']>;
type EmailAddress = User['emailAddresses'][number];

/**
 * Change the user's name and email address, then call `onSaved`.
 * A new address must be verified first. Until Clerk has accepted its code, the account keeps the old one.
 */
export function useAccountForm(onSaved: () => void) {
    const { user } = useUser();
    const savedName = user?.firstName ?? '';
    const savedEmail = user?.primaryEmailAddress?.emailAddress ?? '';
    const [firstName, setFirstName] = useState(savedName);
    const [emailAddress, setEmailAddress] = useState(savedEmail);
    const [code, setCode] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);
    const { isBusy, error, run, clearError } = usePendingAction();
    // A ref, because the code is sent before a render could pass the address on.
    const newEmailRef = useRef<EmailAddress | null>(null);
    const codeEmail = useCodeEmail(async () => {
        await newEmailRef.current?.prepareVerification({ strategy: 'email_code' });
        return { error: null };
    });

    const isNameChanged = firstName.trim() !== savedName;
    const isEmailChanged = !isSameEmail(emailAddress, savedEmail);

    /** Clerk refuses to add an address twice, so an earlier try is continued. */
    async function findOrAddEmail(user: User): Promise<EmailAddress> {
        const known = [newEmailRef.current, ...user.emailAddresses].find(email => email && isSameEmail(email.emailAddress, emailAddress));
        return known ?? user.createEmailAddress({ email: emailAddress.trim() });
    }

    async function finish(user: User, email: EmailAddress) {
        await user.update({ primaryEmailAddressId: email.id });
        onSaved();
        return null;
    }

    function save() {
        run(async () => {
            if (!user) return new Error('There is no signed-in user.');
            if (isNameChanged) await user.update({ firstName: firstName.trim() });
            if (!isEmailChanged) {
                onSaved();
                return null;
            }
            const email = await findOrAddEmail(user);
            newEmailRef.current = email;
            if (email.verification.status === 'verified') return finish(user, email);
            const sendError = await codeEmail.send();
            if (!sendError) {
                setCode('');
                setIsVerifying(true);
            }
            return sendError;
        });
    }

    function verify() {
        run(async () => {
            const email = newEmailRef.current;
            if (!user || !email) return new Error('There is no address to verify.');
            // After a failed `finish` the code is used up, but the address is already verified.
            if (email.verification.status !== 'verified') newEmailRef.current = await email.attemptVerification({ code: code.trim() });
            if (newEmailRef.current?.verification.status !== 'verified') {
                return new UnfinishedAuthError('We could not verify that address. Ask for a new code, then try again.');
            }
            return finish(user, newEmailRef.current);
        });
    }

    function editEmail() {
        clearError();
        setIsVerifying(false);
    }

    return {
        firstName, setFirstName,
        emailAddress, setEmailAddress,
        code, setCode,
        codeEmail, isVerifying, isBusy, error,
        hasPassword: user?.passwordEnabled ?? false,
        canSave: (isNameChanged || isEmailChanged) && (emailAddress.trim() !== '' || savedEmail === '') && !isBusy,
        save, verify, editEmail,
    };
}
