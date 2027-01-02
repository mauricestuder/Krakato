# Packs the recordings of the game into sounds/krakato.pack.   python build/sounds.py <folder with the npm packages gse, mc, m1, m2>
# All of them are free (CC0): gse = game-sound-effects (Kenney, OpenGameArt, FSD50K), mc = media-cut-workbench-sounds-sfx (Kenney, Ben Burnes, sound-cc0), m1 and m2 = @minicut/music-samples-1 and -2 (VSCO 2 CE, VCSL).
# Every recording is cut at the start and the end, made equally loud and saved as a small mp3. The pack: 4 bytes length, a list [[name, bytes, Hz], ...], then all the mp3 files.
# The name is the group: the game takes a different recording of the group every time. Hz is only there for instruments.
import glob, json, os, re, struct, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
SRC, SR, PIANO = sys.argv[1], 44100, 0
K, O, F, R, MC = 'gse/package/public/sounds/impact-sounds/', 'gse/package/public/sounds/opengameart/', 'gse/package/public/sounds/freesound/', 'gse/package/public/sounds/rpg-audio/', 'mc/package/audio/'
C, BR, V = 'gse/package/public/sounds/casino-audio/', 'm1/package/VSCO-2-CE/Brass/', 'm2/package/VSCO-2-CE/'
# group: (files, seconds at most, where to begin in the file)
FX = {
  'punch': ([K + 'impactPunch_medium_00[0-4]'], .4), 'heavy': ([K + 'impactPunch_heavy_00[0-4]'], .6), 'slap': ([O + 'slap-1', MC + '028-punch', R + 'chop'], .3),
  'thud': ([K + 'impactSoft_heavy_00[0134]'], .55), 'mat': ([K + 'footstep_carpet_00[013]'], .2), 'boards': ([K + 'impactPlank_medium_00[0-3]'], .7), 'body': ([R + 'dropLeather', O + 'wood_chop-3', O + 'clap-3'], .4),
  'tap': ([K + 'footstep_concrete_00[0-4]'], .12), 'slab': ([O + 'ground_slam-[1234]'], .45), 'mine': ([K + 'impactMining_00[0-3]'], .8), 'chip': ([C + 'die-throw-[134]', O + 'hammer-[45]', 'gse/package/public/sounds/freesound/porcelain-1'], .16), 'grind': ([O + 'ice-[34]'], .6),
  'wood': ([K + 'impactWood_light_00[0-4]'], .26), 'log': ([K + 'impactWood_medium_00[0-4]'], .33), 'creak': ([R + 'creak[123]'], .5),
  'swing': ([MC + '001-*', MC + '002-*', MC + '003-*'], .4), 'swish': ([MC + '008-*', MC + '009-*', R + 'knifeSlice'], .35), 'air': ([O + 'whoosh-4', MC + '005-*'], .9), 'cloth': ([R + 'cloth[1-4]'], .4),
  'squish': ([O + 'squish-[1345]'], .32), 'splash': ([O + 'splash-[25]'], .5), 'bubble': ([O + 'bubbles-[235]'], .4), 'pop': ([O + 'pop-[245]'], .2),
  'frog': ([O + 'frog-[1234]'], .5), 'burp': ([F + 'burp-[123]'], 1.0), 'growl': ([O + 'roar-[45]', O + 'zombie-[35]'], .7), 'roar': ([O + 'roar-3'], 1.9),
  'page': ([O + 'page_turn-[1-5]'], .5), 'paper': ([O + 'paper-[125]', R + 'bookFlip[23]'], .4), 'tear': ([MC + '163-*'], .9), 'pencil': ([MC + '165-*', MC + '167-*', O + 'pencil-1'], .6), 'book': ([R + 'bookPlace[123]', R + 'bookClose'], .3),
  'boing': ([MC + '087-*', MC + '088-*', MC + '089-*'], .6), 'slideup': ([MC + '091-*'], 1.2), 'slidedown': ([MC + '092-*'], 1.6), 'whip': ([O + 'whip-1'], .45), 'glass': ([MC + '031-*', MC + '032-*'], 1.0), 'pan': ([R + 'metalPot[123]'], .6), 'hen': ([F + 'chicken-[12]'], .6),
  'gong': ([MC + '179-*'], 3.0), 'ring': ([K + 'impactBell_heavy_00[01]'], 1.6), 'quake': ([O + 'thunder-1'], 2.0),
  'kick': ([V + 'VSCO 1 Percussion/drums/bass/*'], .7), 'shaker': ([F + 'tambourine-[12]'], .18), 'block': (['m1/package/VCSL/Idiophones/Struck Idiophones/Woodblock/wood_click_f_*'], .2), 'claves': (['m1/package/VCSL/Idiophones/Struck Idiophones/Claves/*'], .2),
  'timpani': ([V + 'Percussion/Timpani/Timpani1_Hit_v3_rr1*'], 1.4), 'cicada': ([O + 'crickets-3'], .21), 'crowd': ([O + 'crowd-1'], 7.0), 'claps': ([O + 'applause-1'], 3.0, 5.0),
}
# instruments: the name of the note in the file is not always the octave that is heard, so the pitch is measured
TONES = {
  'cello': ([V + 'Strings/Cello Section/spic/spic_' + n + '_v2_RR1*' for n in ('C1', 'E1', 'G1', 'B1', 'D2', 'F2', 'A2', 'C3', 'E3', 'G3', 'B3', 'D4')], .6), 'piano': ([V + 'Keys/Upright Piano/*rr1_0[23][0-9]*', 'm1/package/VSCO-2-CE/Keys/Upright Piano/*rr1_0[12][0-9]*'], 1.6),
  'bone': ([BR + 'Tenor Trombone/sus/tenortbn_sus_' + n + '_v2_1*' for n in ('D2', 'F2', 'C3', 'F3')], .7), 'tuba': ([BR + 'Tuba/sus/Tuba3_sus_' + n + '_v2_rr1*' for n in ('A#0', 'F1', 'D2')], .6), 'horn': ([BR + 'F Horn/sus/MOHorn_sus_' + n + '_v2_1*' for n in ('D2', 'F2', 'A2', 'C3')], 1.1),
}
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
NOTE = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}
def pitch(x, f):
  # the note in the name of the file (one octave lower than it is heard), the files of the piano are only numbered, always four half tones apart. Then the exact pitch close to it
  m = re.search(r'_([A-G]#?)(\d)_', f); near = 16.3516 * 2 ** ((NOTE[m[1]] + 12 * (int(m[2]) + 1)) / 12) if m else 27.5 * 2 ** ((int(re.search(r'(\d+)\.wav', f)[1]) * 2 + PIANO) / 12)
  a = max(0, min(np.argmax(np.abs(x)) + SR // 25, len(x) - 16384)); w = x[a:a + 16384]; w = (w - w.mean()) * np.hanning(len(w)); s = np.abs(np.fft.rfft(w, 1 << 18)); k = (1 << 18) / SR
  score = lambda f0: sum(s[int(round(f0 * h * k))] / h ** .5 for h in range(1, 7) if f0 * h < 15000); tries = near * 2 ** (np.arange(-60, 61) / 1200); v = [score(q) for q in tries]; return tries[int(np.argmax(v))]
def make(job):
  name, f, most, start, tone = job; x = load(f)[int(start * SR):]; a = np.abs(x); on = max(0, int(np.argmax(a > a.max() * {'crowd': 0, 'claps': 0, 'frog': .4, 'growl': .3, 'burp': .3, 'creak': .3, 'pencil': .3}.get(name, .06))) - 60); x = x[on:on + int(most * SR)].copy()
  hz = round(pitch(x, f), 2) if tone else 0; n = min(len(x) // 3, int(SR * (.5 if name in ('crowd', 'claps') else .25 * most))); x[-n:] *= np.linspace(1, 0, n) ** 1.5; x[:30] *= np.linspace(0, 1, 30)
  e = np.cumsum(x ** 2); end = np.searchsorted(e, e[-1] * .9997); x = x[:end + 400]; w = int(SR * .05); p = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, 'same').max()); x *= min(.25 / p, .95 / np.abs(x).max())
  mp3 = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '64k' if most > .8 else '80k', '-f', 'mp3', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
  return name, mp3, hz, f, len(x) / SR
jobs = []
for G, tone in ((FX, 0), (TONES, 1)):
  for k, (pats, most, *s) in G.items():
    fs = sorted({f for p in pats for f in glob.glob(SRC + '/' + p + ('' if p.endswith('*') else '.*'))}); print(k, len(fs)) if len(fs) < len(pats) else 0; jobs += [(k, f, most, s[0] if s else 0, tone) for f in fs]
done = list(ThreadPoolExecutor(4).map(make, jobs)); head = json.dumps([[n, len(m), h] for n, m, h, _, _ in done], separators=(',', ':')).encode()
out = os.path.join(os.path.dirname(__file__), '..', 'sounds'); os.makedirs(out, exist_ok=True); open(out + '/krakato.pack', 'wb').write(struct.pack('<I', len(head)) + head + b''.join(m for _, m, *_ in done))
for n, m, h, f, d in done:
  if h: print(n, h, os.path.basename(f), round(d, 2))
print(len(done), 'recordings', os.path.getsize(out + '/krakato.pack') // 1024, 'kB')
