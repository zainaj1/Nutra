import { useAuth } from '@clerk/expo';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import FoodPreferences from '../../src/app/(app)/(tabs)/(setup)/food-preferences';

const mockPush = jest.fn();
const mockBack = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn() }));
jest.mock('expo-router', () => ({
    useLocalSearchParams: () => mockParams,
    useRouter: () => ({ push: mockPush, back: mockBack, canGoBack: () => true }),
    useFocusEffect: jest.fn(),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaProvider: ({ children }: any) => children, SafeAreaView: ({ children }: any) => children }));

const saved = {
    allergies: ['milk', 'an_allergen_from_a_newer_server'], diets: [], excluded_ingredients: ['Olives'], liked_ingredients: [], favourite_cuisines: ['Thai'],
};
const originalFetch = globalThis.fetch;
const mockFetch = jest.fn();
const reply = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body });
const puts = () => mockFetch.mock.calls.filter(([, options]) => options.method === 'PUT');

beforeEach(() => {
    jest.clearAllMocks();
    mockParams = {};
    globalThis.fetch = mockFetch;
    mockFetch.mockReset().mockResolvedValue(reply(saved));
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, isSignedIn: true, userId: 'user-1', getToken: async () => 'token' } as never);
});
afterEach(async () => { await cleanup(); globalThis.fetch = originalFetch; });

async function renderForm() {
    const screen = await render(<FoodPreferences />);
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Milk' })).toBeTruthy());
    return screen;
}

it('shows saved preferences, saves the changes and goes on to meals', async () => {
    mockParams = { targets: 'off' };
    const screen = await renderForm();
    expect(screen.getByRole('checkbox', { name: 'Milk' }).props.accessibilityState.checked).toBe(true);
    expect(screen.getByLabelText('Excluded ingredients').props.value).toBe('Olives');
    expect(screen.getByText(/can’t guarantee a recipe is allergen-free/)).toBeTruthy();

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Milk' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Tree nuts' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Halal' }));
    expect(screen.getByText(/halal-certified/)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Preferred ingredients'), 'Chicken, berries');
    await fireEvent.press(screen.getByRole('button', { name: 'Choose my meals' }));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith({ pathname: '/(app)/(tabs)/(setup)/setup-meals', params: { targets: 'off' } }));
    const [[url, options]] = puts();
    expect(url).toMatch(/\/api\/preferences$/);
    expect(JSON.parse(options.body)).toEqual({
        // An allergy this version does not know must not be dropped.
        allergies: ['an_allergen_from_a_newer_server', 'tree_nuts'], diets: ['halal'], excluded_ingredients: ['Olives'],
        liked_ingredients: ['Chicken', 'berries'], favourite_cuisines: ['Thai'],
    });
});

it.each([
    ['a failed request', () => mockFetch.mockResolvedValueOnce(reply({}, 503))],
    ['an unreadable reply', () => mockFetch.mockResolvedValueOnce(reply({ allergies: null }))],
    ['no connection', () => mockFetch.mockRejectedValueOnce(new TypeError('Network request failed'))],
])('never offers an empty form over saved allergies after %s', async (_label, fail) => {
    fail();
    const screen = await render(<FoodPreferences />);
    const retry = await waitFor(() => screen.getByRole('button', { name: 'Try again' }));
    expect(screen.queryByRole('checkbox', { name: 'Milk' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Choose my meals' })).toBeNull();
    await fireEvent.press(retry);
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Milk' }).props.accessibilityState.checked).toBe(true));
});

it('keeps the answers when saving fails, and can be tried again', async () => {
    const screen = await renderForm();
    await fireEvent.changeText(screen.getByLabelText('Excluded ingredients'), 'Capers');
    mockFetch.mockResolvedValueOnce(reply({}, 500));
    await fireEvent.press(screen.getByRole('button', { name: 'Choose my meals' }));
    await waitFor(() => expect(screen.getByText(/Could not save your food preferences/)).toBeTruthy());
    expect(mockPush).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Excluded ingredients').props.value).toBe('Capers');
    await fireEvent.press(screen.getByRole('button', { name: 'Choose my meals' }));
    await waitFor(() => expect(mockPush).toHaveBeenCalledTimes(1));
});

it('saves once when pressed repeatedly', async () => {
    const screen = await renderForm();
    let finish!: (value: unknown) => void;
    mockFetch.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    const { onClick } = screen.getByRole('button', { name: 'Choose my meals' }).props;
    await act(async () => {
        onClick({ stopPropagation: jest.fn() });
        onClick({ stopPropagation: jest.fn() });
    });
    expect(screen.getByRole('button', { name: 'Saving...' }).props.accessibilityState.disabled).toBe(true);
    await act(async () => { finish(reply(saved)); });
    expect(puts()).toHaveLength(1);
    expect(mockPush).toHaveBeenCalledTimes(1);
});

it('does not save a list the server would refuse', async () => {
    const screen = await renderForm();
    await fireEvent.changeText(screen.getByLabelText('Excluded ingredients'), 'Capers, 12');
    expect(screen.getByText('“12” is not a food name.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Choose my meals' }).props.accessibilityState.disabled).toBe(true);
});

it('returns to recipe selection after editing from there', async () => {
    mockParams = { edit: 'true' };
    const screen = await renderForm();
    await fireEvent.press(screen.getByRole('button', { name: 'Save preferences' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
    expect(mockPush).not.toHaveBeenCalled();
});
