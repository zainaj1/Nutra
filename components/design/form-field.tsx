import colors from '@/constants/studio-colors.json';
import type { Ref } from 'react';
import { Text, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

type FormFieldProps = TextInputProps & { label: string; error?: string; ref?: Ref<TextInputInstance> };

/** A labelled text box, tall when it takes several lines. */
export function FormField({ label, error, multiline = false, ...inputProps }: FormFieldProps) {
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
