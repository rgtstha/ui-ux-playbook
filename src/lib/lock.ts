/**
 * Single source of truth for "is this page locked right now?".
 *
 * The lock has three layers (remark plugin, route middleware, MarkdownContent
 * override) and they must agree. They previously each decided independently,
 * which meant `PREVIEW_LOCKED=1` un-stripped the content but the override still
 * painted the Locked screen over it — so preview mode showed nothing, and the
 * leak audit had no way to produce a real failure to test itself against.
 */

/** Instructor escape hatch: `PREVIEW_LOCKED=1 npm run dev`. Never set in CI. */
export const PREVIEW_LOCKED = process.env.PREVIEW_LOCKED === '1';

/** True when the page should be hidden from students in this build. */
export function isLocked(data: { isLocked?: boolean } | undefined): boolean {
	return data?.isLocked === true && !PREVIEW_LOCKED;
}
