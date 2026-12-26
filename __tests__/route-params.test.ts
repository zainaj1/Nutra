import { firstParam } from '../src/lib/route-params';

it('reads single, repeated and missing URL parameters', () => {
    expect(firstParam('plan-1')).toBe('plan-1');
    expect(firstParam(['plan-1', 'plan-2'])).toBe('plan-1');
    expect(firstParam([])).toBeUndefined();
    expect(firstParam(undefined)).toBeUndefined();
});
