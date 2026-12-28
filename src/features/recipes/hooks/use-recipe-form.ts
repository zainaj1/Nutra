import { describeError } from '@/src/lib/describe-error';
import { useAuth } from '@clerk/expo';
import { randomUUID } from 'expo-crypto';
import { useRef, useState } from 'react';
import { savePersonalRecipe } from '../api/personal-recipes-api';
import { checkRecipe, type RecipeFormErrors, type RecipeFormText } from '../domain/recipe-form';

const EMPTY_FORM: RecipeFormText = { name: '', servings: '2', ingredients: '', instructions: '' };

/** A new recipe that the user is writing. The text stays in the form after every kind of failure. */
export function useRecipeForm(onSaved: () => void) {
    const { getToken } = useAuth();
    // Kept for a second try, so that a lost reply cannot save the recipe twice.
    const [id] = useState(() => randomUUID());
    const [text, setText] = useState(EMPTY_FORM);
    // Checked only on Save: a message that changes while the user types would move the cursor to another field.
    const [errors, setErrors] = useState<RecipeFormErrors>({});
    const [saveError, setSaveError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    // State updates arrive too late to stop a double press.
    const inFlight = useRef(false);

    async function save() {
        if (inFlight.current) return;
        const checked = checkRecipe(text);
        setSaveError(null);
        if ('errors' in checked) return setErrors(checked.errors);
        setErrors({});
        inFlight.current = true;
        setIsSaving(true);
        try {
            await savePersonalRecipe(getToken, { id, ...checked.entry });
            onSaved();
        } catch (error) {
            setSaveError(describeError(error));
        } finally {
            inFlight.current = false;
            setIsSaving(false);
        }
    }

    const setField = (field: keyof RecipeFormText, value: string) => setText(current => ({ ...current, [field]: value }));
    return { text, setField, errors, saveError, isSaving, save };
}
