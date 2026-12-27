import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

type CountStepperProps = {
    title: string;
    description: string;
    /** What is counted: completes the labels "Fewer …" and "More …". */
    unit: string;
    count: number;
    limits: { min: number; max: number };
    onAdd: () => void;
    onRemove: () => void;
};

export function CountStepper({ title, description, unit, count, limits, onAdd, onRemove }: CountStepperProps) {
    return (
        <View className="flex-row items-center justify-between gap-3 bg-white rounded-2xl border border-studio-border p-4 mb-6">
            <View className="flex-1">
                <Text className="text-base font-semibold text-studio-main">{title}</Text>
                <Text className="text-xs text-studio-muted mt-1">{description}</Text>
            </View>
            <StepButton label={`Fewer ${unit}`} icon="remove" disabled={count <= limits.min} onPress={onRemove} />
            <Text className="text-xl font-bold text-studio-primary">{count}</Text>
            <StepButton label={`More ${unit}`} icon="add" disabled={count >= limits.max} onPress={onAdd} />
        </View>
    );
}

type StepButtonProps = { label: string; icon: 'add' | 'remove'; disabled: boolean; onPress: () => void };

function StepButton({ label, icon, disabled, onPress }: StepButtonProps) {
    return (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled}
            onPress={onPress} className="w-11 h-11 border border-studio-border rounded-xl items-center justify-center" style={{ opacity: disabled ? 0.4 : 1 }}>
            <Ionicons name={icon} size={20} color={colors.primary} />
        </TouchableOpacity>
    );
}
