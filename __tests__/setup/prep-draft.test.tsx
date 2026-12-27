import { useAuth } from '@clerk/expo';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react-native/pure';
import { useMealPreferences } from '../../src/features/setup/hooks/use-meal-preferences';
import { loadPlanningDefaults } from '../../src/features/setup/api/planning-defaults-api';
import { fileStorage } from '../../src/lib/file-storage';
import { fixDate } from '../../test-support/fix-date';

jest.mock('@clerk/expo', () => ({ useAuth: jest.fn() }));
jest.mock('../../src/features/setup/api/planning-defaults-api', () => ({ loadPlanningDefaults: jest.fn() }));
jest.mock('../../src/lib/file-storage', () => ({ fileStorage: { read: jest.fn(), write: jest.fn() } }));

const files = new Map<string, string>();
beforeEach(() => {
    files.clear();
    jest.mocked(loadPlanningDefaults).mockReset().mockResolvedValue(null);
    fixDate('2026-01-14T09:00');
    jest.mocked(useAuth).mockReturnValue({ userId: 'user-1' } as never);
    jest.mocked(fileStorage.read).mockImplementation(async name => files.get(name));
    jest.mocked(fileStorage.write).mockImplementation(async (name, contents) => { files.set(name, contents); });
});
afterEach(async () => { await cleanup(); jest.useRealTimers(); });

const FILE = 'prep-draft-user-1.json';
const save = (draft: object) => files.set(FILE, JSON.stringify({ cookingDates: [], meals: [], people: 1, mealsPerDay: 3, ...draft }));
async function open() {
    const { result } = await renderHook(() => useMealPreferences());
    await act(async () => {});
    return result;
}

it('brings back every answer after leaving, for the same user only', async () => {
    const first = await open();
    await act(async () => { first.current.selectWeek('next'); });
    await act(async () => { first.current.toggleCookingDate('2026-01-20'); first.current.toggleMeal('dinner'); first.current.addPerson(); });
    await cleanup();

    const again = await open();
    expect(again.current).toMatchObject({ cookingDates: ['2026-01-20'], meals: ['dinner'], people: 2, mealsPerDay: 3 });
    expect(again.current.cookingWeek.week).toBe('next');
    await cleanup();

    jest.mocked(useAuth).mockReturnValue({ userId: 'user-2' } as never);
    expect((await open()).current.meals).toEqual([]);
});

it('drops days that have passed but keeps the other answers', async () => {
    save({ cookingDates: ['2026-01-06'], meals: ['lunch'], people: 3 });
    const form = await open();
    expect(form.current).toMatchObject({ cookingDates: [], meals: ['lunch'], people: 3, canContinue: false });
});

it.each(['not json', '{}', '{"cookingDates":[],"meals":["brunch"],"people":1,"mealsPerDay":3}'])('starts empty with an unusable draft: %s', async contents => {
    files.set(FILE, contents);
    expect((await open()).current).toMatchObject({ meals: [], people: 1 });
});

it('still works when nothing can be saved', async () => {
    jest.mocked(fileStorage.write).mockRejectedValue(new Error('full'));
    const form = await open();
    await act(async () => { form.current.toggleMeal('lunch'); });
    await waitFor(() => expect(form.current.meals).toEqual(['lunch']));
});

describe('planning defaults', () => {
    const defaults = { people: 4, meals: ['lunch', 'dinner'], mealsPerDay: 2 };

    it('fills in a new plan, but not one already being answered', async () => {
        jest.mocked(loadPlanningDefaults).mockResolvedValue(defaults);
        expect((await open()).current).toMatchObject({ ...defaults, cookingDates: [] });
        await cleanup();

        save({ meals: ['breakfast'], people: 2 });
        expect((await open()).current).toMatchObject({ meals: ['breakfast'], people: 2, mealsPerDay: 3 });
    });

    it('uses changed defaults next time when the page was only looked at', async () => {
        jest.mocked(loadPlanningDefaults).mockResolvedValue(defaults);
        await open();
        await cleanup();
        expect(files.has(FILE)).toBe(false);
        jest.mocked(loadPlanningDefaults).mockResolvedValue({ ...defaults, people: 5 });
        expect((await open()).current.people).toBe(5);
    });

    it('waits for them before going on, then keeps a newer answer', async () => {
        let finish!: (value: typeof defaults) => void;
        jest.mocked(loadPlanningDefaults).mockReturnValue(new Promise(resolve => { finish = resolve; }));
        const form = await open();
        await act(async () => { form.current.toggleCookingDate('2026-01-15'); form.current.toggleMeal('breakfast'); });
        expect(form.current.canContinue).toBe(false);
        await act(async () => { finish(defaults); });
        expect(form.current).toMatchObject({ people: 4, meals: ['breakfast'], canContinue: true });
    });

    it('starts as usual when they cannot be loaded', async () => {
        jest.mocked(loadPlanningDefaults).mockRejectedValue(new Error('Offline'));
        expect((await open()).current).toMatchObject({ people: 1, meals: [], mealsPerDay: 3 });
    });
});
