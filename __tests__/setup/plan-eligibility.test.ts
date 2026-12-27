import { assessPlan, findCalorieBlockReason } from '../../src/features/setup/domain/plan-eligibility';
import {
    AGE_LIMITS, HEIGHT_FEET_OPTIONS, HEIGHT_LIMITS_INCHES, INCHES_PER_FOOT, PACE_LIMITS, WEIGHT_LIMITS,
} from '../../src/features/setup/domain/setup-limits';
import { parseGoal, parseUser } from '../../src/features/setup/domain/setup-params';
import type { User, UserGoal } from '../../src/features/setup/domain/user';

const defaultUser: User = { weight: 160, height: 71, age: 25, gender: 'OTHER', activityLevel: 'SEDENTARY' };
const defaultGoal: UserGoal = { goalWeight: 150, pace: 1 };

function blockReason(user: Partial<User>, goal: Partial<UserGoal> = {}) {
    const assessment = assessPlan({ ...defaultUser, ...user }, { ...defaultGoal, ...goal });
    return assessment.status === 'blocked' ? assessment.reason : null;
}

it('keeps the targets of the default profile', () => {
    const assessment = assessPlan(defaultUser, defaultGoal);
    if (assessment.status !== 'ready') throw new Error(`Blocked: ${assessment.reason}`);
    const { planCalories, proteinGrams, carbGrams, fatGrams, totalWeeksToReachGoal } = assessment.plan;
    expect([planCalories, proteinGrams, carbGrams, fatGrams, totalWeeksToReachGoal].map(Math.round)).toEqual([1407, 105, 158, 39, 10]);
});

it('blocks 17-year-olds and evaluates 18-year-olds', () => {
    expect(blockReason({ age: 17 })).toBe('minor');
    expect(blockReason({ age: 18 })).toBeNull();
});

it('blocks weights on the low side of a BMI of 18.5', () => {
    // At 66 inches a BMI of 18.5 is 114.6 lb.
    const user: Partial<User> = { height: 66, activityLevel: 'VERY_ACTIVE' };
    expect(blockReason(user, { goalWeight: 114 })).toBe('low-goal-bmi');
    expect(blockReason(user, { goalWeight: 115 })).toBeNull();
    expect(blockReason({ ...user, weight: 114 }, { goalWeight: 120 })).toBe('low-current-bmi');
    expect(blockReason({ ...user, weight: 115 }, { goalWeight: 120 })).toBeNull();
});

it.each([
    [999.9, 'very-low-calories'],
    [1000, 'low-calories'],
    [1200, 'low-calories'],
    [1200.1, null],
    [1201, null],
])('judges %s kcal a day as %s', (dailyCalories, reason) => {
    expect(findCalorieBlockReason(dailyCalories)).toBe(reason);
});

it('blocks a pace that brings the default profile to 1,200 kcal or less', () => {
    expect(blockReason({}, { pace: 1.4 })).toBeNull();
    expect(blockReason({}, { pace: 1.6 })).toBe('low-calories');
    expect(blockReason({}, { pace: 2 })).toBe('very-low-calories');
});

it.each([
    ['', '150'], ['160', ''], ['160', ' '], ['89', '150'], ['160', '89'], ['351', '150'], ['160', '351'], ['160', 'abc'], ['160', '150abc'],
])('blocks weights typed as "%s" and "%s"', (weight, goalWeight) => {
    const params = { ...defaultUser, height: '71', age: '25', weight, 'goal-weight': goalWeight, pace: '1' };
    expect(assessPlan(parseUser(params), parseGoal(params))).toEqual({ status: 'blocked', reason: 'invalid-weight' });
});

it('blocks details that are missing or out of range', () => {
    expect(assessPlan(parseUser({}), parseGoal({}))).toEqual({ status: 'blocked', reason: 'invalid-details' });
    expect(blockReason({ height: HEIGHT_LIMITS_INCHES.max + 1 })).toBe('invalid-details');
    expect(blockReason({ age: AGE_LIMITS.max + 1 })).toBe('invalid-details');
    expect(blockReason({}, { pace: PACE_LIMITS.max + 0.1 })).toBe('invalid-details');
    expect(blockReason({ activityLevel: 'toString' as User['activityLevel'] })).toBe('invalid-details');
});

it('accepts every height the picker offers, and the heaviest weight', () => {
    const feet = HEIGHT_FEET_OPTIONS;
    expect(HEIGHT_LIMITS_INCHES).toEqual({ min: feet[0] * INCHES_PER_FOOT, max: feet[feet.length - 1] * INCHES_PER_FOOT + 11 });
    expect(blockReason({ weight: WEIGHT_LIMITS.max }, { goalWeight: WEIGHT_LIMITS.max })).toBeNull();
});
