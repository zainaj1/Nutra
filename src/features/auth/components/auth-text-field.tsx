import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';

type AuthTextFieldProps = TextInputProps & {
    label: string;
    icon: ComponentProps<typeof Ionicons>['name'];
    /** Space around the whole field. */
    className?: string;
    /** Shown inside the box, after the input. */
    children?: ReactNode;
};

export function AuthTextField({ label, icon, className, children, ...inputProps }: AuthTextFieldProps) {
    return (
        <View className={className}>
            <Text className="text-sm font-medium text-studio-main mb-2">{label}</Text>
            <View className="flex-row items-center bg-studio-cream rounded-xl px-4 py-4 border border-studio-border">
                <Ionicons name={icon} size={20} color={colors.textMuted} />
                <TextInput className="flex-1 ml-3 text-studio-main" {...inputProps} />
                {children}
            </View>
        </View>
    );
}

export function FieldError({ error }: { error?: { message: string } | null }) {
    return error ? <Text className="text-studio-error text-xs -mt-2">{error.message}</Text> : null;
}
