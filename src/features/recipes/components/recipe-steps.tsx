import { Text, View } from 'react-native';
import type { Recipe } from '../types';

export function RecipeSteps({ instructions }: { instructions: Recipe['instructions'] }) {
    if (instructions.length === 0) return <Text className="py-4 text-supporting text-studio-muted">No instructions provided.</Text>;
    return (
        <View className="gap-5 pt-3">
            {[...instructions].sort((a, b) => a.step - b.step).map((instruction, index) => (
                <View key={`${instruction.step}-${index}`} className="flex-row items-start gap-3">
                    <View className="min-w-[34px] min-h-[34px] rounded-full bg-studio-soft items-center justify-center">
                        <Text className="text-supporting font-bold text-studio-primary">{instruction.step}</Text>
                    </View>
                    <Text className="flex-1 pt-1 text-body text-studio-main">{instruction.description}</Text>
                </View>
            ))}
        </View>
    );
}
