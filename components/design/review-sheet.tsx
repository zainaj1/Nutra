import type { PropsWithChildren } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { SetupContinueButton } from '../setup-continue-button';
import { Sheet } from './sheet';

export type ReviewedChange = { label: string; before: string; after: string };

type ReviewSheetProps = PropsWithChildren<{
    title: string;
    changes: ReviewedChange[];
    saveLabel: string;
    isSaving: boolean;
    error?: string | null;
    onSave: () => void;
    onCancel: () => void;
}>;

/** Shows old and new values side by side, and saves only after the user agrees. `children` explain what follows. */
export function ReviewSheet({ title, changes, saveLabel, isSaving, error, onSave, onCancel, children }: ReviewSheetProps) {
    return (
        <Sheet visible title={title} onClose={onCancel} closeDisabled={isSaving}>
            {changes.map(({ label, before, after }, index) => (
                <View key={label} accessible accessibilityLabel={`${label}: from ${before} to ${after}`}
                    className={'flex-row justify-between gap-3 py-3 ' + (index > 0 ? 'border-t border-studio-border' : '')}>
                    <Text className="text-base font-semibold text-studio-main">{label}</Text>
                    <Text className="flex-1 text-right text-base text-studio-main">{`${before} → ${after}`}</Text>
                </View>
            ))}
            {children}
            {error && <Text accessibilityRole="alert" className="mb-3 text-studio-error">{error}</Text>}
            <SetupContinueButton label={isSaving ? 'Saving...' : saveLabel} icon="checkmark" disabled={isSaving} onPress={onSave} />
            <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: isSaving }} disabled={isSaving}
                onPress={onCancel} className="min-h-[44px] items-center justify-center pt-2">
                <Text className="text-base font-semibold text-studio-primary">Cancel</Text>
            </TouchableOpacity>
        </Sheet>
    );
}
