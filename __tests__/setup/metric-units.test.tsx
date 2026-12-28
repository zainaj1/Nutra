import { useAuth } from '@clerk/expo';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native/pure';
import { GoalsStep } from '../../src/features/setup';
import { formatPace, formatWeight, HEIGHT_CM_OPTIONS, toInches, toPounds, WEIGHT_FORMS, weightOptions } from '../../src/features/setup/domain/body-units';
import { describeRange, PACE_BANDS } from '../../src/features/setup/domain/pace-bands';
import { HEIGHT_LIMITS_INCHES, WEIGHT_LIMITS } from '../../src/features/setup/domain/setup-limits';
import type { User } from '../../src/features/setup/domain/user';

let mockUnits: string | undefined;
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useUser: () => ({ user: { unsafeMetadata: { units: mockUnits } } }) }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-router', () => ({}));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaProvider: ({ children }: any) => children, SafeAreaView: ({ children }: any) => children }));
jest.mock('../../src/lib/file-storage', () => ({ fileStorage: { write: jest.fn() } }));

const metrics: User = { weight: toPounds(73, 'metric'), height: toInches(180), age: 30, gender: 'MALE', activityLevel: 'LIGHTLY_ACTIVE' };
const press = async (name: string) => { await act(async () => { fireEvent.press(screen.getByRole('button', { name })); }); };

beforeEach(() => {
    mockUnits = 'metric';
    jest.mocked(useAuth).mockReturnValue({ getToken: jest.fn(), userId: 'user-1', isLoaded: true, isSignedIn: true } as never);
});
afterEach(async () => { await cleanup(); });

it('offers no weight or height that the estimate would refuse', () => {
    const inKilograms = [WEIGHT_FORMS.metric.limits.min, WEIGHT_FORMS.metric.limits.max, ...weightOptions('metric').map(parseFloat)];
    for (const pounds of inKilograms.map(kilograms => toPounds(kilograms, 'metric'))) {
        expect(pounds).toBeGreaterThanOrEqual(WEIGHT_LIMITS.min);
        expect(pounds).toBeLessThanOrEqual(WEIGHT_LIMITS.max);
    }
    for (const inches of HEIGHT_CM_OPTIONS.map(option => toInches(parseFloat(option)))) {
        expect(inches).toBeGreaterThanOrEqual(HEIGHT_LIMITS_INCHES.min);
        expect(inches).toBeLessThanOrEqual(HEIGHT_LIMITS_INCHES.max);
    }
    expect(weightOptions('metric')).toContain('73 kg');
    expect(HEIGHT_CM_OPTIONS).toContain('180 cm');
});

it('shows every picked weight as it was picked', () => {
    for (const option of weightOptions('metric')) expect(`${formatWeight(toPounds(parseFloat(option), 'metric'), 'metric')} kg`).toBe(option);
    for (const option of weightOptions('us')) expect(`${formatWeight(parseFloat(option), 'us')} lb`).toBe(option);
});

it('writes paces in both units', () => {
    expect([formatPace(1, 'us'), formatPace(1, 'metric')]).toEqual(['1.0', '0.45']);
    expect(PACE_BANDS.map(band => describeRange(band, 'us'))).toEqual(['0.1–0.5', '0.6–1.0', '1.1–1.5', '1.6–2.0']);
    expect(PACE_BANDS.map(band => describeRange(band, 'metric'))).toEqual(['0.05–0.23', '0.27–0.45', '0.50–0.68', '0.73–0.91']);
});

it('shows and reads the goals page in kilograms', async () => {
    await render(<GoalsStep metrics={metrics} onSaved={jest.fn()} />);
    expect(screen.getByText('73 kg')).toBeTruthy();
    expect(screen.getByText('68 kg')).toBeTruthy();
    expect(screen.getByText('0.45 kg/week')).toBeTruthy();
    await press('Calculation');
    expect(screen.getByText(/1,102 kcal per kilogram.*Dividing 5 kg by 0\.45 kg a week gives about 11 weeks/)).toBeTruthy();
    expect(screen.queryByText(/\blb\b|pound/)).toBeNull();
});

it('treats the same typed weight as no change in weight', async () => {
    await render(<GoalsStep metrics={metrics} onSaved={jest.fn()} />);
    await press('Edit Goal Weight');
    await act(async () => { fireEvent.changeText(screen.getByDisplayValue('68'), '73'); });
    await act(async () => { fireEvent.press(screen.getByText('Save')); });
    expect(screen.queryByText('Pace')).toBeNull();
});

it('converts the answers when the units change while the page is open', async () => {
    const page = () => <GoalsStep metrics={metrics} onSaved={jest.fn()} />;
    const { rerender } = await render(page());
    mockUnits = undefined;
    await rerender(page());
    expect(screen.getByText('160.9 lb')).toBeTruthy();
    expect(screen.getByText('1.0 lb/week')).toBeTruthy();
});
