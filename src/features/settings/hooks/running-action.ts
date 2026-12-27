import { type RefObject, useEffect, useRef } from 'react';

export type PlanChange = 'end' | 'restart';

/**
 * The server action in progress. Each one changes the plan or its recipe cards, so only one may run.
 * A ref, not state: a second press can arrive before the buttons re-render as disabled.
 */
export type RunningActionRef = RefObject<'sync' | PlanChange | null>;

/** False after leaving the page or changing account, when a late response must be ignored. */
export function useIsActiveRef() {
    const isActiveRef = useRef(true);
    useEffect(() => {
        isActiveRef.current = true;
        return () => { isActiveRef.current = false; };
    }, []);
    return isActiveRef;
}
