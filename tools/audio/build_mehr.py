# Baut weitere Varianten fürs Klang-Studio (zweite Runde, Plätze ohne bisherige Aufnahme): zuschneiden, ausblenden, Pegel angleichen, Mono-MP3.
# Aufruf: python3 build_mehr.py <Kandidaten-Ordner> <Ziel sounds/neu> <Auswahl.json>
# Auswahl.json: { Platz: [Länge in s, [Kennung | [Kennung, {cap, rate, skip, dbl}], …]] }; QUELLEN.md wird ergänzt, nicht neu geschrieben.
import subprocess, sys, os, glob, csv, json, numpy as np
ROOT, OUT = sys.argv[1], sys.argv[2]; SR = 44100
os.makedirs(OUT, exist_ok=True)
SEL = {k: (v[0], [s if isinstance(s, str) else (s[0], s[1]) for s in v[1]]) for k, v in json.load(open(sys.argv[3], encoding='utf8')).items()}
man = {}
for r in csv.DictReader(open(os.path.join(ROOT, 'manifest.csv'), encoding='utf-8-sig')):
    b = os.path.basename((r.get('file') or r['datei']).replace('\\', '/')); key = b.split('_')[0] if b.startswith('fs') else os.path.splitext(b)[0]
    man.setdefault(key, r)
def find(key):
    r = man.get(key) or next((v for k, v in man.items() if k.startswith(key)), None)
    if not r: raise SystemExit('fehlt: ' + key)
    return os.path.join(ROOT, (r.get('file') or r['datei']).replace('\\', '/')), r
def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()
def shape(x, cap, o):
    n = 441; fr = np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1) + 1e-12); db = 20 * np.log10(fr / fr.max())
    on = max(0, int(np.argmax(db > -25)) * n - int(0.006 * SR)) + int(o.get('skip', 0) * SR)
    x = x[on:]
    if o.get('rate'): idx = np.arange(0, len(x) - 1, o['rate']); x = np.interp(idx, np.arange(len(x)), x).astype(np.float32)
    cap = o.get('cap', cap); x = x[:int(cap * SR)].copy()
    # Ende: sobald der Pegel dauerhaft unter -45 dB fällt
    fr = np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1) + 1e-12); db = 20 * np.log10(fr / fr.max())
    last = len(db) - 1
    while last > 5 and db[last] < -45: last -= 1
    x = x[:min(len(x), (last + 6) * n)]
    fo = int(min(len(x) * 0.35, 0.25 * SR)); x[-fo:] *= np.linspace(1, 0, fo) ** 1.6; fi = int(0.003 * SR); x[:fi] *= np.linspace(0, 1, fi)
    if o.get('dbl'): d = int(o['dbl'] * SR); y = np.zeros(len(x) + d, np.float32); y[:len(x)] += x; y[d:] += x * 0.9; x = y
    # tiefes Rumpeln unter 30 Hz weg (ein Pol), Pegel: lauteste 150 ms auf -14 dBFS, Spitze höchstens -1 dBFS
    a = np.exp(-2 * np.pi * 30 / SR); y = np.empty_like(x); p = 0.0; q = 0.0
    xl = x.astype(np.float64); lp = np.empty_like(xl)
    for i in range(len(xl)): p = a * p + (1 - a) * xl[i]; lp[i] = p
    x = (xl - lp).astype(np.float32)
    w = int(0.15 * SR); e = np.convolve(x.astype(np.float64) ** 2, np.ones(min(w, len(x))) / min(w, len(x)), 'valid'); rms = np.sqrt(e.max())
    g = 10 ** (-14 / 20) / (rms + 1e-9); g = min(g, 10 ** (-1 / 20) / (np.abs(x).max() + 1e-9))
    return x * g
rows = []; table = {}
for slot, (cap, srcs) in SEL.items():
    table[slot] = []
    for k, s in enumerate(srcs, 1):
        key, o = (s, {}) if isinstance(s, str) else s
        f, r = find(key); x = shape(load(f), cap, o); nm = f'{slot}_n{k}'
        wav = f'/tmp/{nm}.wav'
        subprocess.run(['ffmpeg', '-v', 'quiet', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', wav], input=x.astype(np.float32).tobytes())
        subprocess.run(['ffmpeg', '-v', 'quiet', '-y', '-i', wav, '-c:a', 'libmp3lame', '-q:a', '4', '-ac', '1', os.path.join(OUT, nm + '.mp3')]); os.remove(wav)
        title = (r.get('title') or r['titel'])[:40] + (' ×2' if o.get('dbl') else '')
        table[slot].append([nm, title]); rows.append((slot, nm, (r.get('title') or r['titel']), (r.get('author') or r['autor']), (r.get('license') or r['lizenz']), (r.get('page_url') or r['url']), round(len(x) / SR, 2), round(20 * np.log10(np.abs(x).max() + 1e-9), 1)))
json.dump(table, open('/tmp/mehr_table.json', 'w'), ensure_ascii=False)
with open(os.path.join(OUT, 'QUELLEN.md'), 'a', encoding='utf8') as f:
    for r in rows: f.write(f'| {r[1]}.mp3 | {r[2]} | {r[3]} | {r[4]} | {r[5]} |\n')
for r in rows: print(f'{r[1]:16s} {r[6]:5.2f}s pk{r[7]:6.1f}  {r[2][:50]}')
print(len(rows), 'Dateien')
