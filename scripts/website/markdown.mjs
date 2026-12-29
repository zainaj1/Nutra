/**
 * The Markdown that docs/privacy-policy.md uses, and no more: headings, paragraphs, lists, tables, bold text, links, and a
 * backslash at the end of a line for a line break. Anything else that starts a block stops the build, so that the page never
 * shows raw Markdown.
 */
const UNSUPPORTED_BLOCK = /^(#{4,}|>|```|\d+\. |\* |!\[)/;

const escapeHtml = (text) =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const inline = (text) =>
    escapeHtml(text)
        .replace(/\\\n/g, '<br>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\[([^\]]+)\]\((https:[^)\s]+)\)/g, '<a href="$2">$1</a>')
        .replace(/(^|[\s>])([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g, '$1<a href="mailto:$2">$2</a>');

function table(lines) {
    const [head, , ...rows] = lines.map((line) => line.split('|').slice(1, -1).map((cell) => inline(cell.trim())));
    const row = (cells) => `<tr>${cells.map((cell, i) => `<td data-label="${head[i]}">${cell}</td>`).join('')}</tr>`;
    return `<table><thead><tr>${head.map((cell) => `<th scope="col">${cell}</th>`).join('')}</tr></thead><tbody>${rows.map(row).join('')}</tbody></table>`;
}

function block(text) {
    if (UNSUPPORTED_BLOCK.test(text)) throw new Error(`scripts/website/markdown.mjs cannot show: ${text.slice(0, 60)}`);
    const heading = /^(#{1,3}) (.+)$/.exec(text);
    if (heading) return `<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`;
    if (text.startsWith('|')) return table(text.split('\n'));
    if (text.startsWith('- ')) {
        return `<ul>${text.slice(2).split('\n- ').map((item) => `<li>${inline(item)}</li>`).join('')}</ul>`;
    }
    return `<p>${inline(text)}</p>`;
}

export const markdownToHtml = (markdown) =>
    markdown.split(/\n\s*\n/).map((text) => text.trim()).filter(Boolean).map(block).join('\n');
