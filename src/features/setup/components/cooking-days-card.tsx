import { Text, View } from 'react-native';
import { COOKING_DAYS } from '../domain/meal-options';
import { OptionTile } from './option-tile';

export function CookingDaysCard({ selectedDays, onToggle }: { selectedDays: string[]; onToggle: (day: string) => void }) {
    const letters = COOKING_DAYS.filter(day => selectedDays.includes(day.name)).map(day => day.letter);
    return (
        <View className="bg-white rounded-2xl border border-studio-border p-4 mb-6">
            <View className="flex-row justify-between gap-1 w-full">
                {COOKING_DAYS.map(day => (
                    <OptionTile key={day.name} label={day.letter} accessibilityLabel={day.name}
                        selected={selectedDays.includes(day.name)} onPress={() => onToggle(day.name)} />
                ))}
            </View>
            <Text className="text-xs text-studio-muted mt-4">
                {letters.length ? `${letters.length} cooking days · ${letters.join(', ')}` : 'Choose the days you’d like to cook.'}
            </Text>
        </View>
    );
}
