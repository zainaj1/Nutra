import { ReviewSheet } from '@/components/design/review-sheet';
import { formatWhole } from '@/src/lib/format-whole';
import { Text, View } from 'react-native';
import { ESTIMATE_DISCLAIMER } from '../domain/health-copy';
import type { TargetChange } from '../domain/target-change';

type TargetReviewSheetProps = {
    changes: TargetChange[];
    isSaving: boolean;
    error: string | null;
    onConfirm: () => void;
    onCancel: () => void;
};

/** Asks before saved targets are replaced. */
export function TargetReviewSheet({ changes, isSaving, error, onConfirm, onCancel }: TargetReviewSheetProps) {
    const rows = changes.map(({ label, unit, before, after }) => ({ label, before: formatWhole(before), after: `${formatWhole(after)} ${unit}` }));
    return (
        <ReviewSheet title="Review targets" changes={rows} saveLabel="Save targets" isSaving={isSaving} error={error}
            onSave={onConfirm} onCancel={onCancel}>
            <View className="my-4 rounded-2xl bg-studio-soft p-4">
                <Text className="text-sm leading-5 text-studio-primary">
                    These targets will update your daily progress. Locked meals, groceries and logged meals stay as they are.
                </Text>
            </View>
            <Text className="mb-4 text-sm leading-5 text-studio-muted">{ESTIMATE_DISCLAIMER}</Text>
        </ReviewSheet>
    );
}
