import { decisionForSwipe } from '../../src/features/plan/domain/swipe-decision';

it.each([
    ['a full swipe right', 80, 0, 'accept'],
    ['a full swipe left', -80, 0, 'reject'],
    ['a short drag right', 79, 0, undefined],
    ['a short drag left', -79, 0, undefined],
    ['no movement', 0, 0, undefined],
    ['a slightly sloping swipe', 100, 62, 'accept'],
    ['a swipe exactly at the steepest slope', 160, 100, undefined],
    ['a steep drag down', -100, 90, undefined],
    ['vertical scrolling', 5, -400, undefined],
])('decides %s', (_label, x, y, decision) => {
    expect(decisionForSwipe(x, y)).toBe(decision);
});
