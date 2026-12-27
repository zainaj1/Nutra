import colors from '@/constants/studio-colors.json';
import { ActivityIndicator, Text, TouchableOpacity } from 'react-native';

type SignOutButtonProps = { isSigningOut: boolean; disabled: boolean; onPress: () => void };

export function SignOutButton({ isSigningOut, disabled, onPress }: SignOutButtonProps) {
    return (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Sign out" disabled={disabled}
            accessibilityState={{ disabled }} onPress={onPress}
            className="mt-5 min-h-[53px] flex-row items-center justify-center gap-3 rounded-button border border-studio-border bg-studio-card">
            {isSigningOut && <ActivityIndicator color={colors.error} />}
            <Text className="text-body font-semibold text-studio-error">{isSigningOut ? 'Signing out…' : 'Sign out'}</Text>
        </TouchableOpacity>
    );
}
