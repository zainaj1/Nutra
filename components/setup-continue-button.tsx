import { Ionicons } from '@expo/vector-icons';
import { Link, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { Text, TouchableOpacity } from 'react-native';

type SetupContinueButtonProps = {
    href?: Href;
    label?: string;
    disabled?: boolean;
    replace?: boolean;
    accessibilityLabel?: string;
    onPress?: () => void | Promise<void>;
    icon?: ComponentProps<typeof Ionicons>['name'];
};

export function SetupContinueButton({
    href,
    label = 'Continue',
    disabled = false,
    replace = false,
    accessibilityLabel = label,
    onPress,
    icon = 'arrow-forward',
}: SetupContinueButtonProps) {
    const button = (
        <TouchableOpacity
            activeOpacity={0.85}
            className={
                "bg-studio-primary rounded-2xl py-4 flex-row gap-3 items-center justify-center shadow-sm " +
                (disabled ? "opacity-50" : "opacity-100")
            }
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ disabled }}
            onPress={onPress}
        >
            <Text className="text-white font-bold text-base">
                {label}
            </Text>
            <Ionicons name={icon} size={19} color="white" />
        </TouchableOpacity>
    );
    return href ? <Link href={href} replace={replace} push={!replace} asChild>{button}</Link> : button;
}
