"""Cuts the sounds the game uses out of the raw library and writes small MP3s to dist/assets/sounds/.

Run from the project folder:  python3 tools/pack_sounds.py      (needs ffmpeg)
The raw library (assets/sounds/, about 7.8 GB) is the Sonniss GDC 2026 bundle, plus a pistol
folder, an engine and a tire squeal from Freesound, and is not in version control.
To change a sound, edit its line and run this again. Volumes are set in dist/audio.js.
To make only some of them, name them:  python3 tools/pack_sounds.py mg rocket
"""
import pathlib, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / 'assets/sounds', ROOT / 'dist/assets/sounds'
PUNCH = 'FGHTImpt_4 x Punch, Body 02'
# name: list of layers, each (part of the file name, start, length[, ffmpeg filter]). Layers are mixed together.
EFFECTS = {
    'punch1': [(PUNCH, .14, .60)], 'punch2': [(PUNCH, 1.12, .65)], 'punch3': [(PUNCH, 2.18, .60)], 'punch4': [(PUNCH, 3.16, .70)],
    'whoosh': [('Woosh Sweep Slide Infographics Basic', 0, .5)],
    'shot': [('591428__gsparrysound__glock-17', 3.68, 1.3)], 'load': [('100804__fr3yr__glock19_reload', .13, .6)],
    # The rifle, the sniper rifle and the rocket are made from what there is: the pistol, lower and cut short, and fire over a whoosh.
    'mg': [('591428__gsparrysound__glock-17', 3.68, .30, 'aresample=44100,asetrate=35000,aresample=44100,bass=g=7:f=130')],
    'sniper': [('591428__gsparrysound__glock-17', 3.68, 2.6, 'aresample=44100,asetrate=31750,aresample=44100,bass=g=6:f=110,aecho=.9:.75:130|290|520:.32|.2|.12,afade=t=out:st=1.5:d=1.1')],
    'rocket': [('FIREWhsh_Whoosh Fire Deep Growl', 0, 1.5, 'bass=g=4:f=110'), ('591428__gsparrysound__glock-17', 3.68, .8, 'aresample=44100,asetrate=22050,aresample=44100,lowpass=f=1600')],
    # There is no recording of a breaking window in the library: this is a sharp crack of ice over falling glass splinters.
    'glass': [('ice, surface cracking, fissure, fast, hard-003', .3, .45, 'highpass=f=1100,volume=.8'), ('Glass Crystal Fragments Sharp', 1.2, 1.4, 'volume=1.1')],
    'boom': [('EffectiveTrailer_Booms_Vol2_075', 0, 6), ('EXPLDsgn_Explosion Small Blast', 0, 1.4)],
    'collapse': [('EffectiveTrailer_Booms_Vol2_214', 0, 6)],
    'beep': [('Thermometer_Beep11', 0, .24)], 'set': [('MECHLtch_Click Deep Mechanism Latch', 0, .37)],
    'good': [('Interface Plucks Happy', 0, .85)], 'bad': [('Deny Muted', 0, .8)], 'note': [('Interface Pop High Short', 0, .6)],
    'repair': [('ROBTMvmt_Tower Deploy Hitech', 0, 1)],
    'alarm': [('EffectiveTrailer_Alarms_Vol2_QuarterNotes_013', 0, 3.6)],
    'honk1': [('Kawasaki Ninja ZX 10R Horn Single 03', 0, .39)], 'honk2': [('Honda CB500F Horn Long 02', 0, .9)],
    'doorOpen': [('DOORMetl_StairWellDoor01', 0, .9)], 'doorClose': [('DOORMetl_StairWellDoor01', 5.0, 1.2)],
    'carOpen': [('Car Door Open and Close Exterior 04', 0, 1.2)], 'carClose': [('Car Door Open and Close Exterior 04', 1.6, 1.3)],

}
# name: (part of the file name, start, seconds[, ffmpeg filter, seconds blended]). The end is blended into the start, so they repeat without a seam.
LOOPS = {
    'street': ('AMBUrbn_Ambience, City, Madrid', 20, 40), 'crowd': ('CRWDWalla_Pub Walla, Crowd, Bar', 20, 30),
    'rain': ('RAINConc_Rain Medium Exterior Splatter City Traffic 6', 20, 30), 'chase': ('Dark Loop Mystic Forest', 5, 40),
    'drive': ('VEHCar_TownDrivingAmbience13', 10, 20),
    # An idling V8. Almost all of it is at 75 Hz, which small speakers cannot play: less of that, more of the mechanics above it.
    'engine': ('636066__lumamorph', 1, 14, 'highpass=f=35,bass=g=-7:f=110,treble=g=9:f=900'),
    # The longest squeal on the recording, without the rumble of the car.
    'squeal': ('71738__audible-edge', 8.42, .7, 'highpass=f=600,highpass=f=600,acompressor=threshold=-28dB:ratio=4:attack=5:release=60', .2),
}
BLEND, SPARE = 2, .5  # seconds blended, and seconds of the start repeated at the end (see Sounds.loop)

def raw(part):
    hits = [f for f in RAW.rglob('*.wav') if part in f.name]
    if len(hits) != 1: raise SystemExit(f'{part!r} matches {len(hits)} files')
    return str(hits[0])

def ffmpeg(*a): return subprocess.run(['ffmpeg', '-hide_banner', '-y', *a], check=True, capture_output=True, text=True).stderr
def level(f, kind): return float(re.search(kind + r'_volume: ([-\d.]+)', ffmpeg('-i', str(f), '-af', 'volumedetect', '-f', 'null', '-')).group(1))

def write(name, args, graph, channels, target, kind):
    tmp = OUT / (name + '.tmp.wav')
    ffmpeg(*args, '-filter_complex', graph, '-map', '[o]', '-ac', str(channels), '-ar', '44100', str(tmp))
    ffmpeg('-i', str(tmp), '-af', f'volume={target - level(tmp, kind)}dB,alimiter=limit=.89:level=0', '-map_metadata', '-1', '-b:a', '96k', str(OUT / (name + '.mp3')))
    tmp.unlink()

def effect(item):
    name, layers = item; args, graph = [], ''
    for i, (part, start, length, *extra) in enumerate(layers):
        args += ['-ss', str(start), '-t', str(length), '-i', raw(part)]
        # Cut the silence before the sound so it answers a key press at once, and fade the end so it never clicks.
        graph += f'[{i}:a]aformat=channel_layouts=stereo,silenceremove=start_periods=1:start_threshold=-38dB,{"".join(f + "," for f in extra)}afade=t=out:st={length * .6}:d={length * .4}[a{i}];'
    write(name, args, graph + ''.join(f'[a{i}]' for i in range(len(layers))) + f'amix={len(layers)}:normalize=0[o]', 1, -1, 'max')

def loop(item):
    name, (part, start, n, *more) = item; extra, blend = (more + ['anull', BLEND][len(more):])
    graph = (f'[0:a]{extra},aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,asplit=3[a][b][c];[a]atrim=0:{blend},afade=t=in:d={blend}:curve=qsin[in];[b]atrim={n}:{n + blend},asetpts=PTS-STARTPTS,afade=t=out:d={blend}:curve=qsin[tail];'
             f'[c]atrim={blend}:{n},asetpts=PTS-STARTPTS[mid];[in][tail]amix=2:normalize=0[head];[head]asplit[h1][h2];[h2]atrim=0:{SPARE}[again];[mid]adelay={round(blend * 1000)}:all=1[m];[again]adelay={round(n * 1000)}:all=1[g];[h1][m][g]amix=3:normalize=0[o]')
    write(name, ['-ss', str(start), '-t', str(n + blend), '-i', raw(part)], graph, 2, -22, 'mean')

def wanted(name): return len(sys.argv) < 2 or name in sys.argv[1:]

OUT.mkdir(parents=True, exist_ok=True)
with ThreadPoolExecutor(4) as pool:
    jobs = [pool.submit(effect, i) for i in EFFECTS.items() if wanted(i[0])] + [pool.submit(loop, i) for i in LOOPS.items() if wanted(i[0])]
    for j in jobs: j.result()
print(sum(f.stat().st_size for f in OUT.glob('*.mp3')) // 1024, 'KB in', len(list(OUT.glob('*.mp3'))), 'files')
