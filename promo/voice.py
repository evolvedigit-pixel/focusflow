"""Génère la voix off phrase par phrase et la cale sur la vidéo (début de chaque sous-titre)."""
import subprocess, sys, wave
import numpy as np
from piper import PiperVoice, SynthesisConfig

SR_OUT = 44100
DUR = 30.0
# (début, fin du créneau, texte prononcé)
LINES = [
    (0.05, 2.3, "Tu procrastine encore ?"),
    (2.6, 4.6, "Lance une session de focus…"),
    (4.7, 6.4, "…et gagne des pièces !"),
    (6.6, 9.4, "Plus tu restes concentré, plus tu gagnes."),
    (9.7, 12.6, "Avec tes pièces, construis ton jardin japonais."),
    (12.8, 16.2, "Place chaque élément où tu veux."),
    (16.7, 19.3, "Et le soir… il s'illumine."),
    (19.6, 22.9, "Cerisiers, temples, pagodes, château…"),
    (23.2, 26.3, "Tâches, habitudes, classement : tout est là."),
    (26.7, 29.8, "Kanne-zène. C'est gratuit. Lien en bio !"),
]

model, speaker, out = sys.argv[1], sys.argv[2], sys.argv[3]
voice = PiperVoice.load(model)
cfg = SynthesisConfig(length_scale=0.86, noise_scale=0.6, noise_w_scale=0.7,
                      speaker_id=None if speaker == "-" else int(speaker))

track = np.zeros(int(SR_OUT * DUR), dtype=np.float32)
for i, (a, b, text) in enumerate(LINES):
    tmp = f"{out}.{i}.wav"
    with wave.open(tmp, "wb") as w:
        voice.synthesize_wav(text, w, syn_config=cfg)
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", tmp,
                          "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse",
                          "-f", "f32le", "-ac", "1", "-ar", str(SR_OUT), "-"], capture_output=True).stdout
    s = np.frombuffer(raw, dtype=np.float32)
    slot = b - a + 0.15
    d = len(s) / SR_OUT
    if d > slot:  # trop long : on accélère légèrement (sans changer la hauteur)
        tempo = min(1.35, d / slot)
        raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "f32le", "-ar", str(SR_OUT), "-ac", "1", "-i", "-",
                              "-af", f"atempo={tempo:.3f}", "-f", "f32le", "-"], input=s.tobytes(), capture_output=True).stdout
        s = np.frombuffer(raw, dtype=np.float32)
    print(f"{i}: {d:.2f}s créneau {slot:.2f}s -> {len(s)/SR_OUT:.2f}s  {text}")
    st = int(a * SR_OUT)
    e = min(len(track), st + len(s))
    track[st:e] += s[: e - st]

np.clip(track, -1, 1).tofile(out + ".raw")
# traitement « voix TikTok » : coupe-bas, présence, compression, volume normalisé
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(SR_OUT), "-ac", "1", "-i", out + ".raw",
                "-af", "highpass=f=90,equalizer=f=3200:t=q:w=1.2:g=3,equalizer=f=250:t=q:w=1:g=-2,acompressor=threshold=-20dB:ratio=4:attack=5:release=80:makeup=3,loudnorm=I=-15:TP=-1.5:LRA=7",
                "-ar", str(SR_OUT), out], check=True)
print("ok", out)
