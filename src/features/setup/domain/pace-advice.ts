const MODERATE_PACE = 1;
const FAST_PACE = 1.5;

const LOSS_ADVICE = {
    slow: 'Slower pace helps preserve more muscle and is much more sustainable long term.',
    moderate: 'A moderate pace balances steady progress with recovery and day-to-day flexibility.',
    fast: 'A faster pace can show quick results, but is harder to sustain long term.',
};
const GAIN_ADVICE = {
    slow: 'A slower gain helps keep fat gain lower and gives your body more time to build muscle.',
    moderate: 'A moderate gain supports steady progress while keeping extra fat gain more manageable.',
    fast: 'A faster gain can move the scale quickly, but more of it is likely to come from fat.',
};

export function paceAdvice(pace: number, isWeightLoss: boolean): string {
    const advice = isWeightLoss ? LOSS_ADVICE : GAIN_ADVICE;
    if (pace < MODERATE_PACE) return advice.slow;
    return pace < FAST_PACE ? advice.moderate : advice.fast;
}
