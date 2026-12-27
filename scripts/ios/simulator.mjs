// Finds the simulator to use: a booted one with the right name, else the one with the newest iOS.
// Usage: node scripts/ios/simulator.mjs   (prints its id; IOS_SIMULATOR picks another name)
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const simctl = (...args) => execFileSync('xcrun', ['simctl', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

export function findSimulator(name = process.env.IOS_SIMULATOR ?? 'iPhone 17') {
    const { devices } = JSON.parse(simctl('list', 'devices', 'available', '--json'));
    // Runtime ids end in "iOS-27-3".
    const version = runtime => runtime.split('iOS-')[1].split('-').map(Number);
    const matches = Object.entries(devices)
        .filter(([runtime]) => runtime.includes('iOS-'))
        .flatMap(([runtime, list]) => list.map(device => ({ ...device, version: version(runtime) })))
        .filter(device => device.name === name)
        .sort((a, b) => b.version[0] - a.version[0] || b.version[1] - a.version[1]);
    const simulator = matches.find(({ state }) => state === 'Booted') ?? matches[0];
    if (!simulator) throw new Error(`No simulator named "${name}". Add one in Xcode, or set IOS_SIMULATOR to a name from: xcrun simctl list devices available`);
    return simulator;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    try {
        console.log(findSimulator().udid);
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
