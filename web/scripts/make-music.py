"""Synthesises the background track for the Haveli video.

Original, generated entirely from code (no samples), so there is nothing to
license: a tanpura-style drone, a plucked-string melody in raga Yaman, soft
hand-drum pulses and a light reverb.

    python3 scripts/make-music.py public/templates/haveli/music.wav
"""
import sys, wave
import numpy as np

SR = 44100
rng = np.random.default_rng(7)
BEAT = 0.72  # seconds
LENGTH = 132.0  # seconds; the video fades it out wherever it ends

SA = 146.83  # D3
# Raga Yaman: S R G M(tivra) P D N
SCALE = [0, 2, 4, 6, 7, 9, 11]

def freq(degree, octave=0):
    o, d = divmod(degree, 7)
    return SA * 2 ** (octave + o + SCALE[d] / 12)

def pluck(f, dur, bright=0.5, decay=0.996):
    """Karplus-Strong plucked string."""
    n = int(SR * dur)
    period = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, period)
    # soften the excitation
    for _ in range(int((1 - bright) * 6)):
        buf = 0.5 * (buf + np.roll(buf, 1))
    out = np.empty(n)
    for i in range(0, n, period):
        chunk = min(period, n - i)
        out[i:i + chunk] = buf[:chunk]
        buf = decay * 0.5 * (buf + np.roll(buf, 1))
    env = np.minimum(1, np.arange(n) / (0.004 * SR))
    return out * env

def drum(f, dur=0.35, drop=1.6):
    t = np.arange(int(SR * dur)) / SR
    sweep = f * (1 + (drop - 1) * np.exp(-t * 28))
    tone = np.sin(2 * np.pi * np.cumsum(sweep) / SR) * np.exp(-t * 11)
    click = rng.uniform(-1, 1, t.size) * np.exp(-t * 180) * 0.25
    return tone + click

track = np.zeros((int(SR * (LENGTH + 6)), 2))

def add(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    j = min(i + sig.size, track.shape[0])
    left, right = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    track[i:j, 0] += sig[: j - i] * gain * left
    track[i:j, 1] += sig[: j - i] * gain * right

# Drone: Pa, Sa', Sa', Sa over and over
t = 0.0
drone = [(4, -1), (0, 0), (0, 0), (0, -1)]
k = 0
while t < LENGTH:
    d, o = drone[k % 4]
    add(pluck(freq(d, o), 4.5, bright=0.85, decay=0.9985), t, 0.16, pan=-0.3 + 0.2 * (k % 2))
    t += BEAT * (1.0 if k % 4 else 1.5)
    k += 1

# Melody: (degree, beats). Degrees are steps of the scale; 7 = upper Sa.
phrases = [
    [(6, 1), (1 + 7, 1), (2 + 7, 2), (1 + 7, 1), (7, 1), (6, 2)],
    [(2, 1), (3, 1), (4, 2), (3, 1), (2, 1), (1, 1), (0, 3)],
    [(4, 1), (5, 1), (6, 1), (7, 3), (6, 1), (5, 1), (4, 2)],
    [(2, 1), (3, 1), (5, 1), (6, 1), (7, 2), (1 + 7, 1), (7, 3)],
    [(2 + 7, 2), (1 + 7, 1), (7, 1), (6, 1), (5, 1), (4, 2), (3, 1), (2, 3)],
    [(4, 1), (3, 1), (2, 1), (1, 1), (0, 2), (-1, 1), (0, 4)],
]
t = BEAT * 6
p = 0
while t < LENGTH - 6:
    for degree, beats in phrases[p % len(phrases)]:
        dur = beats * BEAT
        note = pluck(freq(degree, 1), dur * 2.4 + 0.6, bright=0.55, decay=0.9955)
        add(note, t + rng.uniform(-0.012, 0.012), 0.34, pan=0.15)
        # a quiet octave shimmer on long notes
        if beats >= 2:
            add(pluck(freq(degree, 2), dur * 1.6, bright=0.9, decay=0.993), t + 0.02, 0.07, pan=0.45)
        t += dur
    t += BEAT * 2
    p += 1

# Hand drum: a gentle 8-beat cycle that enters after the first phrase
pattern = [(0, 78, 0.5), (1, 240, 0.16), (2, 240, 0.2), (3, 96, 0.3), (4, 78, 0.42), (5, 240, 0.16), (6, 300, 0.2), (7, 240, 0.14), (6.5, 300, 0.12)]
bar = 0
while bar * 8 * BEAT < LENGTH:
    start = bar * 8 * BEAT
    if start > BEAT * 14:
        for beat, f, g in pattern:
            add(drum(f, drop=1.5 if f < 120 else 1.15), start + beat * BEAT, g * 0.55, pan=-0.1 if f < 120 else 0.25)
    bar += 1

# Reverb: convolve with decaying noise (FFT)
ir_t = np.arange(int(SR * 2.2)) / SR
wet = np.zeros_like(track)
for ch in range(2):
    ir = rng.normal(0, 1, ir_t.size) * np.exp(-ir_t * 3.0)
    n = track.shape[0] + ir.size - 1
    size = 1 << (n - 1).bit_length()
    conv = np.fft.irfft(np.fft.rfft(track[:, ch], size) * np.fft.rfft(ir, size), size)[: track.shape[0]]
    wet[:, ch] = conv / np.sqrt(ir.size) * 0.55
mix = (track + wet * 0.35)[: int(SR * LENGTH)]

fade = int(SR * 2.5)
mix[:fade] *= np.linspace(0, 1, fade)[:, None]
mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
mix = np.tanh(mix / np.abs(mix).max() * 1.6) * 0.89

with wave.open(sys.argv[1], "wb") as out:
    out.setnchannels(2)
    out.setsampwidth(2)
    out.setframerate(SR)
    out.writeframes((mix * 32767).astype(np.int16).tobytes())
