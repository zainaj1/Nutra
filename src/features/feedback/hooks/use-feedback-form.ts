import { describeError } from '@/src/lib/describe-error';
import { useAuth } from '@clerk/expo';
import { randomUUID } from 'expo-crypto';
import { useRef, useState } from 'react';
import { sendFeedback, type Ease } from '../api/feedback-api';

/** Feedback that is sent only from its preview. */
export function useFeedbackForm() {
    const { getToken } = useAuth();
    // Kept for a second try, so that a lost reply cannot send the feedback twice.
    const [id] = useState(() => randomUUID());
    const [ease, setEase] = useState<Ease | null>(null);
    const [comment, setComment] = useState('');
    const [step, setStep] = useState<'writing' | 'preview' | 'sending' | 'sent'>('writing');
    const [error, setError] = useState<string | null>(null);
    // State updates arrive too late to stop a double press.
    const inFlight = useRef(false);

    async function send() {
        if (inFlight.current) return;
        inFlight.current = true;
        setStep('sending');
        setError(null);
        try {
            await sendFeedback(getToken, id, { ease, comment: comment.trim() });
            setStep('sent');
        } catch (reason) {
            setError(describeError(reason));
            setStep('preview');
        } finally {
            inFlight.current = false;
        }
    }

    function showPreview() {
        setError(null);
        setStep('preview');
    }

    return {
        ease, comment, setComment, step, error, showPreview, send,
        /** The rating is optional, so choosing it again takes it back. */
        chooseEase: (chosen: Ease) => setEase(current => current === chosen ? null : chosen),
        canPreview: ease !== null || comment.trim() !== '',
        closePreview: () => setStep('writing'),
    };
}
