#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
out="$PWD/../../led-lighting-website/public/videos"
tmp=/tmp/dfk-redesign
mkdir -p "$tmp" "$out"
# xfade and raw RGBA conversion can lose transfer and primaries in H.264.
# Stamp BT.709 on the bitstream as well as the MP4 colour metadata.
encode=(-an -c:v libx264 -pix_fmt yuv420p -threads 7 -preset fast -movflags +faststart
        -color_primaries bt709 -colorspace bt709 -color_trc bt709 -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1)
shot(){
  "$tmp/render" 1920 1080 "$1" "$2" "$3" 0 "$(awk -v n="$3" 'BEGIN { print 1/n }')" |
    ffmpeg -v error -y -f rawvideo -s 1920x1080 -framerate 30 -pix_fmt rgba -i - \
      -vf 'scale=out_color_matrix=bt709' "${encode[@]}" -crf 15 -preset veryfast "$tmp/shot$2.mp4"
}
# --hero-only reuses the four rendered takes without rewriting scroll or brand assets.
if [[ ${1:-} != --edit && ${1:-} != --hero-only ]]; then
  sh build.sh
  shot 6 0 255
  shot 32 1 165
  shot 6 2 180
  bash travel.sh
fi

# Reject truncated clips before publishing and decode every frame, including the tail.
publish(){
  local file="$tmp/$1.mp4"
  test "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$file")" = "$2"
  ffmpeg -v error -xerror -i "$file" -f null -
  mv "$file" "$out/"
}
# A keyframe every 200 ms limits how much the decoder must read on reverse scroll.
scrub(){
  ffmpeg -v error -y -i "$tmp/travel.mp4" -vf "$2,setsar=1" "${encode[@]}" \
    -g 6 -bf 0 -crf "$3" "$tmp/$1.mp4"
  publish "$1" 360
}
poster(){
  ffmpeg -v error -y -ss "$2" -i "$tmp/travel.mp4" -frames:v 1 -q:v 2 \
    -vf 'scale=1280:720:in_color_matrix=bt709:out_color_matrix=bt601' "$tmp/journey-$1.jpg"
  mv "$tmp/journey-$1.jpg" "$out/"
}
# Keep the 13.1-second cut used by the company titles and score independent
# of the hero. Its garage camera runs at double speed and holds at both ends.
# Reset PTS after padding because decimation retains the original EOF time
# and can otherwise drop the final hold before the logo appears.
brand(){
  ffmpeg -v error -y -i "$tmp/shot0.mp4" -i "$tmp/shot1.mp4" -i "$tmp/travel.mp4" \
    -filter_complex "
      [0:v]settb=1/30,trim=start_frame=20,setpts=PTS-STARTPTS[wave];
      [1:v]trim=start_frame=10,setpts=PTS-STARTPTS,settb=1/30[led];
      [2:v]tmix=frames=2:weights='1 3',select='not(mod(n,2))',
        tpad=start_mode=clone:start=21:stop_mode=clone:stop=18,settb=1/30,setpts=N[path];
      [wave][led]xfade=duration=0.4:offset=3.3[first];
      [first][path]xfade=duration=0.4:offset=5.8,format=yuv420p[brand]" \
    -map '[brand]' "${encode[@]}" -crf 18 "$tmp/master.mp4"
  bash brand/build.sh "$tmp/master.mp4" "$out"
}

if [[ ${1:-} != --hero-only ]]; then
  poster moldbar 0.05
  poster parking 11.76
  scrub journey 'scale=1440:810' 22
  scrub journey-mobile 'crop=864:1080,scale=720:900' 22
  brand
fi

# At 30 fps the four takes contain 960 frames. Four 15-frame dissolves leave
# exactly 900. Put the first 15 frames of the wave at the tail so the loop
# boundary is a single step in the original camera move.
assemble(){
  local scene=null travel=null size=null name=light-space crf=21
  if [[ "$1" == mobile ]]; then
    # Centre the garage separately before dissolving to avoid a sideways jump.
    scene='crop=940:1080:930:0'
    travel='crop=940:1080'
    size='scale=720:-2,setsar=1'
    name=light-space-mobile
    crf=22
  fi
  # The scroll handoff uses the original camera at 1x from 12.5s.
  # Place keyframes on the clean views after each transition.
  ffmpeg -v error -y -i "$tmp/shot0.mp4" -i "$tmp/shot1.mp4" -i "$tmp/travel.mp4" -i "$tmp/shot2.mp4" \
    -filter_complex "
      [0:v]$scene,settb=1/30,split[a][end];
      [a]trim=start_frame=15,setpts=PTS-STARTPTS[wave];
      [end]trim=end_frame=15[return];
      [1:v]$scene,settb=1/30[led];
      [2:v]$travel,settb=1/30[path];
      [3:v]$scene,settb=1/30[corridor];
      [wave][led]xfade=duration=0.5:offset=7.5[first];
      [first][path]xfade=duration=0.5:offset=12.5[sequence];
      [sequence][corridor]xfade=duration=0.5:offset=24[exit];
      [exit][return]xfade=duration=0.5:offset=29.5,$size,format=yuv420p[hero]" \
    -map '[hero]' "${encode[@]}" -preset slow -crf "$crf" \
    -force_key_frames 0,8,13,16.5,24.5 "$tmp/$name.mp4"
  publish "$name" 900
}
assemble desktop
assemble mobile
