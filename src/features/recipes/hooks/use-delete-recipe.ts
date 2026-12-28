import { describeError } from '@/src/lib/describe-error';
import { useAuth } from '@clerk/expo';
import { useState } from 'react';
import { deletePersonalRecipe } from '../api/personal-recipes-api';

/** Deletes one of the user's own recipes, after a question. */
export function useDeleteRecipe(id: string, onDeleted: () => void) {
    const { getToken } = useAuth();
    const [isConfirming, setIsConfirming] = useState(false);
    const [isRunning, setIsRunning] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function confirm() {
        setIsRunning(true);
        setError(null);
        try {
            await deletePersonalRecipe(getToken, id);
            onDeleted();
        } catch (reason) {
            setError(describeError(reason));
            setIsRunning(false);
        }
    }

    function ask() {
        setError(null);
        setIsConfirming(true);
    }

    return { isConfirming, isRunning, error, ask, cancel: () => setIsConfirming(false), confirm };
}
