import { isNonnegativeNumber, isObject } from '../src/lib/type-guards';

it('accepts objects but not null or primitives', () => {
    expect(isObject({})).toBe(true);
    expect([null, undefined, 'text', 1].some(isObject)).toBe(false);
});

it('accepts zero and positive finite numbers only', () => {
    expect([0, 1.5].every(isNonnegativeNumber)).toBe(true);
    expect([-1, NaN, Infinity, '1', null].some(isNonnegativeNumber)).toBe(false);
});
