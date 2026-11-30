"""Render the original Scoundrel playlist with Python, numpy and lameenc."""

from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
import lameenc
import numpy as np

out = Path(__file__).resolve().parents[1] / "assets" / "music"

sr = 44100
rng = np.random.default_rng(27061)
tau = 2 * np.pi


def time(s):
    return np.arange(round(sr * s)) / sr


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def smooth_noise(t, rate):
    n = int(t[-1] * rate) + 3
    return np.interp(t, np.arange(n) / rate, rng.uniform(-1, 1, n))


def colored(t, low, high):
    n = len(t)
    size = 1 << (n - 1).bit_length()
    f = np.fft.rfftfreq(size, 1 / sr)
    shape = (1 - np.exp(-((f / low) ** 2))) * np.exp(-((f / high) ** 2))
    y = np.fft.irfft(np.fft.rfft(rng.normal(size=n), size) * shape, size)[:n]
    return y / (np.sqrt(np.mean(y * y)) + 1e-9)


def pluck(note, velocity=0.8, muted=False):
    f = hz(note)
    t = time(1.65 if muted else 3.35)
    pos = rng.uniform(0.165, 0.23)
    decay = (1.13 if muted else 2.15) * (195 / f) ** 0.21
    y = np.zeros(len(t))
    for detune, gain, delay in [(0, 0.59, 0), (rng.uniform(-4.0, 3.8), 0.41, 0.0047)]:
        tt = np.maximum(0, t - delay)
        course = f * 2 ** (detune / 1200)
        for k in range(1, min(33, int(8700 / f)) + 1):
            fk = course * k * np.sqrt(1 + 0.000018 * k * k)
            if fk > 8500:
                break
            harmonic = np.sin(np.pi * k * pos) / (k**1.38)
            body = (
                0.72 + 0.55 * np.exp(-(((fk - 335) / 135) ** 2)) + 0.45 * np.exp(-(((fk - 585) / 185) ** 2))
            )
            y += (
                gain
                * harmonic
                * body
                * np.sin(tau * fk * tt)
                * np.exp(-tt * (1 + 0.23 * k**0.85) / decay)
                * (1 - np.exp(-tt / 0.0023))
            )
    y += 0.031 * colored(t, 650, 4500) * np.exp(-t / 0.022) * (1 - np.exp(-t / 0.0015))
    return velocity * y * np.clip((t[-1] - t) / 0.16, 0, 1)


def bow(note, seconds, seed_shift=0):
    t = time(seconds)
    f = hz(note)
    vibrato = 0.0016 * np.sin(tau * (4.1 * t + 0.07 * t * t) + seed_shift) * (1 - np.exp(-t / 0.8))
    phase = tau * f * np.cumsum(1 + vibrato + 0.00095 * smooth_noise(t, 2.4)) / sr
    y = np.zeros(len(t))
    for k in range(1, 28):
        kh = k * f
        colour = (
            0.26
            + 0.72 * np.exp(-(((kh - 260) / 120) ** 2))
            + 0.55 * np.exp(-(((kh - 530) / 185) ** 2))
            + 0.15 * np.exp(-(((kh - 1050) / 280) ** 2))
        )
        y += colour * (1 if k % 2 else -0.62) * np.sin(k * phase + 0.27 * np.sin(0.5 * k)) / (k**1.08)
    y += 0.014 * colored(t, 350, 2400)
    env = (1 - np.exp(-t / 0.30)) * np.minimum(1, (t[-1] - t) / 0.44) ** 1.3
    return y * env * (0.83 + 0.14 * np.sin(tau * t * 0.43 + seed_shift) + 0.065 * smooth_noise(t, 5))


def drum(deep=True):
    t = time(1.3 if deep else 0.70)
    f = 57 if deep else 111
    head = sum(
        g * np.sin(tau * f * r * (t + 0.013 * (1 - np.exp(-t / 0.075)))) * np.exp(-t / tail)
        for r, g, tail in [(1, 1, 0.34), (1.47, 0.38, 0.19), (2.08, 0.26, 0.15), (2.58, 0.13, 0.09)]
    )
    return (
        (head + 0.23 * colored(t, 230, 1650) * np.exp(-t / 0.028))
        * (1 - np.exp(-t / 0.003))
        * np.minimum(1, (t[-1] - t) / 0.09)
    )


def bell(note, secs=2.4):
    t = time(secs)
    f = hz(note)
    return (
        sum(
            a * np.sin(tau * f * r * t) * np.exp(-t / tail)
            for r, a, tail in [(1, 1, 0.83), (2.01, 0.38, 0.56), (2.98, 0.15, 0.38), (4.13, 0.12, 0.24)]
        )
        * (1 - np.exp(-t / 0.003))
        * np.minimum(1, (t[-1] - t) / 0.18)
    )


def buffer(seconds):
    return np.zeros((round(seconds * sr), 2))


def place(dst, s, y, gain, pan):
    i = int(round(s * sr))
    n = min(len(y), len(dst) - i)
    a = (pan + 1) * np.pi / 4
    dst[i : i + n, 0] += gain * np.cos(a) * y[:n]
    dst[i : i + n, 1] += gain * np.sin(a) * y[:n]


def space(x, amount, seconds):
    # Early reflections followed by a diffuse stereo tail, darker with distance.
    t = time(seconds)
    size = 1 << (len(x) + len(t) - 1).bit_length()
    mix = x.copy()
    for ch in [0, 1]:
        white = rng.standard_normal(len(t))
        damped = np.convolve(white, np.hanning(19) / 9, "same")
        ir = (
            (0.28 * white * np.exp(-t / 0.15) + damped)
            * np.exp(-6.91 * t / seconds)
            * (1 - np.exp(-t / 0.049))
        )
        ir[t < 0.026] = 0
        ir *= 0.64 / np.sqrt(np.sum(ir * ir))
        for delay, g in [(0.032, 0.34), (0.049, 0.23), (0.077, 0.17), (0.123, 0.12)]:
            ir[round(sr * (delay + 0.008 * ch))] += g
        send = 0.72 * x[:, ch] + 0.28 * x[:, 1 - ch]
        mix[:, ch] += amount * np.fft.irfft(np.fft.rfft(send, size) * np.fft.rfft(ir, size), size)[: len(x)]
    return mix


def write(name, x, target):
    x -= x.mean(axis=0)
    x *= min(target / np.sqrt(np.mean(x * x)), 0.88 / np.max(np.abs(x)))
    x[:440] *= np.linspace(0, 1, 440)[:, None]
    x[-8820:] *= np.linspace(1, 0, 8820)[:, None]
    encoder = lameenc.Encoder()
    encoder.set_in_sample_rate(sr)
    encoder.set_channels(2)
    encoder.set_bit_rate(112)
    encoder.set_quality(2)
    audio = encoder.encode((x * 32767).round().astype("<i2").tobytes()) + encoder.flush()
    (out / name).write_bytes(audio)
    print(name, round(len(x) / sr, 2), "seconds", len(audio), "bytes", flush=True)


def render_overture():
    eighth = 60 / 54 / 3
    bar = 6 * eighth
    music = buffer(8 * bar + 2.5)
    # A spare, modal call and answer; the fifth bar answers on the flattened second.
    chords = [
        (38, 45, 53),
        (38, 48, 53),
        (34, 41, 50),
        (36, 43, 51),
        (39, 46, 55),
        (38, 45, 53),
        (33, 40, 49),
        (38, 45, 50),
    ]
    melodies = [
        [(2.5, 65, 0.48), (4, 64, 0.44), (5, 62, 0.64)],
        [(1, 57, 0.44), (3, 62, 0.59)],
        [(1.5, 65, 0.57), (3, 69, 0.53), (4.5, 67, 0.42)],
        [(0, 63, 0.62), (3.5, 60, 0.48)],
        [(1, 67, 0.53), (2.5, 70, 0.51), (4, 67, 0.56)],
        [(0, 65, 0.54), (2.5, 62, 0.68), (5, 57, 0.44)],
        [(1, 61, 0.55), (3, 64, 0.49), (4.5, 58, 0.43)],
        [(0, 62, 0.68), (3, 57, 0.34), (4, 62, 0.47)],
    ]
    for i, (root, fifth, third) in enumerate(chords):
        s = 0.16 + i * bar
        place(music, s, bow(root, bar + 0.43, i), 0.245, -0.17 + 0.04 * (i % 3))
        for beat, n, v in [
            (0, root + 12, 0.71),
            (1.5, fifth + 12, 0.42),
            (3, third, 0.58),
            (5, fifth + 12, 0.32),
        ]:
            if i % 3 == 1 and beat == 5:
                continue
            place(
                music, s + eighth * beat + 0.012 + rng.uniform(-0.011, 0.011), pluck(n, v, True), 0.32, -0.36
            )
        for beat, n, v in melodies[i]:
            place(music, s + beat * eighth + 0.027, pluck(n, v), 0.44, 0.30)
        if i in (2, 3, 5, 6):
            place(music, s + 0.15, bow(third, bar - 0.10, i + 1), 0.083, 0.47)
        if i in (0, 2, 4, 6, 7):
            place(music, s + 0.012, drum(), 0.17 if i != 4 else 0.22, -0.04)
        if i in (2, 4, 5, 6):
            place(music, s + 3 * eighth + 0.035, drum(False), 0.094, 0.23)
        if i in (3, 7):
            place(music, s + (0.5 if i == 3 else 0.02), bell(third + 12), 0.045, -0.53)
    write("the-first-deal.mp3", space(music, 0.35, 1.85), 0.119)


# Pitches in the room pieces are scale degrees, with 0 at the tonic.
# Each eight-bar phrase gets an answering phrase; the four sections develop
# the opening, move away from it, return in a different register and resolve.
@dataclass(frozen=True)
class Piece:
    slug: str
    tonic: int
    scale: tuple
    bpm: int
    pulses: int
    subdivision: int
    lead: str
    bass: tuple
    answers: tuple
    melody: tuple
    second: tuple
    beat: tuple
    bass_picks: tuple


minor = (0, 2, 3, 5, 7, 8, 10)
dorian = (0, 2, 3, 5, 7, 9, 10)
phrygian = (0, 1, 3, 5, 7, 8, 10)
pieces = [
    Piece(
        "the-briar-gate",
        43,
        dorian,
        76,
        6,
        2,
        "lute",
        (0, 3, 4, 0, 2, 5, 1, 4),
        (5, 2, 3, 0, 1, 4, 6, 0),
        ((4, 5, 4), (2, 1), (0, 2, 3), (1,), (4, 6), (7, 5, 3), (2, 3), (1, 0)),
        ((7, 8, 7), (5, 4), (6, 4, 3), (2,), (5, 6, 4), (3, 1), (2, 1, 4), (0,)),
        (0, 3.5),
        (0, 2, 4.5),
    ),
    Piece(
        "under-the-iron-court",
        40,
        phrygian,
        62,
        5,
        2,
        "viol",
        (0, 0, 1, 4, 0, 3, 1, 0),
        (3, 1, 0, 6, 2, 3, 1, 0),
        ((0, 1), (4,), (3, 2), (1, 0), (4, 3), (1,), (2, 1), (0,)),
        ((5,), (4, 1), (3, 4), (2,), (6, 5), (3, 2), (1, 4), (0,)),
        (0, 3),
        (0, 3),
    ),
    Piece(
        "a-lantern-of-glass",
        45,
        minor,
        70,
        6,
        2,
        "glass",
        (0, 2, 5, 3, 0, 6, 3, 4),
        (5, 3, 2, 6, 4, 5, 3, 0),
        ((7, 4), (2, 3, 4), (5,), (4, 2), (6, 4), (3, 1), (2, 4), (0,)),
        ((9, 7), (5, 6), (7, 4, 3), (5,), (8, 7, 5), (4, 2), (1, 2), (0,)),
        (0,),
        (0, 2.5, 4),
    ),
    Piece(
        "the-raven-stair",
        47,
        minor,
        83,
        8,
        2,
        "reed",
        (0, 4, 2, 6, 0, 3, 5, 4),
        (3, 6, 2, 4, 5, 1, 4, 0),
        ((2, 4, 3), (1, 0), (2, 3, 5, 4), (1,), (4, 7, 6), (4, 3), (5, 2, 1), (0,)),
        ((7, 8, 9), (6, 4, 3), (5, 4), (2, 1), (6, 7, 5), (4, 3, 1), (2, 4), (0,)),
        (0, 3.5, 6),
        (0, 1.5, 4, 6.5),
    ),
    Piece(
        "ashes-on-the-felt",
        41,
        dorian,
        54,
        6,
        3,
        "viol",
        (0, 3, 0, 6, 2, 3, 4, 0),
        (5, 4, 3, 2, 6, 1, 4, 0),
        ((4,), (2, 0), (1, 2), (0,), (3, 4), (5, 3), (2, 1), (0,)),
        ((7, 5), (3,), (6, 4), (2, 3), (5,), (1, 2), (4, 1), (0,)),
        (0,),
        (0, 3, 5),
    ),
    Piece(
        "the-last-door",
        38,
        phrygian,
        58,
        6,
        3,
        "lute",
        (0, 5, 3, 4, 1, 0, 4, 0),
        (3, 0, 1, 5, 3, 2, 4, 0),
        ((4, 2, 1), (0,), (3, 4), (2, 0), (5, 4, 3), (2,), (1, 4), (0,)),
        ((7, 6, 4), (5, 3), (2, 1, 0), (4,), (6, 5, 3), (2, 4), (1, 0), (0,)),
        (0, 3),
        (0, 1.5, 3, 5),
    ),
]


@lru_cache(maxsize=180)
def string_sample(note, short, course):
    return pluck(note, 1, short)


@lru_cache(maxsize=90)
def glass_sample(note):
    return bell(note)


def reed(note, seconds):
    t = time(seconds)
    phase = tau * hz(note) * np.cumsum(1 + 0.0015 * np.sin(tau * 4.6 * t) + 0.001 * smooth_noise(t, 2)) / sr
    breath = 0.013 * colored(t, 900, 3400)
    tone = np.sin(phase) + 0.26 * np.sin(2 * phase) + 0.17 * np.sin(3 * phase) + 0.055 * np.sin(5 * phase)
    return (
        (tone + breath)
        * (1 - np.exp(-t / 0.072))
        * np.minimum(1, (t[-1] - t) / 0.16)
        * (0.9 + 0.09 * smooth_noise(t, 3))
    )


def pitch(piece, degree, octave=0):
    register, index = divmod(degree, 7)
    return piece.tonic + 12 * (octave + register) + piece.scale[index]


def render_piece(piece, index):
    global rng
    rng = np.random.default_rng(3509 + 111 * index)
    string_sample.cache_clear()
    glass_sample.cache_clear()
    eighth = 60 / piece.bpm / piece.subdivision
    bar = eighth * piece.pulses
    mix = buffer(32 * bar + 2.6)
    drums = [drum(), drum(False)]
    for i in range(32):
        section, measure = divmod(i, 8)
        alternate = section in (1, 3)
        degree = (piece.answers if alternate else piece.bass)[measure]
        line = (piece.second if alternate else piece.melody)[measure]
        if section == 3 and measure >= 6:
            degree = (4, 0)[measure - 6]
            line = ((2, 1), (0,))[measure - 6]
        start = 0.12 + i * bar
        root = pitch(piece, degree)
        # The return is fuller, then the last two bars leave room for the cadence.
        intensity = (0.84, 1.0, 1.08, 0.93)[section] * (0.82 if i >= 30 else 1)
        place(mix, start, bow(root, bar + 0.23, i * 0.63), 0.175 * intensity, -0.22)
        if (section == 2 and measure % 2 == 0) or (alternate and measure in (2, 5)):
            place(mix, start + 0.11, bow(pitch(piece, degree + 2, 1), bar * 0.87, i + 0.3), 0.072, 0.48)
        for j, beat in enumerate(piece.bass_picks):
            if i == 31 and j > 0:
                continue
            n = pitch(piece, degree + (0, 4, 2, 4)[j], 1 if j % 2 == 0 else 0)
            place(
                mix,
                start + beat * eighth + 0.015 + rng.uniform(-0.009, 0.009),
                string_sample(n, True, j % 2),
                (0.25 if j == 0 else 0.17) * intensity,
                -0.39,
            )
        pickup = (0.5, 1, 0, 1.5)[(measure + index) % 4] if len(line) < 4 else 0.5
        spacing = (piece.pulses - pickup - 0.35) / len(line)
        for j, step in enumerate(line):
            onset = start + (pickup + j * spacing) * eighth + 0.025
            duration = max(0.36, spacing * eighth * 0.92)
            n = pitch(piece, step, 1)
            if piece.lead == "viol":
                voice = bow(n, duration + 0.16, i + j)
                gain = 0.194
            elif piece.lead == "reed":
                voice = reed(n, duration)
                gain = 0.134
            elif piece.lead == "glass":
                voice = 0.72 * string_sample(n, False, j % 2)
                place(mix, onset + 0.008, glass_sample(n + 12), 0.047 if j == 0 else 0.029, 0.42)
                gain = 0.32
            else:
                voice = string_sample(n, False, j % 2)
                gain = 0.34
            place(mix, onset, voice, gain * intensity * (1 if j == 0 else 0.84), 0.21)
            if section == 2 and measure in (2, 4, 6) and j == 0:
                place(mix, onset + 0.023, string_sample(pitch(piece, step - 2, 1), False, 1), 0.118, 0.51)
        for j, beat in enumerate(piece.beat):
            if (measure % 2 and section == 0) or (j and section in (0, 3)) or i == 31:
                continue
            place(
                mix,
                start + eighth * beat + 0.014,
                drums[int(j > 0)],
                (0.127 if j == 0 else 0.068) * intensity,
                -0.09,
            )
        if piece.lead != "glass" and measure == 7 and section in (1, 3):
            place(mix, start + 0.09, glass_sample(pitch(piece, 0, 2)), 0.034, 0.56)
    write(piece.slug + ".mp3", space(mix, 0.31, 1.6), 0.111)


if __name__ == "__main__":
    out.mkdir(parents=True, exist_ok=True)
    render_overture()
    sr = 32000
    for index, piece in enumerate(pieces):
        render_piece(piece, index)
