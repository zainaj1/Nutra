import { shareOf, totalFor, withCalories } from '../../src/features/progress/domain/daily-totals';

const log = (day: string, id: string, calories?: number) => ({
    generation_id: id, occurrence_id: `${day}_lunch`, day, meal: 'lunch', recipe_name: 'Rice bowl',
    nutrition: { protein: 10, fat: 10, carbohydrates: 10, calories },
});

it('adds up a day’s logs from every plan', () => {
    const logs = [log('2026-01-12', 'old', 300), log('2026-01-12', 'new', 200), log('2026-01-13', 'new', 999)];
    expect(totalFor('2026-01-12', logs)).toEqual({ calories: 500, protein: 20, fat: 20, carbohydrates: 20 });
});

it('tells a day without logs from a logged meal without calories', () => {
    expect(totalFor('2026-01-12', [])).toBeNull();
    expect(totalFor('2026-01-12', [log('2026-01-12', 'new', 0)])?.calories).toBe(0);
});

it('works out missing calories from the nutrients', () => {
    expect(withCalories({ protein: 10, fat: 10, carbohydrates: 10 }).calories).toBe(170);
});

it.each([[2000, 500, 0.25], [2000, 3000, 1], [undefined, 500, 0], [0, 500, 0], [2000, undefined, 0]])(
    'fills a bar for target %p and amount %p by %p', (target, amount, share) => expect(shareOf(target, amount)).toBe(share),
);
