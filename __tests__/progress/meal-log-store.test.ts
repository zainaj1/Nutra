import { getKnownLogs, logMeal, refreshMealLogs, undoMealLog } from '../../src/features/progress/api/meal-log-store';
import { authenticatedFetch } from '../../src/lib/authenticated-fetch';

jest.mock('../../src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('../../src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));

const fetchMock = jest.mocked(authenticatedFetch);
const getToken = jest.fn();
const log = (day: string, meal = 'lunch') => ({
    generation_id: 'plan-1', occurrence_id: `${day}_${meal}`, day, meal, recipe_name: 'Rice bowl',
    nutrition: { protein: 42, fat: 12, carbohydrates: 38, calories: 500 },
});
const response = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data }) as Response;
const week = [12, 13, 14, 15, 16, 17, 18].map(date => `2026-01-${date}`);
// The store outlives a test, so each one uses its own user.
let user = 0;
let userId: string;

beforeEach(() => { jest.resetAllMocks(); userId = `user-${++user}`; });

it('replaces only the days it loaded', async () => {
    fetchMock.mockResolvedValueOnce(response(week.map(day => log(day))));
    await refreshMealLogs(userId, getToken, week);
    fetchMock.mockResolvedValueOnce(response([]));
    await refreshMealLogs(userId, getToken, [week[1]]);
    expect(getKnownLogs(userId).logs.map(item => item.day)).toEqual(week.filter(day => day !== week[1]));
    expect(fetchMock.mock.calls[0][1]).toContain('/meal_logs?start=2026-01-12&end=2026-01-18');
});

it('loads again when a meal was logged while the first reply was on its way', async () => {
    let sendOldReply = (_reply: Response) => {};
    fetchMock.mockReturnValueOnce(new Promise(resolve => { sendOldReply = resolve; }));
    const refresh = refreshMealLogs(userId, getToken, week);
    fetchMock.mockResolvedValueOnce(response(log(week[1])));
    await logMeal(userId, getToken, log(week[1]));
    fetchMock.mockResolvedValueOnce(response([log(week[1])]));
    sendOldReply(response([]));
    await refresh;
    expect(getKnownLogs(userId).logs).toEqual([log(week[1])]);
});

it('keeps one log when the same meal is logged twice', async () => {
    fetchMock.mockResolvedValue(response(log(week[1])));
    await logMeal(userId, getToken, log(week[1]));
    await logMeal(userId, getToken, log(week[1]));
    expect(getKnownLogs(userId).logs).toHaveLength(1);
});

it('undoes one meal and leaves the other six days alone', async () => {
    fetchMock.mockResolvedValueOnce(response(week.map(day => log(day))));
    await refreshMealLogs(userId, getToken, week);
    fetchMock.mockResolvedValueOnce(response(null, 204));
    await undoMealLog(userId, getToken, log(week[1]));
    expect(getKnownLogs(userId).logs).toEqual(week.filter(day => day !== week[1]).map(day => log(day)));
});

it('changes nothing when the server refuses', async () => {
    fetchMock.mockResolvedValueOnce(response([log(week[0])]));
    await refreshMealLogs(userId, getToken, week);
    const before = getKnownLogs(userId);
    fetchMock.mockResolvedValue(response({}, 503));
    await expect(logMeal(userId, getToken, log(week[1]))).rejects.toThrow('Could not log this meal');
    await expect(undoMealLog(userId, getToken, log(week[0]))).rejects.toThrow('Could not undo this log');
    expect(getKnownLogs(userId)).toBe(before);
});

it('keeps each user’s logs apart', async () => {
    fetchMock.mockResolvedValue(response(log(week[0])));
    await logMeal(userId, getToken, log(week[0]));
    expect(getKnownLogs('someone-else').logs).toEqual([]);
});

it('refuses logs that it cannot read', async () => {
    fetchMock.mockResolvedValue(response([{ ...log(week[0]), nutrition: null }]));
    await expect(refreshMealLogs(userId, getToken, week)).rejects.toThrow('Could not read your logged meals');
});
