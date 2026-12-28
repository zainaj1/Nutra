import { authenticatedFetch } from '@/src/lib/authenticated-fetch';
import { getPlanIntent, startNewPlanIntent } from '@/src/features/plan/api/plan-creation-intent';
import { useAuth } from '@clerk/expo';
import { act, cleanup, fireEvent, render as renderPage, waitFor } from '@testing-library/react-native/pure';
import { fileStorage } from '../../src/lib/file-storage';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StrictMode, type ReactElement } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { notePreferencesSaved } from '../../src/features/preferences/hooks/preferences-changes';
import SelectMeals from '../../src/app/(app)/(tabs)/(setup)/select-meals';

const mockPush = jest.fn();
const mockDismissTo = jest.fn();
// The real router is the same object on every render.
const mockRouter = { push: mockPush, dismissTo: mockDismissTo };
jest.mock('@clerk/expo', () => ({
    useAuth: jest.fn(), useUser: () => jest.requireActual('../../test-support/ai-permission').userWhoAllowsAi,
}));
jest.mock('expo-router', () => ({
    useLocalSearchParams: jest.fn(),
    useFocusEffect: jest.fn(),
    useRouter: () => mockRouter,
}));
jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => `key-${Math.random()}`) }));
jest.mock('../../src/lib/file-storage', () => ({ fileStorage: { read: jest.fn(), write: jest.fn() } }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({
    SafeAreaProvider: ({ children }: any) => children,
    SafeAreaView: ({ children }: any) => children,
}));
jest.mock('@/src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('@/src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));

// Swiping needs the root view that the app's root layout provides.
const render = (page: ReactElement) => renderPage(page, { wrapper: GestureHandlerRootView });

const plan = { generation_id: 'generation_1', accepted_recipe_count: 0, required_recipe_count: 6 };
const recipe = {
    recipe_id: 'recipe_1', name: 'Chicken', cookingDetails: { cookTime: '30 min', difficulty: 1 },
    nutritionPerServing: { calories: 400, carbohydrates: 30, fat: 10, protein: 30 }
};
const response = (data: any, status = 200) => ({ ok: status < 400, status, json: async () => data }) as Response;
const reviewOf = (generationId: string) => ({ pathname: '/(app)/(tabs)/(setup)/plan-review', params: { generationId } });
const getToken = jest.fn();
const write = jest.fn();
let userSequence = 0;
let currentUser: string;
const files = new Map<string, string>();
const requirements = { cook_days: 3, number_of_people: 2, meals: ['breakfast', 'dinner'] };
const baseUrl = `https://${process.env.EXPO_PUBLIC_ADDRESS}/api/plan_generations`;

beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useLocalSearchParams).mockReturnValue({ cookDayCount: '3', people: '2', meals: 'breakfast,dinner' });
    files.clear();
    currentUser = `user-${++userSequence}`;
    jest.mocked(useAuth).mockReturnValue({ getToken, userId: currentUser, isLoaded: true, isSignedIn: true } as never);
    jest.mocked(fileStorage.read).mockImplementation(async name => files.get(name));
    jest.mocked(fileStorage.write).mockImplementation(async (name, data) => { write(data); files.set(name, data); });
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) =>
        response(url.endsWith('/candidates') ? recipe : plan));
});
afterEach(async () => { await cleanup(); });

it('resumes a completed plan by URL and opens its review with the same plan ID', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ generationId: 'linked/plan' });
    jest.mocked(authenticatedFetch).mockResolvedValue(response({
        ...plan, generation_id: 'linked/plan',
        accepted_recipe_count: 6, status: 'COMPLETED'
    }));
    const screen = await render(<SelectMeals />);
    await waitFor(() => expect(screen.getByText('All recipes chosen!')).toBeTruthy());
    expect(authenticatedFetch).toHaveBeenCalledTimes(1);
    expect(authenticatedFetch).toHaveBeenCalledWith(getToken, `${baseUrl}/linked%2Fplan`);
    expect(mockDismissTo.mock.calls).toEqual([[reviewOf('linked/plan')]]);
});

it('does not create a replacement when a linked plan is missing', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ generationId: 'missing-plan' });
    jest.mocked(authenticatedFetch).mockResolvedValue(response({ detail: 'Plan generation not found' }, 404));
    const screen = await render(<SelectMeals />);
    await waitFor(() => expect(screen.getByText('Plan generation not found')).toBeTruthy());
    expect(authenticatedFetch).toHaveBeenCalledTimes(1);
});

it('only opens the review after accepting the final recipe and refreshing the plan', async () => {
    const screen = await render(<SelectMeals />);
    await waitFor(() => expect(screen.getByText('Chicken')).toBeTruthy());
    expect(mockDismissTo).not.toHaveBeenCalled();
    let finishRefresh!: (value: Response) => void;
    jest.mocked(authenticatedFetch).mockResolvedValueOnce(response(null))
        .mockReturnValueOnce(new Promise(resolve => { finishRefresh = resolve; }));
    await fireEvent.press(screen.getByRole('button', { name: 'Accept recipe' }));
    expect(mockDismissTo).not.toHaveBeenCalled();
    await act(async () => { finishRefresh(response({ ...plan, status: 'COMPLETED', accepted_recipe_count: 6 })); });
    await waitFor(() => expect(screen.getByText('All recipes chosen!')).toBeTruthy());
    expect(screen.getByText('6 of 6 selected')).toBeTruthy();
    expect(mockDismissTo.mock.calls).toEqual([[reviewOf(plan.generation_id)]]);
});

it('starts only one plan while a slow initial request spans multiple renders', async () => {
    let finish!: (value: Response) => void;
    const pending = new Promise<Response>(resolve => { finish = resolve; });
    jest.mocked(authenticatedFetch).mockImplementation(async (_token, url) =>
        url.endsWith('/plan_generations') ? pending : response(recipe));
    const screen = await render(<SelectMeals />);
    try {
        await screen.rerender(<SelectMeals />);
        await screen.rerender(<SelectMeals />);
        expect(authenticatedFetch).toHaveBeenCalledTimes(1);
    } finally {
        await act(async () => { finish(response(plan)); });
    }
    await waitFor(() => expect(screen.getByText('Chicken')).toBeTruthy());
});

it('waits until Clerk is loaded and signed in', async () => {
    jest.mocked(useAuth).mockReturnValue({ getToken, userId: currentUser, isLoaded: false, isSignedIn: false } as never);
    const screen = await render(<SelectMeals />);
    expect(authenticatedFetch).not.toHaveBeenCalled();
    jest.mocked(useAuth).mockReturnValue({ getToken, userId: currentUser, isLoaded: true, isSignedIn: true } as never);
    await screen.rerender(<SelectMeals />);
    await waitFor(() => expect(screen.getByText('Chicken')).toBeTruthy());
});

it('stops after a 401 without saving the error or retrying on renders', async () => {
    jest.mocked(authenticatedFetch).mockResolvedValue(response({ error: 'unauthorized', reason: 'TOKEN_EXPIRED' }, 401));
    const screen = await render(<SelectMeals />);
    await waitFor(() => expect(screen.getByText(/session has expired/i)).toBeTruthy());
    await screen.rerender(<SelectMeals />);
    expect(authenticatedFetch).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledTimes(1); // Persist the intent before the failed request.
    expect(JSON.parse(write.mock.calls[0][0])).not.toHaveProperty('planId');
});

it('does not create duplicate plans under StrictMode effect replay', async () => {
    const screen = await render(<StrictMode><SelectMeals /></StrictMode>);
    await waitFor(() => expect(screen.getByText('Chicken')).toBeTruthy());
    const creations = jest.mocked(authenticatedFetch).mock.calls.filter(([, url]) => url.endsWith('/plan_generations'));
    expect(creations).toHaveLength(1);
});

it('resumes a saved plan instead of creating another plan', async () => {
    jest.mocked(fileStorage.read).mockResolvedValue(JSON.stringify({ key: 'saved-key', requirements, planId: plan.generation_id }));
    const screen = await render(<SelectMeals />);
    await waitFor(() => expect(screen.getByText('Chicken')).toBeTruthy());
    expect(authenticatedFetch).toHaveBeenCalledTimes(2);
    expect(jest.mocked(authenticatedFetch).mock.calls[0][1]).toContain('/plan_generations/generation_1');
    expect(jest.mocked(authenticatedFetch).mock.calls.some(([, url]) => url.endsWith('/plan_generations'))).toBe(false);
});

it('shares a pending creation when the screen unmounts and mounts again', async () => {
    let finish!: (value: Response) => void;
    const pending = new Promise<Response>(resolve => { finish = resolve; });
    jest.mocked(authenticatedFetch).mockImplementation(async (_token, url) =>
        url.endsWith('/plan_generations') ? pending : response(recipe));
    const first = await render(<SelectMeals />);
    await first.unmount();
    const second = await render(<SelectMeals />);
    try {
        const creations = jest.mocked(authenticatedFetch).mock.calls.filter(([, url]) => url.endsWith('/plan_generations'));
        expect(creations).toHaveLength(1);
    } finally {
        await act(async () => { finish(response(plan)); });
    }
    await waitFor(() => expect(second.getByText('Chicken')).toBeTruthy());
});

it('allows a new mount to retry a failed creation', async () => {
    jest.mocked(authenticatedFetch).mockResolvedValueOnce(response({ error: 'unauthorized', reason: 'TOKEN_EXPIRED' }, 401));
    const first = await render(<SelectMeals />);
    await waitFor(() => expect(first.getByText(/session has expired/i)).toBeTruthy());
    await first.unmount();
    const second = await render(<SelectMeals />);
    await waitFor(() => expect(second.getByText('Chicken')).toBeTruthy());
    const creations = jest.mocked(authenticatedFetch).mock.calls.filter(([, url]) => url.endsWith('/plan_generations'));
    expect(creations).toHaveLength(2);
});


it('shares a slow missing-plan lookup across remounts before creating a replacement', async () => {
    let finishLookup!: (value: Response) => void;
    const pendingLookup = new Promise<Response>(resolve => { finishLookup = resolve; });
    jest.mocked(fileStorage.read).mockResolvedValue(JSON.stringify({ key: 'deleted-key', requirements, planId: 'deleted-plan' }));
    jest.mocked(authenticatedFetch).mockImplementation(async (_token, url) => {
        if (url.endsWith('/deleted-plan')) return pendingLookup;
        return response(url.endsWith('/candidates') ? recipe : plan);
    });
    const first = await render(<SelectMeals />);
    await first.unmount();
    const second = await render(<SelectMeals />);
    try {
        const lookups = jest.mocked(authenticatedFetch).mock.calls.filter(([, url]) => url.endsWith('/deleted-plan'));
        expect(lookups).toHaveLength(1);
    } finally {
        await act(async () => { finishLookup(response({ detail: 'Not found' }, 404)); });
    }
    await waitFor(() => expect(second.getByText('Chicken')).toBeTruthy());
    const creations = jest.mocked(authenticatedFetch).mock.calls.filter(([, url]) => url.endsWith('/plan_generations'));
    expect(creations).toHaveLength(1);
});


it('persists the creation key before sending and reuses it after a failed request and remount', async () => {
    const keys: string[] = [];
    jest.mocked(authenticatedFetch).mockImplementation(async (_token, url, options) => {
        if (!url.endsWith('/plan_generations')) return response(recipe);
        const key = (options?.headers as Record<string, string>)['Idempotency-Key'];
        const stored = [...files.values()].map(value => JSON.parse(value));
        expect(stored.some(value => value.key === key)).toBe(true);
        keys.push(key);
        return keys.length === 1 ? response({ error: 'unavailable' }, 503) : response(plan, 201);
    });
    const first = await render(<SelectMeals />);
    await waitFor(() => expect(first.getByText(/temporarily unavailable/)).toBeTruthy());
    await first.unmount();
    const second = await render(<SelectMeals />);
    await waitFor(() => expect(second.getByText('Chicken')).toBeTruthy());
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
    const creation = jest.mocked(authenticatedFetch).mock.calls.find(([, url]) => url.endsWith('/plan_generations'))!;
    expect(JSON.parse(creation[2]!.body as string)).toEqual(requirements);
});

it('reads intent keys from disk and rotates them only for an intentionally new plan', async () => {
    const original = await getPlanIntent(baseUrl, currentUser, requirements);
    expect((await getPlanIntent(baseUrl, currentUser, requirements)).key).toBe(original.key);
    await expect(getPlanIntent(baseUrl, currentUser, { ...requirements, cook_days: 7 })).rejects.toThrow(/Start a new plan/);
    const next = await startNewPlanIntent(baseUrl, currentUser);
    expect(next.key).not.toBe(original.key);
    expect((await getPlanIntent(baseUrl, currentUser, requirements)).key).toBe(next.key);
    expect((await getPlanIntent(baseUrl, 'another-user', requirements)).key).not.toBe(next.key);
});

it('stops before sending when the intent cannot be persisted', async () => {
    jest.mocked(fileStorage.write).mockRejectedValueOnce(new Error('Storage full'));
    const screen = await render(<SelectMeals />);
    await waitFor(() => expect(screen.getByText('Storage full')).toBeTruthy());
    expect(authenticatedFetch).not.toHaveBeenCalled();
});

it('shows a key conflict without rotating the intent or retrying', async () => {
    jest.mocked(authenticatedFetch).mockResolvedValue(response({ error: 'idempotency_key_conflict' }, 409));
    const screen = await render(<SelectMeals />);
    await waitFor(() => expect(screen.getByText(/already used with different requirements/)).toBeTruthy());
    await screen.rerender(<SelectMeals />);
    expect(authenticatedFetch).toHaveBeenCalledTimes(1);
});


it('reuses the persisted key after reloading the intent module', async () => {
    const original = await getPlanIntent(baseUrl, currentUser, requirements);
    await jest.isolateModulesAsync(async () => {
        // Reload the implementation while retaining the mocked on-disk files.
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const restarted = require('../../src/features/plan/api/plan-creation-intent') as typeof import('../../src/features/plan/api/plan-creation-intent');
        expect((await restarted.getPlanIntent(baseUrl, currentUser, requirements)).key).toBe(original.key);
    });
});

it('does not send a creation request until an asynchronous key save completes', async () => {
    let finish!: () => void;
    jest.mocked(fileStorage.write).mockImplementationOnce((name, contents) => new Promise<void>(resolve => {
        finish = () => { files.set(name, contents); resolve(); };
    }));
    const screen = await render(<SelectMeals />);
    await waitFor(() => expect(fileStorage.write).toHaveBeenCalledTimes(1));
    expect(authenticatedFetch).not.toHaveBeenCalled();
    await act(async () => { finish(); });
    await waitFor(() => expect(screen.getByText('Chicken')).toBeTruthy());
});

it.each([
    ['a failed generation', 502, { error: 'candidate_generation_failed', reason: 'Generation did not produce a valid recipe.' },
        'We couldn’t create a recipe this time. Please try again shortly.'],
    ['an explained request error', 409, { error: 'plan_completed', reason: 'Plan generation is already completed' },
        'Plan generation is already completed'],
    ['an unknown server error', 500, { error: 'internal_failure', reason: 'Traceback' },
        'The recipe service is temporarily unavailable. Please try again shortly.'],
    ['a code without an explanation', 400, { error: 'bad_input' }, 'Could not load your recipe.'],
])('shows a readable message for %s', async (_label, status, body, message) => {
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) =>
        url.endsWith('/candidates') ? response(body, status) : response(plan));
    const screen = await render(<SelectMeals />);
    await waitFor(() => expect(screen.getByText(message)).toBeTruthy());
    expect(screen.queryByText(body.error)).toBeNull();
});

it('explains how to replace a recipe that no longer fits the plan', async () => {
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        if (url.endsWith('/accept')) return response({ error: 'batch_allocation_conflict', reason: 'Reserved protein allocation' }, 409);
        return response(url.endsWith('/candidates') ? recipe : plan);
    });
    const screen = await render(<SelectMeals />);
    await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: 'Accept recipe' })));
    await waitFor(() => expect(screen.getByText(/no longer fits your plan’s nutrition targets/)).toBeTruthy());
    expect(screen.queryByText('batch_allocation_conflict')).toBeNull();
});

const nextRecipe = { ...recipe, recipe_id: 'recipe_2', name: 'Salmon' };

it.each([
    ['skipping when the replacement fails', 'Reject recipe', 502, { error: 'candidate_generation_failed' }],
    ['skipping when the request times out upstream', 'Reject recipe', 524, {}],
    ['accepting a recipe that is no longer active', 'Accept recipe', 409, { error: 'no_active_candidate' }],
])('clears the old recipe and offers a new one after %s', async (_label, button, status, body) => {
    const candidates = [recipe, nextRecipe];
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        if (/\/(accept|reject)$/.test(url)) return response(body, status);
        return response(url.endsWith('/candidates') ? candidates.shift() : plan);
    });
    const screen = await render(<SelectMeals />);
    await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: button })));
    await waitFor(() => expect(screen.getByText('Try again')).toBeTruthy());
    expect(screen.queryByText('Chicken')).toBeNull();
    expect(screen.queryByText(/Your recipe is still here/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Accept recipe' })).toBeNull();

    await fireEvent.press(screen.getByText('Try again'));
    await waitFor(() => expect(screen.getByText('Salmon')).toBeTruthy());
    expect(screen.queryByText('Try again')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
});

it('does not show an accepted recipe again when the next one is unavailable', async () => {
    const candidates = [recipe, nextRecipe];
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        if (url.endsWith('/accept')) return response({ ...recipe, status: 'ACCEPTED' });
        if (url.endsWith('/candidates')) return response(candidates.shift());
        return response(candidates.length === 2 ? plan : { ...plan, accepted_recipe_count: 1 });
    });
    const screen = await render(<SelectMeals />);
    await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: 'Accept recipe' })));
    await waitFor(() => expect(screen.getByText('1 of 6 selected')).toBeTruthy());
    expect(screen.queryByText('Chicken')).toBeNull();
    await fireEvent.press(screen.getByText('Try again'));
    await waitFor(() => expect(screen.getByText('Salmon')).toBeTruthy());
});

it('keeps the recipe when accepting fails and it is still active', async () => {
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        if (url.endsWith('/accept')) return response({}, 503);
        return response(url.endsWith('/candidates') ? recipe : plan);
    });
    const screen = await render(<SelectMeals />);
    await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: 'Accept recipe' })));
    await waitFor(() => expect(screen.getByText(/Your recipe is still here/)).toBeTruthy());
    expect(screen.getByText('Chicken')).toBeTruthy();
    expect(screen.queryByText('Try again')).toBeNull();
});

it('keeps offering a retry when loading the recipe fails repeatedly', async () => {
    const results = [response({}, 503), response({}, 503), response(recipe)];
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) =>
        url.endsWith('/candidates') ? results.shift()! : response(plan));
    const screen = await render(<SelectMeals />);
    await fireEvent.press(await waitFor(() => screen.getByText('Try again')));
    await fireEvent.press(await waitFor(() => screen.getByText('Try again')));
    await waitFor(() => expect(screen.getByText('Chicken')).toBeTruthy());
    expect(results).toHaveLength(0);
});

it.each([['Accept recipe', 'accept'], ['Reject recipe', 'reject']])('names the recipe on screen when pressing %s', async (button, action) => {
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) =>
        response(/\/(candidates|accept|reject)$/.test(url) ? recipe : plan));
    const screen = await render(<SelectMeals />);
    await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: button })));
    const decision = jest.mocked(authenticatedFetch).mock.calls.find(([, url]) => url.endsWith(`/candidates/${action}`))!;
    expect(decision[2]).toEqual({
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ recipe_id: 'recipe_1', ...(action === 'accept' && { review: true }) }),
    });
});

it('recovers when an accept was saved but its reply was lost', async () => {
    let accepts = 0;
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        if (url.endsWith('/accept')) {
            if (++accepts === 1) throw new TypeError('Network request failed');
            return response({ error: 'no_active_candidate' }, 409);
        }
        if (url.endsWith('/candidates')) return response(accepts ? nextRecipe : recipe);
        return response(accepts ? { ...plan, accepted_recipe_count: 1 } : plan);
    });
    const screen = await render(<SelectMeals />);
    await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: 'Accept recipe' })));
    await waitFor(() => expect(screen.getByText(/Your recipe is still here/)).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Accept recipe' }));
    await fireEvent.press(await waitFor(() => screen.getByText('Try again')));
    await waitFor(() => expect(screen.getByText('Salmon')).toBeTruthy());
    expect(screen.getByText('1 of 6 selected')).toBeTruthy();
});

it('shows the finished plan when the final recipe was already accepted', async () => {
    let accepted = false;
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        if (url.endsWith('/accept')) {
            accepted = true;
            return response({ error: 'plan_completed', reason: 'Plan generation is already completed' }, 409);
        }
        if (url.endsWith('/candidates')) return response(recipe);
        return response(accepted ? { ...plan, status: 'COMPLETED', accepted_recipe_count: 6 } : plan);
    });
    const screen = await render(<SelectMeals />);
    await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: 'Accept recipe' })));
    await waitFor(() => expect(screen.getByText('All recipes chosen!')).toBeTruthy());
    expect(screen.getByText('6 of 6 selected')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
});

it('clears a skipped recipe while its replacement is still being prepared', async () => {
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        if (url.endsWith('/reject')) return response({ error: 'generation_in_progress', reason: 'Your recipes are still being prepared. Please try again shortly.' }, 409);
        return response(url.endsWith('/candidates') ? recipe : plan);
    });
    const screen = await render(<SelectMeals />);
    await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: 'Reject recipe' })));
    await waitFor(() => expect(screen.getByText(/still being prepared/)).toBeTruthy());
    expect(screen.queryByText('Chicken')).toBeNull();
    expect(screen.getByText('Try again')).toBeTruthy();
});

it('explains a lost connection when the screen opens', async () => {
    jest.mocked(authenticatedFetch).mockRejectedValue(new TypeError('Network request failed'));
    const screen = await render(<SelectMeals />);
    await waitFor(() => expect(screen.getByText('Could not connect to the recipe service. Check your connection and try again.')).toBeTruthy());
    expect(screen.queryByText('Network request failed')).toBeNull();
});

it('sends one request when a button is pressed twice', async () => {
    let finish!: (value: Response) => void;
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        if (url.endsWith('/accept')) return new Promise<Response>(resolve => { finish = resolve; });
        return response(url.endsWith('/candidates') ? recipe : plan);
    });
    const screen = await render(<SelectMeals />);
    const button = await waitFor(() => screen.getByRole('button', { name: 'Accept recipe' }));
    await act(async () => {
        button.props.onClick?.({ stopPropagation: jest.fn() });
        button.props.onClick?.({ stopPropagation: jest.fn() });
    });
    expect(jest.mocked(authenticatedFetch).mock.calls.filter(([, url]) => url.endsWith('/accept'))).toHaveLength(1);
    await act(async () => { finish(response(nextRecipe)); });
    await waitFor(() => expect(screen.getByText('Salmon')).toBeTruthy());
});

it('refreshes the plan without sending the accepted recipe again', async () => {
    let planLoads = 0;
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        if (url.endsWith('/accept')) return response(nextRecipe);
        if (url.endsWith('/candidates')) return response(recipe);
        if (url.endsWith('/generation_1') && ++planLoads === 1) return response({}, 503);
        return response({ ...plan, accepted_recipe_count: planLoads ? 1 : 0 });
    });
    const screen = await render(<SelectMeals />);
    await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: 'Accept recipe' })));
    await fireEvent.press(await waitFor(() => screen.getByText('Refresh plan')));
    await waitFor(() => expect(screen.getByText('Salmon')).toBeTruthy());
    expect(screen.getByText('1 of 6 selected')).toBeTruthy();
    expect(jest.mocked(authenticatedFetch).mock.calls.filter(([, url]) => url.endsWith('/accept'))).toHaveLength(1);
});

it('says when a linked plan has been cancelled', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ generationId: 'generation_1' });
    jest.mocked(authenticatedFetch).mockResolvedValue(response({ ...plan, status: 'CANCELLED' }));
    const screen = await render(<SelectMeals />);
    await waitFor(() => expect(screen.getByText('This plan has been cancelled.')).toBeTruthy());
    expect(screen.queryByText('Try again')).toBeNull();
    expect(authenticatedFetch).toHaveBeenCalledTimes(1);
});

const completedPlan = { ...plan, status: 'COMPLETED', accepted_recipe_count: 6 };
const creations = () => jest.mocked(authenticatedFetch).mock.calls.filter(([, url]) => url.endsWith('/plan_generations'));
const creationKeys = () => creations().map(([, , options]) => (options!.headers as Record<string, string>)['Idempotency-Key']);
const saveFinishedIntent = async () => {
    const { key } = await getPlanIntent(baseUrl, currentUser, requirements);
    const [name] = [...files.keys()];
    files.set(name, JSON.stringify({ key, requirements, planId: 'generation_1' }));
    return key;
};

it('keeps the saved plan while its week is in progress', async () => {
    await saveFinishedIntent();
    jest.mocked(authenticatedFetch).mockResolvedValue(response(completedPlan));
    const screen = await render(<SelectMeals />);
    await waitFor(() => expect(screen.getByText('All recipes chosen!')).toBeTruthy());
    expect(creations()).toHaveLength(0);
});

it.each([
    ['its week is over or it was ended', response({ reason: 'No active plan generation found' }, 404)],
    ['another plan replaced it', response({ ...completedPlan, generation_id: 'other-plan' })],
])('creates a new plan for the same answers when %s', async (_label, activePlan) => {
    const finishedKey = await saveFinishedIntent();
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        if (url.includes('/active_plan_generation')) return activePlan;
        if (url.endsWith('/candidates')) return response(recipe);
        return response(url.endsWith('/generation_1') ? completedPlan : { ...plan, generation_id: 'generation_2' });
    });
    const screen = await render(<StrictMode><SelectMeals /></StrictMode>);
    await waitFor(() => expect(screen.getByText('Chicken')).toBeTruthy());
    expect(creationKeys()).toEqual([expect.any(String)]);
    expect(creationKeys()[0]).not.toBe(finishedKey);
    expect(JSON.parse([...files.values()][0])).toEqual({ key: creationKeys()[0], requirements, planId: 'generation_2' });
});

it('offers a new plan when the answers differ from the saved request, without deleting anything', async () => {
    const saved = await getPlanIntent(baseUrl, currentUser, { ...requirements, cook_days: 7 });
    const screen = await render(<SelectMeals />);
    const button = await waitFor(() => screen.getByRole('button', { name: 'Start a new plan' }));
    expect(authenticatedFetch).not.toHaveBeenCalled();

    await fireEvent.press(button);
    await waitFor(() => expect(screen.getByText('Chicken')).toBeTruthy());
    expect(creationKeys()).toEqual([expect.any(String)]);
    expect(creationKeys()[0]).not.toBe(saved.key);
    expect(JSON.parse(creations()[0][2]!.body as string)).toEqual(requirements);
    expect(jest.mocked(authenticatedFetch).mock.calls.some(([, , options]) => options?.method === 'DELETE')).toBe(false);
});

it('sends the meals eaten in a day, and never resumes a plan with targets after they were turned off', async () => {
    const withTargets = await getPlanIntent(baseUrl, currentUser, { ...requirements, meals_per_day: 3 });
    jest.mocked(useLocalSearchParams).mockReturnValue({
        cookDayCount: '3', people: '2', meals: 'breakfast,dinner', mealsPerDay: '3', targets: 'off',
    });
    const screen = await render(<SelectMeals />);
    await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: 'Start a new plan' })));
    await waitFor(() => expect(screen.getByText('Chicken')).toBeTruthy());
    expect(creationKeys()).toEqual([expect.any(String)]);
    expect(creationKeys()[0]).not.toBe(withTargets.key);
    // The server reads the saved choice, so the local marker is not sent.
    expect(JSON.parse(creations()[0][2]!.body as string)).toEqual({ ...requirements, meals_per_day: 3 });
});

it('sends the chosen cooking dates and the Monday of their week', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({
        cookDayCount: '2', cookingDates: '2099-01-08,2099-01-06', people: '2', meals: 'breakfast,dinner',
    });
    const screen = await render(<SelectMeals />);
    await waitFor(() => expect(screen.getByText('Chicken')).toBeTruthy());
    expect(JSON.parse(creations()[0][2]!.body as string)).toEqual({
        ...requirements, cook_days: 2, week_start: '2099-01-05', cooking_dates: ['2099-01-06', '2099-01-08'],
    });
});

it.each([
    ['this week’s plan is still active', response({ ...completedPlan, generation_id: 'this-week' }), 0],
    ['the user ended it', response({ reason: 'No active plan generation found' }, 404), 1],
])('decides whether to replace a finished plan for a later week when %s', async (_label, activePlan, created) => {
    jest.mocked(useLocalSearchParams).mockReturnValue({
        cookDayCount: '1', cookingDates: '2099-01-05', people: '2', meals: 'breakfast,dinner',
    });
    const dated = { ...requirements, cook_days: 1, week_start: '2099-01-05', cooking_dates: ['2099-01-05'] };
    const { key } = await getPlanIntent(baseUrl, currentUser, dated);
    files.set([...files.keys()][0], JSON.stringify({ key, requirements: dated, planId: 'generation_1' }));
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        if (url.includes('/active_plan_generation')) return activePlan;
        if (url.endsWith('/candidates')) return response(recipe);
        return response(url.endsWith('/generation_1') ? { ...completedPlan, requirements: dated } : { ...plan, generation_id: 'generation_2' });
    });
    const screen = await render(<SelectMeals />);
    await waitFor(() => expect(screen.getByText(created ? 'Chicken' : 'All recipes chosen!')).toBeTruthy());
    expect(creations()).toHaveLength(created);
});

/** Run what the screen does each time the user returns to it. */
async function returnToScreen() {
    const callbacks = new Set(jest.mocked(useFocusEffect).mock.calls.map(([callback]) => callback));
    await act(async () => { callbacks.forEach(callback => { callback(); }); });
}

const editPreferences = { pathname: '/(app)/(tabs)/(setup)/food-preferences', params: { edit: 'true' } };

it('checks the recipe on screen again after food preferences were saved, and only then', async () => {
    const screen = await render(<SelectMeals />);
    await waitFor(() => expect(screen.getByText('Chicken')).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Edit food preferences' }));
    expect(mockPush).toHaveBeenCalledWith(editPreferences);

    const requestCount = jest.mocked(authenticatedFetch).mock.calls.length;
    await returnToScreen();
    expect(authenticatedFetch).toHaveBeenCalledTimes(requestCount);

    notePreferencesSaved();
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) =>
        response(url.endsWith('/candidates') ? { ...recipe, recipe_id: 'recipe_2', name: 'Bean stew' } : plan));
    await returnToScreen();
    await waitFor(() => expect(screen.getByText('Bean stew')).toBeTruthy());
    expect(screen.queryByText('Chicken')).toBeNull();
});

const noRecipeFits = () => response({ error: 'no_recipe_fits_preferences', reason: 'stub' }, 409);

it.each([['opening the plan', '/plan_generations'], ['loading a recipe', '/candidates']])(
    'offers to edit preferences when nothing fits while %s, then continues', async (_label, path) => {
        jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) =>
            url.endsWith(path) ? noRecipeFits() : response(url.endsWith('/candidates') ? recipe : plan));
        const screen = await render(<SelectMeals />);
        const button = await waitFor(() => screen.getByRole('button', { name: 'Edit preferences' }));
        expect(screen.getByText('We couldn’t find a recipe that fits everything you avoid.')).toBeTruthy();
        await fireEvent.press(button);
        expect(mockPush).toHaveBeenCalledWith(editPreferences);

        notePreferencesSaved();
        jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) =>
            response(url.endsWith('/candidates') ? recipe : plan));
        await returnToScreen();
        await waitFor(() => expect(screen.getByText('Chicken')).toBeTruthy());
        expect(new Set(creationKeys()).size).toBe(1);
    },
);

it.each([
    ['Accept recipe', 'candidate_restricted', /no longer fits your food preferences/, 'Try again'],
    ['Reject recipe', 'no_recipe_fits_preferences', /fits everything you avoid/, 'Edit preferences'],
])('removes the recipe when %s answers %s', async (press, error, message, action) => {
    const screen = await render(<SelectMeals />);
    await waitFor(() => expect(screen.getByText('Chicken')).toBeTruthy());
    jest.mocked(authenticatedFetch).mockResolvedValueOnce(response({ error, reason: 'stub' }, 409));
    await fireEvent.press(screen.getByRole('button', { name: press }));
    await waitFor(() => expect(screen.getByText(message)).toBeTruthy());
    expect(screen.queryByText('Chicken')).toBeNull();
    expect(screen.getByRole('button', { name: action })).toBeTruthy();
});

it('retries opening the plan with one request and the same key', async () => {
    let finishRetry!: (value: Response) => void;
    let attempts = 0;
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        if (url.endsWith('/candidates')) return response(recipe);
        return ++attempts === 1 ? response({}, 503) : new Promise<Response>(resolve => { finishRetry = resolve; });
    });
    const screen = await render(<SelectMeals />);
    const button = await waitFor(() => screen.getByRole('button', { name: 'Try again' }));
    await act(async () => {
        button.props.onClick?.({ stopPropagation: jest.fn() });
        button.props.onClick?.({ stopPropagation: jest.fn() });
    });
    await waitFor(() => expect(creations()).toHaveLength(2));
    await act(async () => { finishRetry(response(plan)); });
    await waitFor(() => expect(screen.getByText('Chicken')).toBeTruthy());
    expect(creations()).toHaveLength(2);
    expect(creationKeys()[0]).toBe(creationKeys()[1]);
});

it('offers no retry for a linked plan that does not exist', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ generationId: 'missing-plan' });
    jest.mocked(authenticatedFetch).mockResolvedValue(response({ reason: 'Plan generation not found' }, 404));
    const screen = await render(<SelectMeals />);
    await waitFor(() => expect(screen.getByText('Plan generation not found')).toBeTruthy());
    expect(screen.queryByText('Try again')).toBeNull();
    expect(screen.queryByText('Start a new plan')).toBeNull();
});

describe('undo and replace', () => {
    const undoable = { ...plan, status: 'IN_PROGRESS', accepted_recipe_count: 1, undoable_recipe_id: 'recipe_1' };
    const inReview = { ...plan, status: 'IN_REVIEW', accepted_recipe_count: 6 };
    const sent = (path: string, method = 'POST') => jest.mocked(authenticatedFetch).mock.calls
        .filter(([, url, options]) => url.endsWith(path) && options?.method === method);

    it('brings back the last recipe and the count, once for a double press', async () => {
        let undone = false;
        jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
            if (url.endsWith('/undo')) { undone = true; return response(recipe); }
            if (url.endsWith('/candidates')) return response(nextRecipe);
            return response(undone ? plan : undoable);
        });
        const screen = await render(<SelectMeals />);
        const button = await waitFor(() => screen.getByRole('button', { name: 'Undo last choice' }));
        expect(screen.getByText('1 of 6 selected')).toBeTruthy();
        await act(async () => { button.props.onClick({}); button.props.onClick({}); });
        await waitFor(() => expect(screen.getByText('Chicken')).toBeTruthy());
        expect(screen.getByText('0 of 6 selected')).toBeTruthy();
        expect(sent('/undo').map(([, , options]) => options!.body)).toEqual([JSON.stringify({ recipe_id: 'recipe_1' })]);
        expect(screen.queryByRole('button', { name: 'Undo last choice' })).toBeNull();
    });

    it('keeps the recipe on screen when undoing fails', async () => {
        jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
            if (url.endsWith('/undo')) return response({ error: 'nothing_to_undo', reason: 'This choice can no longer be undone.' }, 409);
            return response(url.endsWith('/candidates') ? nextRecipe : undoable);
        });
        const screen = await render(<SelectMeals />);
        await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: 'Undo last choice' })));
        await waitFor(() => expect(screen.getByText('This choice can no longer be undone.')).toBeTruthy());
        expect(screen.getByText('Salmon')).toBeTruthy();
    });

    it('opens the review instead of asking for a recipe when every recipe is chosen', async () => {
        jest.mocked(useLocalSearchParams).mockReturnValue({ generationId: 'generation_1' });
        jest.mocked(authenticatedFetch).mockResolvedValue(response(inReview));
        await render(<SelectMeals />);
        await waitFor(() => expect(mockDismissTo.mock.calls).toEqual([[reviewOf('generation_1')]]));
        expect(sent('/candidates')).toHaveLength(0);
    });

    it('offers a replacement, then returns to the review once it is accepted', async () => {
        jest.mocked(useLocalSearchParams).mockReturnValue({ generationId: 'generation_1', replace: 'old' });
        jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
            if (url.endsWith('/replacement')) return response(nextRecipe);
            return response(url.endsWith('/accept') ? { ...nextRecipe, status: 'ACCEPTED' } : inReview);
        });
        const screen = await render(<SelectMeals />);
        await waitFor(() => expect(screen.getByText('Salmon')).toBeTruthy());
        expect(screen.getByText('Choose another recipe')).toBeTruthy();
        expect(sent('/replacement')[0][2]!.body).toBe(JSON.stringify({ recipe_id: 'old' }));
        await fireEvent.press(screen.getByRole('button', { name: 'Accept recipe' }));
        await waitFor(() => expect(mockDismissTo.mock.calls).toEqual([[reviewOf('generation_1')]]));
    });

    it.each([['a recipe is offered', 200], ['none could be made', 502]])('keeps the current recipe when %s', async (_label, status) => {
        jest.mocked(useLocalSearchParams).mockReturnValue({ generationId: 'generation_1', replace: 'old' });
        jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url, options) => {
            if (options?.method === 'DELETE') return response(null, 204);
            return url.endsWith('/replacement') ? response(status === 200 ? nextRecipe : {}, status) : response(inReview);
        });
        const screen = await render(<SelectMeals />);
        await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: 'Keep my current recipe' })));
        await waitFor(() => expect(mockDismissTo.mock.calls).toEqual([[reviewOf('generation_1')]]));
        expect(sent('/replacement', 'DELETE')).toHaveLength(1);
    });
});
