import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

type AuthButtonProps = {
    label: string;
    icon: ComponentProps<typeof Ionicons>['name'];
    onPress: () => void;
    disabled?: boolean;
    className?: string;
};

export function AuthButton({ label, icon, onPress, disabled, className = 'mb-2' }: AuthButtonProps) {
    return (
        <TouchableOpacity
            onPress={onPress}
            disabled={disabled}
            className={'rounded-xl py-4 px-4 shadow-sm bg-studio-primary ' + className}
            activeOpacity={0.8}
        >
            <View className="flex-row items-center justify-center">
                <Ionicons name={icon} size={20} color="white" />
                <Text className="text-white font-semibold text-lg ml-2">{label}</Text>
            </View>
        </TouchableOpacity>
    );
}
