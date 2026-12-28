import { ErrorNotice } from '@/components/error-notice';
import { useUnits } from '@/src/lib/units';
import { WEIGHT_FORMS } from '../domain/body-units';
import type { PlanBlockReason } from '../domain/plan-eligibility';

const NO_TARGETS_HINT = 'You can still plan your meals without targets.';

const NOTICES: Record<Exclude<PlanBlockReason, 'invalid-weight'>, { title: string; message: string; hint?: string }> = {
    'invalid-details': {
        title: 'Some details are missing',
        message: 'Go back to “A little about you” and check your answers.',
    },
    minor: {
        title: 'Targets are for adults',
        message: 'For ages 14–17, we skip adult calorie and weight targets. A doctor or dietitian can help you plan for growth.',
        hint: NO_TARGETS_HINT,
    },
    'low-goal-bmi': {
        title: 'Choose a different goal',
        message: 'Your goal is below the adult BMI screening range. Choose a different goal or speak with a doctor.',
        hint: NO_TARGETS_HINT,
    },
    'low-current-bmi': {
        title: 'Speak with a clinician first',
        message: 'Your current BMI is below 18.5. Ask a clinician to help you set a goal.',
        hint: NO_TARGETS_HINT,
    },
    'very-low-calories': {
        title: 'This target is too low',
        message: 'The estimate falls below 1,000 kcal a day. A slower pace or a different goal may help. Ask a clinician before proceeding.',
        hint: NO_TARGETS_HINT,
    },
    'low-calories': {
        title: 'This target needs a review',
        message: 'The estimate is 1,200 kcal a day or less. A slower pace or a different goal may help. Ask a clinician before proceeding.',
        hint: NO_TARGETS_HINT,
    },
};

export function PlanBlockedNotice({ reason }: { reason: PlanBlockReason }) {
    const { unit, limits } = WEIGHT_FORMS[useUnits()];
    if (reason === 'invalid-weight') {
        return <ErrorNotice title="Check your weights" message={`Enter a current and goal weight between ${limits.min} and ${limits.max} ${unit}.`} />;
    }
    return <ErrorNotice {...NOTICES[reason]} />;
}
