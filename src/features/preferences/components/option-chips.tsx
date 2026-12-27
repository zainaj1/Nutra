import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';
import type { FoodOption } from '../domain/food-options';

type OptionChipsProps = { label: string; options: readonly FoodOption[]; selected: string[]; onToggle: (id: string) => void };

/** A labelled group of choices. Any number can be selected. */
export function OptionChips({ label, options, selected, onToggle }: OptionChipsProps) {
    return (
        <View className="mb-6">
            <Text className="text-base font-semibold text-studio-main mb-3">{label}</Text>
            <View className="flex-row flex-wrap gap-2">
                {options.map(option => (
                    <Chip key={option.id} label={option.label} isSelected={selected.includes(option.id)} onPress={() => onToggle(option.id)} />
                ))}
            </View>
        </View>
    );
}

function Chip({ label, isSelected, onPress }: { label: string; isSelected: boolean; onPress: () => void }) {
    return (
        <TouchableOpacity
            accessibilityRole="checkbox"
            accessibilityLabel={label}
            accessibilityState={{ checked: isSelected }}
            onPress={onPress}
            className={'min-h-11 flex-row items-center gap-1 rounded-full border px-4 '
                + (isSelected ? 'bg-studio-soft border-studio-primary' : 'bg-white border-studio-border')}
        >
            {isSelected && <Ionicons name="checkmark" size={16} color={colors.primary} />}
            <Text className={'text-sm font-semibold ' + (isSelected ? 'text-studio-primary' : 'text-studio-main')}>{label}</Text>
        </TouchableOpacity>
    );
}
