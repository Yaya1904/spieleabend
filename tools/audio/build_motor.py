# Baut nahtlose Motor-Schleifen aus Aufnahmen: ruhigste Stelle suchen, Länge auf die Periode des Motors abstimmen,
# Ende in den Anfang überblenden, vorn und hinten 0,15 s Vor-/Nachlauf anhängen (MP3-Versatz stört dann nicht), Mono-MP3.
# Aufruf: python3 build_motor.py <Kandidaten-Ordner> <Ziel sounds/neu> [Tabelle.json]
# Im Spiel: loopStart = 0,075 s, loopEnd = 0,075 s + Länge (steht in der Tabelle).
import subprocess, sys, os, csv, json, numpy as np
ROOT, OUT = sys.argv[1], sys.argv[2]; SR = 44100; ROLL = 0.15
# Platz: [Quelle, …]; Quelle = Kennung oder (Kennung, {len: Wunschlänge s, at: Startsekunde fest, rate})
SEL = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else {}
man = list(csv.DictReader(open(os.path.join(ROOT, 'manifest.csv'), encoding='utf-8-sig')))
def col(r, *names):
    for n in names:
        if n in r and r[n]: return r[n]
    return ''
def find(key):
    r = next((m for m in man if key in os.path.basename(col(m, 'file', 'datei'))), None)
    if not r: raise SystemExit('fehlt: ' + key)
    return os.path.join(ROOT, col(r, 'file', 'datei').replace('\\', '/')), r
def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)
def loopify(x, o):
    want = o.get('len', 3.0); X = int(0.08 * SR); n = int(0.05 * SR)
    want = min(want, len(x) / SR - 0.6)
    if want < 0.8: return None
    fr = np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1) + 1e-12)
    W = int((want + 0.35) / 0.05) + 1; best = None
    if 'at' in o: s = int(o['at'] * SR)
    else:
        for i in range(2, len(fr) - W - 1):  # ruhigste Stelle: Pegel schwankt am wenigsten, aber nicht die leiseste Ecke
            seg = fr[i:i + W]; cv = seg.std() / (seg.mean() + 1e-9) + 0.3 * max(0, 1 - seg.mean() / (np.median(fr) + 1e-9))
            if best is None or cv < best[0]: best = (cv, i)
        s = best[1] * n
    s = max(s, X + 1)
    # Ende so wählen, dass das Stück danach klingt wie der Anfang (Motor-Periode trifft sich)
    ref = x[s:s + int(0.12 * SR)]; e0 = s + int((want - 0.25) * SR); e1 = min(len(x) - len(ref) - 1, s + int((want + 0.25) * SR)); bc = None
    for e in range(e0, e1, 8):
        c = np.dot(ref, x[e:e + len(ref)]) / (np.linalg.norm(ref) * np.linalg.norm(x[e:e + len(ref)]) + 1e-9)
        if bc is None or c > bc[0]: bc = (c, e)
    e = bc[1]; body = x[s:e].copy(); w = np.sin(np.linspace(0, np.pi / 2, X)) ** 2
    body[-X:] = body[-X:] * (1 - w) + x[s - X:s] * w  # Ende läuft in das hinein, was vor dem Anfang lag
    R = int(ROLL * SR); y = np.concatenate([body[-R:], body, body[:R]])
    # Rumpeln unter 25 Hz weg, Pegel: RMS -20 dBFS, Spitze höchstens -1,5 dBFS
    Y = np.fft.rfft(y); f = np.fft.rfftfreq(len(y), 1 / SR); Y[f < 25] = 0; y = np.fft.irfft(Y, len(y))
    g = 10 ** (-20 / 20) / (np.sqrt((y ** 2).mean()) + 1e-9); g = min(g, 10 ** (-1.5 / 20) / (np.abs(y).max() + 1e-9))
    seg = fr[s // n:e // n]
    return (y * g).astype(np.float32), len(body) / SR, s / SR, bc[0], seg.std() / (seg.mean() + 1e-9)
rows = []; table = {}
for slot, srcs in SEL.items():
    table[slot] = []; k = 0
    for sdef in srcs:
        key, o = (sdef, {}) if isinstance(sdef, str) else (sdef[0], sdef[1])
        f, r = find(key); res = loopify(load(f), o)
        if res is None: print('zu kurz:', key); continue
        y, L, at, corr, cv = res; k += 1; nm = f'{slot}_n{k}'; wav = f'/tmp/{nm}.wav'
        subprocess.run(['ffmpeg', '-v', 'quiet', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', wav], input=y.tobytes())
        subprocess.run(['ffmpeg', '-v', 'quiet', '-y', '-i', wav, '-c:a', 'libmp3lame', '-b:a', '112k', '-ac', '1', os.path.join(OUT, nm + '.mp3')]); os.remove(wav)
        title = col(r, 'title', 'titel')
        table[slot].append([nm, title[:40], round(L, 4)]); rows.append((nm, title, col(r, 'author', 'autor'), col(r, 'license', 'lizenz'), col(r, 'page_url', 'url')))
        print(f'{nm:18s} L={L:5.2f}s ab {at:5.1f}s  Passung {corr:4.2f}  Schwankung {cv:4.2f}  {title[:50]}')
json.dump(table, open('/tmp/motor_table.json', 'w'), ensure_ascii=False)
json.dump(rows, open('/tmp/motor_rows.json', 'w'), ensure_ascii=False)
print(len(rows), 'Schleifen')
