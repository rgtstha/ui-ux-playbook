#!/usr/bin/env bash
#
# Turn a screen recording into a looping animated WebP for a lecture <Figure>.
#
#   scripts/make-demo.sh rec.mov public/media/figma/02-creating-button-component/step-01-label.webp
#   scripts/make-demo.sh --lossless rec.mov .../step-05-text-property.webp   # pixel-exact
#   scripts/make-demo.sh -q 95 -f 20 rec.mov .../step-06-variants.webp       # crisper, smoother
#
# Options:
#   -q <1-100>   lossy quality, default 90. Below ~85 puts visible ringing on
#                Figma's panel text; above ~95 buys almost nothing (measured
#                SSIM on a real frame: q72 0.9922, q90 0.9965, q95 0.9956).
#   -w <px>      output width, default 1400 — exactly 2x the ~700px the figure
#                renders at, so the downscale lands on whole pixels.
#   -f <fps>     frame rate, default 15. Below ~12 the cursor visibly stutters.
#   --lossless   pixel-exact frames, ~1.7x the bytes. Worth it only when the
#                clip hinges on small text staying razor sharp.
#
# Why WebP and not GIF: same silent auto-playing loop, a fraction of the bytes,
# and full colour instead of GIF's 256. <Figure> renders it with a plain <img>,
# so it behaves exactly like a GIF in the page.
#
# Requires: ffmpeg and img2webp (brew install ffmpeg webp).

set -euo pipefail

quality=90
width=1400
fps=15
lossless=0

while [[ ${1-} == -* ]]; do
	case $1 in
		-q) quality=$2; shift 2 ;;
		-w) width=$2; shift 2 ;;
		-f) fps=$2; shift 2 ;;
		--lossless) lossless=1; shift ;;
		-h|--help) sed -n '3,20p' "$0" | cut -c3-; exit 0 ;;
		*) echo "unknown option: $1" >&2; exit 1 ;;
	esac
done

src=${1:?usage: make-demo.sh [-q N] [-w PX] [-f FPS] [--lossless] <recording.mov> <output.webp>}
out=${2:?usage: make-demo.sh [-q N] [-w PX] [-f FPS] [--lossless] <recording.mov> <output.webp>}

for bin in ffmpeg img2webp; do
	command -v "$bin" >/dev/null || { echo "missing: $bin (brew install ffmpeg webp)" >&2; exit 1; }
done

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# PNG intermediates so nothing is thrown away before the WebP encoder sees it.
# -2 keeps the height even; lanczos holds the edges on UI text through the
# downscale from a retina capture.
ffmpeg -loglevel error -i "$src" \
	-vf "fps=${fps},scale=${width}:-2:flags=lanczos" \
	"$work/f-%04d.png"

mkdir -p "$(dirname "$out")"

# -sharp_yuv fixes the coloured fringing lossy WebP otherwise leaves on text
# edges. -m 6 is the slowest, smallest setting. -d is per-frame delay in ms.
if (( lossless )); then
	mode=(-lossless -m 6)
else
	mode=(-sharp_yuv -lossy -q "$quality" -m 6)
fi

img2webp -loop 0 "${mode[@]}" -d $((1000 / fps)) "$work"/f-*.png -o "$out" >/dev/null

bytes=$(stat -f%z "$out")
printf '%s  (%s KB, %s frames @ %sfps, %spx wide)\n' \
	"$out" "$((bytes / 1024))" "$(ls "$work" | wc -l | tr -d ' ')" "$fps" "$width"

if (( bytes > 600000 )); then
	echo "  heads up: over 600KB — trim the clip before dropping quality." >&2
fi
