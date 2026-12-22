"""Turns the songs in assets/music/ into the MP3s the game plays, in dist/assets/music/, all equally loud.

Run from the project folder:  python3 tools/pack_music.py      (needs ffmpeg)
To add a song, add a line here and its name to SONGS in dist/music.js. The game fades songs in and out itself.
"""
import pathlib, re, subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / 'assets/music', ROOT / 'dist/assets/music'
SONGS = {'bounce': 'Bounce with Me.m4a', 'levelup': 'Level Up Groove (0.75x).m4a'}
LOUDNESS = -18  # LUFS

def ffmpeg(*a): return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y', *a], check=True, capture_output=True, text=True).stderr

OUT.mkdir(parents=True, exist_ok=True)
for name, file in SONGS.items():
    src, out = str(RAW / file), OUT / (name + '.mp3')
    now = float(re.search(r'Input Integrated:\s+([-\d.]+)', ffmpeg('-i', src, '-af', 'loudnorm=print_format=summary', '-f', 'null', '-')).group(1))
    ffmpeg('-i', src, '-vn', '-af', f'volume={LOUDNESS - now}dB', '-ar', '44100', '-map_metadata', '-1', '-b:a', '160k', str(out))
    print(out.name, out.stat().st_size // 1024, 'KB')
