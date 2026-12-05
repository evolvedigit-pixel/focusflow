"""Voix off expressive : Piper + intonation dessinée à la main (hauteur, volume, pauses) mot par mot.

Pour chaque mot : (hauteur au début, hauteur à la fin) en demi-tons, gain en dB, pause avant (s).
"""
import json, os, subprocess, sys, wave
import numpy as np
from piper import PiperVoice, SynthesisConfig

SR = 22050
SR_OUT = 44100
EXPAND = float(os.environ.get("EXPAND", "1.7"))
DUR = 30.0

# créneau (début), vitesse (length_scale : < 1 = plus rapide), mots : (texte, demi-tons début, fin, gain dB, pause avant)
LINES = [
    (0.05, 0.80, [("Tu", 0, 0, 0, 0), ("procrastine", 3, 1, 3, 0), ("encore", 0, 8, 6, 0), ("?", 8, 8, 0, 0)]),
    (2.6, 0.84, [("Lance", 5, 2, 5, 0), ("une", -2, -2, -2, 0), ("session", 0, -1, 0, 0), ("de", -3, -3, -3, 0), ("focus…", 1, 6, 3, 0)]),
    (4.7, 0.84, [("…et", -2, -2, -2, 0), ("gagne", 6, 4, 6, 0), ("des", -1, -1, -1, 0), ("pièces", 5, -4, 5, 0), ("!", -4, -4, 0, 0)]),
    (6.6, 0.82, [("Plus", 4, 2, 3, 0), ("tu", -1, -1, -1, 0), ("restes", -2, -1, -1, 0), ("concentré,", 1, 6, 2, 0),
                 ("plus", 6, 4, 6, 0.14), ("tu", 0, 0, 0, 0), ("gagnes", 5, -5, 6, 0)]),
    (9.7, 0.84, [("Avec", 0, 0, 0, 0), ("tes", -2, -2, -2, 0), ("pièces,", 1, 5, 2, 0), ("construis", 5, 3, 5, 0.1),
                 ("ton", -2, -2, -2, 0), ("jardin", 2, 1, 2, 0), ("japonais", 6, -4, 6, 0)]),
    (12.8, 0.86, [("Place", 5, 3, 5, 0), ("chaque", -1, -1, -1, 0), ("élément", -2, 0, -1, 0), ("où", 4, 4, 3, 0.08), ("tu", -1, -1, -1, 0), ("veux", 6, -4, 6, 0)]),
    (16.7, 0.98, [("Et", -3, -3, -3, 0), ("le", -3, -3, -3, 0), ("soir…", -4, 2, -1, 0), ("il", -1, -1, 0, 0.35), ("s'illumine", 7, -1, 5, 0)]),
    (19.6, 0.86, [("Cerisiers,", -1, 2, 1, 0), ("temples,", 0, 3, 2, 0.06), ("pagodes,", 1, 5, 3, 0.06), ("château…", 7, 2, 6, 0.06)]),
    (23.2, 0.82, [("Tâches,", 0, 2, 1, 0), ("habitudes,", 0, 3, 2, 0.05), ("classement", 1, 5, 3, 0.05), (":", 5, 5, 0, 0),
                  ("tout", 6, 5, 6, 0.14), ("est", -1, -1, -1, 0), ("là", 4, -5, 6, 0), (".", -5, -5, 0, 0)]),
    (26.7, 0.86, [("Kanne-zène.", 5, -1, 6, 0), ("C'est", -1, -1, -1, 0.16), ("gratuit.", 7, -2, 6, 0), ("Lien", 5, 3, 5, 0.2), ("en", -1, -1, -1, 0), ("bio", 7, 2, 7, 0), ("!", 2, 2, 0, 0)]),
]

model, speaker, out = sys.argv[1], sys.argv[2], sys.argv[3]
voice = PiperVoice.load(model)
spk = None if speaker == "-" else int(speaker)


def synth(text, ls):
    cfg = SynthesisConfig(speaker_id=spk, length_scale=ls, noise_scale=0.75, noise_w_scale=0.9)
    a = np.concatenate([c.audio_float_array for c in voice.synthesize(text, cfg)])
    return a.astype(np.float32)


def trim(a, thr=0.012):
    idx = np.where(np.abs(a) > thr)[0]
    return a[max(0, idx[0] - 200): idx[-1] + 400] if len(idx) else a


def f0_track(a, sr=SR, hop=256, win=1024, fmin=70, fmax=420):
    """Suivi de hauteur simple (autocorrélation normalisée). Renvoie f0 (Hz, 0 = non voisé) par trame."""
    out = []
    lo, hi = int(sr / fmax), int(sr / fmin)
    for s in range(0, len(a) - win, hop):
        x = a[s:s + win] * np.hanning(win)
        if np.sqrt(np.mean(x ** 2)) < 0.01: out.append(0); continue
        r = np.correlate(x, x, "full")[win - 1:]
        r /= r[0] + 1e-9
        k = lo + np.argmax(r[lo:hi])
        out.append(sr / k if r[k] > 0.45 else 0)
    return np.array(out)


def st_std(f0):
    v = f0[f0 > 0]
    return float(np.std(12 * np.log2(v / np.median(v)))) if len(v) > 5 else 0.0


track = np.zeros(int(SR_OUT * DUR), dtype=np.float32)
report = {"lines": [], "durations": []}
plain_all, expr_all = [], []
for li, (start, ls, words) in enumerate(LINES):
    texts = [w[0] for w in words]
    full_text = " ".join(texts).replace(" ?", " ?").replace(" !", " !")
    full = trim(synth(full_text, ls))
    # limites des mots : durée des débuts de phrase, remise à l'échelle
    cum = []
    for k in range(1, len(words) + 1):
        pre = " ".join(texts[:k])
        if words[k - 1][0] in ("?", "!", ":", "."):
            cum.append(cum[-1] if cum else 0); continue
        cum.append(len(trim(synth(pre, ls))))
    scale = len(full) / max(cum[-1], 1)
    bounds = [0] + [min(len(full), int(c * scale)) for c in cum]
    bounds[-1] = len(full)
    # courbe de hauteur (demi-tons) et de gain, échantillon par échantillon (trames de 10 ms)
    step = SR // 100
    n_fr = len(full) // step + 1
    pitch = np.zeros(n_fr); gain = np.zeros(n_fr)
    for wi, (txt, p0, p1, g, _) in enumerate(words):
        a, b = bounds[wi] // step, max(bounds[wi] // step + 1, bounds[wi + 1] // step)
        pitch[a:b] = np.linspace(p0, p1, b - a); gain[a:b] = g
    # élargissement de la mélodie naturelle : les hauts plus hauts, les bas plus bas
    f0 = f0_track(full)
    v = f0 > 0
    if v.sum() > 5:
        stn = np.zeros(len(f0)); stn[v] = 12 * np.log2(f0[v] / np.median(f0[v]))
        idx = np.arange(len(f0))
        stn = np.interp(idx, idx[v], stn[v])
        tt = np.arange(n_fr) * step / 256
        nat = np.interp(tt, idx, stn)
        pitch += np.clip((EXPAND - 1) * nat, -6, 6)
    pitch = np.clip(pitch, -6, 8)   # au-delà, la voix devient « dessin animé »
    # lissage pour éviter les sauts
    ker = np.ones(7) / 7
    pitch = np.convolve(np.pad(pitch, 3, mode="edge"), ker, "valid")
    gain = np.convolve(np.pad(gain, 3, mode="edge"), ker, "valid")
    # application de la hauteur par rubberband piloté dans le temps
    src = f"{out}.l{li}.in.wav"; dst = f"{out}.l{li}.out.wav"; cmdf = f"{out}.l{li}.cmd"
    with wave.open(src, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(full, -1, 1) * 32767).astype(np.int16).tobytes())
    with open(cmdf, "w") as f:
        for i, st in enumerate(pitch[::2]):
            f.write(f"{i * 0.02:.2f} rubberband pitch {2 ** (st / 12):.4f};\n")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-af",
                    f"asendcmd=f={cmdf},rubberband=pitch={2 ** (pitch[0] / 12):.4f}:formant=preserved:pitchq=quality",
                    "-ar", str(SR), dst], check=True)
    with wave.open(dst) as w:
        y = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32767
    y = y[: len(full)]
    g_s = np.repeat(10 ** (gain / 20), step)[: len(y)]
    y = y * np.pad(g_s, (0, max(0, len(y) - len(g_s))), mode="edge")[: len(y)]
    # pauses dramatiques avant certains mots
    pieces, last = [], 0
    for wi, w_ in enumerate(words):
        if w_[4] > 0 and bounds[wi] > last:
            pieces.append(y[last:bounds[wi]]); pieces.append(np.zeros(int(w_[4] * SR), np.float32)); last = bounds[wi]
    pieces.append(y[last:])
    y = np.concatenate(pieces)
    plain_all.append(full); expr_all.append(y)
    # rééchantillonnage 44,1 kHz et placement
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                          "-ar", str(SR_OUT), "-f", "f32le", "-"], input=y.astype(np.float32).tobytes(), capture_output=True).stdout
    s = np.frombuffer(raw, np.float32)
    st0 = int(start * SR_OUT); e = min(len(track), st0 + len(s))
    track[st0:e] += s[: e - st0]
    d = len(s) / SR_OUT
    report["durations"].append(round(d, 2))
    report["lines"].append({"text": full_text, "dur": round(d, 2), "plain_st_std": round(st_std(f0_track(full)), 2), "expr_st_std": round(st_std(f0_track(y)), 2)})
    for fn in (src, dst, cmdf): os.remove(fn)

pa, ea = np.concatenate(plain_all), np.concatenate(expr_all)
report["plain_total_st_std"] = round(st_std(f0_track(pa)), 2)
report["expr_total_st_std"] = round(st_std(f0_track(ea)), 2)
import pickle
pickle.dump([(f0_track(p_), f0_track(e_)) for p_, e_ in zip(plain_all, expr_all)], open(out + ".f0.pkl", "wb"))
np.clip(track, -1, 1).tofile(out + ".raw")
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(SR_OUT), "-ac", "1", "-i", out + ".raw",
                "-af", "highpass=f=90,equalizer=f=3200:t=q:w=1.2:g=3,equalizer=f=250:t=q:w=1:g=-2,acompressor=threshold=-22dB:ratio=3:attack=8:release=120:makeup=2,loudnorm=I=-15:TP=-1.5:LRA=11",
                "-ar", str(SR_OUT), out], check=True)
os.remove(out + ".raw")
print(json.dumps(report, ensure_ascii=False, indent=1))
