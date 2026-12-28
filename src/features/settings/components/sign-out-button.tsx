import { Text, TouchableOpacity } from 'react-native';

export function SignOutButton({ disabled, onPress }: { disabled: boolean; onPress: () => void }) {
    return (
        <TouchableOpacity accessibilityRole="button" disabled={disabled} accessibilityState={{ disabled }} onPress={onPress}
            className="mt-5 min-h-[53px] items-center justify-center rounded-button border border-studio-border bg-studio-card">
            <Text className="text-body font-semibold text-studio-error">Sign out</Text>
        </TouchableOpacity>
    );
}
