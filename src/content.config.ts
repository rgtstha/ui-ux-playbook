import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

export const collections = {
	docs: defineCollection({
		loader: docsLoader(),
		schema: docsSchema({
			extend: z.object({
				/**
				 * The progressive lock. Ships `true`; flip to `false` after the
				 * lecture is delivered in class, then commit and push.
				 * See `npm run unlock <path>`.
				 */
				isLocked: z.boolean().default(false),
				/** Shown on the locked screen, e.g. "Week 6 · Lecture 9". */
				unlocksOn: z.string().optional(),
				/** Ordering aid + displayed on cards. */
				lectureNo: z.number().int().positive().optional(),
				/** Rough reading/working time, in minutes. */
				estMinutes: z.number().int().positive().optional(),
				/** Link to the companion Figma file, if any. */
				figmaFile: z.url().optional(),
				/** Link to the slide deck for this lecture (path under /downloads/). */
				slides: z.string().optional(),
			}),
		}),
	}),
};
