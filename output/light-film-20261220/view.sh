#!/bin/bash
set -eo pipefail
/tmp/dfk-redesign/render 1088 612 10 "$1" 1 "$2" 0 | ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgba -s 1088x612 -i - -frames:v 1 -q:v 2 "/tmp/dfk-redesign/$1-$2.jpg"
