import type { ReactElement } from 'react';

import { PageHeading } from '../components/design/setup-chrome';
import Plan from '../src/app/(app)/(tabs)/plan';

const { renderToStaticMarkup } = jest.requireActual<{ renderToStaticMarkup(element: ReactElement): string }>('react-dom/server');

jest.mock('../components/design/glass-surface', () => ({ __esModule: true, default: ({ children }: any) => children }));
jest.mock('react-native', () => jest.requireActual('react-native-web'));
jest.mock('@clerk/expo', () => ({
    useAuth: () => ({ isLoaded: true, isSignedIn: true, userId: 'user-1', getToken: jest.fn() }),
    useClerk: () => ({ signOut: jest.fn() }),
}));
jest.mock('expo-router', () => ({
    useLocalSearchParams: () => ({ generationId: '' }),
    useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
    useFocusEffect: jest.fn(),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: any) => children }));

it.each([
    ['an empty optional heading', () => <PageHeading eyebrow="" title="Title" subtitle="Subtitle" />],
    ['the grocery tab with its empty generationId route parameter', () => <Plan />],
] as const)('does not render bare text for %s', (_label, component) => {
    const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
        renderToStaticMarkup(component());
        const textErrors = errors.mock.calls.filter(([message]) => String(message).includes('Unexpected text node'));
        expect(textErrors).toEqual([]);
    } finally { errors.mockRestore(); }
});
