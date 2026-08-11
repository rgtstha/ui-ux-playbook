#!/usr/bin/env node
/**
 * Weekly unlock helper.
 *
 *   npm run unlock theory/05-colour-and-contrast
 *   npm run unlock 05-colour            # partial match is fine
 *   npm run unlock --list               # show what is still locked
 *
 * Flips `isLocked: true` → `false` and drops the `pagefind: false` line so the
 * lecture becomes searchable. Commit and push; CI redeploys in ~2 minutes.
 */
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const DOCS_DIR = 'src/content/docs';

function walk(dir, out = []) {
	for (const name of readdirSync(dir)) {
		const full = join(dir, name);
		if (statSync(full).isDirectory()) walk(full, out);
		else if (/\.mdx?$/.test(full)) out.push(full);
	}
	return out;
}

const files = walk(DOCS_DIR);
const lockedFiles = files.filter((f) => /^isLocked:\s*true\s*$/m.test(readFileSync(f, 'utf8')));

const arg = process.argv[2];

if (!arg || arg === '--list') {
	if (lockedFiles.length === 0) {
		console.log('Everything is unlocked.');
	} else {
		console.log(`Still locked (${lockedFiles.length}):\n`);
		for (const file of lockedFiles) {
			const title = readFileSync(file, 'utf8').match(/^title:\s*(.+)$/m)?.[1] ?? '';
			console.log(`  ${relative(DOCS_DIR, file).replace(/\.mdx?$/, '').padEnd(38)} ${title}`);
		}
		console.log('\nUnlock one with:  npm run unlock <path-fragment>');
	}
	process.exit(0);
}

const matches = lockedFiles.filter((f) => relative(DOCS_DIR, f).includes(arg));

if (matches.length === 0) {
	console.error(`✗ No locked page matches "${arg}".`);
	console.error('  Run `npm run unlock --list` to see what is still locked.');
	process.exit(1);
}
if (matches.length > 1) {
	console.error(`✗ "${arg}" matches ${matches.length} pages — be more specific:\n`);
	for (const file of matches) console.error(`   ${relative(DOCS_DIR, file)}`);
	process.exit(1);
}

const target = matches[0];
const updated = readFileSync(target, 'utf8')
	.replace(/^isLocked:\s*true\s*$/m, 'isLocked: false')
	.replace(/^pagefind:\s*false\s*\n/m, '');

writeFileSync(target, updated);

const title = updated.match(/^title:\s*(.+)$/m)?.[1] ?? '';
console.log(`✓ Unlocked: ${relative(DOCS_DIR, target)}  —  ${title}`);
console.log(`\nNext:\n  git commit -am "unlock: ${title}" && git push`);
