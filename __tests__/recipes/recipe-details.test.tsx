import { useAuth } from '@clerk/expo';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import type { ReactNode } from 'react';
import { RecipePage } from '../../src/features/recipes';
import type { Recipe } from '../../src/features/recipes/types';
import { fileStorage } from '../../src/lib/file-storage';

jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useUser: jest.fn() }));
jest.mock('expo-router', () => ({}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: any) => children }));
jest.mock('../../src/lib/file-storage', () => ({ fileStorage: { read: jest.fn(), write: jest.fn() } }));

const macros = { protein: 42.04, fat: 12, carbohydrates: 38, calories: null };
const recipe: Recipe = {
    recipe_id: 'recipe-1', meal_slot: 'late_night-snack', name: 'Rice bowl', serving_size: 2,
    ingridents: [{ name: 'Rice', quantity: 1200.25, unit: 'g', nutritionPerServing: macros }, { name: 'Egg', quantity: 2, nutritionPerServing: macros }],
    nutritionPerServing: macros, cookingDetails: { cookTime: '30 min', difficulty: 2 },
    instructions: [{ step: 2, description: 'Serve.' }, { step: 1, description: 'Cook the rice.' }],
    image: 'https://example.com/bowl.jpg',
};
const using = (id: string, ...names: string[]): Recipe => ({
    ...recipe, recipe_id: id, ingridents: names.map(name => ({ name, quantity: 1, nutritionPerServing: macros })),
});

const files = new Map<string, string>();
beforeEach(() => {
    files.clear();
    signIn('user-1');
    jest.mocked(fileStorage.read).mockReset().mockImplementation(async name => files.get(name));
    jest.mocked(fileStorage.write).mockReset().mockImplementation(async (name, contents) => { files.set(name, contents); });
});
afterEach(cleanup);

const signIn = (userId: string) => jest.mocked(useAuth).mockReturnValue({ userId } as never);

/** Open the page as after a relaunch: only the files remain. */
async function open({ planId = 'plan-1', shown = recipe, otherRecipes = [] as Recipe[] } = {}) {
    await cleanup();
    const screen = await render(
        <RecipePage planId={planId} state={{ kind: 'ready', recipe: shown, meals: [], otherRecipes }} onRetry={jest.fn()}
            onChanged={jest.fn()} onOutdated={jest.fn()}
            renderBar={(button: ReactNode) => button} />,
    );
    await act(async () => {});
    return screen;
}
const COOK = 'Step 1: Cook the rice.';
const SERVE = 'Step 2: Serve.';
type Screen = Awaited<ReturnType<typeof open>>;
const press = (screen: Screen, role: 'button' | 'checkbox', name: string) => fireEvent.press(screen.getByRole(role, { name }));
const isChecked = (screen: Screen, name: string) => screen.getByRole('checkbox', { name }).props.accessibilityState.checked;

it('shows readable labels and amounts, and steps in order', async () => {
    const screen = await open();
    for (const text of ['Late night snack', '30 min', 'Serves 2', 'Difficulty 2', 'Quantities for all 2 servings', '1,200.3 g', '2 count', '—', '42g']) {
        expect(screen.getByText(text)).toBeTruthy();
    }
    expect(screen.queryByText('Serve.')).toBeNull();
    await fireEvent.press(screen.getByRole('tab', { name: 'Steps, 0 of 2 done' }));
    expect(screen.getByRole('tab', { name: 'Steps, 0 of 2 done' }).props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.queryByText('2 count')).toBeNull();
    expect(screen.getAllByText(/^(Cook the rice|Serve)\.$/).map(step => step.props.children)).toEqual(['Cook the rice.', 'Serve.']);
});

it('says when a recipe has no ingredients or instructions', async () => {
    const screen = await open({ shown: { ...recipe, ingridents: [], instructions: [] } });
    expect(screen.getByText('No ingredients provided.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Steps' }));
    expect(screen.getByText('No instructions provided.')).toBeTruthy();
    expect(screen.queryByText('All steps done.')).toBeNull();
});

it('replaces an image that fails to load', async () => {
    const screen = await open();
    await fireEvent(screen.getByLabelText('Illustration of Rice bowl'), 'error');
    expect(screen.queryByLabelText('Illustration of Rice bowl')).toBeNull();
});

it('says how many other recipes use an ingredient, however its name is written', async () => {
    const one = await open({ otherRecipes: [using('r2', ' RICE ', 'rice'), using('r3', 'Rice vinegar')] });
    expect(one.getAllByText(/^Shared with/)).toHaveLength(1);
    expect(one.getByText('Shared with 1 other recipe')).toBeTruthy();
    const two = await open({ otherRecipes: [using('r2', 'rice'), using('r3', 'Rice')] });
    expect(two.getByText('Shared with 2 other recipes')).toBeTruthy();
});

describe('checking steps', () => {
    it('resumes the same steps after a relaunch, and unchecks them', async () => {
        const first = await open();
        await press(first, 'button', 'Start cooking');
        await press(first, 'checkbox', COOK);
        expect(first.getByText('Steps · 1/2')).toBeTruthy();
        await press(first, 'button', 'Ingredients');
        expect(first.getByText('1,200.3 g')).toBeTruthy();

        const again = await open();
        await press(again, 'button', 'Keep cooking');
        expect([isChecked(again, COOK), isChecked(again, SERVE)]).toEqual([true, false]);
        await press(again, 'checkbox', SERVE);
        expect(again.getByText('All steps done.')).toBeTruthy();
        await press(again, 'checkbox', COOK);
        await press(again, 'checkbox', SERVE);
        expect((await open()).getByRole('button', { name: 'Start cooking' })).toBeTruthy();
    });

    it('keeps users, plans and recipes apart', async () => {
        const mine = await open();
        await press(mine, 'button', 'Start cooking');
        await press(mine, 'checkbox', COOK);
        expect((await open({ planId: 'plan-2' })).getByText('Steps · 0/2')).toBeTruthy();
        expect((await open({ shown: { ...recipe, recipe_id: 'recipe-2' } })).getByText('Steps · 0/2')).toBeTruthy();
        signIn('user-2');
        expect((await open()).getByText('Steps · 0/2')).toBeTruthy();
        signIn('user-1');
        expect((await open()).getByText('Steps · 1/2')).toBeTruthy();
    });

    it('keeps both of two presses that land before the page is drawn again', async () => {
        const screen = await open();
        await press(screen, 'button', 'Start cooking');
        const [cook, serve] = [COOK, SERVE].map(name => screen.getByRole('checkbox', { name }).props.onClick);
        await act(async () => { cook({}); serve({}); });
        expect((await open()).getByText('Steps · 2/2')).toBeTruthy();
    });

    it.each(['not json', '{}', 'null', '["0"]', '[-1]', '[0.5]'])('starts unchecked with an unusable file: %s', async contents => {
        jest.mocked(fileStorage.read).mockResolvedValue(contents);
        expect((await open()).getByText('Steps · 0/2')).toBeTruthy();
    });

    it('ignores saved steps that the recipe does not have, and repeated ones', async () => {
        jest.mocked(fileStorage.read).mockResolvedValue('[1,1,7]');
        expect((await open()).getByText('Steps · 1/2')).toBeTruthy();
    });

    it('still works when nothing can be read or saved', async () => {
        jest.mocked(fileStorage.read).mockRejectedValue(new Error('unavailable'));
        jest.mocked(fileStorage.write).mockRejectedValue(new Error('full'));
        const screen = await open();
        await press(screen, 'button', 'Start cooking');
        await press(screen, 'checkbox', COOK);
        await waitFor(() => expect(isChecked(screen, COOK)).toBe(true));
    });

    it('waits for the saved steps, so that a press cannot replace them', async () => {
        let finish = (_contents: string) => {};
        jest.mocked(fileStorage.read).mockReturnValue(new Promise(resolve => { finish = resolve; }));
        const screen = await open();
        await press(screen, 'button', 'Start cooking');
        await press(screen, 'checkbox', SERVE);
        expect(fileStorage.write).not.toHaveBeenCalled();
        await act(async () => { finish('[0]'); });
        expect([isChecked(screen, COOK), isChecked(screen, SERVE)]).toEqual([true, false]);
    });
});
