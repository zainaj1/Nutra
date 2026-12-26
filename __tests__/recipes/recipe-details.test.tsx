import { fireEvent, render } from '@testing-library/react-native';
import { RecipeDetails } from '../../src/features/recipes';

jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useUser: jest.fn() }));
jest.mock('expo-router', () => ({}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: any) => children }));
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
    const screen = await render(<RecipeDetails recipe={recipe} onClose={jest.fn()} />);
    for (const text of ['late night snack', '30 min · Serves 2 · Difficulty 2', '1,200.3 g', '2 count', '—', '42g']) {
        expect(screen.getByText(text)).toBeTruthy();
    }
    expect(screen.getAllByText(/^(Cook the rice|Serve)\.$/).map(step => step.props.children)).toEqual(['Cook the rice.', 'Serve.']);
});

it('says when a recipe has no ingredients or instructions', async () => {
    const screen = await render(<RecipeDetails recipe={{ ...recipe, ingridents: [], instructions: [] }} onClose={jest.fn()} />);
    expect(screen.getByText('No ingredients provided.')).toBeTruthy();
    expect(screen.getByText('No instructions provided.')).toBeTruthy();
});

it('replaces an image that fails to load', async () => {
    const screen = await render(<RecipeDetails recipe={recipe} onClose={jest.fn()} />);
    await fireEvent(screen.getByLabelText('Rice bowl'), 'error');
    expect(screen.queryByLabelText('Rice bowl')).toBeNull();
});

it('closes from the close button', async () => {
    const onClose = jest.fn();
    const screen = await render(<RecipeDetails recipe={recipe} onClose={onClose} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Close recipe details' }));
    expect(onClose).toHaveBeenCalledTimes(1);
});
