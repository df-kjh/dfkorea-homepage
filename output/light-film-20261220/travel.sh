#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
tmp=/tmp/dfk-redesign/garage
mkdir -p "$tmp"
clang++ -O3 -std=c++17 -fobjc-arc -framework Foundation -framework Metal Render.mm -o "$tmp/render"
if [[ "${1:-}" == preview ]]; then
  "$tmp/render" 800 450 5 3 12 0 .083333333 | ffmpeg -v error -y -f rawvideo -s 800x450 -pix_fmt rgba -i - -vf 'scale=540:-2,tile=3x4' -frames:v 1 -q:v 2 "$tmp/proof.jpg"
  exit
fi
"$tmp/render" 1920 1080 16 3 360 0 .00277777778 | ffmpeg -v error -y -f rawvideo -s 1920x1080 -framerate 30 -pix_fmt rgba -i - -vf 'scale=out_color_matrix=bt709,format=yuv420p' -color_primaries bt709 -colorspace bt709 -color_trc bt709 -c:v libx264 -threads 7 -crf 15 -preset veryfast -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -movflags +faststart "$tmp/travel.mp4"
mv "$tmp/travel.mp4" "$tmp/../travel.mp4"
