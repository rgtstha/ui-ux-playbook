# UI/UX Design — BCA 2nd Semester, Kathmandu Bernhardt College
## Starlight Course Site — Implementation Plan

> ## ✅ BUILT — `README.md` is the accurate document
>
> This plan has been implemented. Keep it for the *reasoning* behind each
> decision, but trust `README.md` for how the code actually works. Five things
> changed once the code met reality:
>
> | Plan said | Reality | Why |
> |---|---|---|
> | Split repos (Option A) | **Option C — one private repo**, Pages via Actions | Student Pack includes Pro, so private-repo Pages is free. Note the *site* is still public — private Pages is Enterprise Cloud only, so the Worker gate still matters. |
> | `astro-auto-import` for widgets | **Removed**; one barrel import per file | It does not inject under Astro 7's rebuilt MDX pipeline — `Checklist` came through undefined. Explicit imports cannot silently break. |
> | `sidebar: [{ label, autogenerate }]` | `items: [{ autogenerate }]` | Starlight 0.39+ changed the shape; the old form is a hard config error. |
> | `starlightImageZoom()` covers all images | Also wrap `<Figure>` in the plugin's `<Zoom>`, and wrap **its** `MarkdownContent` override | Its rehype pass only matches `img`/`picture`/`Image`. And a user-config override silently displaces a plugin's — which would have killed zoom site-wide. |
> | Clear the meta description via `entry.data` | Rewrite `route.head` as well | Starlight bakes the description into `route.head` *before* middleware runs, so `entry.data` alone left the real lecture summary sitting in `<meta name="description">`. |
>
> Also worth knowing: `markdown.remarkPlugins` is deprecated in Astro 7 (Satteri
> is the new default processor) but **still runs** — verified with a probe, since
> the entire lock depends on it.

**Target:** a dark, Figma-flavoured Starlight site hosting lecture theory, slides and step-by-step Figma tutorials, deployed to GitHub Pages on a custom domain, gated behind a Cloudflare Worker Basic Auth prompt, with per-page progressive content locking.

---

## 0. Prerequisites

### 0.1 Node — ✅ done, and the stack is verified on it

Astro 7 requires Node **≥ 22.12.0**; the machine was on **v20.20.0**, which would have silently installed a downgraded tree. Now on **v24.19.0 "Krypton"** (Latest LTS), npm 11.17.0.

> ⚠️ **Laravel Herd owns your nvm.** `~/.zshrc` line 11 sets
> `NVM_DIR="$HOME/Library/Application Support/Herd/config/nvm"`, and Herd hardcodes that
> root's node bin directory into `PATH`. There is **no `~/.nvm/nvm.sh`** — installing into
> the default nvm root does nothing, because your shell never reads it. Anything Node-related
> must target Herd's root:
>
> ```bash
> export NVM_DIR="$HOME/Library/Application Support/Herd/config/nvm"
> . "$NVM_DIR/nvm.sh"
> nvm install --lts && nvm alias default 'lts/*'
> ```
>
> Done already — a fresh login shell now reports `v24.19.0`. Herd's root also holds
> 16 / 18 / 20.19 / 20.20 / 22.20 / 25.6, so `nvm use <v>` still works if Herd's PHP tooling
> ever needs an older one.

`.nvmrc` is pinned to `24` in the repo. Your `.zshrc` already defines a `load-nvmrc` hook (line ~43), so **`cd`-ing into this project auto-switches to Node 24** — verified. CI reads the same file via `node-version-file: '.nvmrc'` (§9.2), so local and GitHub Actions cannot drift.

**Verified end-to-end on v24.19.0** — a scaffold of `npm create astro@latest -- --template starlight` plus every package below installed clean and `npm run build` completed: 4 pages rendered, `sharp` produced an optimised WebP, Pagefind built its index. Exact resolved versions:

```
astro@7.2.0                      starlight-image-zoom@0.15.0
@astrojs/starlight@0.41.7        astro-auto-import@0.5.2
sharp@0.35.3                     @fontsource-variable/inter@5.3.0
```

> **npm 11 note:** npm now gates package install scripts and prints `npm warn allow-scripts … esbuild@0.28.2`. The build succeeds anyway (esbuild ships prebuilt binaries as optional deps), so no action is needed — but don't be alarmed by the warning, and don't "fix" it by blanket-approving scripts in CI.

Because Node is sorted, the Astro 6 fallback that would otherwise be needed on Node 20 is dropped from this plan entirely.

### 0.2 GitHub Pages on the free plan requires a **public** repo — which leaks your locked lectures

GitHub Pages is available in public repos on GitHub Free; private-repo Pages needs GitHub Pro / Team. So if you push the course to one public repo, **anyone can read the Markdown source of every locked lecture on github.com**, no matter how good the in-app lock is.

Three ways out — pick one now, because it decides §8:

| | Setup | Source privacy | Cost |
|---|---|---|---|
| **A — Split repos (recommended)** | Private `kbc-uiux-course` (source) → Action builds → force-pushes `dist/` to public `kbc-uiux-site` (Pages on). Private repos are free; only *Pages from private* costs money. | ✅ Locked `.mdx` never published | Free |
| **B — Single public repo** | One repo, source + Pages. | ❌ Locked notes readable on GitHub | Free |
| **C — GitHub Pro** | One private repo with Pages enabled directly. | ✅ | ~$4/mo |

**This plan assumes A.** Option B is a one-line simplification, noted inline in §8. Option A costs you one extra workflow file and nothing else.

---

## 1. Stack (pinned)

```jsonc
{
  "astro": "^7.2.0",
  "@astrojs/starlight": "^0.41.7",
  "starlight-image-zoom": "^0.15.0",   // click-to-enlarge, wraps medium-zoom
  "astro-auto-import": "^0.5.2",       // use widgets in MDX with no import lines
  "@fontsource-variable/inter": "^5.3.0",
  "sharp": "^0.35.3"                   // static screenshot optimisation
}
```

All six resolve and build together on Node v24.19.0 — verified, see §0.1.

Dev only: `@astrojs/check`, `typescript`, `prettier`, `prettier-plugin-astro`.

No UI framework (React/Vue/Svelte). All four widgets ship as `.astro` files using **native custom elements** — zero hydration cost, no framework in the bundle, and they work identically inside `.md` and `.mdx`.

---

## 2. Repository layout

```
kbc-uiux-course/
├─ .nvmrc                              # 22
├─ astro.config.mjs
├─ tsconfig.json
├─ package.json
├─ .github/workflows/deploy.yml
├─ public/
│  ├─ CNAME                            # uiux.kbc.edu.np   (see §8.3)
│  ├─ favicon.svg
│  ├─ media/                           # ⚠️ animations live HERE, not src/assets
│  │  └─ figma/03-autolayout/step-04.webp
│  └─ downloads/
│     └─ kbc-bca-uiux-syllabus.pdf
├─ src/
│  ├─ content.config.ts                # docs collection + isLocked schema
│  ├─ routeData.ts                     # sidebar 🔒 badges, TOC suppression
│  ├─ plugins/
│  │  └─ remark-lock-content.mjs       # ← the real lock: strips the AST
│  ├─ overrides/
│  │  ├─ MarkdownContent.astro         # swaps body for the Locked screen
│  │  ├─ PageTitle.astro               # 🔒 beside the <h1>
│  │  └─ Head.astro                    # no-flash OS detection for shortcuts
│  ├─ components/
│  │  ├─ LockedNotice.astro
│  │  ├─ Figure.astro                  # screenshot/GIF + caption + zoom
│  │  └─ mdx/                          # the 4 auto-imported widgets
│  │     ├─ Quiz.astro
│  │     ├─ CompareSlider.astro
│  │     ├─ Shortcut.astro
│  │     └─ Checklist.astro
│  ├─ styles/
│  │  ├─ theme.css                     # ⭐ every colour token, one file
│  │  └─ components.css
│  ├─ assets/                          # static PNG/JPG only (astro:assets)
│  └─ content/docs/
│     ├─ index.mdx                     # splash landing page
│     ├─ theory/
│     └─ figma/
└─ worker/                             # Cloudflare Basic Auth gate
   ├─ wrangler.jsonc
   └─ src/worker.js
```

---

## 3. Phase 0 — Bootstrap

```bash
cd ~/KBC/ui-ux-playbook
node -v                                   # v24.19.0 — the .nvmrc hook switches you automatically

npm create astro@latest -- --template starlight --typescript strict --no-git .
npm i starlight-image-zoom astro-auto-import @fontsource-variable/inter sharp
git init && git branch -M main
```

The scaffolder writes into the current directory, so `IMPLEMENTATION_PLAN.md` sitting there already is fine — it leaves unknown files alone.

Sanity gate before moving on: `npm run dev` serves the stock Starlight site at `localhost:4321`.

---

## 4. Phase 1 — Theme & branding (single-file colour control)

### 4.1 `src/styles/theme.css`

Every colour in the site resolves from the `--kbc-*` block at the top. Starlight's own `--sl-*` tokens are then *derived* from it, so recolouring the whole site later is a 6-line edit.

```css
/* ============================================================
   KBC UI/UX — MASTER PALETTE.  Change these 20 lines only.
   ============================================================ */
:root {
  /* Figma brand accents */
  --kbc-purple:   #a259ff;
  --kbc-blue:     #1abcfe;
  --kbc-green:    #0acf83;
  --kbc-red:      #f24e1e;
  --kbc-orange:   #ff7262;

  /* Figma-desktop dark canvas ramp */
  --kbc-bg-0:     #141414;   /* page canvas   */
  --kbc-bg-1:     #1e1e1e;   /* panels        */
  --kbc-bg-2:     #2c2c2c;   /* raised cards  */
  --kbc-bg-3:     #383838;   /* hover         */
  --kbc-line:     #444444;
  --kbc-text:     #e6e6e6;
  --kbc-text-dim: #9b9b9b;

  --kbc-accent:   var(--kbc-purple);
  --kbc-ok:       var(--kbc-green);
  --kbc-warn:     var(--kbc-orange);
  --kbc-err:      var(--kbc-red);

  --kbc-radius:   10px;
  --kbc-font:     'Inter Variable', 'Inter', system-ui, sans-serif;
}

/* ---- Typography: Inter everywhere, per spec ---- */
:root {
  --sl-font: var(--kbc-font);
  /* NOTE: Inter is proportional. Code blocks will not column-align.
     If that bothers you later, this is the only line to change:
     --sl-font-mono: 'JetBrains Mono', ui-monospace, monospace;        */
  --sl-font-mono: var(--kbc-font);
}
code, pre, kbd { font-variant-numeric: tabular-nums; font-feature-settings: 'tnum' 1, 'cv08' 1; }

/* ---- DARK (default) : map palette onto Starlight tokens ---- */
:root {
  --sl-color-accent-low:  color-mix(in oklab, var(--kbc-accent) 22%, black);
  --sl-color-accent:      var(--kbc-accent);
  --sl-color-accent-high: color-mix(in oklab, var(--kbc-accent) 55%, white);
  --sl-color-white:       #ffffff;
  --sl-color-gray-1:      var(--kbc-text);
  --sl-color-gray-2:      #c9c9c9;
  --sl-color-gray-3:      var(--kbc-text-dim);
  --sl-color-gray-4:      #6b6b6b;
  --sl-color-gray-5:      var(--kbc-bg-3);
  --sl-color-gray-6:      var(--kbc-bg-2);
  --sl-color-black:       var(--kbc-bg-0);

  --sl-color-bg:          var(--kbc-bg-0);
  --sl-color-bg-nav:      var(--kbc-bg-1);
  --sl-color-bg-sidebar:  var(--kbc-bg-1);
  --sl-color-bg-inline-code: var(--kbc-bg-2);
  --sl-color-hairline:        var(--kbc-line);
  --sl-color-hairline-light:  var(--kbc-line);
  --sl-color-hairline-shade:  var(--kbc-bg-2);
  --sl-color-text-accent: var(--kbc-accent);

  --sl-color-green:  var(--kbc-green);
  --sl-color-orange: var(--kbc-orange);
  --sl-color-red:    var(--kbc-red);
  --sl-color-blue:   var(--kbc-blue);
  --sl-color-purple: var(--kbc-purple);
}

/* ---- LIGHT (secondary; Starlight sets data-theme="light") ---- */
:root[data-theme='light'] {
  --kbc-bg-0: #ffffff; --kbc-bg-1: #f7f7f8; --kbc-bg-2: #eeeef0;
  --kbc-bg-3: #e2e2e6; --kbc-line: #d8d8dd;
  --kbc-text: #1a1a1a;  --kbc-text-dim: #5a5a63;
  --kbc-accent: #7b2ff7;

  --sl-color-white: #1a1a1a;
  --sl-color-gray-1: #2a2a2a;  --sl-color-gray-2: #3d3d3d;
  --sl-color-gray-3: var(--kbc-text-dim);  --sl-color-gray-4: #8b8b93;
  --sl-color-gray-5: var(--kbc-bg-3);      --sl-color-gray-6: var(--kbc-bg-2);
  --sl-color-gray-7: #fafafa;              --sl-color-black: #ffffff;
  --sl-color-bg: var(--kbc-bg-0);
  --sl-color-bg-nav: var(--kbc-bg-1);
  --sl-color-bg-sidebar: var(--kbc-bg-1);
}
```

> **Dark-mode-first**: Starlight defaults to the visitor's OS preference. To force dark and drop the toggle entirely, override `ThemeSelect` with an empty `.astro` file (§5.3 pattern) and set `<html data-theme="dark">` via the `Head` override.

### 4.2 Wire fonts + CSS in `astro.config.mjs`

```js
customCss: [
  '@fontsource-variable/inter/index.css',
  '@fontsource-variable/inter/wght-italic.css',
  './src/styles/theme.css',
  './src/styles/components.css',
],
```

Both filenames are confirmed present in `@fontsource-variable/inter@5.3.0` (it ships `index.css`, `wght.css`, `wght-italic.css`, `opsz.css`, `opsz-italic.css`, `standard.css`, `standard-italic.css`). `index.css` pulls the full variable family; if you want a smaller payload later, swap it for `wght.css`.

---

## 5. Phase 2 — The progressive locking system

This is the heart of the site, so it uses **three cooperating layers**. Layer 1 is the actual security boundary; layers 2 and 3 are presentation.

```
┌ Layer 1 · remark plugin ─── deletes the content from the AST at build time
│                             → nothing in the HTML, nothing in Pagefind, nothing in the JS
├ Layer 2 · route middleware ─ 🔒 badge in sidebar, kills TOC/pagination/edit-link
└ Layer 3 · MarkdownContent ── renders the dark "Locked" screen in place of the body
```

Layer 1 matters: a CSS/JS-only lock is trivially bypassed with *View Source*, and Pagefind would happily index and surface the locked text in search results. Deleting the AST closes both holes.

### 5.1 Frontmatter schema — `src/content.config.ts`

```ts
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

export const collections = {
  docs: defineCollection({
    loader: docsLoader(),
    schema: docsSchema({
      extend: z.object({
        /** Flip to false after the lecture is delivered. */
        isLocked: z.boolean().default(false),
        /** Shown on the locked screen, e.g. "Week 6 · Lecture 11". */
        unlocksOn: z.string().optional(),
        lectureNo: z.number().int().optional(),
        estMinutes: z.number().int().optional(),
        figmaFile: z.string().url().optional(),
      }),
    }),
  }),
};
```

Authoring then looks like:

```yaml
---
title: Colour Theory & WCAG Contrast
description: Hue, value, saturation and accessible contrast ratios.
lectureNo: 9
unlocksOn: Week 6 · Lecture 9
isLocked: true
pagefind: false        # keep even the title out of search while locked
---
```

### 5.2 Layer 1 — `src/plugins/remark-lock-content.mjs`

```js
/**
 * Strips the body of any page with `isLocked: true` before it is rendered.
 * Run `PREVIEW_LOCKED=1 npm run dev` to author locked pages locally.
 */
export function remarkLockContent() {
  return (tree, file) => {
    const fm = file.data?.astro?.frontmatter;
    if (!fm?.isLocked) return;
    if (process.env.PREVIEW_LOCKED === '1') return;
    tree.children = [];          // body, headings, imports — all gone
  };
}
```

Registered under `markdown.remarkPlugins`. `@astrojs/mdx` inherits the Markdown config by default, so this covers `.md` **and** `.mdx` — confirm during QA (§10) rather than trusting it.

Add the preview script to `package.json`:

```json
"scripts": {
  "dev": "astro dev",
  "dev:unlocked": "PREVIEW_LOCKED=1 astro dev",
  "build": "astro check && astro build",
  "preview": "astro preview"
}
```

### 5.3 Layer 2 — `src/routeData.ts`

```ts
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { getCollection } from 'astro:content';

const strip = (s: string) => s.replace(/\/+$/, '') || '/';
let lockedHrefs: Set<string> | null = null;

async function getLockedHrefs() {
  if (lockedHrefs) return lockedHrefs;                 // built once per build
  const base = strip(import.meta.env.BASE_URL || '/');
  const docs = await getCollection('docs');
  lockedHrefs = new Set(
    docs.filter((d) => d.data.isLocked)
        .map((d) => strip(`${base === '/' ? '' : base}/${d.id}`))
  );
  return lockedHrefs;
}

export const onRequest = defineRouteMiddleware(async (context) => {
  const route = context.locals.starlightRoute;
  const locked = await getLockedHrefs();

  // (a) 🔒 badge on every locked sidebar entry — title stays visible & clickable
  const walk = (entries: typeof route.sidebar) => {
    for (const e of entries) {
      if (e.type === 'group') { walk(e.entries); continue; }
      if (!locked.has(strip(e.href))) continue;
      e.badge = { text: '🔒', variant: 'default', class: 'kbc-lock-badge' };
      e.attrs['data-locked'] = 'true';
    }
  };
  walk(route.sidebar);

  // (b) On a locked page, remove every affordance that would leak structure
  if (route.entry.data.isLocked) {
    route.toc = undefined;
    route.headings = [];
    route.pagination = {};
    route.editUrl = undefined;
    route.lastUpdated = undefined;
  }
});
```

`StarlightRouteData.toc` is typed `… | undefined` and `SidebarLink` carries `badge` + `attrs`, so both mutations are supported API, not internals.

### 5.4 Layer 3 — the Locked screen

`src/overrides/MarkdownContent.astro`:

```astro
---
import Default from '@astrojs/starlight/components/MarkdownContent.astro';
import LockedNotice from '../components/LockedNotice.astro';
const { entry } = Astro.locals.starlightRoute;
---
{entry.data.isLocked ? (
  <LockedNotice title={entry.data.title} unlocksOn={entry.data.unlocksOn} />
) : (
  <Default><slot /></Default>
)}
```

`src/components/LockedNotice.astro` — dark, centred, no chrome:

```astro
---
interface Props { title: string; unlocksOn?: string }
const { title, unlocksOn } = Astro.props;
---
<div class="kbc-locked">
  <div class="kbc-locked__glyph" aria-hidden="true">🔒</div>
  <h2>This lecture is not unlocked yet</h2>
  <p class="kbc-locked__topic">{title}</p>
  <p class="kbc-locked__body">
    These notes unlock automatically right after the in-class lecture at
    <strong>Kathmandu Bernhardt College</strong>. Nothing to request — just check
    back after the session.
  </p>
  {unlocksOn && <p class="kbc-locked__when">Scheduled for <strong>{unlocksOn}</strong></p>}
  <a class="kbc-locked__cta" href="/">← Back to unlocked material</a>
</div>

<style>
  .kbc-locked {
    display: grid; place-items: center; gap: .85rem; text-align: center;
    min-height: 58vh; padding: 3rem 1.5rem; margin-block: 1rem;
    background:
      radial-gradient(120% 80% at 50% 0%, color-mix(in oklab, var(--kbc-accent) 12%, transparent), transparent 70%),
      var(--kbc-bg-1);
    border: 1px solid var(--kbc-line);
    border-radius: calc(var(--kbc-radius) * 1.6);
  }
  .kbc-locked__glyph { font-size: 3rem; line-height: 1; filter: grayscale(.25); }
  .kbc-locked h2 { margin: 0; font-size: 1.4rem; color: var(--sl-color-white); }
  .kbc-locked__topic {
    margin: 0; font-weight: 600; color: var(--kbc-accent);
    padding: .3rem .8rem; border-radius: 999px;
    background: color-mix(in oklab, var(--kbc-accent) 14%, transparent);
  }
  .kbc-locked__body { max-width: 44ch; margin: 0; color: var(--kbc-text-dim); line-height: 1.65; }
  .kbc-locked__when { margin: 0; font-size: .9rem; color: var(--kbc-text-dim); }
  .kbc-locked__cta {
    margin-top: .6rem; padding: .55rem 1.1rem; border-radius: var(--kbc-radius);
    border: 1px solid var(--kbc-line); color: var(--kbc-text);
    text-decoration: none; transition: background .15s ease;
  }
  .kbc-locked__cta:hover { background: var(--kbc-bg-3); }
</style>
```

Plus `src/overrides/PageTitle.astro` to prefix the `<h1>` with 🔒 when locked (same `Astro.locals.starlightRoute` read, wrapping `@astrojs/starlight/components/PageTitle.astro`).

### 5.5 Your weekly routine

```bash
# after delivering Lecture 9:
sed -i '' 's/^isLocked: true/isLocked: false/' src/content/docs/theory/09-colour-theory.mdx
git commit -am "unlock: L09 colour theory" && git push
```

GitHub Actions redeploys in ~2 minutes. Worth adding `scripts/unlock.mjs` so it becomes `npm run unlock theory/09-colour-theory` and flips `pagefind` back at the same time.

---

## 6. Phase 3 — Figma tutorials: assets & zoom

### 6.1 Image zoom

`starlight-image-zoom` (medium-zoom under the hood) is registered as a Starlight plugin and auto-wraps images in Markdown content:

```js
plugins: [starlightImageZoom()],
```

Images rendered from inside your **own** `.astro` components may fall outside its rehype pass. Give `Figure.astro` a `data-zoomable` attribute and, during QA, click one screenshot from a component and one from plain Markdown. If the component one doesn't zoom, initialise `medium-zoom('[data-zoomable]')` in a small script in `Figure.astro`.

### 6.2 Animation pipeline — the important constraint

**Animated GIF/WebP must live in `public/media/`, referenced as plain `<img src="/media/…">`.** Do *not* route them through `astro:assets` — Sharp will flatten an animated WebP to a single frame or bail on the GIF. Static PNG/JPG screenshots go in `src/assets/` and use `<Image>` for optimisation and correct `width`/`height`.

Recording → WebP, targeting ≤ 1.5 MB and ≤ 10 s per clip:

```bash
# macOS: ⌘⇧5 to record the Figma region, then:
ffmpeg -i step-04.mov -vf "fps=15,scale=1200:-1:flags=lanczos" \
       -c:v libwebp -q:v 55 -loop 0 -an -vsync 0 step-04.webp
```

Naming: `public/media/figma/<tutorial-slug>/step-NN.webp` keeps assets greppable next to the lesson.

### 6.3 Tutorial page shape

```mdx
---
title: Auto Layout from Scratch
lectureNo: 6
isLocked: false
figmaFile: https://www.figma.com/file/…
---
import { Steps, Aside } from '@astrojs/starlight/components';

<Steps>
1. **Select both frames.** Click the first, `⇧`-click the second.

   <Figure src="/media/figma/03-autolayout/step-01.webp"
           alt="Two frames being multi-selected on the Figma canvas"
           caption="Multi-select before applying Auto Layout." />

2. **Apply Auto Layout** with <Shortcut action="Auto Layout" mac="⇧ A" win="Shift A" />.

   <Figure src="/media/figma/03-autolayout/step-02.webp" alt="…" caption="…" />
</Steps>

<Aside type="tip">If the spacing collapses, check the parent frame's padding.</Aside>

<Quiz questions={[…]} />
```

`Figure`, `Shortcut`, `Quiz` need no import lines — see §7.1.

---

## 7. Phase 4 — The four MDX widgets

### 7.1 Auto-import so lecture files stay clean

In `astro.config.mjs`, **before** the `starlight()` entry (astro-auto-import must precede the MDX integration Starlight brings in):

```js
AutoImport({
  imports: [
    './src/components/mdx/Quiz.astro',
    './src/components/mdx/CompareSlider.astro',
    './src/components/mdx/Shortcut.astro',
    './src/components/mdx/Checklist.astro',
    './src/components/Figure.astro',
  ],
}),
```

All four follow one pattern: server-render the markup in `.astro`, then a `<script>` defining a custom element that upgrades it. Astro bundles and de-duplicates those scripts across the site automatically.

### 7.2 `Quiz.astro` — self-assessment

**API**

```mdx
<Quiz questions={[
  {
    q: 'Which Figma feature keeps spacing consistent when text length changes?',
    options: ['Constraints', 'Auto Layout', 'Boolean groups', 'Masks'],
    answer: 1,
    explain: 'Auto Layout re-flows children and maintains padding/gap as content resizes.'
  }
]} />
```

**Behaviour** — one click per question; the chosen option turns `--kbc-green` if `index === answer`, `--kbc-red` otherwise; the correct option is simultaneously outlined green; the explanation panel expands; further clicks are ignored (`aria-disabled`), and a running score renders at the end.

**Implementation notes**
- Markup: `<kbc-quiz data-answers="[1,0,3]">` wrapping `<button role="radio">` per option, `<div class="explain" hidden>` per question.
- Script: single delegated `click` listener on the host; toggles `.is-correct` / `.is-wrong` classes only — all colour comes from `theme.css`.
- Keyboard: buttons are natively focusable; add `aria-live="polite"` on the explanation box so screen readers announce it.
- ⚠️ Answers sit in the DOM. That's the right trade-off for *self*-assessment — say so in the page copy. Don't reuse this component for graded work.

### 7.3 `CompareSlider.astro` — before/after

**API**

```mdx
<CompareSlider
  before="/media/figma/compare/manual-align.png"  beforeLabel="Manual alignment"
  after="/media/figma/compare/auto-layout.png"    afterLabel="Auto Layout"
  alt="Same card laid out manually versus with Auto Layout" />
```

**Implementation**
- Both images absolutely stacked in an `aspect-ratio` box; the *after* layer gets `clip-path: inset(0 0 0 var(--pos))`.
- The drag control is a real `<input type="range" min=0 max=100 value=50>`, visually hidden but overlaid full-width. This buys keyboard (←/→), touch, and screen-reader support for free — a `mousedown`/`mousemove` handler would not.
- `input` handler sets `--pos` on the host; a `::before` divider bar with a purple grab-handle is pure CSS.
- Set explicit `width`/`height` on both images to prevent layout shift.
- Second use case from the brief — low-contrast vs WCAG AA — works with the same component; just supply the two screenshots.

### 7.4 `Shortcut.astro` — macOS ⇄ Windows

**API**

```mdx
<Shortcut action="Create component" mac="⌘ ⌥ K" win="Ctrl Alt K" />
<ShortcutTable />   {/* optional: the global toggle + a full reference table */}
```

**Design decision — one global switch, CSS-driven.** Rather than each `<Shortcut>` owning state, the OS lives once on `<html data-os="mac|win">` and every instance renders **both** spans:

```css
:root[data-os='mac'] .kbc-sc__win,
:root[data-os='win'] .kbc-sc__mac { display: none; }
```

Flipping one attribute switches every shortcut on the page instantly, with no re-render and no per-instance JS.

- Default detection: `navigator.userAgentData?.platform ?? navigator.platform` → `/mac/i`.
- Persist the student's choice in `localStorage['kbc-os']`.
- **Run the read in `src/overrides/Head.astro` as a blocking inline script** so `data-os` is set before first paint — otherwise Windows users see a flash of `⌘`.

```astro
<script is:inline>
  (() => {
    const s = localStorage.getItem('kbc-os');
    const ua = navigator.userAgentData?.platform ?? navigator.platform ?? '';
    document.documentElement.dataset.os = s ?? (/mac|iphone|ipad/i.test(ua) ? 'mac' : 'win');
  })();
</script>
```

- Render each key in a `<kbd>` with the Figma-panel chip styling.

### 7.5 `Checklist.astro` — pre-flight submission

**API**

```mdx
<Checklist id="assignment-02" items={[
  'All frames renamed (no "Frame 27")',
  'Auto Layout applied to every card',
  'Colour styles published, no raw hex',
  'Text contrast passes WCAG AA (4.5:1)',
  'Prototype links connect every screen',
  'File shared as “Anyone with link → can view”',
]} />
```

**Implementation**
- `<kbc-checklist data-id="assignment-02">` with real `<input type="checkbox" id>` + `<label for>` pairs (native a11y, no ARIA needed).
- Progress bar: a `<div class="bar">` whose width is `--pct`; colour interpolates `--kbc-red` → `--kbc-orange` → `--kbc-green` via `color-mix`, so the bar visually rewards completion. Live `<output aria-live="polite">67% ready</output>`.
- Persist to `localStorage['kbc-check:' + id]` as a boolean array, restored on `connectedCallback`. Students keep their progress between visits — worth having, since they'll check items over several days.
- At 100%, add `.is-complete` for a green glow and a "Ready to submit ✓" state.

---

## 8. Phase 5 — Site structure & pages

### 8.1 Sidebar

```js
sidebar: [
  { label: 'Start here', items: [
      { label: 'Course overview', link: '/' },
      { label: 'Syllabus & assessment', link: '/start/syllabus/' },
      { label: 'Software setup', link: '/start/setup/' },
  ]},
  { label: 'Theory & Concepts', collapsed: false,
    autogenerate: { directory: 'theory' } },
  { label: 'Figma Tutorials', collapsed: false,
    autogenerate: { directory: 'figma' } },
  { label: 'Assignments', autogenerate: { directory: 'assignments' } },
],
```

Order inside each autogenerated group comes from `sidebar.order` in frontmatter — or just prefix filenames `01-`, `02-` and set a clean `sidebar.label`. Locked entries get their 🔒 automatically from §5.3; no per-file work.

### 8.2 Home page — `src/content/docs/index.mdx`

```mdx
---
title: UI/UX Design
description: BCA 2nd Semester · Kathmandu Bernhardt College
template: splash
hero:
  tagline: Design thinking, interface craft and hands-on Figma — BCA 2nd Semester, Kathmandu Bernhardt College.
  image: { file: ../../assets/hero-figma.webp, alt: Figma canvas with a KBC design system }
  actions:
    - { text: Go to current lecture, link: /theory/06-typography/, icon: right-arrow, variant: primary }
    - { text: Start Figma tutorials,  link: /figma/01-interface-tour/, icon: rocket, variant: secondary }
    - { text: Download syllabus (PDF), link: /downloads/kbc-bca-uiux-syllabus.pdf, icon: document, variant: minimal }
---
import { CardGrid, Card, LinkCard } from '@astrojs/starlight/components';

<CardGrid stagger>
  <Card title="Design Foundations" icon="pencil">Colour, type, grids, hierarchy, Gestalt.</Card>
  <Card title="Figma, Hands-On"     icon="puzzle">Frames, Auto Layout, components, variants.</Card>
  <Card title="UX Process"          icon="approve-check">Research, personas, wireframes, usability testing.</Card>
  <Card title="Prototyping"         icon="rocket">Interactions, smart animate, handoff.</Card>
</CardGrid>
```

The hero title comes from `title` — add `hero.title` to override it separately. Style the splash hero (gradient wash in Figma purple/green, KBC wordmark) in `components.css`; keep the "current lecture" action link as the one thing you edit weekly alongside the unlock.

### 8.3 Content map to author

| Section | Directory | Notes |
|---|---|---|
| Theory & Concepts | `src/content/docs/theory/` | one file per lecture, `lectureNo` set, `isLocked: true` until delivered |
| Figma Tutorials | `src/content/docs/figma/` | `<Steps>` + `<Figure>`, one folder of media per tutorial |
| Slides | `public/downloads/slides/` | link via `<LinkCard>` at the top of each theory page |
| Assignments | `src/content/docs/assignments/` | each ends with a `<Checklist>` |

---

## 9. Phase 6 — GitHub Pages + custom domain

### 9.1 Astro config

```js
site: 'https://uiux.kbc.edu.np',   // your real host
// no `base` needed — custom domain serves from the root
```

### 9.2 Workflow — `.github/workflows/deploy.yml` (Option A, split repos)

```yaml
name: Build & publish
on:
  push: { branches: [main] }
  workflow_dispatch:

jobs:
  build-and-publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version-file: '.nvmrc', cache: npm }
      - run: npm ci
      - run: npm run build

      # Fail the build rather than publish a locked lecture
      - name: Locked-content leak audit
        run: node scripts/audit-locked.mjs

      - name: Publish dist/ to the public Pages repo
        run: |
          cd dist
          git init -q && git checkout -qb main
          git config user.name  "kbc-bot"
          git config user.email "bot@users.noreply.github.com"
          git add -A && git commit -qm "deploy ${GITHUB_SHA::7}"
          git push -qf "https://x-access-token:${{ secrets.SITE_REPO_TOKEN }}@github.com/<you>/kbc-uiux-site.git" main
```

`SITE_REPO_TOKEN` = a fine-grained PAT with **Contents: write** on `kbc-uiux-site` only. In that public repo, Settings → Pages → Source: *Deploy from a branch* → `main` / `/ (root)`.

> **Option B (single public repo)** — drop the publish step and use the official pair instead: `actions/upload-pages-artifact@v5` with `path: ./dist`, then a second job running `actions/deploy-pages@v5`, with `permissions: { pages: write, id-token: write }` and `concurrency: { group: pages }`.

`scripts/audit-locked.mjs` should read every `isLocked: true` file, take a distinctive phrase from each body, and `grep` `dist/` (including `dist/pagefind/`) for it — exiting non-zero on any hit. That converts §10's manual check into a permanent guard rail.

### 9.3 Custom domain — and the certificate ordering trap

1. `public/CNAME` containing exactly `uiux.kbc.edu.np` (Astro copies `public/` verbatim, so it survives every build).
2. Repo → Settings → Pages → Custom domain → same value.
3. In Cloudflare DNS:
   - subdomain → `CNAME uiux → <you>.github.io`
   - apex instead → `A` to `185.199.108.153`, `.109.153`, `.110.153`, `.111.153`
4. **Set the record to DNS-only (grey cloud) first.** GitHub provisions the TLS certificate over an HTTP-01 challenge, and Cloudflare's proxy intercepts it — leave it orange and "Enforce HTTPS" stays greyed out forever.
5. Wait for GitHub to report the certificate as issued, then tick **Enforce HTTPS**.
6. *Now* switch the record to **Proxied (orange)** — the Worker route in §10 only fires on proxied hostnames.
7. Cloudflare SSL/TLS mode → **Full (strict)**. Never *Flexible*: combined with GitHub's Enforce HTTPS it produces an infinite redirect loop.

---

## 10. Phase 7 — Cloudflare Worker Basic Auth gate

### 10.1 Why `fetch(request)` is safe here

Cloudflare's routing docs state: *"Routes cannot be the target of a same-zone `fetch()` call."* A subrequest to a URL matching the Worker's own route goes to the **origin** (GitHub Pages) instead of re-invoking the Worker — so the straightforward proxy below cannot loop.

### 10.2 `worker/src/worker.js`

```js
const REALM = 'Kathmandu Bernhardt College — BCA UI/UX';

export default {
  async fetch(request, env) {
    const header = request.headers.get('Authorization') || '';
    if (!header.startsWith('Basic ')) return challenge();

    let decoded;
    try { decoded = atob(header.slice(6)); } catch { return challenge(); }

    const i = decoded.indexOf(':');
    if (i < 0) return challenge();
    const user = decoded.slice(0, i);
    const pass = decoded.slice(i + 1);

    const [okUser, okPass] = await Promise.all([
      safeEqual(user, env.KBC_USER),
      safeEqual(pass, env.KBC_PASS),
    ]);
    if (!okUser || !okPass) return challenge();

    // Same-zone route → this reaches GitHub Pages, not this Worker again.
    const upstream = await fetch(request);
    const res = new Response(upstream.body, upstream);
    res.headers.set('Cache-Control', 'private, no-store');
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    return res;
  },
};

function challenge() {
  return new Response('Kathmandu Bernhardt College — BCA UI/UX students only.', {
    status: 401,
    headers: {
      'WWW-Authenticate': `Basic realm="${REALM}", charset="UTF-8"`,
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

/** Constant-time compare via equal-length SHA-256 digests. */
async function safeEqual(a, b) {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a ?? '')),
    crypto.subtle.digest('SHA-256', enc.encode(b ?? '')),
  ]);
  return crypto.subtle.timingSafeEqual(new Uint8Array(ha), new Uint8Array(hb));
}
```

Hashing before comparing keeps the inputs the same length, so `timingSafeEqual` never throws and the password length doesn't leak.

### 10.3 `worker/wrangler.jsonc`

```jsonc
{
  "name": "kbc-uiux-gate",
  "main": "src/worker.js",
  "compatibility_date": "2026-08-01",
  "routes": [
    { "pattern": "uiux.kbc.edu.np/*", "zone_name": "kbc.edu.np" }
  ]
}
```

```bash
cd worker
npx wrangler secret put KBC_USER   # e.g. kbc
npx wrangler secret put KBC_PASS   # rotate each semester
npx wrangler deploy
```

Use an **ASCII-only** password: `atob` decodes latin1, so non-ASCII characters compare incorrectly.

### 10.4 What this gate does and does not do

- ✅ Blocks casual access to `uiux.kbc.edu.np`; free tier (100k req/day) is far beyond one class.
- ⚠️ **The `<you>.github.io/kbc-uiux-site` origin URL stays publicly reachable** — GitHub Pages has no way to restrict by hostname. The gate is on the pretty domain only. Don't hand the raw URL out; the locked-content protection in §5 is what actually matters, and it holds regardless.
- ⚠️ One shared credential *will* be shared beyond your class. Treat this as a "keep it off Google" measure, not access control. Rotate per semester.
- Pagefind's index fetches inherit the browser's Basic Auth credentials automatically, so search keeps working behind the gate.

---

## 11. QA — the checks that actually matter

Run before the first real deploy, and again after any change to §5:

```bash
npm run build

# 1. LOCK LEAK — the critical one. Pick a phrase that appears only in a locked lecture.
grep -ril "gestalt proximity principle" dist/ && echo "❌ LEAK" || echo "✅ no leak in HTML/JS"
grep -ril "gestalt proximity principle" dist/pagefind/ && echo "❌ INDEXED" || echo "✅ not in search"

# 2. Locked page still renders shell + notice
grep -l "kbc-locked" dist/theory/09-colour-theory/index.html
```

Then, manually:

- [ ] Locked page: title in sidebar with 🔒, click → dark Locked screen, **View Source shows no lecture text**
- [ ] Same for a locked **`.mdx`** page (confirms remark plugin reaches MDX)
- [ ] Flip `isLocked: false`, rebuild → full content, TOC and prev/next all return
- [ ] `PREVIEW_LOCKED=1 npm run dev` shows locked content locally
- [ ] Search a locked lecture's title → no result; unlock → result appears
- [ ] Click a screenshot from Markdown **and** one from `<Figure>` → both zoom
- [ ] Quiz: correct → green + explanation; wrong → red + correct one outlined
- [ ] Slider: drag, **and** arrow keys after tabbing to it
- [ ] Shortcut toggle flips every instance on the page; reload keeps it; no `⌘` flash on Windows
- [ ] Checklist: percentage tracks, survives reload, 100% state fires
- [ ] Lighthouse on a tutorial page ≥ 90 performance (catches oversized WebPs)
- [ ] 360px viewport: slider, quiz and checklist all usable
- [ ] Incognito → Basic Auth prompt; wrong password → 401; correct → site loads

---

## 12. Suggested build order

| # | Phase | Output |
|---|---|---|
| 1 | §3 | Starlight running locally (Node ✅ already done, §0.1) |
| 2 | §4 | Figma dark theme, Inter, one-file palette |
| 3 | §5 | **Locking system + leak audit passing** — do this before writing content |
| 4 | §8 | Sidebar, splash home page, 2 sample lectures |
| 5 | §6 | `Figure`, zoom, one full Figma tutorial with real WebPs |
| 6 | §7 | The four widgets, one at a time, each verified in a real lecture page |
| 7 | §9 | Pages deploy, custom domain, certificate |
| 8 | §10 | Cloudflare Worker gate |
| 9 | §11 | Full QA, then bulk-author locked lectures |

Phase 3 before content is deliberate: retrofitting the lock across 20 written lectures is far more painful than having `isLocked` in the template from lecture one.

---

## 13. Open decisions for you

1. **Repo strategy** — A (split, recommended), B (single public, source visible), or C (GitHub Pro). Decides §9.2.
2. **Exact domain** — `uiux.kbc.edu.np`? Subdomain vs apex changes the DNS records in §9.3.
3. **Dark-only, or keep the light toggle?** Dark-only means one extra empty override; the light palette in §4.1 is already written either way.
4. **Inter for code blocks** — spec'd, and implemented, but code won't column-align. One-line revert is marked in `theme.css`.
5. **Lecture count and titles** — needed to lay out `theory/` and `figma/` and set the `lectureNo` sequence.

---

### Sources

- [Starlight — Overriding Components](https://starlight.astro.build/guides/overriding-components/)
- [Starlight — Route Data & middleware](https://starlight.astro.build/guides/route-data/) · [reference](https://starlight.astro.build/reference/route-data/)
- [Starlight — Frontmatter reference](https://starlight.astro.build/reference/frontmatter/) · [Overrides reference](https://starlight.astro.build/reference/overrides/)
- [Starlight — Steps component](https://starlight.astro.build/components/steps/)
- [Cloudflare — Worker routes & same-zone fetch](https://developers.cloudflare.com/workers/configuration/routing/routes/)
- [GitHub Docs — GitHub's plans (Pages on private repos)](https://docs.github.com/get-started/learning-about-github/githubs-products)
