/**
 * LAYER 1 OF THE CONTENT LOCK — the one that actually matters.
 *
 * Empties the Markdown AST of any page whose frontmatter has `isLocked: true`,
 * before Astro renders it. Because the body never reaches the renderer:
 *
 *   • it is absent from the built HTML   → "View Source" reveals nothing
 *   • it produces no headings            → nothing leaks via the table of contents
 *   • Pagefind cannot index it           → it never shows up in site search
 *
 * A CSS/JS-only lock fails all three of those. Do not replace this with one.
 *
 * Authoring locked pages locally:  PREVIEW_LOCKED=1 npm run dev
 */
export function remarkLockContent() {
	return (tree, file) => {
		const frontmatter = file?.data?.astro?.frontmatter;
		if (!frontmatter?.isLocked) return;

		// Instructor escape hatch — never set this in CI.
		// Kept in sync with src/lib/lock.ts (this file is plain .mjs, loaded by
		// the Astro config before TS path aliases are available).
		if (process.env.PREVIEW_LOCKED === '1') return;

		// Drops body content *and* any MDX `import`/`export` nodes, which is
		// correct: with no content left, nothing can reference them.
		tree.children = [];
	};
}
