import { ErrorNotice } from '@/components/error-notice';
import { Sheet } from '@/components/design/sheet';
import colors from '@/constants/studio-colors.json';
import type { ReactNode } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import type { PlanChangePreview } from '../api/plan-changes-api';
import { describeQuantityChange } from '../domain/describe-plan-change';
import type { PlanChangeProgress } from '../hooks/use-plan-change';

type PlanChangeSheetProps = {
    title: string;
    progress: PlanChangeProgress;
    confirmLabel: string;
    /** Shown above the preview, such as the choice it is for. */
    children?: ReactNode;
    renderPreview: (preview: PlanChangePreview) => ReactNode;
    onClose: () => void;
};

/** Shows what a change to the plan would do, and saves it only when the user confirms. */
export function PlanChangeSheet({ title, progress, confirmLabel, children, renderPreview, onClose }: PlanChangeSheetProps) {
    const { state, isSaving, saveError, confirm, retry } = progress;
    const canConfirm = state.kind === 'ready' && !isSaving;
    return (
        <Sheet visible title={title} onClose={onClose} closeDisabled={isSaving}>
            {children}
            {saveError && <Text accessibilityRole="alert" className="mb-4 text-supporting text-studio-error">{saveError}</Text>}
            {state.kind === 'unchanged' && (
                <Text className="text-supporting text-studio-muted">Choose another number to see what changes. Nothing is saved until you confirm.</Text>
            )}
            {state.kind === 'loading' && <ActivityIndicator accessibilityLabel="Working out the change" color={colors.primary} />}
            {state.kind === 'error' && (
                <ErrorNotice title="Preview unavailable" message={state.message} action={{ label: 'Retry', onPress: retry }} />
            )}
            {state.kind === 'ready' && renderPreview(state.preview)}
            <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: !canConfirm, busy: isSaving }} disabled={!canConfirm}
                onPress={confirm}
                className={`mt-5 min-h-[52px] items-center justify-center rounded-button bg-studio-primary ${canConfirm ? '' : 'opacity-50'}`}>
                <Text className="text-label font-semibold text-studio-card">{isSaving ? 'Updating…' : confirmLabel}</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: isSaving }} disabled={isSaving} onPress={onClose}
                className="mt-2 min-h-[44px] items-center justify-center">
                <Text className="text-label font-semibold text-studio-link">Cancel</Text>
            </TouchableOpacity>
        </Sheet>
    );
}

export function GroceryChanges({ groceries }: Pick<PlanChangePreview, 'groceries'>) {
    return (
        <View>
            <Text accessibilityRole="header" className="text-section font-bold text-studio-main">Grocery list</Text>
            {groceries.map(item => (
                <View key={item.id} className="flex-row justify-between gap-3 border-b border-studio-border py-3">
                    <Text className="flex-1 text-label font-semibold text-studio-main">{item.name}</Text>
                    <Text className="flex-shrink text-supporting text-studio-main">{describeQuantityChange(item)}</Text>
                </View>
            ))}
        </View>
    );
}

/** The consequences in words. */
export function ChangeNotes({ notes }: { notes: string[] }) {
    return (
        <View accessibilityLiveRegion="polite" className="mt-4 rounded-button bg-studio-soft p-4 gap-2">
            {notes.map(note => <Text key={note} className="text-supporting text-studio-primary">{note}</Text>)}
        </View>
    );
}
