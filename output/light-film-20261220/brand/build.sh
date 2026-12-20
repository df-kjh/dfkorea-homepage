#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
public=../../../led-lighting-website/public
src=${1:-/tmp/dfk-redesign/master.mp4}
target=$public/videos/dfk-brand-film.mp4
mkdir -p "$public/videos"
clang++ -std=c++17 -O3 Score.cpp -o synth
clang++ -std=c++17 -O3 -framework AppKit Titles.mm -o titles
./synth > music.f32
ffmpeg -v error -i "$src" -vf scale=in_color_matrix=bt709 -pix_fmt rgba -f rawvideo - | \
 ./titles "$public/branding/df-korea-logo-white.png" | \
 ffmpeg -v error -y -f rawvideo -pixel_format rgba -video_size 1920x1080 -framerate 30 -i - -f f32le -ar 48000 -ac 2 -i music.f32 \
 -vf 'scale=out_color_matrix=bt709,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709' -color_primaries bt709 -colorspace bt709 -color_trc bt709 \
 -c:v libx264 -threads 7 -crf 20 -preset fast -c:a aac -b:a 192k -movflags +faststart -metadata title="디에프코리아 | LED 조명 설계와 생산" candidate.mp4
ffmpeg -v error -y -i candidate.mp4 -vf 'select=eq(n\,88)+eq(n\,291)+eq(n\,438)+eq(n\,578),scale=700:-2,tile=2x2' -frames:v 1 -q:v 2 frames.jpg
ffmpeg -v error -xerror -i candidate.mp4 -f null -
mv candidate.mp4 "$target"
ffprobe -v error -show_entries format=size,duration -show_entries stream=codec_name,width,height "$target"
