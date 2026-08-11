# UI/UX Design — BCA 2nd Semester

Course site for **Kathmandu Bernhardt College**: lecture notes, slides and
step-by-step Figma tutorials, with per-lecture progressive unlocking.

Built with [Starlight](https://starlight.astro.build) (Astro 7), deployed to
GitHub Pages from a private repo, gated behind a Cloudflare Worker.

---

## Daily use

```bash
npm run dev            # http://localhost:4321
npm run dev:unlocked   # same, but locked lectures are visible (instructor preview)
npm run build          # production build + locked-content leak audit
npm run unlock --list  # what is still locked
```

### Unlocking a lecture after class

```bash
npm run unlock theory/05-colour-and-contrast
git commit -am "unlock: colour & contrast" && git push
```

GitHub Actions rebuilds and redeploys in about two minutes. `unlock` flips
`isLocked: false` and removes `pagefind: false` so the lecture becomes
searchable.

---

## Writing a lecture

Create `src/content/docs/theory/09-something.mdx`:

```mdx
---
title: Something
description: One line, shown in search results and link previews.
lectureNo: 9
estMinutes: 30
isLocked: true          # ships locked; flip after the lecture
unlocksOn: Week 7 · Lecture 9
pagefind: false         # keep out of search while locked
sidebar:
  order: 9
---

import { Aside, Steps } from '@astrojs/starlight/components';
import { Quiz, CompareSlider, Shortcut, ShortcutTable, Checklist, Figure } from '~/components/mdx';

Your notes here.
```

That one import line gives you every widget. See any existing lecture for
worked examples of each.

### The widgets

| Component | Purpose |
|---|---|
| `<Quiz questions={[…]} />` | Self-check MCQs — green/red on click, plus an explanation box |
| `<CompareSlider before after … />` | Draggable before/after image comparison |
| `<Shortcut mac="⇧ A" win="Shift A" />` | Inline key combo that follows the site-wide OS setting |
| `<ShortcutTable rows={[…]} />` | Shortcut reference table **plus the macOS ⇄ Windows toggle** |
| `<Checklist id="…" items={[…]} />` | Submission checklist with a live completion bar |
| `<Figure src alt caption />` | Screenshot or animation with caption and click-to-zoom |

### Images and animations

- **Animations (GIF / animated WebP) → `public/media/…`**, referenced as a
  plain string path. Do *not* import them through `astro:assets` — sharp
  flattens animated WebP to a single frame.
- **Static screenshots (PNG/JPG)** may live in `src/assets/` and be imported.

Recording to WebP, aiming for ≤1.5 MB and ≤10 s:

```bash
ffmpeg -i step-04.mov -vf "fps=15,scale=1200:-1:flags=lanczos" \
       -c:v libwebp -q:v 55 -loop 0 -an -vsync 0 step-04.webp
```

The files currently in `public/media/` are generated SVG placeholders — replace
them with real screenshots.

---

## How the lock works

Three layers. Only the first is a security boundary:

1. **`src/plugins/remark-lock-content.mjs`** — empties the Markdown AST at build
   time. The text never reaches the HTML, the JS bundle, or the Pagefind index.
2. **`src/routeData.ts`** — adds the 🔒 sidebar badge, and on a locked page
   strips the TOC, prev/next, edit link and the meta description.
3. **`src/overrides/MarkdownContent.astro`** — renders the dark Locked screen.

`src/lib/lock.ts` is the single source of truth all three consult, so
`PREVIEW_LOCKED=1` cannot leave them disagreeing.

**`scripts/audit-locked.mjs`** runs after every build (and in CI). It pulls
distinctive phrases from each locked source file and fails the build if any of
them survive anywhere in `dist/`. Comparison is on normalised text, so a phrase
broken up by inline markup is still caught. Verify it still bites:

```bash
PREVIEW_LOCKED=1 npm run build:only && npm run audit   # must fail
npm run build                                          # must pass
```

---

## Theming

**Every colour lives in the top ~20 lines of `src/styles/theme.css`.** Change
those and the whole site follows — Starlight's own `--sl-*` tokens are derived
from them.

Inter is used for headings, prose, UI *and* code, as specified. Inter is
proportional, so code blocks do not column-align; the one-line fix is marked in
`theme.css` if you change your mind.

---

## Deployment

### GitHub Pages (private repo)

Pages from a private repo needs GitHub Pro — included with the **Student
Developer Pack**.

1. Push to a **private** repo.
2. Settings → Pages → Source: **GitHub Actions**.
3. Push to `main`; `.github/workflows/deploy.yml` builds, audits and deploys.

> A private repo keeps the **source** private. The published **site is still
> public** — access control for Pages is Enterprise Cloud only. That is what the
> Worker below is for.

### Custom domain

1. Set your domain in `astro.config.mjs` (`SITE`).
2. `cp public/CNAME.example public/CNAME` and put your domain in it.
3. Settings → Pages → Custom domain → the same value.
4. Cloudflare DNS — subdomain: `CNAME uiux → <you>.github.io`.
   Apex: `A` records to `185.199.108.153`, `.109.153`, `.110.153`, `.111.153`.

**Certificate ordering trap:** set the DNS record to **DNS-only (grey cloud)
first**. GitHub provisions its TLS certificate over an HTTP-01 challenge, which
Cloudflare's proxy intercepts — leave it orange and "Enforce HTTPS" stays greyed
out permanently. Once the certificate is issued and Enforce HTTPS is ticked,
switch the record to **Proxied (orange)** and set SSL/TLS to **Full (strict)**.
Never *Flexible* — combined with Enforce HTTPS it causes a redirect loop.

### Cloudflare Worker gate

```bash
cd worker
# edit wrangler.jsonc → set `pattern` and `zone_name` to your domain
npx wrangler secret put KBC_USER
npx wrangler secret put KBC_PASS     # ASCII only — atob decodes latin1
npx wrangler deploy
```

The route only fires on a **proxied** hostname. This is a soft gate: one shared
credential will be shared. Rotate it each semester.

---

## Project layout

```
src/
├─ content/docs/        theory/ · figma/ · assignments/ · start/
├─ components/mdx/      the five widgets (+ index.ts barrel)
├─ components/          Figure, LockedNotice
├─ overrides/           Head, PageTitle, MarkdownContent  (lock UI)
├─ plugins/             remark-lock-content.mjs           (lock enforcement)
├─ styles/              theme.css (all colour) · components.css
├─ lib/lock.ts          single source of truth for "is this locked?"
└─ routeData.ts         sidebar badges, TOC/meta stripping
scripts/                audit-locked.mjs · unlock.mjs
worker/                 Cloudflare Basic Auth gate
```

Node version is pinned in `.nvmrc` (24 LTS) and read by CI.
