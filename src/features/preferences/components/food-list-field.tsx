import colors from '@/constants/studio-colors.json';
import { Text, TextInput, View } from 'react-native';
import { findFoodListError } from '../domain/food-list';

type FoodListFieldProps = { label: string; hint: string; placeholder: string; value: string; onChange: (value: string) => void };

/** A text box for foods separated by commas. */
export function FoodListField({ label, hint, placeholder, value, onChange }: FoodListFieldProps) {
    const error = findFoodListError(value);
    return (
        <View className="mb-6">
            <Text className="text-base font-semibold text-studio-main mb-1">{label}</Text>
            <Text className="text-xs text-studio-muted mb-3">{hint}</Text>
            <TextInput
                accessibilityLabel={label}
                accessibilityHint={hint}
                autoCorrect={false}
                className="min-h-12 bg-white rounded-2xl border border-studio-border px-4 py-3 text-studio-main"
                onChangeText={onChange}
                placeholder={placeholder}
                placeholderTextColor={colors.textMuted}
                value={value}
            />
            {error && <Text accessibilityRole="alert" className="text-studio-error text-xs mt-2">{error}</Text>}
        </View>
    );
}
