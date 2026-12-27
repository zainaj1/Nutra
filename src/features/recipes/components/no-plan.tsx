import { ErrorNotice } from '@/components/error-notice';
import { useTargetsStatus } from '../hooks/use-targets-status';
import { EmptyWeek } from './empty-week';
import { FirstPlanIntro } from './first-plan-intro';
import { RecipesLoading } from './recipes-loading';

export type NoPlanProps = {
    /** Go through all of setup. */
    onSetUp: () => void;
    /** Plan a week with the targets chosen earlier. */
    onPlanWeek: (withoutTargets: boolean) => void;
};

/** Shown on Home without a plan: an introduction for new accounts, an empty week for the rest. */
export function NoPlan({ onSetUp, onPlanWeek }: NoPlanProps) {
    const { state, retry } = useTargetsStatus();
    if (state.kind === 'loading') return <RecipesLoading />;
    if (state.kind === 'error') {
        return <ErrorNotice title="Account unavailable" message={state.message} action={{ label: 'Retry', onPress: retry }} />;
    }
    if (state.status === 'not_chosen') return <FirstPlanIntro onStart={onSetUp} />;
    return <EmptyWeek onPlanWeek={() => onPlanWeek(state.status === 'off')} onSetUp={onSetUp} />;
}
