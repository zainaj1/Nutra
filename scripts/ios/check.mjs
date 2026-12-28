// Usage: npm run check:ios [-- <screen> ...]   (all screens, or the named ones; build the app once with `make ios` first)
// Opens the native app on each screen with the fake data of the web screenshots, and saves screenshots/ios/.
// Fails when a screen does not open, opens somewhere else, or logs an error. Nothing reaches Clerk or the backend.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findSimulator, simctl } from './simulator.mjs';

// [file name, path to open, scenario in app-stub.js, path where the app should end up if different]
const SCREENS = [
    ['welcome', '/', 'signed-out', '/welcome'],
    ['sign-in', '/sign-in', 'signed-out'],
    ['sign-in-code', '/sign-in', 'signed-out-code'],
    ['sign-up', '/sign-up', 'signed-out'],
    ['reset-password', '/reset-password', 'signed-out'],
    ['new-password-task', '/', 'signed-out-task'],
    ['home', '/home', 'plan'],
    ['home-no-plan', '/home', 'no-plan'],
    ['home-error', '/home', 'service-error'],
    ['recipe-details', '/recipes/plan-1/r2', 'plan'],
    ['recipes', '/recipes', 'plan'],
    ['recipe-new', '/recipes/new', 'plan'],
    ['recipe-personal', '/recipes/personal/own-1', 'plan'],
    ['groceries', '/plan', 'stock'],
    ['progress', '/progress', 'plan'],
    ['user-metrics', '/user-metrics', 'no-plan'],
    ['user-goals', '/user-goals?activityLevel=SEDENTARY&gender=OTHER&height=71&age=25&weight=160', 'no-plan', '/user-goals'],
    ['food-preferences', '/food-preferences', 'no-plan'],
    ['setup-meals', '/setup-meals', 'no-plan'],
    ['select-meals', '/select-meals?generationId=plan-1', 'plan', '/select-meals'],
    ['select-meals-no-skips', '/select-meals?generationId=plan-1', 'no-skips', '/select-meals'],
    ['plan-review', '/plan-review?generationId=plan-1', 'plan-review', '/plan-review'],
    ['settings', '/settings', 'plan'],
    ['settings-nutrition', '/settings/nutrition', 'plan'],
    ['settings-goals', '/settings/goals?activityLevel=SEDENTARY&gender=OTHER&height=71&age=25&weight=160', 'plan', '/settings/goals'],
    ['settings-planning', '/settings/planning', 'plan'],
    ['settings-app', '/settings/app', 'plan'],
    ['settings-account', '/settings/account', 'plan'],
    ['settings-privacy', '/settings/privacy', 'plan'],
    ['select-meals-ai-permission', '/select-meals?generationId=plan-1', 'no-ai-permission', '/select-meals'],
    ['settings-feedback', '/settings/feedback', 'plan'],
    ['metric-metrics', '/user-metrics', 'metric'],
];
// Not 8081, so a running `make web` or `make ios` is left alone.
// The next port tells the app which screen to open.
const PORT = 8091;
const BUNDLE_MS = 300_000;
const SCREEN_MS = 90_000;
/** How long a new screen may take to appear and stop moving. */
const DRAW_MS = 20_000;

const names = process.argv.slice(2);
const screensToCheck = names.length ? SCREENS.filter(([file]) => names.includes(file)) : SCREENS;
if (screensToCheck.length === 0) {
    console.error(`No such screen. Choose from: ${SCREENS.map(([file]) => file).join(', ')}`);
    process.exit(1);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outputDir = path.join(root, 'screenshots/ios');
const { ios: { bundleIdentifier } } = JSON.parse(readFileSync(path.join(root, 'app.json'), 'utf8')).expo;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

let log = '';
function startMetro() {
    const metro = spawn('npx', ['expo', 'start', '--port', String(PORT)], {
        cwd: root, detached: true, stdio: ['ignore', 'pipe', 'pipe'],
        env: {
            ...process.env,
            // Off for CI=1: file watching, which a single pass does not need.
            CI: '1',
            EXPO_OVERRIDE_METRO_CONFIG: path.join(root, 'scripts/screenshots/metro.config.js'),
            EXPO_PUBLIC_ADDRESS: 'backend.invalid',
            EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_stub',
        },
    });
    metro.stdout.on('data', chunk => { log += chunk; });
    metro.stderr.on('data', chunk => { log += chunk; });
    return metro;
}

async function waitForMetro() {
    const deadline = Date.now() + 60_000;
    while (Date.now() < deadline) {
        const isUp = await fetch(`http://localhost:${PORT}/status`).then(response => response.ok, () => false);
        if (isUp) return;
        await wait(500);
    }
    throw new Error(`Metro did not start:\n${log}`);
}

/** Builds the bundle before the app opens, so the app does not time out while it waits. */
async function buildBundle() {
    const manifest = await fetch(`http://localhost:${PORT}/`, { headers: { 'expo-platform': 'ios', accept: 'application/json' } });
    const { launchAsset } = await manifest.json();
    const bundle = await fetch(launchAsset.url, { signal: AbortSignal.timeout(BUNDLE_MS) });
    const code = await bundle.text();
    if (!bundle.ok) throw new Error(`The app does not build:\n${code.slice(0, 1500)}`);
}

let lastShot;
/** Saves the screen once it differs from the last one and has stopped moving. On a busy computer iOS draws late. */
async function takeShot(udid, file) {
    const target = path.join(outputDir, `${file}.png`);
    const deadline = Date.now() + DRAW_MS;
    let before;
    let shot;
    do {
        before = shot;
        await wait(400);
        simctl('io', udid, 'screenshot', target);
        shot = readFileSync(target);
    } while (Date.now() < deadline && (!before?.equals(shot) || lastShot?.equals(shot)));
    const isNew = !lastShot?.equals(shot);
    lastShot = shot;
    return isNew;
}

/**
 * Opens the app once for a scenario and walks through its screens. The app asks for each next screen (`OpenScreens` in
 * app-stub.js) and says where the last one ended up, so nothing depends on how fast the computer is.
 */
async function checkScenario(udid, scenario, screens, report) {
    const queue = [...screens];
    let current;
    let finish;
    const isFinished = new Promise(resolve => { finish = resolve; });
    const server = createServer(async (request, response) => {
        clearTimeout(timer);
        const openedPath = new URL(request.url, 'http://localhost').searchParams.get('at');
        if (current) report(current, await takeShot(udid, current[0]) ? readProblem(current, openedPath) : 'the screen did not change');
        log = '';
        current = queue.shift();
        response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ route: current?.[1] ?? null }));
        if (!current) finish();
        else restartTimer();
    });
    let timer;
    function restartTimer() {
        clearTimeout(timer);
        timer = setTimeout(finish, SCREEN_MS);
    }
    await new Promise(resolve => server.listen(PORT + 1, 'localhost', resolve));
    log = '';
    simctl('launch', '--terminate-running-process', udid, bundleIdentifier,
        '-RCT_jsLocation', `localhost:${PORT}`, '-shot', scenario, '-shotPort', String(PORT + 1));
    // After the launch, which blocks this script and can take a minute just after the simulator has started.
    restartTimer();
    await isFinished;
    clearTimeout(timer);
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    // Left over when the app stopped asking.
    for (const screen of [current, ...queue].filter(Boolean)) {
        report(screen, screen === current || !current ? readProblem(screen, null) : 'not reached');
        current ??= screen;
    }

    function readProblem([file, route, , expectedPath = route], openedPath) {
        if (openedPath === null) simctl('io', udid, 'screenshot', path.join(outputDir, `${file}.png`));
        const error = log.match(/^.*\bERROR\b.*(?:\n.*){0,4}/m)?.[0];
        if (error) return error;
        if (openedPath === null) return `did not open within ${SCREEN_MS / 1000} s\n${log.slice(-600)}`;
        return openedPath === expectedPath ? null : `opened ${openedPath} instead of ${expectedPath}`;
    }
}

let metro, simulator;
const failures = [];
const warnings = new Set();
// The group, because npx starts Metro as a child of its own.
const stopMetro = () => { if (metro) process.kill(-metro.pid); };
process.once('SIGINT', () => { stopMetro(); process.exit(130); });
process.once('SIGTERM', () => { stopMetro(); process.exit(143); });
try {
    simulator = findSimulator();
    if (simulator.state !== 'Booted') simctl('boot', simulator.udid);
    simctl('bootstatus', simulator.udid);
    try {
        simctl('get_app_container', simulator.udid, bundleIdentifier);
    } catch {
        throw new Error(`Nutra is not installed on ${simulator.name}. Run \`make ios\` once first.`);
    }
    if (!names.length) rmSync(outputDir, { recursive: true, force: true });
    mkdirSync(outputDir, { recursive: true });
    // A fixed clock, so that two pictures of one screen are the same.
    simctl('status_bar', simulator.udid, 'override', '--time', '9:41');
    metro = startMetro();
    await waitForMetro();
    console.log('Building the app bundle with stubbed data...');
    await buildBundle();
    console.log(`Checking ${screensToCheck.length} screens on ${simulator.name}, iOS ${simulator.version.join('.')}...`);
    const report = ([file], problem) => {
        for (const [warning] of log.matchAll(/^.*\bWARN\b.*$/gm)) warnings.add(warning.trim());
        console.log(`${problem ? '✗' : '✓'} ${file}${problem ? `: ${problem}` : ''}`);
        if (problem) failures.push(file);
    };
    for (const [scenario, screens] of Map.groupBy(screensToCheck, screen => screen[2])) {
        await checkScenario(simulator.udid, scenario, screens, report);
        if (failures.length === screens.length && scenario === screensToCheck[0][2]) throw new Error('Stopped: the app does not open at all.');
    }
    for (const warning of warnings) console.log(warning.slice(0, 300));
    console.log(failures.length ? `Failed: ${failures.join(', ')}` : 'All screens opened. Look at them in screenshots/ios/');
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
} finally {
    stopMetro();
    if (simulator && metro) {
        simctl('terminate', simulator.udid, bundleIdentifier);
        simctl('status_bar', simulator.udid, 'clear');
    }
    if (simulator && simulator.state !== 'Booted') simctl('shutdown', simulator.udid);
}
if (failures.length) process.exitCode = 1;
