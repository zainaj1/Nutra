import { findFoodListError, formatFoodList, parseFoodList } from '../../src/features/preferences/domain/food-list';

it('splits typed foods, without blanks or repeats', () => {
    expect(parseFoodList(' Chicken, berries ,, chicken;Olives\nCapers ')).toEqual(['Chicken', 'berries', 'Olives', 'Capers']);
    expect(parseFoodList('  ')).toEqual([]);
    expect(parseFoodList(formatFoodList(['Bell pepper', 'Kiwi']))).toEqual(['Bell pepper', 'Kiwi']);
});

it.each([
    ['', null],
    ['Jalapeño, أرز, 豆腐', null],
    ['Kiwi, --', '“--” is not a food name.'],
    ['12', '“12” is not a food name.'],
    [Array.from({ length: 31 }, (_, index) => `food ${index}`).join(), 'Enter up to 30 items.'],
])('explains what to change in %p', (text, error) => {
    expect(findFoodListError(text)).toBe(error);
});

it('asks for commas when one entry is too long', () => {
    expect(findFoodListError('mushrooms and olives and capers and anchovies')).toMatch(/Separate foods with commas/);
});
