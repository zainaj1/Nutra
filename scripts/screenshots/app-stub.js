// Stands in for Clerk and the backend while taking screenshots, so nothing leaves the computer.
// The scenario comes from the `shot` URL parameter on the web (take.mjs) and a launch argument on iOS (scripts/ios/check.mjs).
import { router, usePathname } from 'expo-router';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { LogBox, Platform, Settings } from 'react-native';

const isNative = Platform.OS === 'ios';
// Pages are also rendered on the server, where there is no window.
const isBrowser = !isNative && typeof window !== 'undefined';
const scenario = readScenario();

function readScenario() {
    if (isNative) return Settings.get('shot') ?? '';
    return (isBrowser && new URLSearchParams(window.location.search).get('shot')) || '';
}

const macros = { protein: 32, fat: 14, carbohydrates: 48, calories: 446 };
const recipe = (id, slot, name) => ({
    recipe_id: id, meal_slot: slot, name, serving_size: 2, image: '',
    ingridents: [
        { name: 'Chicken breast', quantity: 300, unit: 'g', nutritionPerServing: macros },
        { name: 'Brown rice', quantity: 150, unit: 'g', nutritionPerServing: macros },
    ],
    nutritionPerServing: macros,
    cookingDetails: { cookTime: '25 min', difficulty: 2 },
    instructions: [{ step: 1, description: 'Cook the rice.' }, { step: 2, description: 'Grill the chicken and serve.' }],
});
// Drawn here because a real photo would come from the backend.
const photo = `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 100" preserveAspectRatio="xMidYMid slice"><rect width="150" height="100" fill="#c4714f"/>'
    + '<circle cx="75" cy="50" r="42" fill="#efe6d4"/><circle cx="75" cy="50" r="33" fill="#d9a441"/><circle cx="66" cy="44" r="12" fill="#5b8a3c"/></svg>',
)}`;
const recipes = [
    recipe('r1', 'breakfast', 'Spinach omelette'),
    { ...recipe('r2', 'lunch', 'Chicken rice bowl'), image: photo },
    recipe('r3', 'dinner', 'Baked salmon with greens'),
];
// The clock is stopped on Monday, January 5. The user cooks on Monday and Thursday.
const meals = [5, 6, 7, 8, 9, 10, 11].flatMap(date => (date < 8 ? recipes : recipes.slice(1)).map(({ recipe_id, meal_slot }) => {
    const day = `2026-01-${String(date).padStart(2, '0')}`;
    return { occurrence_id: `${day}_${meal_slot}`, day, meal: meal_slot, recipe_id, cooking_date: date < 8 ? '2026-01-05' : '2026-01-08' };
}));
// Two of Monday's three meals are eaten.
const mealLogs = meals.slice(0, 2).map(meal => ({
    generation_id: 'plan-1', ...meal, recipe_name: recipes.find(item => item.recipe_id === meal.recipe_id).name,
    nutrition: macros, logged_at: '2026-01-05T14:00:00Z',
}));
const grocery = (name, quantity, unit, aisle, recipe_ids, purchased = false) => ({
    id: name.replaceAll(' ', '-'), name, quantity, unit, aisle, recipe_ids, purchased,
});
const groceries = [
    grocery('Brown rice', 450, 'g', 'pantry', ['r1', 'r2', 'r3'], true),
    grocery('Chicken breast', 600, 'g', 'protein', ['r2'], true),
    grocery('Eggs', 12, 'count', 'dairy', ['r1']),
    grocery('Olive oil', 45, 'ml', 'pantry', ['r1', 'r3']),
    grocery('Red onion', 300, 'g', 'produce', ['r1', 'r2']),
    grocery('Salmon fillet', 400, 'g', 'protein', ['r3']),
    grocery('Spinach', 200, 'g', 'produce', ['r1']),
];

const preferences = {
    allergies: ['tree_nuts', 'milk'], diets: [], excluded_ingredients: ['Mushrooms'],
    liked_ingredients: ['Chicken', 'berries'], favourite_cuisines: ['Mediterranean'],
};

const json = (body, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { 'Content-Type': 'application/json' },
});

const swapTo = (name, grams) => ({
    name_before: 'Chicken breast', quantity_before: grams, unit_before: 'g',
    name_after: name, quantity_after: grams, unit_after: 'g', is_original: false,
});
const changed = ({ recipe_id, name }, changes) => ({
    recipe_id, name, servings_after: 2, servings_needed: 2, calories_before: 446, calories_after: 446, swaps: [], ...changes,
});
const servingsPreview = {
    revision: 'rev-1', recipes: [changed(recipes[1], { servings_after: 3 })],
    groceries: [
        { id: 'chicken', name: 'Chicken breast', unit: 'g', before: 600, after: 750, bought: true, needs_more: true },
        { id: 'rice', name: 'Brown rice', unit: 'g', before: 450, after: 525, bought: true, needs_more: true },
    ],
};
const mealTradePreview = {
    revision: 'rev-1', recipes: [], groceries: [],
    meals: [
        { occurrence_id: '2026-01-08_lunch', day: '2026-01-08', meal: 'lunch', name_before: 'Chicken rice bowl', name_after: 'Baked salmon with greens' },
        { occurrence_id: '2026-01-09_dinner', day: '2026-01-09', meal: 'dinner', name_before: 'Baked salmon with greens', name_after: 'Chicken rice bowl' },
    ],
    days: [
        { day: '2026-01-08', calories_before: 1026, calories_after: 1160, protein_before: 70, protein_after: 76 },
        { day: '2026-01-09', calories_before: 1026, calories_after: 892, protein_before: 70, protein_after: 64 },
    ],
};
const swapPreview = {
    revision: 'rev-1', recipes: recipes.map(item => changed(item, { calories_after: 431, swaps: [swapTo('Turkey breast', 300)] })),
    groceries: [
        { id: 'chicken', name: 'Chicken breast', unit: 'g', before: 900, after: 0, bought: true, needs_more: false },
        { id: 'turkey', name: 'Turkey breast', unit: 'g', before: 0, after: 900, bought: false, needs_more: false },
    ],
};

// Two of the foods on the list are at home.
const stock = [
    { id: 's1', name: 'Chicken breast', unit: 'g', quantity: 200, remaining: 200, use_by: '2026-01-06', bought_for: null },
    { id: 's2', name: 'Olive oil', unit: 'ml', quantity: 500, remaining: 500, use_by: null, bought_for: null },
];
const groceriesWithStock = groceries.map(item => {
    const food = stock.find(({ name }) => name === item.name);
    return food ? { ...item, purchased: false, at_home: Math.min(food.quantity, item.quantity) } : item;
});
const personalRecipes = [
    { id: 'own-1', name: 'Lemon couscous', servings: 2, ingredients: ['200 g couscous', '1 lemon', 'Salt to taste'], instructions: ['Boil 250 ml of water.', 'Pour it over the couscous and wait 5 minutes.', 'Stir in the lemon juice.'] },
    { id: 'own-2', name: 'Weekend pancakes', servings: 4, ingredients: ['250 g flour'], instructions: ['Mix and fry.'] },
];
const previews = { servings: servingsPreview, substitute: swapPreview, trade: mealTradePreview };

const skipAllowances = { 'few-skips': { left: 3, more_at: null }, 'no-skips': { left: 0, more_at: '2026-01-08T15:05:00Z' } };

function respond(path, body) {
    const isComplete = scenario === 'plan-locked';
    const isReview = scenario === 'plan-review' || scenario === 'replace';
    const plan = {
        generation_id: 'plan-1', status: isComplete ? 'COMPLETED' : 'IN_PROGRESS',
        accepted_recipe_count: isComplete || isReview ? 3 : 1, required_recipe_count: 3,
        requirements: { number_of_people: 2 }, undoable_recipe_id: isComplete ? null : 'r3', skip_allowance: skipAllowances[scenario] ?? { left: 10, more_at: null }, ...(isReview && { status: 'IN_REVIEW' }),
    };
    if (scenario === 'service-error') return json({ error: 'unavailable', reason: 'stub' }, 503);
    if (path.endsWith('/active_plan_generation')) {
        return scenario.startsWith('no-plan') ? json({ reason: 'No active plan' }, 404)
            : json(scenario === 'unfinished-plan' || isReview ? plan : { ...plan, status: 'COMPLETED', accepted_recipe_count: 3 });
    }
    if (path.endsWith('/next_plan_generation')) {
        return json(scenario === 'next-plan' ? { ...plan, generation_id: 'plan-2', requirements: { cooking_dates: ['2026-01-12'] } } : null);
    }
    if (path.endsWith('/substitutes')) {
        return json([{ ingredient: 'Chicken breast', options: [swapTo('Turkey breast', 900), swapTo('Firm tofu', 900)] }]);
    }
    if (path.endsWith('/changes/preview')) return json({ meals: [], days: [], ...previews[JSON.parse(body).kind] });
    if (path.endsWith('/replacement')) return json(recipes[1]);
    if (path.endsWith('/recipies')) return json(recipes);
    if (path.endsWith('/api/recipes')) return json(scenario === 'no-plan' ? [] : personalRecipes);
    if (path.includes('/api/feedback/')) return new Response(null, { status: 204 });
    if (path.endsWith('/occurrences')) return json(scenario === 'plan-undated' ? [] : meals);
    if (path.endsWith('/pantry_items')) return json({ generation_id: 'pantry-1', items: scenario === 'stock' ? groceriesWithStock : groceries });
    if (path.endsWith('/stock')) return json(scenario === 'stock' ? stock : []);
    if (path.endsWith('/purchase')) return json({ error: 'unavailable' }, 503);
    if (path.endsWith('/meal_logs')) return scenario === 'logs-error' ? json({}, 503) : json(scenario === 'no-logs' ? [] : mealLogs);
    if (path.endsWith('/user_macros')) return json(scenario === 'targets-off' ? {} : { protien: 120, fats: 60, carbs: 200 });
    if (path.endsWith('/user_macros/status')) return json({ targets: scenario === 'no-plan-new' ? 'not_chosen' : 'on' });
    if (path.endsWith('/preferences')) return json(preferences);
    if (path.endsWith('/planning_defaults')) return json(scenario === 'plan' ? { number_of_people: 2, meals_per_day: 3, meals: ['lunch', 'dinner'] } : null);
    if (path.endsWith('/restriction_conflicts')) return json([{ recipe_name: 'Chicken rice bowl' }, { recipe_name: 'Baked salmon with greens' }]);
    if (path.endsWith('/candidates')) {
        if (scenario === 'daily-limit') {
            return json({
                error: 'daily_limit_reached', available_at: '2026-01-06T00:00:00Z',
                reason: 'Nutra has made all the new recipes it can today. Your choices are saved.',
            }, 429);
        }
        if (scenario === 'none-fit') return json({ error: 'no_recipe_fits_preferences' }, 409);
        return scenario === 'recipe-error' ? json({ error: 'candidate_generation_failed' }, 502)
            : json({ ...recipes[1], over: true });
    }
    if (path.endsWith('/plan_generations/plan-1')) return json(plan);
    return json({ detail: `No screenshot data for ${path}` }, 404);
}

if (isNative) {
    // Its banner covers the bottom of the screen. The messages still reach check.mjs, which prints them.
    LogBox.ignoreAllLogs();
    // take.mjs does this for the web, before the page loads.
    const FIXED_TIME = Date.UTC(2026, 0, 5, 15);
    const RealDate = Date;
    globalThis.Date = class extends RealDate {
        constructor(...args) { super(...(args.length ? args : [FIXED_TIME])); }
        static now() { return FIXED_TIME; }
    };
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (input, options) => {
        const path = String(input?.url ?? input).match(/^https?:\/\/[^/]+(\/api\/[^?#]*)/)?.[1];
        return path ? respond(path, options?.body) : realFetch(input, options);
    };
}
if (isBrowser) {
    const realFetch = window.fetch.bind(window);
    window.fetch = async (input, options) => {
        const url = new URL(typeof input === 'string' ? input : input.url ?? input.href, window.location.href);
        return url.pathname.startsWith('/api/') ? respond(url.pathname, options?.body) : realFetch(input, options);
    };
}

// Constant identities: screens list these in effect dependencies.
const getToken = async () => 'stub-token';
const loadingAuth = { isLoaded: false, isSignedIn: undefined, userId: undefined, getToken };
const signedOut = { isLoaded: true, isSignedIn: false, userId: null, getToken };
const signedIn = { isLoaded: true, isSignedIn: true, userId: 'user_stub', getToken };
const clientAuth = scenario.startsWith('signed-out') ? signedOut : signedIn;
const user = {
    username: 'sam', firstName: 'Sam', primaryEmailAddress: { emailAddress: 'sam@example.com' }, emailAddresses: [], passwordEnabled: true,
    unsafeMetadata: {
        ...(scenario === 'metric' && { units: 'metric' }),
        // The version must equal AI_PERMISSION_VERSION in the app.
        ...(scenario !== 'no-ai-permission' && { aiPermission: { version: 1, allowedAt: '2026-01-01T00:00:00.000Z' } }),
    },
};
const subscribe = () => () => {};
const noErrors = { fields: {} };
const needsCode = scenario === 'signed-out-code';
const accept = async () => ({ error: null });
const refuse = (code, paramName, message) => async () => ({ error: { errors: [{ code, message, meta: { paramName } }] } });
const signIn = {
    status: needsCode ? 'needs_client_trust' : 'needs_identifier', supportedSecondFactors: [],
    // Never settles, so the page stays on "Sending" and the countdown cannot change between screenshots.
    mfa: { sendEmailCode: () => new Promise(() => {}) },
    password: refuse('form_password_incorrect', 'password', 'Password is incorrect. Try again, or use another method.'),
    create: accept,
    reset: accept,
    resetPasswordEmailCode: {
        sendCode: accept,
        verifyCode: async () => {
            signIn.status = 'needs_new_password';
            return { error: null };
        },
    },
};
// Built once: a new object on every render would look like a new session.
const sessionWithTask = { id: 'session-1', currentTask: { key: 'reset-password' }, user };
const signUp = {
    status: 'missing_requirements',
    unverifiedFields: needsCode ? ['email_address'] : [],
    missingFields: needsCode ? [] : ['password'],
};

export const ClerkProvider = ({ children }) => (isNative ? [children, <OpenScreens key="open-screens" />] : children);
/** Opens the screens that check.mjs asks for, one by one. It takes a screenshot before it answers with the next. */
function OpenScreens() {
    const pathname = usePathname();
    const pathnameRef = useRef(pathname);
    useEffect(() => { pathnameRef.current = pathname; }, [pathname]);
    useEffect(() => {
        void (async () => {
            // The app first redirects from "/", which would undo a screen opened before that.
            await untilStill();
            let query = '';
            while (true) {
                const { route } = await (await fetch(`http://localhost:${Settings.get('shotPort')}/${query}`)).json();
                if (!route) return;
                if (route !== '/') router.replace(route);
                await untilStill();
                query = `?at=${encodeURIComponent(pathnameRef.current)}`;
            }
            async function untilStill() {
                let before;
                do {
                    before = pathnameRef.current;
                    await new Promise(resolve => setTimeout(resolve, 1500));
                } while (before !== pathnameRef.current);
            }
        })();
    }, []);
    return null;
}
export const tokenCache = undefined;
// Pages are pre-rendered before the scenario is known, so start as "loading" like Clerk does.
export const useAuth = () => useSyncExternalStore(subscribe, () => clientAuth, () => loadingAuth);
export const useUser = () => {
    const { isLoaded, isSignedIn } = useAuth();
    return { isLoaded, isSignedIn, user: isSignedIn ? user : null };
};
export const useSession = () => {
    const { isLoaded } = useAuth();
    return { session: isLoaded && scenario === 'signed-out-task' ? sessionWithTask : null };
};
export const useClerk = () => ({ signOut: async () => {} });
export const useSignIn = () => ({ signIn, errors: noErrors, fetchStatus: 'idle' });
export const useSignUp = () => ({ signUp, errors: noErrors, fetchStatus: 'idle' });
