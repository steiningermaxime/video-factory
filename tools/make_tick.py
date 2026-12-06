"""Generates the countdown tick of the quiz format, synthesised from scratch (no third-party sample).

Writes engine/public/sfx/tick.wav (one per second of the countdown) and engine/public/sfx/tick-high.wav
(a higher tick for the last second): a short dry wooden click, 0.09 s, 48 kHz stereo, peak about -9 dB.

Usage: python3 tools/make_tick.py
"""
import math
import struct
import wave
from pathlib import Path

SR = 48000
OUT = Path(__file__).resolve().parent.parent / "engine" / "public" / "sfx"


def write(name: str, samples: list[float], level: float) -> None:
    peak = max(abs(s) for s in samples) or 1.0
    s = [x / peak * level for x in samples]
    fade = int(SR * 0.02)  # 20 ms fade-out: no click at the end
    for i in range(fade):
        s[-fade + i] *= 1 - i / fade
    frames = b"".join(struct.pack("<hh", v, v) for v in (int(max(-1.0, min(1.0, x)) * 32767) for x in s))
    with wave.open(str(OUT / f"{name}.wav"), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(frames)
    print(f"{name}.wav  {len(s) / SR:.2f} s  peak {20 * math.log10(level):.1f} dB")


def click(f1: float, d1: float, f2: float, d2: float) -> list[float]:
    """A decaying tone plus a brighter, faster-decaying overtone."""
    n = int(SR * 0.09)
    return [math.sin(2 * math.pi * f1 * t) * math.exp(-t / d1) + 0.3 * math.sin(2 * math.pi * f2 * t) * math.exp(-t / d2)
            for t in (i / SR for i in range(n))]


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    write("tick", click(950, 0.012, 2400, 0.004), 0.35)
    write("tick-high", click(1270, 0.014, 3100, 0.004), 0.38)
