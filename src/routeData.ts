import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { getCollection } from 'astro:content';
import { isLocked } from './lib/lock';

/**
 * LAYER 2 OF THE CONTENT LOCK — presentation only.
 *
 *  (a) Puts a 🔒 badge on every locked entry in the sidebar. The title stays
 *      visible and clickable, exactly as specified; clicking lands on the
 *      Locked screen rendered by src/overrides/MarkdownContent.astro.
 *  (b) On a locked page, strips every affordance that would otherwise leak
 *      structure: table of contents, prev/next, edit link, last-updated.
 *
 * The real hiding happens in src/plugins/remark-lock-content.mjs.
 */

const LOCKED_DESCRIPTION =
	'This lecture unlocks after the in-class session at Kathmandu Bernhardt College.';

/** Leading slash, no trailing slash, no doubled slashes. */
function norm(path: string): string {
	const p = `/${path}`.replace(/\/{2,}/g, '/').replace(/\/+$/, '');
	return p === '' ? '/' : p;
}

/** The URL Starlight will serve a given docs entry at. */
function toHref(idOrSlug: string, base: string): string {
	const slug = idOrSlug
		.replace(/\.mdx?$/, '')
		.replace(/(^|\/)index$/, '$1'); // index.mdx → its directory root
	return norm(`${base}/${slug}`);
}

/** Built once per build, then reused for every page. */
let lockedHrefs: Set<string> | null = null;

async function getLockedHrefs(): Promise<Set<string>> {
	if (lockedHrefs) return lockedHrefs;

	const base = import.meta.env.BASE_URL || '/';
	const docs = await getCollection('docs');
	const set = new Set<string>();

	for (const doc of docs) {
		if (!isLocked(doc.data)) continue;
		// An explicit `slug:` in frontmatter overrides the file path.
		const override = (doc.data as { slug?: string }).slug;
		set.add(toHref(override ?? doc.id, base));
	}

	lockedHrefs = set;
	return set;
}

type SidebarEntry = {
	type: 'link' | 'group';
	label: string;
	href?: string;
	entries?: SidebarEntry[];
	badge?: { text: string; variant?: string; class?: string };
	attrs?: Record<string, unknown>;
};

export const onRequest = defineRouteMiddleware(async (context) => {
	const route = context.locals.starlightRoute;
	const locked = await getLockedHrefs();

	// (a) Badge locked entries wherever they appear in the sidebar tree.
	const walk = (entries: SidebarEntry[]): void => {
		for (const entry of entries) {
			if (entry.type === 'group') {
				walk(entry.entries ?? []);
				continue;
			}
			if (!entry.href || !locked.has(norm(entry.href))) continue;

			entry.badge = { text: '🔒', variant: 'default', class: 'kbc-lock-badge' };
			if (entry.attrs) {
				entry.attrs['data-locked'] = 'true';
				entry.attrs['aria-label'] = `${entry.label} (locked until the lecture)`;
			}
		}
	};
	walk(route.sidebar as unknown as SidebarEntry[]);

	// (b) Strip structure-revealing chrome from the locked page itself.
	if (isLocked(route.entry.data)) {
		route.toc = undefined;
		route.headings = [];
		route.pagination = { prev: undefined, next: undefined };
		route.editUrl = undefined;
		route.lastUpdated = undefined;

		// The body is already gone, but `description` still reaches <meta
		// name="description">, og:description and twitter:description — which
		// would spell out the lecture's specifics on a page meant to reveal
		// nothing. The title stays (it is visible in the sidebar by design).
		//
		// Setting `entry.data.description` alone is NOT enough: Starlight has
		// already built `route.head` from it by the time middleware runs, so the
		// baked tags must be rewritten too.
		route.entry.data.description = LOCKED_DESCRIPTION;

		for (const item of route.head) {
			const attrs = item.attrs as Record<string, unknown> | undefined;
			if (!attrs) continue;
			if (
				attrs.name === 'description' ||
				attrs.name === 'twitter:description' ||
				attrs.property === 'og:description'
			) {
				attrs.content = LOCKED_DESCRIPTION;
			}
		}
	}
});
