import { useAuth, useClerk, useUser } from '@clerk/expo';
import { act, cleanup, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { fileStorage } from '@/src/lib/file-storage';
import AccountSettings from '../../src/app/(app)/settings/account';

jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useClerk: jest.fn(), useSession: () => ({ session: null }), useUser: jest.fn() }));
jest.mock('@clerk/expo/google', () => ({ useSignInWithGoogle: jest.fn() }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../../src/lib/file-storage', () => ({ fileStorage: { read: jest.fn(), write: jest.fn(), deleteMatching: jest.fn() } }));

const originalFetch = globalThis.fetch;
const fetchMock = jest.fn();
const signOut = jest.fn();
const setActive = jest.fn();
const button = (name: string) => screen.getByRole('button', { name });
const press = async (name: string) => { await act(async () => { fireEvent.press(button(name)); }); };
const reply = (status: number, body: unknown = null) => ({ ok: status < 400, status, json: async () => body });

async function askToDelete() {
    await renderRouter({ index: () => <Text>start</Text>, 'settings/account': AccountSettings }, { initialUrl: '/settings/account' });
    await press('Delete account');
}

beforeEach(() => {
    jest.resetAllMocks();
    globalThis.fetch = fetchMock;
    fetchMock.mockResolvedValue(reply(204));
    signOut.mockResolvedValue(undefined);
    setActive.mockResolvedValue(undefined);
    jest.mocked(fileStorage.deleteMatching).mockResolvedValue(undefined);
    const email = { id: 'email', emailAddress: 'sam@example.com', verification: { status: 'verified' } };
    jest.mocked(useAuth).mockReturnValue({ getToken: async () => 'token', userId: 'user_1', isLoaded: true, isSignedIn: true } as never);
    jest.mocked(useUser).mockReturnValue({ user: { firstName: 'Sam', passwordEnabled: true, primaryEmailAddress: email, emailAddresses: [email] } } as never);
    jest.mocked(useClerk).mockReturnValue({ signOut, setActive } as never);
});
afterEach(async () => { await cleanup(); globalThis.fetch = originalFetch; });

it('deletes nothing until the user confirms', async () => {
    await askToDelete();
    expect(screen.getByText(/This cannot be undone/)).toBeTruthy();
    await press('Cancel deleting account');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
});

it('deletes the account once, then the files on this device, and signs out', async () => {
    await askToDelete();
    await act(async () => {
        const confirm = button('Confirm deleting account');
        fireEvent.press(confirm);
        fireEvent.press(confirm);
    });
    await waitFor(() => expect(screen).toHavePathname('/'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/api\/me$/), expect.objectContaining({ method: 'DELETE' }));
    expect(signOut).toHaveBeenCalledTimes(1);

    const [[matches]] = jest.mocked(fileStorage.deleteMatching).mock.calls;
    expect(['user-plan.json', 'prep-draft-user_1.json', 'checked-steps-user_1,plan,recipe.json', 'prep-draft-user_2.json'].map(matches))
        .toEqual([true, true, true, false]);
});

it.each([
    ['the server fails', () => fetchMock.mockResolvedValue(reply(502, { error: 'account_not_deleted', reason: 'internal' })), /could not finish deleting your account/],
    ['the session ended', () => fetchMock.mockResolvedValue(reply(401)), /session has expired/],
    ['there is no connection', () => fetchMock.mockRejectedValue(new TypeError('Network request failed')), /Check your connection/],
])('keeps the user signed in when %s, and can try again', async (_case, fail, message) => {
    fail();
    await askToDelete();
    await press('Confirm deleting account');
    await waitFor(() => expect(screen.getByText(message)).toBeTruthy());
    expect(signOut).not.toHaveBeenCalled();
    expect(fileStorage.deleteMatching).not.toHaveBeenCalled();

    fetchMock.mockResolvedValue(reply(204));
    await press('Confirm deleting account');
    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
});

it('still leaves the deleted account when files stay behind or Clerk refuses to sign out', async () => {
    jest.mocked(fileStorage.deleteMatching).mockRejectedValue(new Error('locked'));
    signOut.mockRejectedValue(new Error('No such session'));
    await askToDelete();
    await press('Confirm deleting account');
    await waitFor(() => expect(screen).toHavePathname('/'));
    expect(setActive).toHaveBeenCalledWith({ session: null });
});
