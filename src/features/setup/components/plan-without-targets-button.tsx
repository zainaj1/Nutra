import { Text, TouchableOpacity } from 'react-native';

type PlanWithoutTargetsButtonProps = {
    /** Any save is running, so the button cannot be pressed. */
    isSaving: boolean;
    /** The running save is this button's own. */
    isTurningOff: boolean;
    onPress: () => void;
};

/** The second choice under a setup step's main button. */
export function PlanWithoutTargetsButton({ isSaving, isTurningOff, onPress }: PlanWithoutTargetsButtonProps) {
    return (
        <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ disabled: isSaving, busy: isTurningOff }}
            disabled={isSaving}
            onPress={onPress}
            className="items-center px-4 py-3"
        >
            <Text className="text-sm font-semibold text-studio-primary">{isTurningOff ? 'Saving...' : 'Plan meals without targets'}</Text>
        </TouchableOpacity>
    );
}
