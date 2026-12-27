import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, Ref } from 'react';
import { Text, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

type AuthTextFieldProps = TextInputProps & {
    label: string;
    icon: ComponentProps<typeof Ionicons>['name'];
    error?: string | null;
    ref?: Ref<TextInputInstance>;
    /** Space around the whole field. */
    className?: string;
};

export function AuthTextField({ label, icon, error, className, ...inputProps }: AuthTextFieldProps) {
    return (
        <View className={className}>
            <Text className="text-sm font-medium text-studio-main mb-2">{label}</Text>
            <View className={'flex-row items-center bg-studio-cream rounded-xl px-4 py-4 border '
                + (error ? 'border-studio-error' : 'border-studio-border')}>
                <Ionicons name={icon} size={20} color={colors.textMuted} />
                <TextInput accessibilityLabel={label} placeholderTextColor={colors.textMuted}
                    className="flex-1 ml-3 text-studio-main" {...inputProps} />
            </View>
            <AuthError message={error} />
        </View>
    );
}

/** A problem with one field, or with the whole form. Read aloud when it appears. */
export function AuthError({ message, className = 'mt-2' }: { message?: string | null; className?: string }) {
    if (!message) return null;
    return (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" className={'text-studio-error text-sm ' + className}>
            {message}
        </Text>
    );
}
