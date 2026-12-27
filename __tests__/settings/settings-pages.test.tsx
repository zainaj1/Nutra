import { useAuth, useClerk, useUser } from '@clerk/expo';
import { router } from 'expo-router';
import { act, cleanup, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Text } from 'react-native';
import Layout from '../../src/app/(app)/_layout';
import Settings from '../../src/app/(app)/settings';
import AccountSettings from '../../src/app/(app)/settings/account';
import AppSettings from '../../src/app/(app)/settings/app';
import FeedbackPage from '../../src/app/(app)/settings/feedback';
import SettingsGoals from '../../src/app/(app)/settings/goals';
import NutritionSettings from '../../src/app/(app)/settings/nutrition';
import PlanningSettings from '../../src/app/(app)/settings/planning';
import SettingsTargets from '../../src/app/(app)/settings/targets';
import { authenticatedFetch } from '../../src/lib/authenticated-fetch';

// Uses the real router: some of these tests are about which pages stay mounted.
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useClerk: jest.fn(), useSession: () => ({ session: null }), useUser: jest.fn() }));
jest.mock('@clerk/expo/google', () => ({ useSignInWithGoogle: jest.fn() }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../../src/lib/file-storage', () => ({ fileStorage: { read: jest.fn(), write: jest.fn().mockResolvedValue(undefined) } }));
jest.mock('../../src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('../../src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));

const page = (name: string) => function Page() { return <Text>{name}</Text>; };
const routes = {
    '(app)/_layout': Layout,
    '(app)/index': page('start'),
    '(app)/(auth)/welcome': page('welcome'),
    '(app)/settings': Settings,
    '(app)/settings/nutrition': NutritionSettings,
    '(app)/settings/targets': SettingsTargets,
    '(app)/settings/goals': SettingsGoals,
    '(app)/settings/planning': PlanningSettings,
    '(app)/settings/app': AppSettings,
    '(app)/settings/account': AccountSettings,
    '(app)/settings/feedback': FeedbackPage,
};
const signedIn = { getToken: jest.fn(), userId: 'user-1', isLoaded: true, isSignedIn: true };
const reply = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data }) as Response;
/** What the server has, by the end of the path. */
let server: Record<string, unknown>;
let failing: string[];
const writes = (path: string) => jest.mocked(authenticatedFetch).mock.calls
    .filter(([, url, options]) => new URL(url).pathname.endsWith(path) && options?.method && options.method !== 'GET')
    .map(([, , options]) => options?.body && JSON.parse(String(options.body)));
const button = (name: string) => screen.getByRole('button', { name });
const isDisabled = (name: string) => button(name).props.accessibilityState.disabled;
const press = async (name: string) => { await act(async () => { fireEvent.press(button(name)); }); };
const pressBox = async (name: string) => { await act(async () => { fireEvent.press(screen.getByRole('checkbox', { name })); }); };
async function open(initialUrl: string) {
    await renderRouter(routes, { initialUrl });
    await act(async () => {});
}

beforeEach(() => {
    jest.clearAllMocks();
    failing = [];
    server = {
        user_macros: { protien: 120, fats: 60, carbs: 200 },
        preferences: { allergies: ['milk'], diets: ['halal'], excluded_ingredients: [], liked_ingredients: [], favourite_cuisines: [] },
        planning_defaults: { number_of_people: 2, meals_per_day: 3, meals: ['dinner'] },
        restriction_conflicts: [],
    };
    jest.mocked(useAuth).mockReturnValue(signedIn as never);
    jest.mocked(useUser).mockReturnValue({ user: { firstName: 'Sam' } } as never);
    jest.mocked(useClerk).mockReturnValue({ signOut: jest.fn() } as never);
    jest.mocked(authenticatedFetch).mockImplementation(async (_token, url) => {
        const name = new URL(url).pathname.split('/').pop()!;
        return failing.includes(name) ? reply({}, 503) : reply(server[name]);
    });
});
afterEach(async () => { await cleanup(); });

describe('Settings', () => {
    it('sums up the saved answers and opens each page, with the way back', async () => {
        await open('/settings');
        await waitFor(() => expect(screen.getByText('1,820 kcal · Halal · 1 allergy')).toBeTruthy());
        expect(screen.getByText('3 meals per day · 2 people')).toBeTruthy();
        for (const [row, path] of [[/^Nutrition & diet/, '/settings/nutrition'], [/^Planning defaults/, '/settings/planning'], [/^App preferences/, '/settings/app'], [/^Sam/, '/settings/account'], [/^Give feedback/, '/settings/feedback']] as const) {
            await act(async () => { fireEvent.press(screen.getByRole('button', { name: row })); });
            expect(screen).toHavePathname(path);
            await press('Go back');
            expect(screen).toHavePathname('/settings');
        }
    });

    it('still opens every page when the summaries cannot be loaded', async () => {
        failing = ['user_macros', 'preferences', 'planning_defaults'];
        await open('/settings');
        expect(screen.getByText('Daily targets, allergies and diets')).toBeTruthy();
        expect(screen.getByText('What new plans start with')).toBeTruthy();
    });

    it.each(['nutrition', 'targets', 'goals', 'planning', 'app'])('keeps signed-out visitors out of %s', async name => {
        jest.mocked(useAuth).mockReturnValue({ getToken: jest.fn(), userId: null, isLoaded: true, isSignedIn: false } as never);
        await open(`/settings/${name}`);
        expect(screen).toHavePathname('/welcome');
        expect(authenticatedFetch).not.toHaveBeenCalled();
    });
});

describe('Nutrition and diet', () => {
    it('shows old and new preferences and the planned meals that no longer fit, and saves only after confirming', async () => {
        server.restriction_conflicts = [{ recipe_name: 'Tofu bowl' }, { recipe_name: 'Tofu bowl' }];
        await open('/settings');
        await act(async () => { router.push('/settings/nutrition'); });
        expect(isDisabled('Review changes')).toBe(true);

        await pressBox('Soy');
        await act(async () => { fireEvent.changeText(screen.getByLabelText('Excluded ingredients'), 'Olives'); });
        await press('Review changes');

        expect(screen.getByLabelText('Allergies: from Milk to Milk, Soy')).toBeTruthy();
        expect(screen.getByLabelText('Excluded: from None to Olives')).toBeTruthy();
        expect(screen.queryByLabelText(/^Diet/)).toBeNull();
        expect(screen.getByText('1 planned recipe no longer fits')).toBeTruthy();
        expect(screen.getByText('Tofu bowl')).toBeTruthy();
        expect(writes('/restriction_conflicts')).toEqual([{ allergies: ['milk', 'soy'], diets: ['halal'], excluded_ingredients: ['Olives'] }]);
        expect(writes('/preferences')).toEqual([]);

        await press('Cancel');
        expect(writes('/preferences')).toEqual([]);
        expect(screen.getByLabelText('Excluded ingredients').props.value).toBe('Olives');

        await press('Review changes');
        await press('Save preferences');
        expect(writes('/preferences')).toEqual([expect.objectContaining({ allergies: ['milk', 'soy'], excluded_ingredients: ['Olives'] })]);
        expect(screen).toHavePathname('/settings');
    });

    it('does not count choosing an answer twice as a change', async () => {
        await open('/settings/nutrition');
        await pressBox('Milk');
        expect(isDisabled('Review changes')).toBe(false);
        await pressBox('Milk');
        expect(isDisabled('Review changes')).toBe(true);
    });

    it.each([['a failed check', undefined], ['an unreadable answer', [{ name: 'Tofu bowl' }]]])('never opens the review after %s', async (_name, answer) => {
        if (answer) server.restriction_conflicts = answer;
        else failing = ['restriction_conflicts'];
        await open('/settings/nutrition');
        await pressBox('Soy');
        await press('Review changes');
        expect(screen.getByText('Could not check your planned meals. Please try again.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Save preferences' })).toBeNull();

        failing = [];
        server.restriction_conflicts = [];
        await press('Review changes');
        expect(button('Save preferences')).toBeTruthy();
    });

    it('keeps the review open when saving fails', async () => {
        await open('/settings/nutrition');
        await pressBox('Soy');
        await press('Review changes');
        failing = ['preferences'];
        await press('Save preferences');
        expect(screen.getByText('Could not save your food preferences. Please try again.')).toBeTruthy();
        failing = [];
        await press('Save preferences');
        expect(writes('/preferences')).toHaveLength(2);
    });

    it('keeps unsaved food answers and the saved targets when recalculating is cancelled', async () => {
        await open('/settings/nutrition');
        await pressBox('Soy');
        await press('Calculate my targets');
        expect(screen).toHavePathname('/settings/targets');
        await press('Continue');
        expect(screen).toHavePathname('/settings/goals');
        await press('Use these targets');
        await press('Cancel');
        await press('Go back');
        await press('Go back');

        expect(screen).toHavePathname('/settings/nutrition');
        expect(screen.getByRole('checkbox', { name: 'Soy' }).props.accessibilityState.checked).toBe(true);
        expect(screen.getByText('1,820 kcal')).toBeTruthy();
        expect(writes('/user_macros')).toEqual([]);
    });

    it('returns with new targets, still holding the unsaved food answers', async () => {
        await open('/settings/nutrition');
        await pressBox('Soy');
        await press('Calculate my targets');
        await press('Continue');
        await press('Use these targets');
        server.user_macros = { protien: 105, fats: 39, carbs: 158 };
        await press('Save targets');

        expect(screen).toHavePathname('/settings/nutrition');
        await waitFor(() => expect(screen.getByText('105 g protein · 158 g carbs · 39 g fat')).toBeTruthy());
        expect(screen.getByRole('checkbox', { name: 'Soy' }).props.accessibilityState.checked).toBe(true);
        expect(writes('/user_macros')).toHaveLength(1);
    });

    it('says when targets are off', async () => {
        server.user_macros = {};
        await open('/settings/nutrition');
        expect(screen.getByText('You plan meals without calorie or macro targets.')).toBeTruthy();
    });
});

describe('Planning defaults', () => {
    it('shows the saved answers and saves changed ones', async () => {
        await open('/settings');
        await act(async () => { router.push('/settings/planning'); });
        expect(button('dinner').props.accessibilityState.selected).toBe(true);
        await press('More people');
        await press('lunch');
        await press('Save defaults');
        expect(writes('/planning_defaults')).toEqual([{ number_of_people: 3, meals_per_day: 3, meals: ['dinner', 'lunch'] }]);
        expect(screen).toHavePathname('/settings');
    });

    it('starts with the usual answers when none are saved', async () => {
        server.planning_defaults = null;
        await open('/settings/planning');
        expect(isDisabled('Fewer people')).toBe(true);
        expect(button('dinner').props.accessibilityState.selected).toBe(false);
    });

    it.each([['a failed request', undefined], ['an unreadable reply', { number_of_people: 'two' }]])('offers a retry after %s', async (_name, saved) => {
        const good = server.planning_defaults;
        if (saved) server.planning_defaults = saved;
        else failing = ['planning_defaults'];
        await open('/settings/planning');
        expect(screen.queryByRole('button', { name: 'Save defaults' })).toBeNull();
        failing = [];
        server.planning_defaults = good;
        await press('Try again');
        expect(button('Save defaults')).toBeTruthy();
    });

    it('keeps the answers when saving fails', async () => {
        await open('/settings/planning');
        await press('More people');
        failing = ['planning_defaults'];
        await press('Save defaults');
        expect(screen.getByText('Could not save your planning defaults. Please try again.')).toBeTruthy();
        failing = [];
        await press('Save defaults');
        expect(writes('/planning_defaults')).toEqual([expect.objectContaining({ number_of_people: 3 }), expect.objectContaining({ number_of_people: 3 })]);
    });
});
