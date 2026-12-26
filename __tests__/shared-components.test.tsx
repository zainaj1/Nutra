import { fireEvent, render } from '@testing-library/react-native';
import { ErrorNotice } from '../components/error-notice';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

it('announces an error and runs its action', async () => {
    const onPress = jest.fn();
    const screen = await render(<ErrorNotice title="Could not load" message="Check your connection." action={{ label: 'Try again', onPress }} />);
    expect(screen.getByText('Could not load')).toBeTruthy();
    expect(screen.getByText('Check your connection.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
});

it('does not run a disabled action', async () => {
    const onPress = jest.fn();
    const screen = await render(<ErrorNotice title="Could not load" message="Wait." action={{ label: 'Try again', onPress, disabled: true }} />);
    await fireEvent.press(screen.getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
});

it('shows advice when there is nothing to press', async () => {
    const screen = await render(<ErrorNotice title="Could not save" message="Busy." hint="Your recipe is still here." />);
    expect(screen.getByText('Your recipe is still here.')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
});
