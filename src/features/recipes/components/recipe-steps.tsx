import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';
import type { CookingSteps } from '../hooks/use-cooking-steps';
import type { Recipe } from '../types';

type RecipeWithSteps = Pick<Recipe, 'instructions' | 'ingridents' | 'substitutions' | 'original_servings'>;
type RecipeStepsProps = { recipe: RecipeWithSteps; cooking: CookingSteps };

/** The steps in order. Pressing one checks or unchecks it. */
export function RecipeSteps({ recipe, cooking }: RecipeStepsProps) {
    const { instructions, original_servings: originalServings } = recipe;
    const { checkedSteps, isRestored, toggleStep } = cooking;
    if (instructions.length === 0) return <Text className="py-4 text-supporting text-studio-muted">No instructions provided.</Text>;
    return (
        <View>
            {describeSwaps(recipe).map(note => (
                <Text key={note} className="py-2 text-supporting text-studio-muted">{note}</Text>
            ))}
            {originalServings != null && (
                <Text className="py-2 text-supporting text-studio-muted">
                    {`Amounts and times in these steps are for ${originalServings} ${originalServings === 1 ? 'serving' : 'servings'}. Use the quantities under Ingredients.`}
                </Text>
            )}
            {[...instructions].sort((a, b) => a.step - b.step).map((instruction, position) => (
                <StepRow key={`${instruction.step}-${position}`} instruction={instruction} isChecked={checkedSteps.includes(position)}
                    isDisabled={!isRestored} onToggle={() => toggleStep(position)} />
            ))}
            <Text accessibilityLiveRegion="polite" className="pt-4 text-supporting text-studio-muted">
                {checkedSteps.length === instructions.length ? 'All steps done.' : 'Press a step when it is done.'}
            </Text>
        </View>
    );
}

/** The steps are not rewritten after a swap, so say what to use instead. */
function describeSwaps({ ingridents, substitutions = [] }: RecipeWithSteps): string[] {
    return substitutions.flatMap(({ position, original }) => {
        const substitute = ingridents[position];
        return substitute ? [`Use ${substitute.name} where the steps say ${original.name}. Times may differ, so check that it is cooked through.`] : [];
    });
}

type StepRowProps = { instruction: Recipe['instructions'][number]; isChecked: boolean; isDisabled: boolean; onToggle: () => void };

function StepRow({ instruction: { step, description }, isChecked, isDisabled, onToggle }: StepRowProps) {
    return (
        <TouchableOpacity accessibilityRole="checkbox" accessibilityLabel={`Step ${step}: ${description}`}
            accessibilityState={{ checked: isChecked, disabled: isDisabled }} disabled={isDisabled} onPress={onToggle}
            className="flex-row items-start gap-3 border-b border-studio-border py-4">
            <View className="min-w-[34px] min-h-[34px] rounded-full bg-studio-soft items-center justify-center">
                {isChecked
                    ? <Ionicons name="checkmark" size={20} color={colors.primary} />
                    : <Text className="text-supporting font-bold text-studio-primary">{step}</Text>}
            </View>
            <Text className="flex-1 pt-1 text-body text-studio-main">{description}</Text>
        </TouchableOpacity>
    );
}
