import { useAuth } from '@clerk/expo';
import { Slot } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';
import Layout from '../../src/app/(app)/_layout';

// Uses the real router: a mocked Stack cannot show where a failed guard sends the user.
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn() }));

const page = (name: string) => function Page() { return <Text>{name}</Text>; };
// Alphabetical within a folder, as the app loads them: the router's default page depends on it.
const routes = {
    '(app)/_layout': Layout,
    '(app)/(tabs)/_layout': Slot,
    '(app)/(tabs)/index': page('index'),
    '(app)/(tabs)/home': page('home'),
    '(app)/pantry': page('pantry'),
    '(app)/(auth)/sign-in': page('sign-in'),
    '(app)/(auth)/sign-up': page('sign-up'),
    '(app)/(auth)/welcome': page('welcome'),
};

async function open(initialUrl: string, isSignedIn: boolean) {
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, isSignedIn } as never);
    await renderRouter(routes, { initialUrl });
    await act(async () => {});
}

it.each(['/', '/home', '/pantry'])('sends a signed-out user from %s to the welcome page', async url => {
    await open(url, false);
    expect(screen.getByText('welcome')).toBeTruthy();
    expect(screen.queryByText('sign-in')).toBeNull();
});

it('lets a signed-out user open sign-in directly', async () => {
    await open('/sign-in', false);
    expect(screen.getByText('sign-in')).toBeTruthy();
});

it('keeps a signed-in user away from the welcome page', async () => {
    await open('/welcome', true);
    expect(screen.queryByText('welcome')).toBeNull();
});
