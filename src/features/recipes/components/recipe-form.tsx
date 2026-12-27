import { PageHeader } from '@/components/design/page-header';
import { SetupPage } from '@/components/design/setup-page';
import { SetupContinueButton } from '@/components/setup-continue-button';
import colors from '@/constants/studio-colors.json';
import { useFocusFirstError } from '@/src/lib/use-focus-first-error';
import { useRef, type Ref } from 'react';
import { Text, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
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

type FormFieldProps = TextInputProps & { label: string; error?: string; ref: Ref<TextInputInstance> };

function FormField({ label, error, multiline = false, ...inputProps }: FormFieldProps) {
    return (
        <View className="gap-2">
            <Text className="text-label font-semibold text-studio-main">{label}</Text>
            <TextInput accessibilityLabel={label} placeholderTextColor={colors.textMuted} multiline={multiline}
                textAlignVertical={multiline ? 'top' : 'center'}
                className={`rounded-control border bg-studio-card px-4 py-3 text-body text-studio-main ${multiline ? 'min-h-[120px]' : 'min-h-[50px]'} `
                    + (error ? 'border-studio-error' : 'border-studio-inputBorder')} {...inputProps} />
            {error && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" className="text-supporting text-studio-error">{error}</Text>}
        </View>
    );
}
