#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
src=${1:-/tmp/dfk-redesign/master.mp4}
out=${2:-../../../led-lighting-website/public/videos}
mkdir -p "$out"
clang++ -std=c++17 -O3 Score.cpp -o synth
clang++ -std=c++17 -O3 -framework AppKit Titles.mm -o titles
./synth > music.f32
ffmpeg -v error -i "$src" -vf scale=in_color_matrix=bt709 -pix_fmt rgba -f rawvideo - | \
 ./titles company_logo_clear.png | \
 ffmpeg -v error -y -f rawvideo -pixel_format rgba -video_size 1920x1080 -framerate 30 -i - -f f32le -ar 48000 -ac 2 -i music.f32 \
 -vf 'scale=out_color_matrix=bt709,format=yuv420p' -color_primaries bt709 -colorspace bt709 -color_trc bt709 -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 \
 -c:v libx264 -threads 7 -crf 20 -preset fast -c:a aac -b:a 192k -movflags +faststart -metadata title="디에프코리아 | LED 조명 설계와 생산" candidate.mp4
test "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 candidate.mp4)" = 450
test "$(ffprobe -v error -select_streams a:0 -show_entries stream=duration -of csv=p=0 candidate.mp4)" = 15.000000
ffmpeg -v error -xerror -i candidate.mp4 -f null -
ffmpeg -v error -y -i candidate.mp4 -vf 'select=eq(n\,61)+eq(n\,139)+eq(n\,192)+eq(n\,285)+eq(n\,362)+eq(n\,432),scale=700:-2:in_color_matrix=bt709:out_color_matrix=bt601,tile=2x3' -frames:v 1 -q:v 2 frames.jpg
mv candidate.mp4 "$out/dfk-brand-film.mp4"
ffprobe -v error -show_entries format=size,duration -show_entries stream=codec_name,width,height "$out/dfk-brand-film.mp4"
