#!/usr/bin/env node
/**
 * LOCKED-CONTENT LEAK AUDIT
 *
 * Runs after every build (and in CI). For each page with `isLocked: true`, it
 * pulls distinctive word sequences out of the source body and checks that none
 * of them survive anywhere in `dist/` — HTML, JS chunks, or the Pagefind index.
 *
 * Comparison is done on normalised text (tags stripped, punctuation removed,
 * whitespace collapsed) on BOTH sides, so a phrase broken up by inline markup
 * like <strong> is still caught.
 *
 * Exit code 1 fails the build rather than publishing a lecture early.
 */
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const DOCS_DIR = 'src/content/docs';
const DIST_DIR = 'dist';
const PHRASE_WORDS = 6;
const PHRASES_PER_DOC = 10;

/** Collapse any text to lowercase alphanumeric words for robust comparison. */
function normalise(text) {
	return text
		.replace(/<[^>]*>/g, ' ')
		.replace(/&[a-z]+;|&#\d+;/gi, ' ')
		.replace(/[^A-Za-z0-9]+/g, ' ')
		.toLowerCase()
		.trim();
}

function walk(dir, out = []) {
	for (const name of readdirSync(dir)) {
		const full = join(dir, name);
		if (statSync(full).isDirectory()) walk(full, out);
		else out.push(full);
	}
	return out;
}

function splitFrontmatter(raw) {
	const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
	return match ? { frontmatter: match[1], body: match[2] } : { frontmatter: '', body: raw };
}

/** Distinctive N-word sequences sampled across the body. */
function phrasesFrom(body) {
	const words = normalise(body.replace(/^import\s.+$/gm, ''))
		.split(' ')
		.filter((w) => w.length > 2);

	if (words.length < PHRASE_WORDS) return [];

	const phrases = [];
	const span = Math.max(1, Math.floor(words.length / PHRASES_PER_DOC));
	for (let i = 0; i + PHRASE_WORDS <= words.length && phrases.length < PHRASES_PER_DOC; i += span) {
		phrases.push(words.slice(i, i + PHRASE_WORDS).join(' '));
	}
	return phrases;
}

// --- collect locked pages -------------------------------------------------
if (!existsSync(DOCS_DIR)) {
	console.error(`✗ audit: ${DOCS_DIR} not found — run from the project root.`);
	process.exit(1);
}
if (!existsSync(DIST_DIR)) {
	console.error(`✗ audit: ${DIST_DIR} not found — run \`npm run build:only\` first.`);
	process.exit(1);
}

const locked = [];
for (const file of walk(DOCS_DIR)) {
	if (!/\.mdx?$/.test(file)) continue;
	const raw = readFileSync(file, 'utf8');
	const { frontmatter, body } = splitFrontmatter(raw);
	if (!/^isLocked:\s*true\s*$/m.test(frontmatter)) continue;
	locked.push({ file, phrases: phrasesFrom(body) });
}

if (locked.length === 0) {
	console.log('✓ audit: no locked pages — nothing to check.');
	process.exit(0);
}

// --- normalise the whole build once ---------------------------------------
const distFiles = walk(DIST_DIR);
const haystack = distFiles.map((file) => ({
	file,
	text: normalise(readFileSync(file, 'latin1')),
}));

// --- check ----------------------------------------------------------------
const leaks = [];
for (const { file, phrases } of locked) {
	for (const phrase of phrases) {
		for (const entry of haystack) {
			if (entry.text.includes(phrase)) {
				leaks.push({ source: relative('.', file), phrase, found: relative('.', entry.file) });
			}
		}
	}
}

if (leaks.length > 0) {
	console.error(`\n✗ LOCKED CONTENT LEAKED INTO THE BUILD (${leaks.length} hit(s)):\n`);
	for (const leak of leaks.slice(0, 20)) {
		console.error(`  ${leak.source}`);
		console.error(`    phrase : "${leak.phrase}"`);
		console.error(`    found  : ${leak.found}\n`);
	}
	console.error('Build rejected. Do not deploy.\n');
	process.exit(1);
}

const checked = locked.reduce((sum, l) => sum + l.phrases.length, 0);
console.log(
	`✓ audit: ${locked.length} locked page(s), ${checked} phrases, ` +
		`${distFiles.length} build files — no leaks.`
);
