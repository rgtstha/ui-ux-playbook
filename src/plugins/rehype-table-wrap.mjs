/**
 * Wraps every Markdown <table> in <div class="kbc-table">.
 *
 * Why: Starlight styles <table> itself as `display: block; overflow: auto` so
 * wide tables can scroll sideways on phones. But a block-level table's cells
 * only take up as much width as their content — so the border stretched the
 * full column width while the cells stopped two-thirds of the way across.
 *
 * With a real block wrapper the table goes back to `display: table; width: 100%`
 * and the wrapper owns the frame, the rounded corners and the horizontal scroll.
 * Styles live in src/styles/components.css under "Tables".
 *
 * Dependency-free on purpose (no unist-util-visit): it is loaded by the Astro
 * config, like remark-lock-content.mjs, and a plain walk is all it needs.
 */
export function rehypeTableWrap() {
	return (tree) => wrapTables(tree);
}

const WRAPPER_CLASS = 'kbc-table';

function isWrapper(node) {
	if (node?.type !== 'element' || node.tagName !== 'div') return false;
	const className = node.properties?.className;
	return Array.isArray(className) ? className.includes(WRAPPER_CLASS) : className === WRAPPER_CLASS;
}

function wrapTables(node) {
	if (!Array.isArray(node?.children)) return;

	node.children = node.children.map((child) => {
		if (child.type === 'element' && child.tagName === 'table' && !isWrapper(node)) {
			return {
				type: 'element',
				tagName: 'div',
				properties: { className: [WRAPPER_CLASS] },
				children: [child],
			};
		}
		wrapTables(child);
		return child;
	});
}
