import { useAuth, useUser } from '@clerk/expo';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native/pure';
import * as Notifications from 'expo-notifications';
import AppSettings from '../../src/app/(app)/settings/app';
import { useClearRemindersWhenSignedOut, useRefreshReminders } from '../../src/features/reminders';
import { authenticatedFetch } from '../../src/lib/authenticated-fetch';
import { fileStorage } from '../../src/lib/file-storage';
import { fixDate } from '../../test-support/fix-date';

jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useUser: jest.fn() }));
jest.mock('expo-router', () => ({ useRouter: () => ({ back: mockBack }) }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaProvider: ({ children }: any) => children, SafeAreaView: ({ children }: any) => children }));
jest.mock('../../src/lib/file-storage', () => ({ fileStorage: { read: jest.fn(), write: jest.fn() } }));
jest.mock('../../src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('../../src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));

const mockBack = jest.fn();
const reply = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data }) as Response;
const plan = (id: string, cooking_dates: string[], status = 'COMPLETED') => ({
    generation_id: id, status, accepted_recipe_count: 3, required_recipe_count: 3, requirements: { cooking_dates },
});
let files: Record<string, string>;
let active: ReturnType<typeof plan> | null;
let next: ReturnType<typeof plan> | null;
let isOffline: boolean;
let updateMetadata: jest.Mock;
/** What the phone would show, in place of its own list. */
let scheduled: Date[];
const allow = (granted: boolean) => {
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({ granted } as never);
    jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValue({ granted } as never);
};
const choose = async (name: string) => { await act(async () => { fireEvent.press(screen.getByRole('radio', { name })); }); };
const isChosen = (name: string) => screen.getByRole('radio', { name }).props.accessibilityState.checked;
const save = async () => { await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'Save changes' })); }); };
const open = async () => { await render(<AppSettings />); await act(async () => {}); };
const at9 = (day: string) => new Date(`${day}T09:00:00`);

beforeEach(() => {
    jest.clearAllMocks();
    fixDate('2026-01-05T10:00:00');
    files = {};
    active = plan('plan-1', ['2026-01-05', '2026-01-08']);
    next = null;
    isOffline = false;
    scheduled = [];
    updateMetadata = jest.fn().mockResolvedValue({});
    allow(true);
    jest.mocked(Notifications.cancelAllScheduledNotificationsAsync).mockImplementation(async () => { scheduled = []; });
    jest.mocked(Notifications.scheduleNotificationAsync).mockImplementation(async ({ trigger }: any) => { scheduled.push(trigger.date); return 'id'; });
    jest.mocked(fileStorage.read).mockImplementation(async name => files[name]);
    jest.mocked(fileStorage.write).mockImplementation(async (name, contents) => { files[name] = contents; });
    jest.mocked(useAuth).mockReturnValue({ getToken: jest.fn(), userId: 'user-1', isLoaded: true, isSignedIn: true } as never);
    jest.mocked(useUser).mockReturnValue({ user: { unsafeMetadata: {}, updateMetadata } } as never);
    jest.mocked(authenticatedFetch).mockImplementation(async (_token, url) => {
        if (isOffline) throw new TypeError('offline');
        if (url.includes('/active_plan_generation')) return active ? reply(active) : reply({}, 404);
        return reply(url.includes('/next_plan_generation') ? next : active);
    });
});
afterEach(async () => { await cleanup(); jest.useRealTimers(); });

describe('App preferences', () => {
    it('starts with US units and no reminders, and asks the phone nothing', async () => {
        await open();
        expect(isChosen('US, pounds and feet')).toBe(true);
        expect(isChosen('Reminders off')).toBe(true);
        expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
        expect(screen.queryByText(/city|usage data/i)).toBeNull();
    });

    it('saves metric units with the account', async () => {
        await open();
        await choose('Metric, kilograms and centimeters');
        expect(updateMetadata).not.toHaveBeenCalled();
        await save();
        expect(updateMetadata).toHaveBeenCalledWith({ unsafeMetadata: { units: 'metric' } });
        expect(mockBack).toHaveBeenCalledTimes(1);
        expect(scheduled).toEqual([]);
    });

    it('asks for permission when reminders are turned on, and sets them only after saving', async () => {
        await open();
        await choose('Reminders on');
        expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
        expect(scheduled).toEqual([]);
        await save();
        // 9 am on the 5th has passed.
        expect(scheduled).toEqual([at9('2026-01-08')]);
        expect(mockBack).toHaveBeenCalledTimes(1);
    });

    it('leaves reminders off when the phone refuses', async () => {
        allow(false);
        await open();
        await choose('Reminders on');
        expect(isChosen('Reminders off')).toBe(true);
        expect(screen.getByText('Notifications are not allowed')).toBeTruthy();
        await save();
        expect(scheduled).toEqual([]);
        expect(JSON.parse(files['prep-reminders-user-1.json'])).toEqual({ isOn: false });
    });

    it('shows reminders as off when the phone stopped allowing them', async () => {
        files['prep-reminders-user-1.json'] = '{"isOn":true}';
        allow(false);
        await open();
        expect(isChosen('Reminders off')).toBe(true);
        expect(screen.getByText('Notifications are not allowed')).toBeTruthy();
    });

    it('stays on the page and keeps the answers when saving fails', async () => {
        updateMetadata.mockRejectedValueOnce(new Error('clerk: internal'));
        await open();
        await choose('Metric, kilograms and centimeters');
        await save();
        expect(screen.getByText('Could not save your units. Check your connection and try again.')).toBeTruthy();
        expect(isChosen('Metric, kilograms and centimeters')).toBe(true);
        expect(mockBack).not.toHaveBeenCalled();
        await save();
        expect(mockBack).toHaveBeenCalledTimes(1);
    });

    it('says so when the reminders could not be set', async () => {
        await open();
        await choose('Reminders on');
        isOffline = true;
        await save();
        expect(screen.getByText('Could not set your reminders. Check your connection and try again.')).toBeTruthy();
        expect(mockBack).not.toHaveBeenCalled();
    });
});

describe('Reminders and the plan', () => {
    function Today({ shown }: { shown: object | null }) { useRefreshReminders(shown); return null; }
    const show = async () => { await render(<Today shown={{}} />); await act(async () => {}); };
    beforeEach(() => { files['prep-reminders-user-1.json'] = '{"isOn":true}'; });

    it('covers this week’s plan and a locked plan for the next', async () => {
        next = plan('plan-2', ['2026-01-12']);
        await show();
        expect(scheduled).toEqual([at9('2026-01-08'), at9('2026-01-12')]);
    });

    it('leaves out a next plan that is not locked', async () => {
        next = plan('plan-2', ['2026-01-12'], 'IN_REVIEW');
        await show();
        expect(scheduled).toEqual([at9('2026-01-08')]);
    });

    it('removes the reminders of an ended plan', async () => {
        scheduled = [at9('2026-01-08')];
        active = null;
        await show();
        expect(scheduled).toEqual([]);
    });

    it('keeps the reminders when the plan cannot be loaded', async () => {
        scheduled = [at9('2026-01-08')];
        isOffline = true;
        await show();
        expect(scheduled).toEqual([at9('2026-01-08')]);
    });

    it('never schedules a day twice when two changes overlap', async () => {
        await render(<><Today shown={{}} /><Today shown={{}} /></>);
        await act(async () => {});
        expect(scheduled).toEqual([at9('2026-01-08')]);
    });

    it('sets and loads nothing for someone who has reminders off', async () => {
        files = {};
        await show();
        expect(scheduled).toEqual([]);
        expect(authenticatedFetch).not.toHaveBeenCalled();
    });

    it('removes reminders at sign-out but keeps the choice', async () => {
        function Root() { useClearRemindersWhenSignedOut(); return null; }
        scheduled = [at9('2026-01-08')];
        await render(<Root />);
        expect(scheduled).toHaveLength(1);
        await cleanup();
        jest.mocked(useAuth).mockReturnValue({ userId: null, isLoaded: true, isSignedIn: false } as never);
        await render(<Root />);
        await act(async () => {});
        expect(scheduled).toEqual([]);
        expect(files['prep-reminders-user-1.json']).toBe('{"isOn":true}');
    });
});
