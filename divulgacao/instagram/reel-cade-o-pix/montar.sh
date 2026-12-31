#!/bin/bash
# Refaz o Reel inteiro. Rodar dentro desta pasta. Precisa de ffmpeg, Chrome, opencv, numpy, scipy, pillow e playwright.
set -e
python3 track.py; python3 monta.py; python3 final_app.py; python3 som.py
printf "file dialogo.mp4\nfile app.mp4\n" > l.txt
ffmpeg -v error -y -f concat -i l.txt -i som.wav -map 0:v -map 1:a -c:v copy -af loudnorm=I=-14:TP=-1.2:LRA=9 -ar 48000 -c:a aac -b:a 192k -movflags +faststart novo-reel.mp4
