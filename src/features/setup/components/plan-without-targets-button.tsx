import { Text, TouchableOpacity } from 'react-native';

type PlanWithoutTargetsButtonProps = { isSaving: boolean; onPress: () => void };

/** The second choice under a setup step's main button. */
export function PlanWithoutTargetsButton({ isSaving, onPress }: PlanWithoutTargetsButtonProps) {
    return (
        <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ disabled: isSaving, busy: isSaving }}
            disabled={isSaving}
            onPress={onPress}
            className="items-center px-4 py-3"
        >
            <Text className="text-sm font-semibold text-studio-primary">{isSaving ? 'Saving...' : 'Plan meals without targets'}</Text>
        </TouchableOpacity>
    );
}
