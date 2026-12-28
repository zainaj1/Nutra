import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import { useAuth } from '@clerk/expo';
import { useLocalSearchParams } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { createGestureController, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';
import { useReducedMotion } from 'react-native-reanimated';
import { authenticatedFetch } from '@/src/lib/authenticated-fetch';
import SelectMeals from '../../src/app/(app)/(tabs)/(setup)/select-meals';

const mockRouter = { push: jest.fn(), dismissTo: jest.fn() };
jest.mock('@clerk/expo', () => ({
    useAuth: jest.fn(), useUser: () => jest.requireActual('../../test-support/ai-permission').userWhoAllowsAi,
}));
jest.mock('expo-router', () => ({ useLocalSearchParams: jest.fn(), useFocusEffect: jest.fn(), useRouter: () => mockRouter }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({
    SafeAreaProvider: ({ children }: any) => children, SafeAreaView: ({ children }: any) => children,
}));
jest.mock('@/src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('@/src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));

const THROW_MS = 210;
const plan = { generation_id: 'plan_1', accepted_recipe_count: 0, required_recipe_count: 6 };
const recipeNamed = (recipe_id: string, name: string) => ({
    recipe_id, name, cookingDetails: { cookTime: '30 min', difficulty: 1 },
    nutritionPerServing: { calories: 400, carbohydrates: 30, fat: 10, protein: 30 },
});
const response = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data }) as Response;
const getToken = jest.fn();

/** The decisions sent to the server, as "accept recipe_1". */
const sentDecisions = () => jest.mocked(authenticatedFetch).mock.calls.flatMap(([, url, options]) => {
    const action = /\/candidates\/(accept|reject)$/.exec(url)?.[1];
    return action ? [`${action} ${JSON.parse(String(options?.body)).recipe_id}`] : [];
});

beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useReducedMotion).mockReturnValue(false);
    jest.mocked(useAuth).mockReturnValue({ getToken, userId: 'user_1', isLoaded: true, isSignedIn: true } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({ generationId: 'plan_1' });
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        if (url.endsWith('/candidates')) return response(recipeNamed('recipe_1', 'Chicken'));
        if (/\/(accept|reject)$/.test(url)) return response(recipeNamed('recipe_2', 'Salmon'));
        return response(plan);
    });
});
afterEach(async () => { await cleanup(); });

async function openPage() {
    const screen = await render(<SelectMeals />, { wrapper: GestureHandlerRootView });
    await waitFor(() => expect(screen.getByText('Chicken')).toBeTruthy());
    return screen;
}

type Drag = { translationX: number; translationY: number };
const dragOf = (translationX: number, translationY = 0): Drag => ({ translationX, translationY });
const startDrag = (drag: Drag) => {
    const controller = createGestureController(getByGestureTestId('recipe-swipe') as never);
    controller.begin();
    controller.activate(drag as never);
    controller.update(drag as never);
    return controller;
};
const swipe = (drag: Drag) => act(async () => { startDrag(drag).end(drag as never); });
const waitMs = (time: number) => act(async () => { await new Promise(resolve => setTimeout(resolve, time)); });

it.each([['right', 120, 'accept recipe_1'], ['left', -120, 'reject recipe_1']])('decides once after a full swipe %s', async (_side, distance, decision) => {
    const screen = await openPage();
    await swipe(dragOf(distance));
    await waitFor(() => expect(screen.getByText('Salmon')).toBeTruthy());
    await waitMs(THROW_MS * 2);
    expect(sentDecisions()).toEqual([decision]);
});

it.each([['short', dragOf(60)], ['steep', dragOf(100, 90)]])('keeps the recipe after a %s drag', async (_kind, drag) => {
    const screen = await openPage();
    await swipe(drag);
    await waitMs(THROW_MS * 2);
    expect(sentDecisions()).toEqual([]);
    expect(screen.getByText('Chicken')).toBeTruthy();
});

it('keeps the recipe when the system interrupts a long drag', async () => {
    await openPage();
    await act(async () => { startDrag(dragOf(200)).cancel(dragOf(200) as never); });
    await waitMs(THROW_MS * 2);
    expect(sentDecisions()).toEqual([]);
});

it.each([['Accept recipe', 'accept recipe_1'], ['Reject recipe', 'reject recipe_1']])(
    'sends one decision when %s is pressed while the card flies away', async (button, decision) => {
        const screen = await openPage();
        await swipe(dragOf(120));
        await fireEvent.press(screen.getByRole('button', { name: button }));
        await waitFor(() => expect(screen.getByText('Salmon')).toBeTruthy());
        await waitMs(THROW_MS * 2);
        expect(sentDecisions()).toEqual([decision]);
    });

it('sends one decision for two swipes in a row', async () => {
    const screen = await openPage();
    await swipe(dragOf(120));
    await swipe(dragOf(-120));
    await waitFor(() => expect(screen.getByText('Salmon')).toBeTruthy());
    expect(sentDecisions()).toEqual(['accept recipe_1']);
});

it('decides without the flying card when motion is reduced', async () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);
    await openPage();
    await swipe(dragOf(120));
    expect(sentDecisions()).toEqual(['accept recipe_1']);
});

it('offers the recipe again when a swipe could not be saved', async () => {
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        if (url.endsWith('/accept')) throw new TypeError('Network request failed');
        return response(url.endsWith('/candidates') ? recipeNamed('recipe_1', 'Chicken') : plan);
    });
    const screen = await openPage();
    await swipe(dragOf(120));
    await waitFor(() => expect(screen.getByText(/Your recipe is still here/)).toBeTruthy());
    expect(screen.getByText('Chicken')).toBeTruthy();
    await swipe(dragOf(120));
    await waitMs(THROW_MS * 2);
    expect(sentDecisions()).toEqual(['accept recipe_1', 'accept recipe_1']);
});
