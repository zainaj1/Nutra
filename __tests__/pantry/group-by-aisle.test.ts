import { filterGroceries, groupByAisle } from '../../src/features/pantry/domain/group-by-aisle';
import type { GroceryItem } from '../../src/features/pantry/types';

const item = (name: string, aisle: string, purchased = false): GroceryItem => ({
    id: name, name, quantity: 1, unit: 'g', aisle, recipe_ids: [], purchased,
});
const items = [item('Rice', 'pantry'), item('Quorn', 'other'), item('Beans', 'pantry', true), item('Lime', 'produce'), item('Soap', 'a new aisle')];

it('groups items in the order of a shop, with unknown aisles last', () => {
    expect(groupByAisle(items).map(group => [group.title, group.items.map(({ name }) => name)])).toEqual([
        ['Produce', ['Lime']], ['Pantry', ['Rice', 'Beans']], ['Other', ['Quorn', 'Soap']],
    ]);
    expect(groupByAisle([])).toEqual([]);
});

it('filters by what is bought', () => {
    expect(filterGroceries(items, 'all')).toBe(items);
    expect(filterGroceries(items, 'bought').map(({ name }) => name)).toEqual(['Beans']);
    expect(filterGroceries(items, 'to-buy')).toHaveLength(4);
});
