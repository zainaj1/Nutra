import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

type AuthButtonProps = {
    label: string;
    icon: ComponentProps<typeof Ionicons>['name'];
    onPress: () => void;
    disabled?: boolean;
    /** The request is running: shows a spinner and ignores taps. */
    isBusy?: boolean;
    className?: string;
};

export function AuthButton({ label, icon, onPress, disabled = false, isBusy = false, className = 'mb-2' }: AuthButtonProps) {
    const isDisabled = disabled || isBusy;
    return (
        <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled: isDisabled, busy: isBusy }}
            onPress={onPress}
            disabled={isDisabled}
            className={'rounded-xl py-4 px-4 shadow-sm bg-studio-primary ' + (isBusy ? 'opacity-60 ' : '') + className}
            activeOpacity={0.8}
        >
            <View className="flex-row items-center justify-center">
                {isBusy ? <ActivityIndicator size="small" color="white" /> : <Ionicons name={icon} size={20} color="white" />}
                <Text className="text-white font-semibold text-lg ml-2">{label}</Text>
            </View>
        </TouchableOpacity>
    );
}
