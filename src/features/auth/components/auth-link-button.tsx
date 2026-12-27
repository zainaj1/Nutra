import { Pressable, Text } from 'react-native';

type AuthLinkButtonProps = { label: string; accessibilityLabel?: string; disabled?: boolean; onPress: () => void };

export function AuthLinkButton({ label, accessibilityLabel, disabled = false, onPress }: AuthLinkButtonProps) {
    return (
        <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled }}
            disabled={disabled} onPress={onPress} className="py-3 px-6 rounded-lg items-center">
            <Text className={'font-semibold ' + (disabled ? 'text-studio-muted' : 'text-studio-primary')}>{label}</Text>
        </Pressable>
    );
}
