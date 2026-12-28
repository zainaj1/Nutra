import { FormField } from '@/components/design/form-field';
import { PageHeader } from '@/components/design/page-header';
import { SetupPage } from '@/components/design/setup-page';
import { SetupContinueButton } from '@/components/setup-continue-button';
import { useFocusFirstError } from '@/src/lib/use-focus-first-error';
import { useRef } from 'react';
import { Text, View, type TextInputInstance } from 'react-native';
import { MAX_NAME_LENGTH } from '../domain/recipe-form';
import { useRecipeForm } from '../hooks/use-recipe-form';

export function RecipeForm({ onSaved }: { onSaved: () => void }) {
    const { text, setField, errors, saveError, isSaving, save } = useRecipeForm(onSaved);
    const name = useRef<TextInputInstance>(null);
    const servings = useRef<TextInputInstance>(null);
    const ingredients = useRef<TextInputInstance>(null);
    const instructions = useRef<TextInputInstance>(null);
    useFocusFirstError([
        { message: errors.name ?? null, input: name }, { message: errors.servings ?? null, input: servings },
        { message: errors.ingredients ?? null, input: ingredients }, { message: errors.instructions ?? null, input: instructions },
    ]);

    const fieldProps = (field: keyof typeof text) => ({
        value: text[field], onChangeText: (value: string) => setField(field, value), error: errors[field], editable: !isSaving,
    });
    const footer = (
        <>
            {saveError && <Text accessibilityRole="alert" className="mb-3 text-supporting text-studio-error">{saveError}</Text>}
            <SetupContinueButton label={isSaving ? 'Saving...' : 'Save recipe'} icon="checkmark" disabled={isSaving} onPress={save} />
        </>
    );
    return (
        <SetupPage footer={footer}>
            <PageHeader title="New recipe" subtitle="Save a personal recipe without changing your plan." />
            <View className="gap-5">
                <FormField ref={name} label="Recipe name" placeholder="e.g. Lemon couscous" maxLength={MAX_NAME_LENGTH} {...fieldProps('name')} />
                <FormField ref={servings} label="Servings" keyboardType="number-pad" {...fieldProps('servings')} />
                <FormField ref={ingredients} label="Ingredients" placeholder="One ingredient and quantity per line" multiline {...fieldProps('ingredients')} />
                <FormField ref={instructions} label="Instructions" placeholder="One step per line" multiline {...fieldProps('instructions')} />
            </View>
        </SetupPage>
    );
}
