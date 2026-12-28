import { ReviewSheet, type ReviewedChange } from '@/components/design/review-sheet';
import { Text, View } from 'react-native';

type PreferencesReviewSheetProps = {
    review: { changes: ReviewedChange[]; conflicts: string[] };
    isSaving: boolean;
    error?: string;
    onSave: () => void;
    onCancel: () => void;
};

export function PreferencesReviewSheet({ review: { changes, conflicts }, isSaving, error, onSave, onCancel }: PreferencesReviewSheetProps) {
    return (
        <ReviewSheet title="Review preferences" changes={changes} saveLabel="Save preferences" isSaving={isSaving} error={error}
            onSave={onSave} onCancel={onCancel}>
            {conflicts.length > 0 && <PlannedConflicts recipes={conflicts} />}
            <View className="my-4 rounded-2xl bg-studio-soft p-4">
                <Text className="text-sm leading-5 text-studio-primary">
                    New suggestions will use these settings. Planned recipes and grocery quantities stay as they are.
                </Text>
            </View>
        </ReviewSheet>
    );
}

function PlannedConflicts({ recipes }: { recipes: string[] }) {
    return (
        <View accessibilityRole="alert" className="mt-3 gap-1 rounded-2xl bg-studio-warningFill p-4">
            <Text className="text-sm font-bold text-studio-warningText">
                {recipes.length === 1 ? '1 planned recipe no longer fits' : `${recipes.length} planned recipes no longer fit`}
            </Text>
            {recipes.map(name => <Text key={name} className="text-sm leading-5 text-studio-warningText">{name}</Text>)}
            <Text className="mt-1 text-sm leading-5 text-studio-warningText">
                We won’t replace them for you. Swap the ingredient or choose another recipe before you cook.
            </Text>
        </View>
    );
}
