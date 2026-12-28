import { ConfirmDialog } from '@/components/design/confirm-dialog';
import { FormField } from '@/components/design/form-field';
import { PageHeader } from '@/components/design/page-header';
import { SegmentedControl } from '@/components/design/segmented-control';
import { SetupPage } from '@/components/design/setup-page';
import { SetupContinueButton } from '@/components/setup-continue-button';
import { Text, View } from 'react-native';
import type { Ease, Feedback } from '../api/feedback-api';
import { useFeedbackForm } from '../hooks/use-feedback-form';

const EASE_LABELS: Record<Ease, string> = { easy: 'Easy', okay: 'Okay', difficult: 'Difficult' };
const EASE_OPTIONS = (['easy', 'okay', 'difficult'] as const).map(value => ({ value, label: EASE_LABELS[value] }));
// The backend refuses anything longer.
const MAX_COMMENT_LENGTH = 2000;

export function FeedbackForm({ onDone }: { onDone: () => void }) {
    const form = useFeedbackForm();
    if (form.step === 'sent') {
        return (
            <SetupPage footer={<SetupContinueButton label="Done" icon="checkmark" onPress={onDone} />}>
                <View accessibilityLiveRegion="polite">
                    <PageHeader title="Thank you" subtitle="Your feedback was sent." />
                </View>
            </SetupPage>
        );
    }
    return (
        <>
            <SetupPage footer={<SetupContinueButton label="Preview feedback" disabled={!form.canPreview} onPress={form.showPreview} />}>
                <PageHeader title="How did planning feel?" subtitle="Answer either question. Nothing is sent until you confirm it." />
                <View className="gap-5">
                    <View className="gap-2">
                        <Text className="text-label font-semibold text-studio-main">Ease of use</Text>
                        <SegmentedControl question="Ease of use" options={EASE_OPTIONS} selected={form.ease} onSelect={form.chooseEase} />
                    </View>
                    <FormField label="What could be better?" multiline maxLength={MAX_COMMENT_LENGTH} value={form.comment} onChangeText={form.setComment} />
                </View>
            </SetupPage>
            <ConfirmDialog visible={form.step !== 'writing'} title="Send this feedback?" actionName="sending feedback"
                message={describeFeedback(form)} confirmLabel="Send feedback" runningLabel="Sending…"
                isRunning={form.step === 'sending'} error={form.error} onCancel={form.closePreview} onConfirm={form.send} />
        </>
    );
}

function describeFeedback({ ease, comment }: Feedback): string {
    return [
        `Ease of use: ${ease ? EASE_LABELS[ease] : 'not answered'}`,
        comment.trim() ? `“${comment.trim()}”` : 'No comment added.',
        'The Nutra team can see which account it came from.',
    ].join('\n\n');
}
