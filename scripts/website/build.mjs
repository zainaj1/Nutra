/**
 * Makes the web page for https://nutra.nz/privacy from docs/privacy-policy.md, in website/dist/.
 *
 *     npm run website               a preview: blanks such as [DATE] are highlighted
 *     npm run website -- --release  the version to publish: it fails while a blank is left
 */
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { markdownToHtml } from './markdown.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const output = join(root, 'website/dist');
const BLANK = /\[[A-Z0-9][A-Z0-9 ,'-]*\](?!\()/g;

const isRelease = process.argv.includes('--release');
// The comment at the top holds notes for us, not for readers.
const policy = readFileSync(join(root, 'docs/privacy-policy.md'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const blanks = [...new Set(policy.match(BLANK) ?? [])];

// Goes first, so that a failed release build leaves no older page behind to publish by mistake.
rmSync(output, { recursive: true, force: true });

if (isRelease && blanks.length > 0) {
    console.error(`Fill these in docs/privacy-policy.md before publishing:\n  ${blanks.join('\n  ')}`);
    process.exit(1);
}

const colors = JSON.parse(readFileSync(join(root, 'constants/studio-colors.json'), 'utf8'));
const cssColors = Object.entries(colors).map(([name, value]) => `--${name}:${value}`).join(';');
const draftNotice = '<p class="draft" role="note">Draft. Highlighted parts still have to be filled in.</p>';
const content = markdownToHtml(policy).replace(BLANK, (blank) => `<mark>${blank}</mark>`);

const page = readFileSync(join(root, 'website/page.html'), 'utf8')
    .replace('{{colors}}', () => cssColors)
    .replace('{{robots}}', () => (isRelease ? '' : '<meta name="robots" content="noindex">'))
    .replace('{{notice}}', () => (blanks.length > 0 ? draftNotice : ''))
    .replace('{{content}}', () => content);

mkdirSync(join(output, 'privacy'), { recursive: true });
writeFileSync(join(output, 'privacy/index.html'), page);
copyFileSync(join(root, 'assets/images/icon.png'), join(output, 'icon.png'));
console.log(`Made website/dist/privacy/index.html. Blanks left: ${blanks.length === 0 ? 'none' : blanks.join(', ')}`);
