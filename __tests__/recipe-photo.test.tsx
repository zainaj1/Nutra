import { RecipePhoto } from '@/components/recipe-photo';
import { act, cleanup, fireEvent, render } from '@testing-library/react-native/pure';

const LINK = '/api/public/recipe-photos/0123456789abcdef0123456789abcdef.jpg';
const LABEL = 'Illustration of Rice bowl';
const photo = (image?: string) => <RecipePhoto image={image} recipeName="Rice bowl" style={{}} iconSize={20} captioned />;
const wait = (milliseconds: number) => act(async () => { jest.advanceTimersByTime(milliseconds); });

beforeEach(() => {
    jest.useFakeTimers();
    process.env.EXPO_PUBLIC_ADDRESS = 'api.example.com';
});
afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
});

it('loads the photo from the backend and says that it is an illustration', async () => {
    const screen = await render(photo(LINK));
    expect(screen.getByLabelText(LABEL).props.source).toEqual({ uri: `https://api.example.com${LINK}` });
    expect(screen.queryByText('AI illustration')).toBeNull();
    await fireEvent(screen.getByLabelText(LABEL), 'load');
    expect(screen.getByText('AI illustration', { includeHiddenElements: true })).toBeTruthy();
});

it('tries again while a new photo is being made', async () => {
    const screen = await render(photo(LINK));
    await fireEvent(screen.getByLabelText(LABEL), 'error');
    expect(screen.queryByLabelText(LABEL)).toBeNull();
    await wait(4_000);
    expect(screen.getByLabelText(LABEL)).toBeTruthy();
});

it('keeps the placeholder after the last try', async () => {
    const screen = await render(photo(LINK));
    let tries = 0;
    while (screen.queryByLabelText(LABEL)) {
        tries += 1;
        await fireEvent(screen.getByLabelText(LABEL), 'error');
        await wait(60_000);
    }
    expect(tries).toBe(6);
});

it('does not retry an image from elsewhere', async () => {
    const screen = await render(photo('https://example.com/bowl.jpg'));
    await fireEvent(screen.getByLabelText(LABEL), 'error');
    await wait(60_000);
    expect(screen.queryByLabelText(LABEL)).toBeNull();
});

it('shows the next recipe\'s photo after the last one failed', async () => {
    const screen = await render(photo('https://example.com/bowl.jpg'));
    await fireEvent(screen.getByLabelText(LABEL), 'error');
    await screen.rerender(photo(LINK));
    expect(screen.getByLabelText(LABEL)).toBeTruthy();
});

it('shows only the placeholder without an image', async () => {
    const screen = await render(photo(''));
    expect(screen.queryByLabelText(LABEL)).toBeNull();
});
