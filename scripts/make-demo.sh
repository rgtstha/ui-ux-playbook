#!/usr/bin/env bash
#
# Turn a screen recording into a looping animated WebP for a lecture <Figure>.
#
#   scripts/make-demo.sh recording.mov public/media/figma/02-creating-button-component/step-01-label.webp
#
# Why WebP and not GIF: same silent auto-playing loop, roughly a fifth of the
# bytes, and full colour instead of GIF's 256. <Figure> renders it with a plain
# <img>, so it behaves exactly like a GIF in the page.
#
# Requires: ffmpeg and img2webp (brew install ffmpeg webp).

set -euo pipefail

src=${1:?usage: make-demo.sh <recording.mov> <output.webp> [width] [fps]}
out=${2:?usage: make-demo.sh <recording.mov> <output.webp> [width] [fps]}
width=${3:-1280}   # rendered at ~700px, so 1280 covers retina
fps=${4:-12}       # 12fps is plenty for cursor-and-panel demos

for bin in ffmpeg img2webp; do
	command -v "$bin" >/dev/null || { echo "missing: $bin (brew install ffmpeg webp)" >&2; exit 1; }
done

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# Even width keeps the scaler happy; lanczos keeps UI text readable.
ffmpeg -loglevel error -i "$src" \
	-vf "fps=${fps},scale=${width}:-2:flags=lanczos" \
	"$work/f-%04d.png"

mkdir -p "$(dirname "$out")"

# -lossy -q 72 is the sweet spot for flat UI; -d is the per-frame delay in ms.
img2webp -loop 0 -lossy -q 72 -m 6 -d $((1000 / fps)) "$work"/f-*.png -o "$out" >/dev/null

printf '%s  (%s)\n' "$out" "$(du -h "$out" | cut -f1)"
