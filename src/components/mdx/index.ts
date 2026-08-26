/**
 * Barrel for the lecture-note widgets.
 *
 * In any .mdx file, one line brings in everything you need:
 *
 *   import { Quiz, CompareSlider, Shortcut, ShortcutTable, Checklist, Mnemonic, Figure } from '~/components/mdx';
 *
 * (An earlier version used astro-auto-import to skip this line entirely, but it
 * does not inject correctly under Astro 7's rebuilt MDX pipeline. Explicit
 * imports are one line and cannot silently break.)
 */
export { default as Figure } from '../Figure.astro';
export { default as Quiz } from './Quiz.astro';
export { default as CompareSlider } from './CompareSlider.astro';
export { default as Shortcut } from './Shortcut.astro';
export { default as ShortcutTable } from './ShortcutTable.astro';
export { default as Checklist } from './Checklist.astro';
export { default as Mnemonic } from './Mnemonic.astro';
