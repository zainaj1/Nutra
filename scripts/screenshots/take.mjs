// Usage: npm run screenshots -- <name>
// Saves every screen to screenshots/<name>/ and, unless <name> is "baseline", lists those that differ from the baseline.
// Web only, with fake data: check native layout on a simulator. Needs Google Chrome (or set CHROME_PATH).
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BODY = 'activityLevel=MODERATELY_ACTIVE&gender=FEMALE&height=66&age=30&weight=160';
// [file name, path, scenario in app-stub.js, accessible label or text to click first (or a list of them; { field, text } types instead), { height for a long screen, dragX }]
const SHOTS = [
    ['sign-in', '/sign-in', 'signed-out'],
    ['sign-in-code', '/sign-in', 'signed-out-code'],
    ['sign-up', '/sign-up', 'signed-out'],
    ['sign-up-code', '/sign-up', 'signed-out-code'],
    ['sign-in-refused', '/sign-in', 'signed-out', 'Sign In'],
    ['reset-password', '/reset-password', 'signed-out'],
    ['reset-code', '/reset-password', 'signed-out', [{ field: 'Email', text: 'sam@example.com' }, 'Send reset code']],
    ['reset-new-password', '/reset-password', 'signed-out', [{ field: 'Email', text: 'sam@example.com' }, 'Send reset code',
        'Verify', { field: 'New password', text: 'one-password' }, { field: 'Confirm password', text: 'another-password' }, 'Save password']],
    ['new-password-task', '/', 'signed-out-task'],
    ['welcome', '/', 'signed-out'],
    ['home-no-plan', '/home', 'no-plan'],
    ['home-new-account', '/home', 'no-plan-new'],
    ['home-new-prep', '/home', 'no-plan', 'New prep'],
    ['home-recipes', '/home', 'plan'],
    ['home-other-day', '/home', 'plan', 'Thursday, January 8, cooking day'],
    ['home-swap', '/home', 'plan', ['Thursday, January 8, cooking day', 'Swap lunch: Chicken rice bowl']],
    ['home-swap-preview', '/home', 'plan', ['Thursday, January 8, cooking day', 'Swap lunch: Chicken rice bowl',
        'Swap with Friday dinner: Baked salmon with greens']],
    ['home-no-logs', '/home', 'no-logs'],
    ['home-targets-off', '/home', 'targets-off'],
    ['home-undated-plan', '/home', 'plan-undated'],
    ['home-unfinished-plan', '/home', 'unfinished-plan'],
    ['home-review', '/home', 'plan-review'],
    ['home-next-plan', '/home', 'next-plan', null, { height: 1500 }],
    ['home-kitchen', '/home', 'stock', null, { height: 1400 }],
    ['home-use-soon', '/home', 'stock', 'Use soon'],
    ['home-error', '/home', 'service-error'],
    ['recipe-details', '/home', 'plan', 'Chicken rice bowl'],
    ['recipe-steps', '/recipes/plan-1/r2', 'plan', 'Steps'],
    ['recipe-step-checked', '/recipes/plan-1/r2', 'plan', ['Start cooking', 'Step 1: Cook the rice.'], { height: 660 }],
    ['recipe-ingredients', '/recipes/plan-1/r2', 'plan', ['Start cooking', 'Step 1: Cook the rice.', 'Ingredients']],
    ['recipe-not-logged', '/recipes/plan-1/r3', 'plan'],
    ['recipe-edit-servings', '/recipes/plan-1/r2', 'plan', 'Edit servings'],
    ['recipe-servings-preview', '/recipes/plan-1/r2', 'plan', ['Edit servings', 'More servings']],
    ['recipe-swap', '/recipes/plan-1/r2', 'plan', 'Swap Chicken breast'],
    ['recipe-swap-preview', '/recipes/plan-1/r2', 'plan', ['Swap Chicken breast', 'Swap for Turkey breast']],
    ['recipe-undated', '/recipes/plan-1/r2', 'plan-undated'],
    ['recipe-later-day', '/recipes/plan-1/r2?meal=2026-01-08_lunch', 'plan'],
    ['progress', '/progress', 'plan'],
    ['progress-no-logs', '/progress?day=2026-01-06', 'plan'],
    ['progress-targets-off', '/progress', 'targets-off'],
    ['progress-error', '/progress', 'logs-error'],
    ['recipe-missing', '/recipes/plan-1/gone', 'plan'],
    ['recipes', '/recipes', 'plan'],
    ['recipes-no-plan', '/recipes', 'no-plan'],
    ['recipes-in-review', '/recipes', 'plan-review'],
    ['recipes-error', '/recipes', 'service-error'],
    ['recipe-new', '/recipes/new', 'plan'],
    ['recipe-new-refused', '/recipes/new', 'plan', 'Save recipe'],
    ['recipe-personal', '/recipes/personal/own-1', 'plan'],
    ['recipe-personal-delete', '/recipes/personal/own-1', 'plan', 'Delete recipe'],
    ['groceries', '/plan', 'plan'],
    ['groceries-bought', '/plan', 'plan', 'Bought'],
    ['groceries-item', '/plan', 'plan', 'Details of Red onion'],
    ['groceries-not-saved', '/plan', 'plan', 'Spinach, 200 g'],
    ['groceries-at-home', '/plan', 'stock'],
    ['groceries-at-home-item', '/plan', 'stock', 'Details of Chicken breast'],
    ['groceries-add-food', '/plan', 'plan', ['Details of Chicken breast', 'Add a date or extra food'], { height: 1200 }],
    ['groceries-food-list', '/plan', 'stock', 'Food at home'],
    ['groceries-no-plan', '/plan', 'no-plan'],
    ['groceries-error', '/plan', 'service-error'],
    ['user-metrics', '/user-metrics', 'no-plan'],
    ['user-goals', `/user-goals?${BODY}`, 'no-plan'],
    ['user-goals-paces', `/user-goals?${BODY}`, 'no-plan', 'Compare paces'],
    ['user-goals-calculation', `/user-goals?${BODY}`, 'no-plan', 'Calculation'],
    ['user-goals-health', `/user-goals?${BODY}`, 'no-plan', 'Health ranges'],
    ['user-goals-review', `/user-goals?${BODY}`, 'no-plan', 'Use these targets'],
    ['user-goals-gain', `/user-goals?${BODY.replace('weight=160', 'weight=140')}`, 'no-plan'],
    ['user-goals-maintenance', `/user-goals?${BODY.replace('weight=160', 'weight=150')}`, 'no-plan'],
    ['user-goals-blocked', `/user-goals?${BODY.replace('age=30', 'age=17')}`, 'no-plan'],
    ['user-metrics-save-error', '/user-metrics', 'service-error', 'Plan meals without targets'],
    ['food-preferences', '/food-preferences', 'no-plan'],
    ['food-preferences-halal', '/food-preferences?edit=true', 'no-plan', 'Halal'],
    ['food-preferences-error', '/food-preferences', 'service-error'],
    ['setup-meals', '/setup-meals', 'no-plan'],
    ['setup-meals-planned', '/setup-meals', 'no-plan', 'dinner'],
    ['setup-meals-dated', '/setup-meals', 'no-plan', 'Thursday, January 8'],
    ['select-meals', '/select-meals?generationId=plan-1', 'plan'],
    ['select-meals-ai-permission', '/select-meals?generationId=plan-1', 'no-ai-permission'],
    ['select-meals-drag-left', '/select-meals?generationId=plan-1', 'plan', null, { dragX: -98 }],
    ['select-meals-drag-right', '/select-meals?generationId=plan-1', 'plan', null, { dragX: 98 }],
    ['select-meals-error', '/select-meals?generationId=plan-1', 'recipe-error'],
    ['select-meals-few-skips', '/select-meals?generationId=plan-1', 'few-skips'],
    ['select-meals-no-skips', '/select-meals?generationId=plan-1', 'no-skips'],
    ['select-meals-daily-limit', '/select-meals?generationId=plan-1', 'daily-limit'],
    ['select-meals-none-fit', '/select-meals?generationId=plan-1', 'none-fit'],
    ['select-meals-complete', '/select-meals?generationId=plan-1', 'plan-review'],
    ['select-meals-replace', '/select-meals?generationId=plan-1&replace=r1', 'replace'],
    ['plan-review', '/plan-review?generationId=plan-1', 'plan-review'],
    ['plan-locked', '/plan-review?generationId=plan-1', 'plan-locked'],
    ['plan-unlock', '/plan-review?generationId=plan-1', 'plan-locked', 'Unlock to make changes'],
    ['settings', '/settings', 'plan'],
    ['settings-end-plan', '/settings', 'plan', 'End current plan'],
    ['settings-restart', '/settings', 'plan', 'Restart plan'],
    ['settings-sign-out', '/settings', 'plan', 'Sign out'],
    ['settings-nutrition', '/settings/nutrition', 'plan', null, { height: 1500 }],
    ['settings-nutrition-off', '/settings/nutrition', 'targets-off'],
    ['settings-nutrition-review', '/settings/nutrition', 'plan', ['Vegan', 'Review changes']],
    ['settings-nutrition-error', '/settings/nutrition', 'service-error'],
    ['settings-targets', '/settings/targets', 'plan'],
    ['settings-goals', `/settings/goals?${BODY}`, 'plan'],
    ['settings-planning', '/settings/planning', 'plan'],
    ['settings-planning-error', '/settings/planning', 'service-error'],
    ['settings-app', '/settings/app', 'plan'],
    ['settings-account', '/settings/account', 'plan'],
    ['settings-account-delete', '/settings/account', 'plan', 'Delete account'],
    ['settings-password', '/settings/password', 'plan'],
    ['settings-privacy', '/settings/privacy', 'plan'],
    ['settings-privacy-off', '/settings/privacy', 'no-ai-permission'],
    ['settings-feedback', '/settings/feedback', 'plan'],
    ['settings-feedback-preview', '/settings/feedback', 'plan', ['Okay', { field: 'What could be better?', text: 'More soups, please.' }, 'Preview feedback']],
    ['settings-feedback-sent', '/settings/feedback', 'plan', ['Okay', 'Preview feedback', 'Confirm sending feedback']],
    ['settings-feedback-error', '/settings/feedback', 'service-error', ['Okay', 'Preview feedback', 'Confirm sending feedback']],
    ['metric-metrics', '/user-metrics', 'metric'],
    ['metric-goals', `/user-goals?${BODY}`, 'metric'],
    ['metric-paces', `/user-goals?${BODY}`, 'metric', 'Compare paces'],
    ['metric-calculation', `/user-goals?${BODY}`, 'metric', 'Calculation'],
];
const VIEWPORT = { width: 390, height: 1100, deviceScaleFactor: 1, mobile: true };
const FIXED_TIME = Date.UTC(2026, 0, 5, 15);
const SETTLE_MS = 700;
const SHOT_TIMEOUT_MS = 15000;
const PARALLEL_SHOTS = 4;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const name = process.argv[2];
if (!name || !/^[\w-]+$/.test(name)) {
    console.error('Usage: npm run screenshots -- <name>   (start with "baseline")');
    process.exit(1);
}
const chromePath = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const outputDir = path.join(root, 'screenshots', name);
const baselineDir = path.join(root, 'screenshots', 'baseline');
const workDir = mkdtempSync(path.join(tmpdir(), 'nutra-screenshots-'));
const siteDir = path.join(workDir, 'site');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function buildSite() {
    const result = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', siteDir], {
        cwd: root,
        encoding: 'utf8',
        env: {
            ...process.env,
            EXPO_OVERRIDE_METRO_CONFIG: path.join(root, 'scripts/screenshots/metro.config.js'),
            EXPO_PUBLIC_ADDRESS: 'backend.invalid',
            EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_stub',
        },
    });
    if (result.status !== 0) throw new Error(`Web build failed:\n${result.stdout}\n${result.stderr}`);
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg' };
const RECIPE_LINK = /^\/recipes\/[^/]+\/[^/]+$/;
/** The exported page for a path. A static export has one file for all recipes of a kind. */
function pageFor(requestPath) {
    if (requestPath === '/') return '/index';
    if (requestPath.startsWith('/recipes/personal/')) return '/recipes/personal/[recipeId]';
    return RECIPE_LINK.test(requestPath) ? '/recipes/[planId]/[recipeId]' : requestPath;
}

async function serveSite() {
    const server = createServer((request, response) => {
        const pathname = pageFor(decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
        const file = path.join(siteDir, path.extname(pathname) ? pathname : `${pathname}.html`);
        if (!file.startsWith(siteDir) || !existsSync(file)) return response.writeHead(404).end();
        response.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    return server;
}

async function startChrome() {
    const chrome = spawn(chromePath, ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--hide-scrollbars',
        `--user-data-dir=${path.join(workDir, 'profile')}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
    const url = await new Promise((resolve, reject) => {
        let log = '';
        chrome.stderr.on('data', chunk => {
            log += chunk;
            const match = log.match(/DevTools listening on (ws:\S+)/);
            if (match) resolve(match[1]);
        });
        chrome.on('error', reject);
        chrome.on('exit', () => reject(new Error(`Chrome stopped early:\n${log}`)));
    });
    return { chrome, url };
}

async function connect(url) {
    const socket = new WebSocket(url);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    const pending = new Map();
    let nextId = 0;
    socket.onmessage = ({ data }) => {
        const { id, result, error } = JSON.parse(data);
        const request = pending.get(id);
        if (!request) return;
        pending.delete(id);
        if (error) request.reject(new Error(error.message)); else request.resolve(result);
    };
    return (method, params = {}, sessionId) => new Promise((resolve, reject) => {
        const id = ++nextId;
        pending.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
}

const FREEZE_CLOCK = `{ const RealDate = Date; const now = () => ${FIXED_TIME};
    window.Date = class extends RealDate { constructor(...args) { super(...(args.length ? args : [now()])); } static now() { return now(); } }; }`;
// aria-valuemax="1" marks a spinner; the setup steps are a progress bar without it.
const IS_READY = `document.readyState === 'complete' && document.fonts.status === 'loaded'
    && document.body.innerText.trim().length > 20 && !document.querySelector('[aria-busy="true"], [role="progressbar"][aria-valuemax="1"]')`;
const IS_STILL = `document.getAnimations().every(animation => animation.playState === 'finished')`;
// Tabs stay mounted, so only look at elements that are on screen.
const click = target => `(() => {
    const visible = [...document.querySelectorAll('[aria-label], [role="button"], button')].filter(item => item.getClientRects().length);
    const target = ${JSON.stringify(target)};
    const match = visible.find(item => item.getAttribute('aria-label') === target) ?? visible.find(item => item.innerText.includes(target));
    match?.click();
    return Boolean(match);
})()`;

/** Drag from the middle of the screen and keep holding, so the shot shows the drag itself. */
async function drag(call, distance) {
    const [x, y] = [VIEWPORT.width / 2, VIEWPORT.height / 2];
    const mouse = (type, moved) => call('Input.dispatchMouseEvent', { type, x: x + moved, y, button: 'left', buttons: 1, clickCount: 1 });
    await mouse('mousePressed', 0);
    for (const part of [0.25, 0.5, 0.75, 1]) await mouse('mouseMoved', distance * part);
}

async function takeShot(send, origin, [file, route, scenario, clickTarget, { height = VIEWPORT.height, dragX } = {}]) {
    // A new browser context per shot keeps storage from leaking between screens.
    const { browserContextId } = await send('Target.createBrowserContext');
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    const evaluate = async expression => (await call('Runtime.evaluate', { expression })).result.value;
    try {
        await call('Page.enable');
        await call('Emulation.setDeviceMetricsOverride', { ...VIEWPORT, height });
        await call('Emulation.setTimezoneOverride', { timezoneId: 'UTC' });
        await call('Page.addScriptToEvaluateOnNewDocument', { source: FREEZE_CLOCK });
        await call('Page.navigate', { url: `${origin}${route}${route.includes('?') ? '&' : '?'}shot=${scenario}` });
        const waitUntil = async (condition, problem) => {
            const deadline = performance.now() + SHOT_TIMEOUT_MS;
            while (!await evaluate(condition)) {
                if (performance.now() > deadline) throw new Error(`${file}: ${problem}`);
                await wait(100);
            }
        };
        await waitUntil(IS_READY, 'the screen did not finish loading');
        await wait(SETTLE_MS);
        for (const target of [clickTarget ?? []].flat()) {
            const label = target.field ?? target;
            if (!await evaluate(click(label))) throw new Error(`${file}: nothing to click named "${label}"`);
            if (target.field) {
                await evaluate(`document.querySelector(':is(input, textarea)[aria-label=${JSON.stringify(label)}]').focus()`);
                await call('Input.insertText', { text: target.text });
            }
            await wait(SETTLE_MS);
            await waitUntil(IS_STILL, 'an animation did not finish');
            await wait(SETTLE_MS);
        }
        if (dragX) {
            await drag(call, dragX);
            await wait(SETTLE_MS);
        }
        const { data } = await call('Page.captureScreenshot', { format: 'png' });
        writeFileSync(path.join(outputDir, `${file}.png`), Buffer.from(data, 'base64'));
    } finally {
        await send('Target.disposeBrowserContext', { browserContextId });
    }
}

function reportDifferences() {
    if (name === 'baseline') return;
    if (!existsSync(baselineDir)) return console.log('No baseline to compare with.');
    const differs = ([file]) => {
        const baseline = path.join(baselineDir, `${file}.png`);
        return !existsSync(baseline) || !readFileSync(baseline).equals(readFileSync(path.join(outputDir, `${file}.png`)));
    };
    const changed = SHOTS.filter(differs).map(([file]) => file);
    console.log(changed.length ? `Different from baseline: ${changed.join(', ')}` : 'All screens match the baseline.');
}

let server, chrome;
try {
    console.log('Building the web app with stubbed data...');
    buildSite();
    server = await serveSite();
    const browser = await startChrome();
    chrome = browser.chrome;
    const send = await connect(browser.url);
    rmSync(outputDir, { recursive: true, force: true });
    mkdirSync(outputDir, { recursive: true });
    const origin = `http://127.0.0.1:${server.address().port}`;
    const queue = [...SHOTS];
    await Promise.all(Array.from({ length: PARALLEL_SHOTS }, async () => {
        while (queue.length) await takeShot(send, origin, queue.shift());
    }));
    console.log(`Saved ${SHOTS.length} screenshots to screenshots/${name}/`);
    reportDifferences();
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
} finally {
    server?.close();
    if (chrome) {
        const exited = new Promise(resolve => chrome.once('exit', resolve));
        chrome.kill();
        await exited;
    }
    rmSync(workDir, { recursive: true, force: true, maxRetries: 5 });
}
process.exit();
