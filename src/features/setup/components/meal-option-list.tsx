import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';
import { MEAL_OPTIONS } from '../domain/meal-options';

export function MealOptionList({ selectedMeals, onToggle }: { selectedMeals: string[]; onToggle: (meal: string) => void }) {
    return (
        <View className="gap-3 mb-5">
            {MEAL_OPTIONS.map(meal => (
                <MealOption key={meal.name} meal={meal} selected={selectedMeals.includes(meal.name)} onPress={() => onToggle(meal.name)} />
            ))}
        </View>
    );
}

type MealOptionProps = { meal: typeof MEAL_OPTIONS[number]; selected: boolean; onPress: () => void };

function MealOption({ meal, selected, onPress }: MealOptionProps) {
    return (
        <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={meal.name}
            accessibilityState={{ selected }}
            onPress={onPress}
            className={'flex-row items-center gap-4 rounded-2xl border p-4 ' + (selected ? 'bg-studio-soft border-studio-primary' : 'bg-white border-studio-border')}
        >
            <View className="w-11 h-11 rounded-xl bg-studio-cream items-center justify-center">
                <Ionicons name={meal.icon} size={23} color={colors.primary} />
            </View>
            <View className="flex-1">
                <Text className="capitalize text-base font-bold text-studio-main">{meal.name}</Text>
                <Text className="text-xs text-studio-muted mt-1">{meal.description}</Text>
            </View>
            <Ionicons name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={23} color={selected ? colors.primary : colors.inputBorder} />
        </TouchableOpacity>
    );
}
