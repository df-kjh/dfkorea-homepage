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
poster parking 11.76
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
    # The film dissolves from the final garage view into the logo at 13.1s.
    # Only the looping background needs the corridor and the returning wave.
    master='[sequence]split[loop][film];[film]format=yuv420p[brand]'
    outputs+=(-map '[brand]' "${encode[@]}" -crf 18 "$tmp/master.mp4")
  fi
  # Place sync samples just before each chapter's manual seek target.
  outputs+=(-map '[hero]' "${encode[@]}" -crf "$crf"
            -force_key_frames 0,3.7,6.2,8.5,12.7 "$tmp/$name.mp4")
  # The template advances the camera from 6.5s at double speed. Mix a little
  # of the preceding frame before decimating for a softer moving shutter.
  # Pre-roll reveals the end cap. Hold the last frame for the brand outro.
  # Rebase all timestamps *after* padding. Decimation keeps the source EOF
  # timestamp, which can otherwise cause FFmpeg to discard the final hold.
  ffmpeg -v error -y -i "$tmp/shot0.mp4" -i "$tmp/shot1.mp4" -i "$tmp/travel.mp4" -i "$tmp/shot2.mp4" \
    -filter_complex "
      [0:v]$scene,settb=1/30,split[a][end];
      [a]trim=start_frame=20,setpts=PTS-STARTPTS[wave];
      [end]trim=end_frame=20[return];
      [1:v]$scene,trim=start_frame=10,setpts=PTS-STARTPTS,settb=1/30[led];
      [2:v]$travel,tmix=frames=2:weights='1 3',select='not(mod(n,2))',
        tpad=start_mode=clone:start=21:stop_mode=clone:stop=18,settb=1/30,setpts=N[path];
      [3:v]$scene,settb=1/30[corridor];
      [wave][led]xfade=duration=0.4:offset=3.3[first];
      [first][path]xfade=duration=0.4:offset=5.8[sequence];
      $master;
      [loop][corridor]xfade=duration=0.4:offset=12.3[exit];
      [exit][return]xfade=duration=0.666667:offset=14.333333,$size,format=yuv420p[hero]" \
    "${outputs[@]}"
  publish "$name" 450
}
assemble desktop
assemble mobile
bash brand/build.sh "$tmp/master.mp4" "$out"
