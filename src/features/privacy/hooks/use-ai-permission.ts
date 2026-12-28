import { useUser } from '@clerk/expo';
import { useRef, useState } from 'react';
import { allowsAi, newAiPermission, type AiPermission } from '../domain/ai-permission';

/**
 * Whether the user lets Nutra send their preferences to OpenAI. Kept in their Clerk account, so it follows them to another
 * device and is deleted with the account.
 */
export function useAiPermission() {
    const { user } = useUser();
    const [isSaving, setIsSaving] = useState(false);
    const isSavingRef = useRef(false);
    const [error, setError] = useState<string | null>(null);

    async function save(aiPermission: AiPermission | null) {
        if (!user || isSavingRef.current) return;
        isSavingRef.current = true;
        setIsSaving(true);
        setError(null);
        try {
            // Clerk merges this with the other settings, and removes a key that is null.
            await user.updateMetadata({ unsafeMetadata: { aiPermission } });
        } catch {
            setError('Could not save your choice. Check your connection and try again.');
        } finally {
            isSavingRef.current = false;
            setIsSaving(false);
        }
    }

    return {
        isLoading: !user,
        isAllowed: allowsAi(user?.unsafeMetadata?.aiPermission),
        isSaving,
        error,
        allow: () => { void save(newAiPermission(new Date())); },
        withdraw: () => { void save(null); },
    };
}
