import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { ALLERGENS, DIETS, HALAL_DIET } from '../domain/food-options';
import { toggled, type PreferencesDraft } from '../domain/preferences-draft';
import { FoodListField } from './food-list-field';
import { OptionChips } from './option-chips';

type FoodPreferencesFormProps = { draft: PreferencesDraft; onChange: (changes: Partial<PreferencesDraft>) => void };

export function FoodPreferencesForm({ draft, onChange }: FoodPreferencesFormProps) {
    return (
        <>
            <OptionChips label="Allergies" options={ALLERGENS} selected={draft.allergies}
                onToggle={id => onChange({ allergies: toggled(draft.allergies, id) })} />
            <LabelReminder />
            <OptionChips label="Dietary restrictions" options={DIETS} selected={draft.diets}
                onToggle={id => onChange({ diets: toggled(draft.diets, id) })} />
            {draft.diets.includes(HALAL_DIET) && (
                <Text className="text-xs text-studio-muted -mt-3 mb-6">
                    We leave out pork and alcohol. Please choose halal-certified meat yourself.
                </Text>
            )}
            <FoodListField label="Excluded ingredients" hint="We never use these. Separate them with commas."
                placeholder="Mushrooms, cilantro" value={draft.excluded} onChange={excluded => onChange({ excluded })} />
            <FoodListField label="Preferred ingredients" hint="We use these when they fit."
                placeholder="Chicken, berries" value={draft.liked} onChange={liked => onChange({ liked })} />
            <FoodListField label="Favourite cuisines" hint="We lean towards these."
                placeholder="Mediterranean, Thai" value={draft.cuisines} onChange={cuisines => onChange({ cuisines })} />
        </>
    );
}

function LabelReminder() {
    return (
        <View className="flex-row gap-3 rounded-2xl bg-studio-soft p-4 mb-6">
            <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
            <Text className="flex-1 text-sm text-studio-main">
                We check ingredient names, but can’t guarantee a recipe is allergen-free. Always check ingredients and labels.
            </Text>
        </View>
    );
}
