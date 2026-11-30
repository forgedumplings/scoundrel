"""Render the dry, mono one-shots used to mix Scoundrel's duels. Requires numpy."""

import json
import wave
from pathlib import Path
import numpy as np

SR = 24000
TAU = 2 * np.pi
rng = np.random.default_rng(1783)
# Contact material, principal resonance, decay, and a character-specific gesture.
fighters = {
    "2c": ("edge", 1380, 0.065, "flick"),  # Thorn Sneak, curved dagger
    "3c": ("stone", 430, 0.060, "sling"),
    "4c": ("arrow", 790, 0.074, "shortbow"),
    "5c": ("axe", 565, 0.085, "chop"),
    "6c": ("shaft", 845, 0.081, "fork"),
    "7c": ("edge", 1580, 0.052, "paired"),
    "8c": ("wood", 185, 0.112, "maul"),
    "9c": ("arrow", 650, 0.095, "longbow"),
    "tc": ("shaft", 505, 0.088, "boar"),
    "jc": ("edge", 935, 0.103, "hook"),
    "qc": ("wood", 480, 0.137, "thorn"),
    "kc": ("axe", 327, 0.109, "hew"),
    "ac": ("shaft", 610, 0.124, "glaive"),
    "2s": ("edge", 1780, 0.061, "point"),  # Gutter Blade, stiletto
    "3s": ("edge", 1080, 0.076, "guard"),
    "4s": ("bolt", 715, 0.067, "crossbow"),
    "5s": ("iron", 388, 0.103, "flange"),
    "6s": ("shaft", 1050, 0.075, "pike"),
    "7s": ("edge", 1530, 0.090, "lunge"),
    "8s": ("iron", 360, 0.112, "chain"),
    "9s": ("arrow", 875, 0.089, "recurve"),
    "ts": ("axe", 434, 0.106, "poleaxe"),
    "js": ("edge", 1010, 0.076, "twins"),
    "qs": ("bronze", 546, 0.130, "raven"),
    "ks": ("edge", 486, 0.133, "greatsword"),
    "as": ("iron", 247, 0.118, "hammer"),
    "jk1": ("edge", 1250, 0.071, "jester"),
    "jk2": ("glass", 765, 0.144, "mirror"),
}
# Dark secondary modes keep the identity of each material at low volume.
modes = {
    "edge": (1, 1.51, 2.72, 3.9),
    "axe": (1, 1.86, 2.56),
    "shaft": (1, 1.94, 3.26),
    "iron": (1, 1.48, 2.23, 3.63),
    "wood": (1, 2.66, 4.04),
    "stone": (1, 2.38, 3.5),
    "arrow": (1, 2.85, 4.1),
    "bolt": (1, 1.88, 3.14),
    "glass": (1, 2.76, 4.55),
    "bronze": (1, 1.61, 2.57, 3.86),
}


def clock(duration):
    return np.arange(round(duration * SR)) / SR


def noise(t, low, high):
    freqs = np.fft.rfftfreq(len(t), 1 / SR)
    shape = (1 - np.exp(-((freqs / low) ** 2))) * np.exp(-((freqs / high) ** 2))
    v = np.fft.irfft(np.fft.rfft(rng.normal(size=len(t))) * shape, len(t))
    return v / (np.std(v) + 1e-8)


def ring(t, f, decay, ratios):
    y = np.zeros(len(t))
    for i, r in enumerate(ratios):
        y += np.sin(TAU * f * r * t + 0.13 * i) * np.exp(-t * (1 + 0.34 * i) / decay) / (1 + i) ** 1.17
    return y * (1 - np.exp(-t / 0.002))


def tap(t, low, high, decay):
    return noise(t, low, high) * (1 - np.exp(-t / 0.0018)) * np.exp(-t / decay)


def echo(sound, delay, gain):
    shift = round(delay * SR)
    return np.r_[np.zeros(shift), gain * sound[:-shift]]


def fighter(material, f, decay, gesture):
    t = clock(0.39)
    wooden = material in ("wood", "stone", "arrow", "shaft")
    impact = ring(t, f, decay * (0.52 if wooden else 0.82), modes[material])
    impact += 0.32 * tap(t, 230 if wooden else 700, 2400 if wooden else 3900, 0.018)
    if material in ("axe", "iron", "wood"):
        impact += 0.69 * ring(t, f * 0.36, 0.08, (1, 1.74))
    if material in ("arrow", "bolt"):
        impact += 0.58 * ring(t, f * 0.41, 0.034, (1, 2.9))
    # A light preparatory sound belongs to the attacker. Projectiles release
    # their strings or mechanism; heavy weapons drag more air than fine blades.
    duration = 0.08 + decay * 0.64
    swish = noise(t, 290 if wooden else 580, 1550 + f) * np.exp(
        -(((t - 0.45 * duration) / (0.26 * duration)) ** 2)
    )
    if gesture in ("shortbow", "longbow", "recurve", "crossbow"):
        string = {"shortbow": 238, "longbow": 143, "recurve": 196, "crossbow": 305}[gesture]
        swish = 0.79 * ring(t, string, 0.066, (1, 2, 3, 5)) + 0.15 * swish
        if gesture == "crossbow":
            swish += 0.64 * tap(t, 800, 3500, 0.012)
    elif gesture in ("flick", "point", "lunge"):
        swish *= np.exp(-t / 0.057)
    elif gesture in ("paired", "twins", "fork"):
        spacing = {"paired": 0.047, "twins": 0.078, "fork": 0.022}[gesture]
        impact += echo(impact, spacing, 0.58)
        swish += echo(swish, spacing * 0.84, 0.53)
    elif gesture == "chain":
        swish = 0.24 * swish
        for spacing, hz in [(0, 1350), (0.032, 1105), (0.073, 1530)]:
            link = 0.59 * ring(t, hz, 0.035, (1, 1.67, 2.82))
            swish += echo(link, spacing, 1) if spacing else link
        impact += echo(ring(t, 1225, 0.044, (1, 1.6)), 0.028, 0.52)
    elif gesture in ("mirror", "raven", "thorn", "jester"):
        f0 = {"mirror": 896, "raven": 312, "thorn": 270, "jester": 1585}[gesture]
        swish = 0.28 * swish + 0.42 * ring(t, f0, 0.09, (1, 1.5, 2.75))
        if gesture == "mirror":
            impact += echo(impact, 0.074, 0.35)
        if gesture == "thorn":
            impact += 0.34 * tap(t, 1150, 3800, 0.054)
        if gesture == "jester":
            impact += 0.25 * ring(t, 1870, 0.10, (1, 1.48))
    elif gesture == "hook":
        impact += echo(tap(t, 1100, 3600, 0.049), 0.038, 0.53)
    elif gesture == "sling":
        swish += 0.43 * ring(t, 340, 0.022, (1, 2.25))
    return swish, impact


def blades():
    # Rank, resonance in Hz, ring-down, second mode. Needle through greatsword.
    return [
        (2, 2070, 0.041, 2.25),
        (3, 1730, 0.054, 2.12),
        (4, 1430, 0.069, 1.89),
        (5, 1260, 0.082, 2.03),
        (6, 968, 0.092, 1.83),
        (7, 1490, 0.119, 1.68),
        (8, 1070, 0.115, 1.58),
        (9, 819, 0.132, 1.71),
        (10, 673, 0.148, 1.62),
        (14, 471, 0.169, 1.54),
    ]


def chant(pitch, resonance, second):
    """A short, breath-led call followed by an open, falling answer."""
    t = clock(0.43 if second else 0.34)
    duration = t[-1]
    attack = 1 - np.exp(-t / 0.026)
    release = np.minimum(1, (duration - t) / 0.10) ** 1.5
    contour = np.interp(t / duration, [0, 0.16, 0.36, 0.76, 1],
                        [0.97, 1.08, 1.04, 0.91, 0.86] if second else [0.89, 0.98, 1.10, 1.08, 1.01])
    f0 = pitch * contour * (1 + 0.008 * np.sin(TAU * 5.1 * t))
    phase = TAU * np.cumsum(f0) / SR
    opening = 1 - np.exp(-t / 0.047)
    formants = [(350 + (355 if second else 145) * opening, 85, 1.0),
                (790 + (430 if second else 105) * opening, 115, 0.72), (2470, 190, 0.30)]
    voice = np.zeros_like(t)
    for n in range(1, 39):
        hz = n * f0
        colour = sum(gain * np.exp(-0.5 * ((hz - center * resonance) / width) ** 2)
                     for center, width, gain in formants)
        voice += (0.065 + colour) * np.sin(n * phase + 0.12 * n) / n ** 0.68
    breath = noise(t, 420, 2000) * (0.095 * np.exp(-t / 0.045) + 0.014)
    dry = (voice * (0.95 + 0.05 * np.sin(phase * 0.5)) + breath) * attack * release
    return dry + echo(dry, 0.035, 0.105)


def main():
    layers = {}
    for id, profile in fighters.items():
        layers["draw-" + id], layers["hit-" + id] = fighter(*profile)
    t = clock(0.44)
    for rank, f, decay, second in blades():
        steel = ring(t, f, decay, (1, second, 2.77, 3.8))
        layers["steel-" + str(rank)] = steel + 0.19 * tap(t, 800, 3800, 0.017)
        scrape = noise(t, 600, 1700 + f) * np.exp(-(((t - 0.062) / 0.033) ** 2))
        layers["equip-" + str(rank)] = 0.54 * scrape + echo(steel, 0.094, 0.61)
    for rank in range(2, 12):
        f = 885 - 45 * rank
        bubbles = np.zeros(len(t))
        for j in range(1 + rank // 4):
            u = t - (0.04 + j * 0.054)
            v = np.maximum(u, 0)
            bubbles += (
                np.sin(TAU * f * (v + 0.017 * np.exp(-v / 0.026)))
                * np.exp(-v / 0.028)
                * (1 - np.exp(-v / 0.004))
                * (u >= 0)
                * (0.82**j)
            )
        if rank > 2:
            bubbles += 0.15 * echo(ring(t, f * 2.1, 0.094, (1, 2.72)), 0.11, 1)
        layers["drink-" + str(rank)] = bubbles
    layers["cork"] = ring(t, 285, 0.021, (1, 1.86)) + 0.40 * tap(t, 140, 1550, 0.016)
    layers["leather"] = ring(t, 112, 0.046, (1, 1.82)) + 0.43 * tap(t, 180, 1450, 0.037)
    layers["break"] = tap(t, 500, 4100, 0.022) + echo(ring(t, 970, 0.064, (1, 1.72, 3.15)), 0.043, 0.72)
    layers["plate"] = ring(t, 412, 0.064, (1, 1.41, 2.39)) + 0.33 * tap(t, 420, 2250, 0.019)
    layers["felt"] = ring(t, 168, 0.025, (1, 2.01)) + 0.40 * tap(t, 580, 2200, 0.021)
    layers["deal"] = noise(t, 880, 3080) * np.exp(-(((t - 0.046) / 0.022) ** 2)) + echo(
        layers["felt"], 0.072, 0.40
    )
    for suit, pitch, resonance in [("club", 121, 1.03), ("spade", 102, 0.91), ("joker", 166, 1.17)]:
        for beat in range(2):
            layers[f"chant-{suit}-{beat}"] = chant(pitch, resonance, beat)
    path = Path(__file__).resolve().parents[1] / "assets" / "sound"
    path.mkdir(parents=True, exist_ok=True)
    manifest = {}
    offset = 0
    with wave.open(str(path / "table.wav"), "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(SR)
        for key, y in layers.items():
            # Trim inaudible tails and match transient loudness before mixing.
            y = y.copy()
            active = np.where(np.abs(y) > 0.006 * np.max(np.abs(y)))[0]
            length = min(len(y), active[-1] + round(SR * 0.014))
            y = y[:length]
            y *= min(0.68 / max(abs(y)), 0.132 / np.sqrt(np.mean(y[: min(len(y), 1920)] ** 2)))
            y[:32] *= np.linspace(0, 1, 32)
            y[-144:] *= np.linspace(1, 0, 144)
            manifest[key] = [round(offset / SR, 6), round(len(y) / SR, 6)]
            wav.writeframes((y * 32767).round().astype("<i2").tobytes())
            wav.writeframes(bytes(240))
            offset += len(y) + 120
    (path / "table.json").write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf8")
    print(len(layers), "layers;", round(offset / SR, 2), "seconds")


if __name__ == "__main__":
    main()
