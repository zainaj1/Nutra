import { PrivacyPolicyLink } from '@/components/privacy-policy-link';
import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

// Must match what the backend sends: app/recipes/models.py, RecipeModelInput. See also AI_PERMISSION_VERSION.
const SENT = [
    'Your allergies, diets and foods to avoid',
    'Foods and cuisines you like',
    'Servings, and nutrition targets for each meal',
    'Recipes you chose or skipped, and ingredients in your plan',
];
const NOT_SENT = ['Your name, email or account', 'Your weight, height, age or sex'];

/** What goes to OpenAI and what does not. */
export function AiDataUse() {
    return (
        <>
            <DataList title="Shared with OpenAI" icon="arrow-up-circle-outline" items={SENT} />
            <DataList title="Never shared" icon="lock-closed-outline" items={NOT_SENT} />
            <Text className="text-sm leading-5 text-studio-muted">
                OpenAI does not train its models with this data, and normally deletes it within 30 days. Read more in our <PrivacyPolicyLink />.
            </Text>
        </>
    );
}

function DataList({ title, icon, items }: { title: string; icon: 'arrow-up-circle-outline' | 'lock-closed-outline'; items: string[] }) {
    return (
        <View className="mb-4 rounded-2xl border border-studio-border bg-studio-card p-4">
            <Text accessibilityRole="header" className="mb-2 text-base font-semibold text-studio-main">{title}</Text>
            {items.map(item => (
                <View key={item} className="flex-row items-start gap-3 py-1.5">
                    <Ionicons name={icon} size={18} color={colors.primary} />
                    <Text className="flex-1 text-sm leading-5 text-studio-main">{item}</Text>
                </View>
            ))}
        </View>
    );
}
