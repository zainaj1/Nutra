import { ConfirmDialog } from '@/components/design/confirm-dialog';
import { Text, TouchableOpacity } from 'react-native';
import { useDeleteAccount } from '../hooks/use-delete-account';

/** A button that deletes the user's account after they confirm it. */
export function DeleteAccount({ onDeleted }: { onDeleted: () => void }) {
    const deletion = useDeleteAccount(onDeleted);
    return (
        <>
            <TouchableOpacity accessibilityRole="button" onPress={deletion.ask} className="mt-6 min-h-[44px] items-center justify-center px-6">
                <Text className="font-semibold text-studio-error">Delete account</Text>
            </TouchableOpacity>
            <ConfirmDialog visible={deletion.isConfirming} title="Delete your account?" actionName="deleting account"
                message="This permanently deletes your account, plans, recipes, groceries, meal history, preferences and feedback. This cannot be undone."
                confirmLabel="Yes, delete my account" runningLabel="Deleting…"
                isRunning={deletion.isRunning} error={deletion.error} onCancel={deletion.cancel} onConfirm={deletion.confirm} />
        </>
    );
}
