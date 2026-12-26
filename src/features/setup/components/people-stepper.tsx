import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';
import { PEOPLE_LIMITS } from '../domain/setup-limits';

export function PeopleStepper({ people, onAdd, onRemove }: { people: number; onAdd: () => void; onRemove: () => void }) {
    return (
        <View className="flex-row items-center justify-between gap-3 bg-white rounded-2xl border border-studio-border p-4 mb-6">
            <View className="flex-1">
                <Text className="text-base font-semibold text-studio-main">How many people?</Text>
                <Text className="text-xs text-studio-muted mt-1">We’ll adjust the serving sizes.</Text>
            </View>
            <StepButton label="Fewer people" icon="remove" disabled={people <= PEOPLE_LIMITS.min} onPress={onRemove} />
            <Text className="text-xl font-bold text-studio-primary">{people}</Text>
            <StepButton label="More people" icon="add" disabled={people >= PEOPLE_LIMITS.max} onPress={onAdd} />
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
