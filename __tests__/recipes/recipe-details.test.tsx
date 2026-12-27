import { fireEvent, render } from '@testing-library/react-native';
import { RecipeDetails } from '../../src/features/recipes/components/recipe-details';

jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useUser: jest.fn() }));
jest.mock('expo-router', () => ({}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: any) => children }));

const macros = { protein: 42.04, fat: 12, carbohydrates: 38, calories: null };
const recipe = {
    recipe_id: 'recipe-1', meal_slot: 'late_night-snack', name: 'Rice bowl', serving_size: 2,
    ingridents: [{ name: 'Rice', quantity: 1200.25, unit: 'g', nutritionPerServing: macros }, { name: 'Egg', quantity: 2, nutritionPerServing: macros }],
    nutritionPerServing: macros, cookingDetails: { cookTime: '30 min', difficulty: 2 },
    instructions: [{ step: 2, description: 'Serve.' }, { step: 1, description: 'Cook the rice.' }],
    image: 'https://example.com/bowl.jpg',
};

it('shows readable labels and amounts, and steps in order', async () => {
    const screen = await render(<RecipeDetails recipe={recipe} />);
    for (const text of ['Late night snack', '30 min', 'Serves 2', 'Difficulty 2', 'Quantities for all 2 servings', '1,200.3 g', '2 count', '—', '42g']) {
        expect(screen.getByText(text)).toBeTruthy();
    }
    expect(screen.queryByText('Serve.')).toBeNull();
    await fireEvent.press(screen.getByRole('tab', { name: 'Steps' }));
    expect(screen.getByRole('tab', { name: 'Steps' }).props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.queryByText('2 count')).toBeNull();
    expect(screen.getAllByText(/^(Cook the rice|Serve)\.$/).map(step => step.props.children)).toEqual(['Cook the rice.', 'Serve.']);
});

it('says when a recipe has no ingredients or instructions', async () => {
    const screen = await render(<RecipeDetails recipe={{ ...recipe, ingridents: [], instructions: [] }} />);
    expect(screen.getByText('No ingredients provided.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Steps' }));
    expect(screen.getByText('No instructions provided.')).toBeTruthy();
});

it('replaces an image that fails to load', async () => {
    const screen = await render(<RecipeDetails recipe={recipe} />);
    await fireEvent(screen.getByLabelText('Illustration of Rice bowl'), 'error');
    expect(screen.queryByLabelText('Illustration of Rice bowl')).toBeNull();
});
