"""Musique + bruitages de la vidéo promo (tout est synthétisé, aucun son externe). 120 BPM, 30 s."""
import sys, wave
import numpy as np

SR = 44100
DUR = 30.0
N = int(SR * DUR)
BEAT = 0.5
rng = np.random.default_rng(7)

L = np.zeros(N); R = np.zeros(N)       # musique
FX = np.zeros(N)                         # bruitages (mono, centre)


def add(buf, sig, t, gain=1.0):
    i = int(t * SR)
    if i >= N: return
    j = min(N, i + len(sig))
    buf[i:j] += sig[: j - i] * gain


def env(n, a=0.005, d=0.3):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
    return e


def hz(midi): return 440 * 2 ** ((midi - 69) / 12)


def lowpass(x, cut):
    # passe-bas simple (un pôle), appliqué deux fois
    a = np.exp(-2 * np.pi * cut / SR)
    y = np.empty_like(x); acc = 0.0
    for _ in range(2):
        acc = 0.0
        out = np.empty_like(x)
        for k in range(len(x)):
            acc = (1 - a) * x[k] + a * acc
            out[k] = acc
        x = out
    return x


# ── Instruments ───────────────────────────────────────────────────────────
def kick(gain=1.0):
    n = int(0.45 * SR); t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t * 7) + 0.3 * np.sin(ph * 2) * np.exp(-t * 25)
    click = rng.standard_normal(n) * np.exp(-t * 400) * 0.25
    return np.tanh((s + click) * 1.6) * gain


def clap():
    n = int(0.3 * SR); t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    e = np.zeros(n)
    for off in (0, 0.01, 0.02):
        e += np.where(t >= off, np.exp(-(t - off) * 60), 0)
    e += np.exp(-t * 14) * 0.5
    hp = noise - lowpass_fast(noise, 900)
    return hp * e * 0.5


def lowpass_fast(x, cut):
    # passe-bas par FFT (rapide)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cut) ** 4)
    return np.fft.irfft(X, len(x))


def hat(open_=False):
    n = int((0.25 if open_ else 0.06) * SR); t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    hp = noise - lowpass_fast(noise, 7000)
    return hp * np.exp(-t * (12 if open_ else 70)) * 0.22


def pluck(midi, dur=0.7, gain=0.35):
    """Koto stylisé : harmoniques qui s'éteignent vite + léger désaccord."""
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(midi)
    s = np.zeros(n)
    for h, a in [(1, 1), (2, 0.5), (3, 0.35), (4, 0.15), (5, 0.1)]:
        s += a * np.sin(2 * np.pi * f * h * t * (1 + 0.0015 * h)) * np.exp(-t * (4 + h * 3))
    s *= np.minimum(1, t / 0.002)
    return s * gain


def pad(midis, dur, gain=0.09):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for m in midis:
        f = hz(m)
        for det in (-0.004, 0, 0.004):
            ph = 2 * np.pi * f * (1 + det) * t
            s += np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)
    e = np.minimum(1, t / 0.25) * np.minimum(1, (dur - t) / 0.3)
    return s * e * gain / len(midis)


def bass(midi, dur, gain=0.32):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(midi)
    s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)
    e = np.minimum(1, t / 0.01) * np.exp(-t * 1.8) * np.minimum(1, (dur - t) / 0.02)
    return np.tanh(s * 1.3) * e * gain


# ── Bruitages ─────────────────────────────────────────────────────────────
def boom(gain=1.0):
    n = int(1.4 * SR); t = np.arange(n) / SR
    f = 38 + 70 * np.exp(-t * 12)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.8)
    noise = lowpass_fast(rng.standard_normal(n), 1800) * np.exp(-t * 9) * 0.5
    return np.tanh((s + noise) * 2) * gain


def whoosh(dur=0.45, up=True, gain=0.5):
    n = int(dur * SR); t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    # balayage de filtre : on mélange plusieurs passe-bandes
    k = t / dur if up else 1 - t / dur
    lo = lowpass_fast(noise, 600); mid = lowpass_fast(noise, 2500); hi = lowpass_fast(noise, 8000)
    s = lo * (1 - k) + (mid - lo) * np.sin(np.pi * k) * 1.4 + (hi - mid) * k
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    return s * e * gain


def riser(dur, gain=0.35):
    n = int(dur * SR); t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    k = t / dur
    s = (noise - lowpass_fast(noise, 400)) * k ** 2
    f = 200 + 900 * k ** 2
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25 * k ** 2
    return (lowpass_fast(s, 6000) + tone) * gain


def pop(gain=0.45, f0=900):
    n = int(0.09 * SR); t = np.arange(n) / SR
    f = f0 * np.exp(-t * 28) + 220
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 40) * gain


def coin(gain=0.3, base=1975.5):
    n = int(0.55 * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * base * t) * np.exp(-t * 9)
    s2 = np.where(t > 0.07, np.sin(2 * np.pi * base * 1.335 * t) * np.exp(-(t - 0.07) * 7), 0)
    return (s + s2) * gain


def ding(gain=0.3):
    n = int(0.9 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1318.5 * t) + 0.5 * np.sin(2 * np.pi * 1760 * t)) * np.exp(-t * 6) * gain


def tick(gain=0.2):
    n = int(0.03 * SR); t = np.arange(n) / SR
    return rng.standard_normal(n) * np.exp(-t * 300) * gain


def glitch(dur=0.3, gain=0.35):
    n = int(dur * SR)
    s = np.repeat(rng.uniform(-1, 1, n // 220 + 1), 220)[:n]
    s *= np.sign(np.sin(2 * np.pi * 60 * np.arange(n) / SR))
    return s * gain * np.linspace(1, 0.2, n)


def stamp(gain=0.8):
    return boom(0.6) * 0.6 * gain + np.pad(clap() * 1.4, (0, int(1.4 * SR) - int(0.3 * SR)))[: int(1.4 * SR)] * gain


# ── Arrangement ───────────────────────────────────────────────────────────
# Gamme « In » (japonaise) en la : A Bb D E F
SCALE = [57, 58, 62, 64, 65, 69, 70, 74, 76, 77]
CHORDS = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 57, 59]]   # Am, F, Dm, Esus4
ROOTS = [45, 41, 38, 40]

def section_on(t):
    if t < 2.5: return "hook"
    if 16.6 <= t < 19.5: return "soir"
    if t >= 29.0: return "fin"
    return "beat"

# Accroche : nappe sombre + impacts
add(L, pad([45, 52, 57], 2.5, 0.07), 0); add(R, pad([45, 52, 57], 2.5, 0.07), 0)
add(L, riser(1.0, 0.45), 1.5); add(R, riser(1.0, 0.45), 1.5)

bar_t = 2.5
while bar_t < 29.0:
    ci = int(((bar_t - 2.5) / 2.0)) % 4
    sec = section_on(bar_t)
    # nappe + basse sur 2 s (une mesure)
    p = pad(CHORDS[ci], 2.0, 0.08 if sec == "beat" else 0.12)
    add(L, p, bar_t); add(R, p, bar_t)
    if sec == "beat":
        for b in range(4):
            tb = bar_t + b * BEAT
            if tb >= 29.0: break
            add(L, kick(0.9), tb); add(R, kick(0.9), tb)
            if b in (1, 3):
                c = clap(); add(L, c, tb, 0.9); add(R, c, tb, 0.9)
            add(L, hat(), tb, 0.8); add(R, hat(), tb + 0.004, 0.8)
            add(L, hat(open_=(b == 3)), tb + 0.25, 0.9); add(R, hat(open_=(b == 3)), tb + 0.254, 0.9)
            if b == 2:  # petit kick fantôme
                add(L, kick(0.45), tb + 0.375); add(R, kick(0.45), tb + 0.375)
        bb = bass(ROOTS[ci], 0.75); add(L, bb, bar_t); add(R, bb, bar_t)
        bb = bass(ROOTS[ci], 0.5); add(L, bb, bar_t + 0.75); add(R, bb, bar_t + 0.75)
        bb = bass(ROOTS[ci] + 12, 0.45); add(L, bb, bar_t + 1.5); add(R, bb, bar_t + 1.5)
    else:  # le soir : demi-tempo, plus doux
        add(L, kick(0.6), bar_t); add(R, kick(0.6), bar_t)
        bb = bass(ROOTS[ci], 1.9, 0.25); add(L, bb, bar_t); add(R, bb, bar_t)
    # mélodie koto (croches), motif fixe et répétitif
    motif = [0, 2, 3, 4, 3, 2, 5, 4] if ci % 2 == 0 else [4, 3, 2, 0, 1, 2, 3, 2]
    for k, deg in enumerate(motif):
        tk = bar_t + k * 0.25
        if tk >= 29.0: break
        if sec == "beat" and k % 2 == 1 and ci == 3: continue
        note = SCALE[deg + (2 if sec == "soir" else 0)] + 12
        pl = pluck(note, 0.8, 0.22 if sec == "beat" else 0.28)
        pan = 0.35 * np.sin(k)
        add(L, pl, tk, 1 - pan); add(R, pl, tk, 1 + pan)
    bar_t += 2.0

# riser avant le soir et avant la fin
add(L, riser(1.0, 0.3), 15.6); add(R, riser(1.0, 0.3), 15.6)
add(L, riser(1.0, 0.4), 18.5); add(R, riser(1.0, 0.4), 18.5)
add(L, riser(1.0, 0.45), 25.5); add(R, riser(1.0, 0.45), 25.5)
# accord final
fin = pad([57, 64, 69, 72], 1.0, 0.14); add(L, fin, 29.0); add(R, fin, 29.0)
add(L, pluck(81, 1.0, 0.3), 29.0); add(R, pluck(81, 1.0, 0.3), 29.0)

# ── Bruitages, calés sur l'image ──────────────────────────────────────────
for t0 in (0.02, 0.47, 0.95): add(FX, boom(0.75), t0)
add(FX, ding(0.35), 1.25)
add(FX, glitch(0.3, 0.3), 2.28)
add(FX, boom(0.7), 2.5)
# tic-tac du minuteur qui accélère
tt = 2.8
while tt < 5.15:
    add(FX, tick(0.16), tt); tt += max(0.06, 0.28 - (tt - 2.8) * 0.1)
add(FX, boom(0.6), 5.2)
for i in range(10): add(FX, coin(0.16, 1975.5 * (1 + 0.06 * (i % 3))), 5.2 + i * 0.045)
add(FX, whoosh(0.35, True, 0.45), 6.2)
for t0, g in ((6.85, 0.4), (7.55, 0.5), (8.25, 0.7)):
    add(FX, boom(g), t0); add(FX, coin(0.22), t0 + 0.05)
add(FX, stamp(0.5), 8.6)
add(FX, whoosh(0.4, True, 0.55), 9.2)
for i in range(16): add(FX, pop(0.35, 700 + (i % 4) * 120), 10.0 + i * 0.375 + 0.2)
add(FX, whoosh(0.5, False, 0.3), 16.3)
add(FX, ding(0.3), 16.6)
add(FX, whoosh(0.3, True, 0.5), 19.3)
for i in range(6): add(FX, boom(0.45), 19.5 + i * (3.5 / 6)); add(FX, whoosh(0.18, True, 0.25), 19.5 + i * (3.5 / 6) - 0.12)
add(FX, whoosh(0.4, True, 0.5), 22.75)
for i in range(6): add(FX, pop(0.35, 1000), 23.4 + i * 0.25)
add(FX, boom(1.0), 26.5)
add(FX, stamp(0.7), 27.5)
add(FX, coin(0.25), 28.2); add(FX, pop(0.4, 1200), 28.2)

# ── Mixage ────────────────────────────────────────────────────────────────
def reverb(x, wet=0.18):
    n = int(1.6 * SR); t = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-t * 3.2)
    ir = lowpass_fast(ir, 5000); ir /= np.sqrt(np.sum(ir ** 2))
    size = len(x) + n
    y = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)[: len(x)]
    return x + wet * y

L = reverb(L); R = reverb(R); FXr = reverb(FX, 0.1)

# piste de voix éventuelle : on baisse la musique quand la voix parle
duck = np.ones(N)
if len(sys.argv) > 2:
    import subprocess
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", sys.argv[2], "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True).stdout
    v = np.frombuffer(raw, dtype=np.float32)[:N]
    lvl = np.convolve(np.abs(v), np.ones(4410) / 4410, mode="same")
    duck[: len(lvl)] = 1 - 0.45 * np.clip(lvl / (lvl.max() * 0.25 + 1e-9), 0, 1)

music_gain = 0.55
outL = L * music_gain * duck + FXr * 0.8
outR = R * music_gain * duck + FXr * 0.8
fade = np.minimum(1, (DUR - np.arange(N) / SR) / 0.6)
outL *= fade; outR *= fade
peak = max(np.abs(outL).max(), np.abs(outR).max())
outL = np.tanh(outL / peak * 1.25) * 0.89; outR = np.tanh(outR / peak * 1.25) * 0.89

st = (np.stack([outL, outR], 1) * 32767).astype(np.int16)
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())
print("ok", st.shape)
