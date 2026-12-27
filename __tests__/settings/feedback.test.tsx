import { useAuth } from '@clerk/expo';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native/pure';
import { FeedbackForm } from '../../src/features/feedback';
import { authenticatedFetch } from '../../src/lib/authenticated-fetch';

jest.mock('@clerk/expo', () => ({ useAuth: jest.fn() }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({
    SafeAreaProvider: ({ children }: any) => children, SafeAreaView: ({ children }: any) => children,
}));
let mockIds = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `new-${++mockIds}` }));
jest.mock('../../src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('../../src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));

const onDone = jest.fn();
const sent = () => jest.mocked(authenticatedFetch).mock.calls.map(([, url, options]) => ({ url, body: JSON.parse(String(options?.body)) }));
const reply = (status: number) => ({ ok: status < 400, status }) as Response;
const press = async (name: string, role: 'button' | 'radio' = 'button') => { await act(async () => { fireEvent.press(screen.getByRole(role, { name })); }); };
const write = async (text: string) => { await act(async () => { fireEvent.changeText(screen.getByLabelText('What could be better?'), text); }); };
const isPreviewDisabled = () => screen.getByRole('button', { name: 'Preview feedback' }).props.accessibilityState.disabled;

beforeEach(async () => {
    jest.clearAllMocks();
    jest.mocked(useAuth).mockReturnValue({ getToken: jest.fn() } as never);
    jest.mocked(authenticatedFetch).mockResolvedValue(reply(204));
    await render(<FeedbackForm onDone={onDone} />);
});
afterEach(async () => { await cleanup(); });

it('sends once from the preview, and only then says thank you', async () => {
    await press('Okay', 'radio');
    await write(' More soups. ');
    await press('Preview feedback');
    expect(screen.getByText(/Ease of use: Okay “More soups\.”/)).toBeTruthy();
    expect(sent()).toHaveLength(0);
    const send = screen.getByRole('button', { name: 'Confirm sending feedback' });
    await act(async () => { fireEvent.press(send); fireEvent.press(send); });
    expect(sent()).toEqual([{ url: expect.stringMatching(/\/api\/feedback\/new-\d+$/), body: { ease: 'okay', comment: 'More soups.' } }]);
    expect(screen.getByText('Thank you')).toBeTruthy();
    await press('Done');
    expect(onDone).toHaveBeenCalledTimes(1);
});

it('sends nothing when the preview is closed, and keeps the answers', async () => {
    await write('More soups.');
    await press('Preview feedback');
    await press('Cancel sending feedback');
    expect(sent()).toHaveLength(0);
    expect(screen.getByLabelText('What could be better?').props.value).toBe('More soups.');
});

it('explains a failure and tries again with the same ID', async () => {
    jest.mocked(authenticatedFetch).mockRejectedValueOnce(new TypeError('Network request failed')).mockResolvedValueOnce(reply(503));
    await press('Easy', 'radio');
    await press('Preview feedback');
    await press('Confirm sending feedback');
    expect(screen.getByText('Could not connect. Check your connection and try again.')).toBeTruthy();
    await press('Confirm sending feedback');
    expect(screen.getByText('Could not send your feedback. Please try again.')).toBeTruthy();
    expect(screen.queryByText('Thank you')).toBeNull();
    await press('Confirm sending feedback');
    expect(screen.getByText('Thank you')).toBeTruthy();
    expect(new Set(sent().map(({ url }) => url)).size).toBe(1);
});

it('needs an answer, and lets the user take the rating back', async () => {
    expect(isPreviewDisabled()).toBe(true);
    await press('Easy', 'radio');
    expect(isPreviewDisabled()).toBe(false);
    await press('Easy', 'radio');
    await write('  ');
    expect(isPreviewDisabled()).toBe(true);
});
