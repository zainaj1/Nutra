import { useAuth } from '@clerk/expo';
import { cleanup, renderHook } from '@testing-library/react-native/pure';
import { syncRecipes } from '../../src/features/recipes/api/recipe-sync';
import { useSyncRecipesOnLeave } from '../../src/features/recipes/hooks/use-sync-recipes-on-leave';

jest.mock('@clerk/expo', () => ({ useAuth: jest.fn() }));
jest.mock('expo-router', () => ({
    useFocusEffect: (callback: () => void) => require('react').useEffect(callback, [callback]),
}));
jest.mock('../../src/features/recipes/api/recipe-sync', () => ({ syncRecipes: jest.fn() }));

afterEach(async () => { await cleanup(); });

it('updates Home once on leaving, not on renders or token changes, and ignores a failure', async () => {
    jest.mocked(syncRecipes).mockRejectedValue(new Error('Offline'));
    const latestToken = jest.fn();
    jest.mocked(useAuth).mockReturnValue({ userId: 'user-1', getToken: jest.fn() } as never);
    const { rerender, unmount } = await renderHook(() => useSyncRecipesOnLeave());
    jest.mocked(useAuth).mockReturnValue({ userId: 'user-1', getToken: latestToken } as never);
    await rerender(undefined);
    expect(syncRecipes).not.toHaveBeenCalled();
    await unmount();
    expect(syncRecipes).toHaveBeenCalledTimes(1);
    expect(syncRecipes).toHaveBeenCalledWith('user-1', latestToken);
});
