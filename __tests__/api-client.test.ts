import { apiUrl, readApiError } from '../src/lib/api-client';

const texts = { fallback: 'Fallback text', serverError: 'Service text', byCode: new Map([['known_code', 'Known text']]) };
const failure = (status: number, body: unknown) => ({ ok: false, status, json: async () => body }) as Response;
const originalAddress = process.env.EXPO_PUBLIC_ADDRESS;

afterEach(() => {
    if (originalAddress === undefined) delete process.env.EXPO_PUBLIC_ADDRESS;
    else process.env.EXPO_PUBLIC_ADDRESS = originalAddress;
});

it('keeps the exact URL that saved plan filenames are built from', () => {
    process.env.EXPO_PUBLIC_ADDRESS = 'api.example.com';
    expect(apiUrl('/plan_generations')).toBe('https://api.example.com/api/plan_generations');
});

it('uses http only for an address that asks for it, such as a backend on this machine', () => {
    process.env.EXPO_PUBLIC_ADDRESS = 'http://127.0.0.1:8000';
    expect(apiUrl('/plan_generations')).toBe('http://127.0.0.1:8000/api/plan_generations');
});

it.each([
    ['an expired session', 401, { error: 'unauthorized', reason: 'TOKEN_EXPIRED' }, undefined, 'Your session has expired. Please sign in again.'],
    ['a known code, before any server text', 409, { error: 'known_code', detail: 'Server text' }, 'known_code', 'Known text'],
    ['server detail', 404, { detail: 'Plan not found' }, undefined, 'Plan not found'],
    ['a client error reason', 409, { error: 'conflict', reason: 'Already accepted' }, 'conflict', 'Already accepted'],
    ['validation messages', 422, { detail: [{ msg: 'Too short' }, {}, null, { msg: 'Too long' }] }, undefined, 'Too short\nToo long'],
    ['validation without messages', 422, { detail: [{}] }, undefined, 'Fallback text'],
    ['an unknown code, without showing it', 400, { error: 'odd_code' }, 'odd_code', 'Fallback text'],
    ['blank detail', 400, { detail: '  ' }, undefined, 'Fallback text'],
    ['a server failure, hiding its reason', 503, { error: 'unavailable', reason: 'db down' }, 'unavailable', 'Service text'],
    ['too many requests', 429, {}, undefined, 'Too many requests. Please wait a moment and try again.'],
    ['an empty body', 400, null, undefined, 'Fallback text'],
])('explains %s', async (_name, status, body, code, message) => {
    expect(await readApiError(failure(status, body), texts)).toEqual({ code, message });
});

it('uses a default message when the error page is not JSON', async () => {
    const response = { ok: false, status: 502, json: async () => { throw new SyntaxError('Unexpected token <'); } } as unknown as Response;
    expect(await readApiError(response, texts)).toEqual({ code: undefined, message: 'Service text' });
});
