/** Text for backend errors whose own explanation is too technical to show. */
export const PLAN_ERROR_MESSAGES: ReadonlyMap<string, string> = new Map([
    ['idempotency_key_conflict', 'This request key was already used with different requirements. Please start a new plan.'],
    ['candidate_generation_failed', 'We couldn’t create a recipe this time. Please try again shortly.'],
    ['batch_allocation_conflict', 'This recipe no longer fits your plan’s nutrition targets. Skip it to get another one.'],
    ['no_active_candidate', 'That recipe is no longer available. Your accepted recipes are saved.'],
]);
