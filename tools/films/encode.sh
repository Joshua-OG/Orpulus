#!/bin/bash
# Turns the frames from render.py into the site's videos: a soft glow around
# bright lights, a touch of film grain, 1280 x 720.   FFMPEG=path  FPS=20
set -e
in=$1 out=$(dirname "$0")/../../video ff=${FFMPEG:-ffmpeg} fps=${FPS:-20}
look="split[a][b];[b]curves=all='0/0 0.72/0 1/1',gblur=sigma=14[g];[a][g]blend=all_mode=screen:all_opacity=0.55,scale=1280:720:flags=lanczos,unsharp=5:5:0.35,noise=c0s=3:c0f=t"
for f in ${2:-cut weld assemble inspect ship}; do
  "$ff" -y -loglevel error -framerate $fps -i "$in/$f-%04d.png" -vf "format=gbrp,$look,format=yuv420p" -c:v libx264 -preset slow -crf 23 -movflags +faststart "$out/$f.mp4"
done
poster() { "$ff" -y -loglevel error -i "$in/$1-$2.png" -vf "format=gbrp,$look" -frames:v 1 -update 1 -q:v 4 "$out/$1.jpg"; }
[ -n "$2" ] || { poster cut 0040; poster weld 0056; poster assemble 0096; poster inspect 0096; poster ship 0104; }
