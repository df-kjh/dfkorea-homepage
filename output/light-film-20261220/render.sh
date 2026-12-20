#!/bin/bash
set -euo pipefail
out=../../led-lighting-website/public/videos
tmp=/tmp/dfk-redesign
mkdir -p "$tmp" "$out"
sh build.sh
shot(){
 "$tmp/render" 1920 1080 "$1" "$2" "$3" 0 "$(awk -v n="$3" 'BEGIN { print 1/n }')" | ffmpeg -v error -y -f rawvideo -s 1920x1080 -framerate 30 -pix_fmt rgba -i - -vf 'scale=out_color_matrix=bt709,format=yuv420p' -color_primaries bt709 -colorspace bt709 -color_trc bt709 -c:v libx264 -threads 6 -crf 15 -preset veryfast "$tmp/shot$2.mp4"
}
shot 6 0 255
shot 32 1 165
shot 6 2 180
ffmpeg -v error -y -i "$tmp/shot0.mp4" -i "$tmp/shot1.mp4" -i "$tmp/shot2.mp4" -filter_complex "[0:v]split[a][end];[a]trim=start=0.666667,setpts=PTS-STARTPTS[v0];[end]trim=end=0.666667,setpts=PTS-STARTPTS[v3];[v0][1:v]xfade=duration=0.666667:offset=7.166667[v1];[v1][2:v]xfade=duration=0.666667:offset=12[v2];[v2][v3]xfade=duration=0.666667:offset=17.333333,format=yuv420p" -movflags +faststart -r 30 -color_primaries bt709 -colorspace bt709 -color_trc bt709 -c:v libx264 -threads 7 -crf 18 -preset fast "$tmp/master.mp4"
ffmpeg -v error -y -i "$tmp/master.mp4" -an -movflags +faststart -pix_fmt yuv420p -c:v libx264 -crf 21 -preset fast -threads 8 "$out/light-space.mp4"
ffmpeg -v error -y -i "$tmp/master.mp4" -frames:v 1 -q:v 2 "$out/light-space.jpg"
ffmpeg -v error -y -i "$tmp/master.mp4" -vf 'crop=940:1080:930:0,scale=720:-2' -movflags +faststart -pix_fmt yuv420p -c:v libx264 -crf 22 -preset fast -threads 6 "$out/light-space-mobile.mp4"
ls -lh "$out"
