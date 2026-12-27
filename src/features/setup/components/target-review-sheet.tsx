import { Sheet } from '@/components/design/sheet';
import { SetupContinueButton } from '@/components/setup-continue-button';
import { Text, TouchableOpacity, View } from 'react-native';
import { formatWhole } from '../domain/format-whole';
import { ESTIMATE_DISCLAIMER } from '../domain/health-copy';
import type { TargetChange } from '../domain/target-change';
import { SaveError } from './save-error';

type TargetReviewSheetProps = {
    changes: TargetChange[];
    isSaving: boolean;
    error: string | null;
    onConfirm: () => void;
    onCancel: () => void;
};

/** Asks before saved targets are replaced. */
export function TargetReviewSheet({ changes, isSaving, error, onConfirm, onCancel }: TargetReviewSheetProps) {
    return (
        <Sheet visible title="Review targets" onClose={onCancel} closeDisabled={isSaving}>
            {changes.map(({ label, unit, before, after }, index) => (
                <View key={label} accessible accessibilityLabel={`${label}: from ${formatWhole(before)} to ${formatWhole(after)} ${unit}`}
                    className={'flex-row justify-between gap-3 py-3 ' + (index > 0 ? 'border-t border-studio-border' : '')}>
                    <Text className="text-base font-semibold text-studio-main">{label}</Text>
                    <Text className="text-base text-studio-main">{`${formatWhole(before)} → ${formatWhole(after)} ${unit}`}</Text>
                </View>
            ))}
            <View className="my-4 rounded-2xl bg-studio-soft p-4">
                <Text className="text-sm leading-5 text-studio-primary">
                    These targets will update your daily progress. Locked meals, groceries and logged meals stay as they are.
                </Text>
            </View>
            <Text className="mb-4 text-sm leading-5 text-studio-muted">{ESTIMATE_DISCLAIMER}</Text>
            <SaveError message={error} />
            <SetupContinueButton label={isSaving ? 'Saving...' : 'Save targets'} icon="checkmark" disabled={isSaving} onPress={onConfirm} />
            <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: isSaving }} disabled={isSaving}
                onPress={onCancel} className="min-h-[44px] items-center justify-center pt-2">
                <Text className="text-base font-semibold text-studio-primary">Cancel</Text>
            </TouchableOpacity>
        </Sheet>
    );
}
