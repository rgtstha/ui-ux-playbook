# Shot list — Creating a button component

Six silent screen recordings, each turned into a looping animated WebP:

```
scripts/make-demo.sh ~/Desktop/rec.mov public/media/figma/design-system/01-creating-button-component/<name>.webp
```

Recording on macOS: <kbd>⌘ ⇧ 5</kbd> → **Record Selected Portion**. Drag the box
tight around the part of Figma that matters — the canvas *plus* the slice of the
right-hand panel you touch, nothing else. A full-screen capture scaled down makes
the UI text unreadable.

| File | Length | Shows |
| --- | --- | --- |
| `step-01-label.webp` | ~4s | Press T, single click on canvas, type `Get started` |
| `step-02-auto-layout.webp` | ~6s | Shift A, then padding fields going to 20 and 12 |
| `step-03-style.webp` | ~6s | Frame selected, fill applied, corner radius to 8, label to white |
| `step-04-create-component.webp` | ~4s | ⌥⌘K, layers-panel icon turning into the purple diamond |
| `step-05-label-reflow.webp` | ~5s | Retyping an instance's label; the button grows to fit |
| `step-06-variants.webp` | ~8s | Add variant, rename property to `Type`, restyle Secondary |

## Rules that keep them readable

- **One idea per clip.** If you catch yourself narrating two things, it is two clips.
- **Start and end on a still frame.** Half a second of no motion at each end stops the
  loop from feeling like a jump cut.
- **Move the cursor slowly and deliberately**, and pause on a control for a beat before
  clicking it. Real-speed mousing is unreadable at 12fps.
- **Zoom Figma to ~150%** before recording so panel labels survive the downscale.
- **No audio, no talking.** These autoplay silently in the page; anything that needs
  explaining belongs in the step text next to it.
- **Keep each file under ~400KB.** If one is fat, shorten the clip before you drop
  quality — `make-demo.sh rec.mov out.webp 1100 10` also helps.
