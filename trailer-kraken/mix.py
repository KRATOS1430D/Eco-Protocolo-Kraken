"""Original trailer score + synthetic foley. Reads timeline.json as its cue source."""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

ROOT = Path(__file__).resolve().parent
SAMPLE_RATE = 48_000
TAU = 2.0 * np.pi


def midi_hz(note: float) -> float:
    return 440.0 * 2.0 ** ((note - 69.0) / 12.0)


def env(n: int, attack: float, decay: float, sustain: float, release: float) -> np.ndarray:
    t = np.arange(n, dtype=np.float64) / SAMPLE_RATE
    e = np.full(n, sustain)
    na = min(n, int(attack * SAMPLE_RATE))
    nd = min(max(0, n - na), int(decay * SAMPLE_RATE))
    nr = min(n, int(release * SAMPLE_RATE))
    if na:
        e[:na] = np.linspace(0.0, 1.0, na, endpoint=False)
    if nd:
        e[na:na + nd] = np.linspace(1.0, sustain, nd, endpoint=False)
    if nr:
        e[-nr:] *= np.linspace(1.0, 0.0, nr, endpoint=True)
    return e


def put(bus: np.ndarray, signal: np.ndarray, start: float, gain: float, pan: float = 0.0) -> None:
    i0 = max(0, int(start * SAMPLE_RATE))
    i1 = min(len(bus), i0 + len(signal))
    if i1 <= i0:
        return
    s = signal[:i1 - i0] * gain
    left = np.sqrt((1.0 - np.clip(pan, -1, 1)) * 0.5)
    right = np.sqrt((1.0 + np.clip(pan, -1, 1)) * 0.5)
    bus[i0:i1, 0] += s * left
    bus[i0:i1, 1] += s * right


def tone(freq: float, seconds: float, shape: str = 'sine', harmonics: int = 1,
         attack: float = .01, release: float = .2, bend: float = 0.0) -> np.ndarray:
    n = max(1, int(seconds * SAMPLE_RATE))
    t = np.arange(n, dtype=np.float64) / SAMPLE_RATE
    phase = TAU * (freq * t + bend * t * t / max(seconds, .001))
    if shape == 'pulse':
        raw = np.tanh(1.7 * sum(np.sin(phase * h) / h for h in range(1, harmonics + 1, 2)))
    else:
        raw = sum(np.sin(phase * h) / h for h in range(1, harmonics + 1))
    raw /= max(1.0, sum(1.0 / h for h in range(1, harmonics + 1)))
    return raw * env(n, attack, .08, .68, release)


def noise(seconds: float, low: float, high: float, release: float = .15) -> np.ndarray:
    n = max(1, int(seconds * SAMPLE_RATE))
    raw = np.random.default_rng(240523).standard_normal(n)
    sos = butter(3, [low, high], btype='bandpass', fs=SAMPLE_RATE, output='sos')
    return sosfilt(sos, raw) * env(n, .002, .03, .35, release)


def main() -> None:
    timeline = json.loads((ROOT / 'timeline.json').read_text(encoding='utf-8'))
    dur = float(timeline['duration'])
    mix = np.zeros((int(dur * SAMPLE_RATE), 2), dtype=np.float64)
    rng = np.random.default_rng(607)

    # Low, unstable D drone: dark colour without quoting the game's score.
    for f, level, phase in [(midi_hz(38), .15, 0), (midi_hz(50), .07, .31), (midi_hz(39), .035, .72)]:
        s = tone(f, dur, 'sine', 1, .8, 1.0)
        s *= .72 + .28 * np.sin(TAU * (.035 * np.arange(len(s)) / SAMPLE_RATE) + phase)
        put(mix, s, 0, level)

    # A sparse phrygian pulse at 96 BPM, then a 158 BPM pulse/arp.
    for section in timeline['sections']:
        bpm = section['bpm']
        beat = 60.0 / bpm
        start, end = section['start'], section['end']
        if section.get('reduced'):
            continue
        step = beat / 2 if bpm > 120 else beat
        k = 0
        at = start
        while at < end:
            if k % (4 if bpm < 120 else 8) == 0:
                note = section['rootMidi'] + (12 if bpm > 120 else 0) + [0, 1, 5, 3][(k // 2) % 4]
                put(mix, tone(midi_hz(note), .20 if bpm > 120 else .34, 'pulse', 5, .005, .12), at, .11,
                    float(np.sin(k * .63)) * .34)
            if bpm > 120 and k % 2 == 1:
                note = section['rootMidi'] + 24 + [0, 3, 7, 8, 5, 3, 1, 0][k % 8]
                put(mix, tone(midi_hz(note), .095, 'sine', 2, .002, .075), at, .07, -.2 if k % 4 else .2)
            at += step
            k += 1

    # Damped kick and filtered hat. Leave room around the reveal and both silences.
    for section in timeline['sections']:
        if section.get('reduced') or section['start'] < 9:
            continue
        beat = 60.0 / section['bpm']
        at = section['start']
        ix = 0
        while at < section['end']:
            if ix % 4 == 0:
                n = int(.16 * SAMPLE_RATE)
                tt = np.arange(n) / SAMPLE_RATE
                kick = np.sin(TAU * (58 * tt - 22 * tt * tt)) * np.exp(-tt * 22)
                put(mix, kick, at, .12)
            if ix % 2:
                put(mix, noise(.045, 5200, 10500, .035), at, .022, rng.uniform(-.55, .55))
            at += beat
            ix += 1

    # Signature cues: a cyan glass halo, memory heartbeat, red hit and final title hit.
    for cue in timeline['cues']:
        at, kind = float(cue['t']), cue['type']
        if kind == 'chime':
            for note, gain, delay in [(74, .075, 0), (81, .042, .012), (86, .025, .028)]:
                put(mix, tone(midi_hz(note), .75, 'sine', 3, .003, .65), at + delay, gain)
        elif kind == 'heartbeat':
            for delay in [0, .34]:
                n = int(.22 * SAMPLE_RATE)
                tt = np.arange(n) / SAMPLE_RATE
                pulse = np.sin(TAU * (54 - 35 * tt) * tt) * np.exp(-tt * 18)
                put(mix, pulse, at + delay, .18)
        elif kind in ('impact', 'lowhit'):
            n = int(.38 * SAMPLE_RATE)
            tt = np.arange(n) / SAMPLE_RATE
            freq = 44 if kind == 'lowhit' else 64
            hit = np.sin(TAU * (freq * tt - 28 * tt * tt)) * np.exp(-tt * 11)
            hit += .12 * noise(.38, 100, 1200, .34)
            put(mix, hit, at, .21 if kind == 'lowhit' else .13)
        elif kind == 'sweep':
            put(mix, noise(.52, 380, 6200, .45), at, .06, -.25)

    # Absolute foley pauses before the two named beats in the treatment.
    for a, b in [(20.92, 21.02), (23.82, 24.02)]:
        mix[int(a * SAMPLE_RATE):int(b * SAMPLE_RATE)] *= .08

    peak = np.max(np.abs(mix))
    if peak > .88:
        mix *= .88 / peak
    out = ROOT / 'output' / 'score-provisional.wav'
    out.parent.mkdir(parents=True, exist_ok=True)
    sf.write(out, mix.astype(np.float32), SAMPLE_RATE, subtype='PCM_24')
    print(f'{out} | {dur:.1f}s | {SAMPLE_RATE}Hz stereo | peak {np.max(np.abs(mix)):.3f}')


if __name__ == '__main__':
    main()
