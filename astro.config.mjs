// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightImageZoom from 'starlight-image-zoom';
import { remarkLockContent } from './src/plugins/remark-lock-content.mjs';

/**
 * Custom domain, no trailing slash. Must match `public/CNAME` exactly and the
 * `pattern` in worker/wrangler.jsonc.
 * Override at build time with:  SITE_URL=https://example.com npm run build
 */
const SITE = process.env.SITE_URL ?? 'https://uiuxplaybook.shrestharanjit.com.np';

export default defineConfig({
	site: SITE,
	// Custom domain serves from the root, so no `base` is needed.
	integrations: [
		starlight({
			title: 'UI/UX Design',
			description:
				'Lecture notes, slides and step-by-step Figma tutorials for BCA 2nd Semester at Kathmandu Bernhardt College.',
			favicon: '/favicon.svg',
			lastUpdated: true,
			plugins: [starlightImageZoom()],
			routeMiddleware: './src/routeData.ts',
			components: {
				// The lock system + the no-flash OS script for <Shortcut>.
				Head: './src/overrides/Head.astro',
				PageTitle: './src/overrides/PageTitle.astro',
				MarkdownContent: './src/overrides/MarkdownContent.astro',
			},
			customCss: [
				'@fontsource-variable/inter/index.css',
				'@fontsource-variable/inter/wght-italic.css',
				'./src/styles/theme.css',
				'./src/styles/components.css',
			],
			sidebar: [
				{
					label: 'Start here',
					items: [
						{ label: 'Course overview', slug: 'start/overview' },
						{ label: 'Syllabus & assessment', slug: 'start/syllabus' },
						{ label: 'Software setup', slug: 'start/setup' },
					],
				},
				// Starlight 0.39+ requires autogenerate to sit inside `items`.
				{
					label: 'Theory & Concepts',
					collapsed: false,
					items: [{ autogenerate: { directory: 'theory' } }],
				},
				{
					label: 'Figma Tutorials',
					collapsed: false,
					items: [{ autogenerate: { directory: 'figma' } }],
				},
				{
					label: 'Assignments',
					collapsed: true,
					items: [{ autogenerate: { directory: 'assignments' } }],
				},
			],
		}),
	],
	markdown: {
		// Layer 1 of the lock: strips locked page bodies before anything renders.
		// @astrojs/mdx inherits this config, so it covers .md and .mdx alike.
		remarkPlugins: [remarkLockContent],
	},
});
