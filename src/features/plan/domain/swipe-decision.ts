import type { Decision } from '../api/plan-api';

const SWIPE_THRESHOLD = 80;
/** How much further a swipe must go sideways than up or down, so that scrolling never decides. */
const DIRECTION_RATIO = 1.6;

/** What a finished drag decides: right accepts and left rejects. A short or steep drag decides nothing. */
export function decisionForSwipe(offsetX: number, offsetY: number): Decision | undefined {
    const isLongEnough = Math.abs(offsetX) >= SWIPE_THRESHOLD;
    const isSideways = Math.abs(offsetX) > DIRECTION_RATIO * Math.abs(offsetY);
    if (!isLongEnough || !isSideways) return undefined;
    return offsetX > 0 ? 'accept' : 'reject';
}
