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
if [[ ${1:-} != --edit ]]; then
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
poster moldbar 0.05
poster parking 10.5
scrub journey 'scale=1440:810' 22
scrub journey-mobile 'crop=864:1080,scale=720:900' 22

# Crop each source before the dissolve. Only the travelling shot has a centred
# vanishing point. Panning a single crop across the dissolve would slide the LEDs.
assemble(){
  local scene=null travel=null size=null name=light-space crf=21
  local master='[sequence]null[loop]'
  local outputs=()
  if [[ "$1" == mobile ]]; then
    scene='crop=940:1080:930:0'
    travel='crop=940:1080'
    size='scale=720:-2,setsar=1'
    name=light-space-mobile
    crf=22
  else
    # The sound film holds the corridor to 27 s. Only the silent hero returns
    # to the opening wave, ending exactly one frame before the loop resumes.
    master='[sequence]split[loop][film];[film]trim=end_frame=810,format=yuv420p[brand]'
    outputs+=(-map '[brand]' "${encode[@]}" -crf 18 "$tmp/master.mp4")
  fi
  outputs+=(-map '[hero]' "${encode[@]}" -crf "$crf" "$tmp/$name.mp4")
  # Keep the cap visible through the 18-frame dissolve, with six unobstructed
  # frames before movement begins. The scroll clip above remains untrimmed.
  ffmpeg -v error -y -i "$tmp/shot0.mp4" -i "$tmp/shot1.mp4" -i "$tmp/travel.mp4" -i "$tmp/shot2.mp4" \
    -filter_complex "
      [0:v]$scene,settb=1/30,split[a][end];
      [a]trim=start_frame=20,setpts=PTS-STARTPTS[wave];
      [end]trim=end_frame=20[return];
      [1:v]$scene,settb=1/30[led];
      [2:v]$travel,trim=end_frame=330,tpad=start_mode=clone:start=24,settb=1/30[path];
      [3:v]$scene,settb=1/30[corridor];
      [wave][led]xfade=duration=0.666667:offset=7.166667[first];
      [first][path]xfade=duration=0.6:offset=11.7[second];
      [second][corridor]xfade=duration=1:offset=22.5[sequence];
      $master;
      [loop][return]xfade=duration=0.666667:offset=26.333333,$size,format=yuv420p[hero]" \
    "${outputs[@]}"
  publish "$name" 810
}
assemble desktop
assemble mobile
bash brand/build.sh "$tmp/master.mp4" "$out"
