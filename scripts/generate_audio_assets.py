#!/usr/bin/env python3
"""
AI Factory Simulator — Original Soundtrack, Ambient Beds & Sound Effects Generator
Composes and synthesizes 100% original, royalty-free stereo audio assets with
seamless loop crossfading, warm polyphonic instrument modeling, and FFmpeg mastering.
"""

import array
import math
import os
import random
import subprocess
import tempfile
import wave

SR = 44100
TWO_PI = 2.0 * math.pi

OUT_ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "audio")
MUSIC_DIR = os.path.join(OUT_ROOT, "music")
AMBIENT_DIR = os.path.join(OUT_ROOT, "ambient")
SFX_DIR = os.path.join(OUT_ROOT, "sfx")

for d in (MUSIC_DIR, AMBIENT_DIR, SFX_DIR):
    os.makedirs(d, exist_ok=True)


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def make_stereo(n_samples: int):
    return [0.0] * n_samples, [0.0] * n_samples


def add_stereo_note(
    buf_l,
    buf_r,
    start_sec: float,
    dur_sec: float,
    freq: float,
    amp: float,
    pan: float = 0.0,
    instrument: str = "rhodes",
    total_samples: int = 0,
    wrap: bool = True,
):
    """Synthesizes warm musical notes with organic harmonics, velocity brightness & stereo panning."""
    n = total_samples or len(buf_l)
    start_i = int(start_sec * SR)
    dur_i = int(dur_sec * SR)
    if dur_i <= 4:
        return

    gain_l = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    gain_r = amp * math.sin((pan + 1.0) * math.pi * 0.25)
    w0 = TWO_PI * freq / SR

    if instrument == "rhodes":
        # Warm electric piano: bell tine attack + velvety fundamental + subtle chorus
        att = max(1, int(0.012 * SR))
        rel = max(1, int(min(0.28, dur_sec * 0.35) * SR))
        for k in range(dur_i):
            idx = (start_i + k) % n if wrap else (start_i + k)
            if idx < 0 or idx >= n:
                continue
            t = k / SR
            env = (k / att) if k < att else math.exp(-t * 1.45)
            if k > dur_i - rel:
                env *= max(0.0, (dur_i - k) / rel)
            tine = math.exp(-t * 14.0) * 0.22 * math.sin(w0 * k * 7.0)
            s = (
                0.76 * math.sin(w0 * k)
                + 0.18 * math.sin(w0 * k * 2.0) * math.exp(-t * 2.1)
                + 0.06 * math.sin(w0 * k * 3.0) * math.exp(-t * 3.4)
                + tine
            )
            val = s * env
            buf_l[idx] += val * gain_l
            buf_r[idx] += val * gain_r

    elif instrument == "felt_piano":
        # Intimate cozy muted felt piano for Physical Space & Academy
        att = max(1, int(0.018 * SR))
        rel = max(1, int(min(0.32, dur_sec * 0.38) * SR))
        for k in range(dur_i):
            idx = (start_i + k) % n if wrap else (start_i + k)
            if idx < 0 or idx >= n:
                continue
            t = k / SR
            env = (k / att) if k < att else math.exp(-t * 1.85)
            if k > dur_i - rel:
                env *= max(0.0, (dur_i - k) / rel)
            s = (
                0.82 * math.sin(w0 * k)
                + 0.14 * math.sin(w0 * k * 2.0 + 0.15) * math.exp(-t * 3.0)
                + 0.04 * math.sin(w0 * k * 3.0) * math.exp(-t * 5.0)
            )
            val = s * env
            buf_l[idx] += val * gain_l
            buf_r[idx] += val * gain_r

    elif instrument == "marimba":
        # Warm wooden marimba / glass-mallet pluck for signature motif
        att = max(1, int(0.005 * SR))
        for k in range(dur_i):
            idx = (start_i + k) % n if wrap else (start_i + k)
            if idx < 0 or idx >= n:
                continue
            t = k / SR
            env = (k / att) if k < att else math.exp(-t * 6.2)
            s = (
                0.80 * math.sin(w0 * k)
                + 0.16 * math.sin(w0 * k * 3.98) * math.exp(-t * 14.0)
                + 0.05 * math.sin(w0 * k * 2.0) * math.exp(-t * 9.0)
            )
            val = s * env
            buf_l[idx] += val * gain_l
            buf_r[idx] += val * gain_r

    elif instrument == "pluck":
        # Modern crisp muted tech-studio synth pluck for Virtual Studio
        att = max(1, int(0.004 * SR))
        for k in range(dur_i):
            idx = (start_i + k) % n if wrap else (start_i + k)
            if idx < 0 or idx >= n:
                continue
            t = k / SR
            env = (k / att) if k < att else math.exp(-t * 7.5)
            bright = math.exp(-t * 12.0)
            s = (
                0.68 * math.sin(w0 * k)
                + 0.22 * math.sin(w0 * k * 2.0) * bright
                + 0.10 * math.sin(w0 * k * 3.0) * bright
                + 0.05 * math.sin(w0 * k * 4.0) * bright * bright
            )
            val = s * env
            buf_l[idx] += val * gain_l
            buf_r[idx] += val * gain_r

    elif instrument == "pad":
        # Lush warm stereo detuned analog pad with slow attack & crossfade-friendly release
        att = max(1, int(min(0.85, dur_sec * 0.30) * SR))
        rel = max(1, int(min(1.10, dur_sec * 0.35) * SR))
        w_l = TWO_PI * (freq * 0.9985) / SR
        w_r = TWO_PI * (freq * 1.0015) / SR
        for k in range(dur_i):
            idx = (start_i + k) % n if wrap else (start_i + k)
            if idx < 0 or idx >= n:
                continue
            if k < att:
                env = 0.5 - 0.5 * math.cos(math.pi * k / att)
            elif k > dur_i - rel:
                env = 0.5 - 0.5 * math.cos(math.pi * max(0, dur_i - k) / rel)
            else:
                env = 1.0
            sl = 0.72 * math.sin(w_l * k) + 0.18 * math.sin(w_l * k * 2.0) + 0.06 * math.sin(w_l * k * 3.0)
            sr = 0.72 * math.sin(w_r * k + 0.4) + 0.18 * math.sin(w_r * k * 2.0) + 0.06 * math.sin(w_r * k * 3.0)
            buf_l[idx] += sl * env * gain_l
            buf_r[idx] += sr * env * gain_r

    elif instrument == "bass":
        # Warm mellow round studio bass
        att = max(1, int(0.012 * SR))
        rel = max(1, int(min(0.18, dur_sec * 0.25) * SR))
        for k in range(dur_i):
            idx = (start_i + k) % n if wrap else (start_i + k)
            if idx < 0 or idx >= n:
                continue
            t = k / SR
            env = (k / att) if k < att else math.exp(-t * 1.65)
            if k > dur_i - rel:
                env *= max(0.0, (dur_i - k) / rel)
            s = 0.84 * math.sin(w0 * k) + 0.16 * math.sin(w0 * k * 2.0) * math.exp(-t * 4.5)
            val = s * env
            buf_l[idx] += val * gain_l
            buf_r[idx] += val * gain_r

    elif instrument == "celesta":
        # Soft sparkling celesta for Academy theme & motif accents
        att = max(1, int(0.006 * SR))
        for k in range(dur_i):
            idx = (start_i + k) % n if wrap else (start_i + k)
            if idx < 0 or idx >= n:
                continue
            t = k / SR
            env = (k / att) if k < att else math.exp(-t * 3.1)
            s = (
                0.76 * math.sin(w0 * k)
                + 0.19 * math.sin(w0 * k * 2.0) * math.exp(-t * 4.5)
                + 0.05 * math.sin(w0 * k * 4.0) * math.exp(-t * 8.0)
            )
            val = s * env
            buf_l[idx] += val * gain_l
            buf_r[idx] += val * gain_r


def add_percussion(buf_l, buf_r, start_sec: float, kind: str, amp: float, pan: float = 0.0, rng=None):
    n = len(buf_l)
    start_i = int(start_sec * SR)
    rng = rng or random.Random(42)
    gain_l = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    gain_r = amp * math.sin((pan + 1.0) * math.pi * 0.25)

    if kind == "soft_kick":
        dur_i = int(0.16 * SR)
        phase = 0.0
        for k in range(dur_i):
            t = k / SR
            f = 52.0 + 78.0 * math.exp(-t * 28.0)
            phase += TWO_PI * f / SR
            env = math.exp(-t * 16.0) * min(1.0, k / 60.0)
            v = math.sin(phase) * env
            idx = (start_i + k) % n
            buf_l[idx] += v * gain_l
            buf_r[idx] += v * gain_r
    elif kind == "shaker":
        dur_i = int(0.055 * SR)
        prev = 0.0
        for k in range(dur_i):
            t = k / SR
            w = rng.uniform(-1.0, 1.0)
            hp = w - 0.82 * prev
            prev = w
            env = math.sin(math.pi * k / dur_i) * math.exp(-t * 32.0)
            idx = (start_i + k) % n
            buf_l[idx] += hp * env * gain_l
            buf_r[idx] += hp * env * gain_r
    elif kind == "rim":
        dur_i = int(0.045 * SR)
        for k in range(dur_i):
            t = k / SR
            env = math.exp(-t * 75.0)
            v = (0.65 * math.sin(TWO_PI * 760.0 * t) + 0.35 * math.sin(TWO_PI * 1420.0 * t)) * env
            idx = (start_i + k) % n
            buf_l[idx] += v * gain_l
            buf_r[idx] += v * gain_r


def apply_subtle_stereo_delay(buf_l, buf_r, delay_l_ms=260, delay_r_ms=390, mix=0.14, wrap=True):
    n = len(buf_l)
    dl = int(delay_l_ms * SR / 1000.0)
    dr = int(delay_r_ms * SR / 1000.0)
    out_l = list(buf_l)
    out_r = list(buf_r)
    for i in range(n):
        il = (i - dl) % n if wrap else i - dl
        ir = (i - dr) % n if wrap else i - dr
        if 0 <= il < n:
            out_l[i] += buf_r[il] * mix
        if 0 <= ir < n:
            out_r[i] += buf_l[ir] * mix
    return out_l, out_r


def write_mastered_mp3(buf_l, buf_r, out_path: str, target_peak=0.88, bitrate="144k", fade_edges_ms=0):
    """Soft-limits, normalizes cleanly without clipping, and encodes to compact MP3 via FFmpeg."""
    n = len(buf_l)
    if fade_edges_ms > 0:
        f_i = min(n // 4, int(fade_edges_ms * SR / 1000.0))
        for k in range(f_i):
            g = 0.5 - 0.5 * math.cos(math.pi * k / f_i)
            buf_l[k] *= g
            buf_r[k] *= g
            buf_l[n - 1 - k] *= g
            buf_r[n - 1 - k] *= g

    peak = 1e-6
    for i in range(n):
        a = abs(buf_l[i])
        b = abs(buf_r[i])
        if a > peak:
            peak = a
        if b > peak:
            peak = b

    scale = target_peak / peak
    pcm = array.array("h", [0] * (n * 2))
    for i in range(n):
        vl = math.tanh(buf_l[i] * scale * 1.08) / math.tanh(1.08)
        vr = math.tanh(buf_r[i] * scale * 1.08) / math.tanh(1.08)
        pcm[i * 2] = max(-32767, min(32767, int(vl * 32767.0)))
        pcm[i * 2 + 1] = max(-32767, min(32767, int(vr * 32767.0)))

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        wav_path = tf.name
    try:
        with wave.open(wav_path, "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            wf.writeframes(pcm.tobytes())
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-i",
                wav_path,
                "-c:a",
                "libmp3lame",
                "-b:a",
                bitrate,
                "-ar",
                str(SR),
                out_path,
            ],
            check=True,
        )
    finally:
        if os.path.exists(wav_path):
            os.remove(wav_path)


# =============================================================================
# 1. ORIGINAL MUSIC TRACKS (Coherent Recurring 4-Note Motif: D - F# - A - E)
# =============================================================================

def generate_main_menu_theme():
    """
    'Dawn at the Studio' — Main Menu Signature Theme (D Major, 96 BPM, 16 bars = 40.0s seamless loop).
    Welcoming, optimistic, modern, inspiring. Features the recognizable D-F#-A-E Founder Motif.
    """
    bpm = 96.0
    beat = 60.0 / bpm  # 0.625s
    bar = beat * 4.0   # 2.5s
    bars = 16
    total_sec = bars * bar  # 40.0s exact loop
    n = int(total_sec * SR)
    bl, br = make_stereo(n)
    rng = random.Random(101)

    # 8-bar progression repeated twice with B-section harmonic elevation
    prog = [
        # Section A (warm welcoming statement)
        ([50, 57, 61, 64, 66], 38),  # Dmaj9
        ([47, 54, 57, 61, 64], 35),  # Bm9
        ([43, 50, 54, 59, 62], 43),  # Gmaj9
        ([45, 52, 57, 59, 64], 45),  # A13sus4
        ([50, 57, 61, 64, 66], 38),  # Dmaj9
        ([49, 54, 57, 61, 64], 42),  # F#m7 / C#
        ([40, 47, 54, 55, 62], 40),  # Em9
        ([45, 52, 55, 61, 64], 45),  # A7add13
        # Section B (inspirational lift & studio momentum)
        ([43, 50, 54, 59, 66], 43),  # Gmaj9#11
        ([45, 52, 57, 61, 66], 45),  # A6/9
        ([47, 54, 57, 61, 66], 47),  # Bm9
        ([42, 49, 54, 57, 64], 42),  # F#m9
        ([43, 50, 54, 59, 62], 43),  # Gmaj9
        ([40, 47, 52, 55, 62], 40),  # Em9
        ([45, 52, 57, 61, 64], 45),  # A9sus4
        ([45, 52, 55, 61, 64], 45),  # A13 turnaround -> resolves seamlessly to bar 1 Dmaj9
    ]

    # Signature 4-note AI Factory motif (D5 - F#5 - A5 - E5 -> D5) & variations
    melodies = [
        # Bar 0..7
        [(0.0, 62, 0.9), (1.0, 66, 0.9), (2.0, 69, 0.9), (3.0, 76, 1.4)],
        [(0.5, 74, 1.3), (2.0, 73, 0.8), (3.0, 69, 1.0)],
        [(0.0, 66, 0.9), (1.0, 69, 0.9), (2.0, 71, 1.1), (3.25, 74, 0.75)],
        [(0.0, 73, 1.6), (2.5, 69, 0.7), (3.25, 71, 0.7)],
        [(0.0, 62, 0.8), (1.0, 66, 0.8), (2.0, 69, 0.9), (3.0, 76, 1.2)],
        [(0.5, 78, 1.2), (2.0, 76, 0.9), (3.0, 73, 0.9)],
        [(0.0, 71, 0.9), (1.0, 74, 0.9), (2.0, 76, 1.1), (3.25, 73, 0.75)],
        [(0.0, 73, 1.5), (2.5, 69, 0.75), (3.25, 66, 0.75)],
        # Bar 8..15 (hopeful soaring B section)
        [(0.0, 74, 1.2), (1.5, 76, 0.9), (2.5, 78, 1.2)],
        [(0.0, 76, 1.1), (1.5, 73, 0.9), (2.5, 69, 1.1)],
        [(0.0, 74, 0.9), (1.0, 78, 1.1), (2.5, 76, 0.8), (3.25, 73, 0.75)],
        [(0.0, 73, 1.4), (2.0, 69, 0.8), (3.0, 66, 0.9)],
        [(0.0, 67, 0.8), (1.0, 71, 0.9), (2.0, 74, 1.1), (3.0, 76, 0.9)],
        [(0.0, 74, 1.0), (1.5, 71, 0.9), (2.5, 69, 1.1)],
        [(0.0, 66, 0.8), (1.0, 69, 0.8), (2.0, 73, 1.0), (3.0, 76, 1.0)],
        [(0.0, 74, 1.2), (2.0, 73, 0.9), (3.0, 69, 0.9)],
    ]

    for b_idx, (chord, bass_midi) in enumerate(prog):
        t0 = b_idx * bar
        # Lush warm pad bed
        for i, m in enumerate(chord[:4]):
            pan = -0.45 + 0.3 * i
            add_stereo_note(bl, br, t0, bar * 1.06, midi_to_hz(m), 0.085, pan, "pad", n)

        # Rhodes chord comping (gentle syncopated warm voicings)
        for beat_off, vel in [(0.0, 0.105), (2.5, 0.075)]:
            for i, m in enumerate(chord):
                add_stereo_note(
                    bl, br, t0 + beat_off * beat + i * 0.014, beat * 2.1,
                    midi_to_hz(m + 12 if i == 0 else m), vel, -0.25 + i * 0.12, "rhodes", n
                )

        # Warm bass line
        add_stereo_note(bl, br, t0, beat * 2.4, midi_to_hz(bass_midi), 0.18, 0.0, "bass", n)
        add_stereo_note(bl, br, t0 + 2.5 * beat, beat * 1.4, midi_to_hz(bass_midi + 7), 0.12, 0.0, "bass", n)

        # Signature motif melody (marimba + celesta blend)
        for b_off, m_note, b_dur in melodies[b_idx]:
            t_note = t0 + b_off * beat
            add_stereo_note(bl, br, t_note, b_dur * beat * 1.15, midi_to_hz(m_note), 0.14, 0.18, "marimba", n)
            if b_idx >= 8:
                add_stereo_note(bl, br, t_note, b_dur * beat * 1.3, midi_to_hz(m_note + 12), 0.055, -0.22, "celesta", n)

        # Gentle modern studio pulse (soft kick + brushed shaker)
        add_percussion(bl, br, t0, "soft_kick", 0.14, 0.0, rng)
        add_percussion(bl, br, t0 + 2.5 * beat, "soft_kick", 0.095, 0.0, rng)
        for sub in (0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5):
            sh_amp = 0.024 if (sub % 1.0 == 0.5) else 0.015
            add_percussion(bl, br, t0 + sub * beat, "shaker", sh_amp, 0.25 if sub % 1 else -0.2, rng)
        if b_idx >= 4:
            add_percussion(bl, br, t0 + 1.0 * beat, "rim", 0.045, -0.15, rng)
            add_percussion(bl, br, t0 + 3.0 * beat, "rim", 0.045, 0.15, rng)

    bl, br = apply_subtle_stereo_delay(bl, br, 280, 415, mix=0.14, wrap=True)
    write_mastered_mp3(bl, br, os.path.join(MUSIC_DIR, "main_menu_theme.mp3"), target_peak=0.84, bitrate="160k")


def generate_physical_space_theme():
    """
    'Sunlit Apartment Morning' — Physical Space Cozy Theme (D Major / G Lydian, 82 BPM, 16 bars = 46.83s seamless loop).
    Warm felt piano, mellow lo-fi Rhodes, gentle acoustic pulse, unhurried & soothing for long sessions.
    """
    bpm = 82.0
    beat = 60.0 / bpm
    bar = beat * 4.0
    bars = 16
    total_sec = bars * bar
    n = int(total_sec * SR)
    bl, br = make_stereo(n)
    rng = random.Random(202)

    prog = [
        ([55, 59, 62, 66], 43),  # Gmaj7
        ([54, 57, 61, 64], 42),  # F#m7
        ([52, 55, 59, 62], 40),  # Em7
        ([50, 54, 57, 61], 38),  # Dmaj7
        ([55, 59, 62, 66], 43),  # Gmaj7
        ([52, 55, 59, 64], 40),  # Em9
        ([57, 61, 64, 67], 45),  # A7
        ([50, 54, 57, 64], 38),  # Dadd9
    ] * 2

    # Gentle conversational lo-fi felt piano motif echoing D-F#-A-E softly
    motifs = [
        [(0.0, 66, 1.4), (2.0, 69, 1.2), (3.25, 71, 0.75)],
        [(0.0, 69, 1.8), (2.5, 66, 1.2)],
        [(0.0, 64, 1.2), (1.5, 67, 1.1), (3.0, 71, 1.0)],
        [(0.0, 69, 2.0), (2.5, 66, 0.75), (3.25, 64, 0.75)],
        [(0.0, 62, 1.0), (1.0, 66, 1.0), (2.0, 69, 1.0), (3.0, 76, 1.3)],
        [(0.5, 74, 1.6), (2.5, 71, 1.2)],
        [(0.0, 73, 1.4), (2.0, 69, 1.0), (3.0, 67, 0.9)],
        [(0.0, 66, 2.4), (3.0, 64, 0.9)],
        # Second 8 bars: warm relaxed variation with breathing space
        [(0.5, 71, 1.5), (2.5, 74, 1.3)],
        [(0.0, 73, 1.6), (2.0, 69, 1.6)],
        [(0.5, 67, 1.2), (2.0, 71, 1.1), (3.25, 69, 0.75)],
        [(0.0, 66, 2.4)],
        [(0.0, 62, 0.9), (1.0, 66, 0.9), (2.0, 69, 1.0), (3.0, 74, 1.2)],
        [(0.5, 71, 1.5), (2.5, 67, 1.3)],
        [(0.0, 69, 1.5), (2.0, 67, 1.0), (3.0, 64, 0.9)],
        [(0.0, 62, 2.8)],
    ]

    for b_idx, (chord, bass_midi) in enumerate(prog):
        t0 = b_idx * bar
        # Soft sunlit pad
        for i, m in enumerate(chord[:3]):
            add_stereo_note(bl, br, t0, bar * 1.08, midi_to_hz(m), 0.065, -0.35 + i * 0.35, "pad", n)

        # Warm rolled felt piano chords
        for i, m in enumerate(chord):
            add_stereo_note(
                bl, br, t0 + i * 0.028, beat * 3.4,
                midi_to_hz(m), 0.115, -0.3 + i * 0.2, "felt_piano", n
            )
        # Soft echo chord on beat 3
        for i, m in enumerate(chord[1:]):
            add_stereo_note(
                bl, br, t0 + 2.5 * beat + i * 0.018, beat * 1.4,
                midi_to_hz(m), 0.065, 0.2 - i * 0.15, "rhodes", n
            )

        # Mellow bass
        add_stereo_note(bl, br, t0, beat * 3.2, midi_to_hz(bass_midi), 0.16, 0.0, "bass", n)

        # Felt piano & marimba motif
        for b_off, m_note, b_dur in motifs[b_idx]:
            add_stereo_note(bl, br, t0 + b_off * beat, b_dur * beat * 1.1, midi_to_hz(m_note), 0.125, 0.2, "felt_piano", n)

        # Ultra-light cozy lo-fi pulse (soft kick & tiny brush)
        add_percussion(bl, br, t0, "soft_kick", 0.09, 0.0, rng)
        add_percussion(bl, br, t0 + 2.0 * beat, "rim", 0.032, 0.18, rng)
        add_percussion(bl, br, t0 + 1.5 * beat, "shaker", 0.015, -0.22, rng)
        add_percussion(bl, br, t0 + 3.5 * beat, "shaker", 0.014, 0.22, rng)

    bl, br = apply_subtle_stereo_delay(bl, br, 340, 510, mix=0.12, wrap=True)
    write_mastered_mp3(bl, br, os.path.join(MUSIC_DIR, "physical_space_theme.mp3"), target_peak=0.80, bitrate="160k")


def generate_virtual_studio_theme():
    """
    'Floor 42 Flow' — Virtual Studio Modern Tech Theme (B Minor / D Major, 108 BPM, 20 bars = 44.44s seamless loop).
    Crisp warm muted-synth plucks, clean architectural pulse, productive & creative high-rise studio energy.
    """
    bpm = 108.0
    beat = 60.0 / bpm
    bar = beat * 4.0
    bars = 16
    total_sec = bars * bar  # ~35.56s exact seamless loop
    n = int(total_sec * SR)
    bl, br = make_stereo(n)
    rng = random.Random(303)

    prog = [
        ([59, 62, 66, 69], 47),  # Bm7
        ([55, 59, 62, 66], 43),  # Gmaj7
        ([50, 54, 57, 61], 38),  # Dmaj7
        ([54, 57, 61, 64], 42),  # F#m7
        ([59, 62, 66, 73], 47),  # Bm9
        ([55, 59, 62, 69], 43),  # Gmaj9
        ([52, 55, 59, 62], 40),  # Em7
        ([57, 61, 64, 69], 45),  # Asus4/A
    ] * 2

    for b_idx, (chord, bass_midi) in enumerate(prog):
        t0 = b_idx * bar
        # Clean airy high-rise glass pad
        for i, m in enumerate(chord[:3]):
            add_stereo_note(bl, br, t0, bar * 1.05, midi_to_hz(m), 0.072, -0.4 + i * 0.4, "pad", n)

        # Focused modern rhythmic pluck arpeggio (gentle 8th-note motion, never harsh)
        arp_pattern = [0, 1, 2, 3, 2, 1, 3, 2]
        for step, idx_in_chord in enumerate(arp_pattern):
            m = chord[idx_in_chord]
            pan = -0.32 if step % 2 == 0 else 0.32
            vel = 0.088 if step in (0, 3, 6) else 0.062
            add_stereo_note(
                bl, br, t0 + step * 0.5 * beat, beat * 0.65,
                midi_to_hz(m + (12 if step == 6 else 0)), vel, pan, "pluck", n
            )

        # Crisp modern sub-bass pulse
        for b_off, vel in [(0.0, 0.16), (1.5, 0.11), (2.5, 0.13)]:
            add_stereo_note(bl, br, t0 + b_off * beat, beat * 0.9, midi_to_hz(bass_midi), vel, 0.0, "bass", n)

        # Recurring 4-note AI Factory motif (D5-F#5-A5-E5) woven cleanly every 4 bars on glass marimba
        if b_idx % 4 == 0:
            for b_off, m_note in [(0.0, 62), (1.0, 66), (2.0, 69), (3.0, 76)]:
                add_stereo_note(bl, br, t0 + b_off * beat, beat * 0.9, midi_to_hz(m_note), 0.115, 0.12, "marimba", n)
        elif b_idx % 4 == 1:
            for b_off, m_note in [(0.0, 74), (1.5, 73), (3.0, 71)]:
                add_stereo_note(bl, br, t0 + b_off * beat, beat * 1.1, midi_to_hz(m_note), 0.105, -0.14, "marimba", n)
        elif b_idx >= 8 and b_idx % 4 == 2:
            for b_off, m_note in [(0.0, 74), (1.0, 76), (2.0, 78), (3.0, 73)]:
                add_stereo_note(bl, br, t0 + b_off * beat, beat * 1.0, midi_to_hz(m_note), 0.09, 0.18, "celesta", n)

        # Restrained modern studio groove
        add_percussion(bl, br, t0, "soft_kick", 0.12, 0.0, rng)
        add_percussion(bl, br, t0 + 2.0 * beat, "soft_kick", 0.10, 0.0, rng)
        add_percussion(bl, br, t0 + 1.0 * beat, "rim", 0.036, -0.2, rng)
        add_percussion(bl, br, t0 + 3.0 * beat, "rim", 0.038, 0.2, rng)
        for sub in (0.5, 1.5, 2.5, 3.5):
            add_percussion(bl, br, t0 + sub * beat, "shaker", 0.022, 0.28 if sub > 2 else -0.28, rng)

    bl, br = apply_subtle_stereo_delay(bl, br, 240, 360, mix=0.15, wrap=True)
    write_mastered_mp3(bl, br, os.path.join(MUSIC_DIR, "virtual_studio_theme.mp3"), target_peak=0.82, bitrate="160k")


def generate_academy_theme():
    """
    'Quiet Discovery' — Academy Learning Theme (D Major, 76 BPM, 12 bars = 37.89s seamless loop).
    Calm, encouraging, focused felt piano & delicate celesta suitable for reading & interactive lessons.
    """
    bpm = 76.0
    beat = 60.0 / bpm
    bar = beat * 4.0
    bars = 12
    total_sec = bars * bar
    n = int(total_sec * SR)
    bl, br = make_stereo(n)

    prog = [
        ([50, 57, 62, 66], 38),  # Dmaj
        ([49, 57, 61, 64], 49),  # A/C#
        ([47, 54, 59, 62], 47),  # Bm7
        ([43, 50, 59, 66], 43),  # Gmaj7
        ([40, 47, 55, 62], 40),  # Em7
        ([45, 52, 57, 61], 45),  # A
        ([50, 57, 61, 66], 38),  # Dmaj7
        ([42, 49, 57, 64], 42),  # F#m7
        ([43, 50, 59, 62], 43),  # G
        ([40, 47, 55, 64], 40),  # Em9
        ([45, 52, 57, 59], 45),  # A9sus4
        ([45, 52, 55, 61], 45),  # A7
    ]

    mel = [
        [(0.0, 62, 1.0), (1.0, 66, 1.0), (2.0, 69, 1.5)],
        [(0.5, 76, 1.8), (2.5, 73, 1.2)],
        [(0.0, 74, 1.6), (2.0, 71, 1.5)],
        [(0.0, 69, 2.2), (2.5, 66, 1.2)],
        [(0.0, 67, 1.4), (2.0, 71, 1.4)],
        [(0.0, 73, 2.0), (2.5, 69, 1.2)],
        [(0.0, 66, 1.4), (1.5, 69, 1.2), (3.0, 74, 1.0)],
        [(0.0, 73, 1.8), (2.5, 69, 1.2)],
        [(0.0, 71, 1.5), (2.0, 74, 1.6)],
        [(0.0, 76, 1.8), (2.5, 71, 1.2)],
        [(0.0, 73, 1.6), (2.0, 69, 1.5)],
        [(0.0, 69, 1.6), (2.0, 66, 1.5)],
    ]

    for b_idx, (chord, bass_midi) in enumerate(prog):
        t0 = b_idx * bar
        for i, m in enumerate(chord[:3]):
            add_stereo_note(bl, br, t0, bar * 1.12, midi_to_hz(m), 0.068, -0.35 + i * 0.35, "pad", n)
        for i, m in enumerate(chord):
            add_stereo_note(bl, br, t0 + i * 0.035, beat * 3.6, midi_to_hz(m), 0.095, -0.25 + i * 0.16, "felt_piano", n)
        add_stereo_note(bl, br, t0, beat * 3.5, midi_to_hz(bass_midi), 0.12, 0.0, "bass", n)
        for b_off, m_note, b_dur in mel[b_idx]:
            add_stereo_note(bl, br, t0 + b_off * beat, b_dur * beat * 1.2, midi_to_hz(m_note), 0.11, 0.15, "celesta", n)

    bl, br = apply_subtle_stereo_delay(bl, br, 360, 520, mix=0.14, wrap=True)
    write_mastered_mp3(bl, br, os.path.join(MUSIC_DIR, "academy_theme.mp3"), target_peak=0.78, bitrate="144k")


# =============================================================================
# 2. SEAMLESS AMBIENT BEDS (Physical Space Outdoor vs Virtual Studio High-Rise)
# =============================================================================

def make_seamless_loop(bl, br, xfade_sec=1.5):
    """Crossfades tail onto head so ambient noise loops cleanly with zero click."""
    n = len(bl)
    xf = min(n // 4, int(xfade_sec * SR))
    out_l = list(bl[: n - xf])
    out_r = list(br[: n - xf])
    for k in range(xf):
        t = k / xf
        # Equal-power crossfade
        g_in = math.sin(t * math.pi * 0.5)
        g_out = math.cos(t * math.pi * 0.5)
        out_l[k] = out_l[k] * g_in + bl[n - xf + k] * g_out
        out_r[k] = out_r[k] * g_in + br[n - xf + k] * g_out
    return out_l, out_r


def generate_ambient_beds():
    # A) Physical Space Outdoor Neighborhood: soft breeze, distant traffic murmur, occasional gentle birds
    dur_raw = 22.0
    n = int(dur_raw * SR)
    bl, br = make_stereo(n)
    rng = random.Random(404)

    lp1_l = lp2_l = lp1_r = lp2_r = 0.0
    br_l = br_r = 0.0
    for i in range(n):
        t = i / SR
        wl = rng.uniform(-1.0, 1.0)
        wr = rng.uniform(-1.0, 1.0)
        # Warm distant urban bed (brownish low-passed rumble)
        lp1_l = 0.985 * lp1_l + 0.015 * wl
        lp2_l = 0.992 * lp2_l + 0.008 * lp1_l
        lp1_r = 0.985 * lp1_r + 0.015 * wr
        lp2_r = 0.992 * lp2_r + 0.008 * lp1_r

        # Gentle breeze through trees (band-shaped swell)
        br_l = 0.93 * br_l + 0.07 * wl
        br_r = 0.93 * br_r + 0.07 * wr
        breeze_mod = 0.55 + 0.45 * math.sin(TWO_PI * 0.09 * t + 0.7)
        breeze_l = (br_l - lp1_l) * breeze_mod
        breeze_r = (br_r - lp1_r) * breeze_mod

        bl[i] = lp2_l * 1.65 + breeze_l * 0.24
        br[i] = lp2_r * 1.65 + breeze_r * 0.24

    # Delicate distant morning birds (restrained, organic, sparse)
    bird_events = [
        (2.4, -0.55, 2950.0, 3550.0, 0.032),
        (2.62, -0.52, 3200.0, 2750.0, 0.026),
        (9.1, 0.62, 3400.0, 4050.0, 0.025),
        (15.6, -0.35, 2800.0, 3350.0, 0.028),
        (15.85, -0.35, 3150.0, 3600.0, 0.024),
    ]
    for start_t, pan, f0, f1, amp in bird_events:
        d_i = int(0.14 * SR)
        s_i = int(start_t * SR)
        gl = amp * math.cos((pan + 1.0) * math.pi * 0.25)
        gr = amp * math.sin((pan + 1.0) * math.pi * 0.25)
        ph = 0.0
        for k in range(d_i):
            if s_i + k >= n:
                break
            u = k / d_i
            freq = f0 + (f1 - f0) * math.sin(u * math.pi)
            ph += TWO_PI * freq / SR
            env = math.sin(u * math.pi) ** 1.4
            v = math.sin(ph) * env
            bl[s_i + k] += v * gl
            br[s_i + k] += v * gr

    bl_loop, br_loop = make_seamless_loop(bl, br, 2.0)
    write_mastered_mp3(bl_loop, br_loop, os.path.join(AMBIENT_DIR, "amb_physical_outdoor.mp3"), target_peak=0.58, bitrate="128k")

    # B) Virtual Studio Floor-42 Office: whisper-quiet HVAC air, subtle clean server cooling, filtered high-rise window air
    bl2, br2 = make_stereo(n)
    rng2 = random.Random(505)
    a1_l = a2_l = a1_r = a2_r = 0.0
    for i in range(n):
        t = i / SR
        wl = rng2.uniform(-1.0, 1.0)
        wr = rng2.uniform(-1.0, 1.0)
        # Clean air-conditioned room tone (higher, cleaner, lighter than street rumble)
        a1_l = 0.96 * a1_l + 0.04 * wl
        a2_l = 0.994 * a2_l + 0.006 * wl
        a1_r = 0.96 * a1_r + 0.04 * wr
        a2_r = 0.994 * a2_r + 0.006 * wr
        # Ultra-subtle harmonic ventilation/tech hum (110Hz + 165Hz, very soft)
        hum = (
            0.014 * math.sin(TWO_PI * 110.0 * t)
            + 0.008 * math.sin(TWO_PI * 165.0 * t + 0.6)
            + 0.005 * math.sin(TWO_PI * 220.0 * t + 1.1)
        )
        swell = 0.88 + 0.12 * math.sin(TWO_PI * 0.11 * t)
        bl2[i] = ((a1_l - a2_l * 0.4) * 0.55 + hum) * swell
        br2[i] = ((a1_r - a2_r * 0.4) * 0.55 + hum) * swell

    bl2_loop, br2_loop = make_seamless_loop(bl2, br2, 2.0)
    write_mastered_mp3(bl2_loop, br2_loop, os.path.join(AMBIENT_DIR, "amb_virtual_office.mp3"), target_peak=0.50, bitrate="128k")


# =============================================================================
# 3. LAYERED SOUND EFFECTS LIBRARY (UI, Construction, World, Agents, Milestones)
# =============================================================================

def synth_sfx(name: str, dur_sec: float, fn, target_peak=0.82):
    n = int(dur_sec * SR)
    bl, br = make_stereo(n)
    fn(bl, br, n)
    write_mastered_mp3(bl, br, os.path.join(SFX_DIR, f"{name}.mp3"), target_peak=target_peak, bitrate="128k", fade_edges_ms=3)


def generate_sfx_library():
    # --- UI Sound Vocabulary ---
    def ui_hover(bl, br, n):
        # Ultra-soft warm wooden-glass micro-tick
        for k in range(n):
            t = k / SR
            env = math.exp(-t * 145.0) * min(1.0, k / 18.0)
            v = (0.7 * math.sin(TWO_PI * 1180.0 * t) + 0.3 * math.sin(TWO_PI * 2140.0 * t)) * env
            bl[k] = br[k] = v

    def ui_click(bl, br, n):
        # Clean tactile studio click
        for k in range(n):
            t = k / SR
            env = math.exp(-t * 88.0) * min(1.0, k / 15.0)
            f = 740.0 + 380.0 * math.exp(-t * 110.0)
            v = (0.75 * math.sin(TWO_PI * f * t) + 0.25 * math.sin(TWO_PI * f * 2.0 * t) * math.exp(-t * 130.0)) * env
            bl[k] = br[k] = v

    def ui_tab(bl, br, n):
        for k in range(n):
            t = k / SR
            env = math.exp(-t * 68.0) * min(1.0, k / 20.0)
            v = (0.65 * math.sin(TWO_PI * 880.0 * t) + 0.35 * math.sin(TWO_PI * 1320.0 * t)) * env
            bl[k] = br[k] = v

    def ui_panel_open(bl, br, n):
        add_stereo_note(bl, br, 0.0, 0.14, midi_to_hz(69), 0.42, -0.15, "marimba", n, wrap=False)
        add_stereo_note(bl, br, 0.045, 0.20, midi_to_hz(74), 0.48, 0.15, "marimba", n, wrap=False)

    def ui_panel_close(bl, br, n):
        add_stereo_note(bl, br, 0.0, 0.12, midi_to_hz(74), 0.38, 0.12, "marimba", n, wrap=False)
        add_stereo_note(bl, br, 0.04, 0.18, midi_to_hz(69), 0.42, -0.12, "marimba", n, wrap=False)

    def ui_confirm(bl, br, n):
        add_stereo_note(bl, br, 0.0, 0.18, midi_to_hz(66), 0.42, -0.15, "rhodes", n, wrap=False)
        add_stereo_note(bl, br, 0.055, 0.28, midi_to_hz(74), 0.50, 0.15, "rhodes", n, wrap=False)

    def ui_cancel(bl, br, n):
        add_stereo_note(bl, br, 0.0, 0.16, midi_to_hz(64), 0.36, 0.0, "felt_piano", n, wrap=False)
        add_stereo_note(bl, br, 0.05, 0.18, midi_to_hz(61), 0.34, 0.0, "felt_piano", n, wrap=False)

    def ui_success(bl, br, n):
        # Coherent with D-major motif: D5 -> F#5 -> A5
        add_stereo_note(bl, br, 0.0, 0.22, midi_to_hz(74), 0.42, -0.2, "marimba", n, wrap=False)
        add_stereo_note(bl, br, 0.07, 0.25, midi_to_hz(78), 0.44, 0.0, "marimba", n, wrap=False)
        add_stereo_note(bl, br, 0.14, 0.38, midi_to_hz(81), 0.48, 0.2, "celesta", n, wrap=False)

    def ui_error(bl, br, n):
        # Warm muted low double-thud (friendly, never grating)
        for offset, freq in [(0.0, 210.0), (0.09, 175.0)]:
            s_i = int(offset * SR)
            d_i = int(0.11 * SR)
            for k in range(d_i):
                if s_i + k >= n:
                    break
                t = k / SR
                env = math.exp(-t * 32.0) * min(1.0, k / 35.0)
                v = (0.75 * math.sin(TWO_PI * freq * t) + 0.25 * math.sin(TWO_PI * freq * 1.5 * t)) * env
                bl[s_i + k] += v
                br[s_i + k] += v

    def ui_notify(bl, br, n):
        add_stereo_note(bl, br, 0.0, 0.24, midi_to_hz(76), 0.44, -0.1, "celesta", n, wrap=False)
        add_stereo_note(bl, br, 0.09, 0.34, midi_to_hz(81), 0.48, 0.1, "celesta", n, wrap=False)

    synth_sfx("ui_hover", 0.055, ui_hover, target_peak=0.42)
    synth_sfx("ui_click", 0.08, ui_click, target_peak=0.68)
    synth_sfx("ui_tab", 0.09, ui_tab, target_peak=0.58)
    synth_sfx("ui_panel_open", 0.26, ui_panel_open, target_peak=0.72)
    synth_sfx("ui_panel_close", 0.24, ui_panel_close, target_peak=0.68)
    synth_sfx("ui_confirm", 0.36, ui_confirm, target_peak=0.76)
    synth_sfx("ui_cancel", 0.25, ui_cancel, target_peak=0.65)
    synth_sfx("ui_success", 0.56, ui_success, target_peak=0.80)
    synth_sfx("ui_error", 0.26, ui_error, target_peak=0.72)
    synth_sfx("ui_notify", 0.46, ui_notify, target_peak=0.74)

    # --- Construction & Office Management SFX ---
    def build_select(bl, br, n):
        add_stereo_note(bl, br, 0.0, 0.10, midi_to_hz(73), 0.45, 0.0, "pluck", n, wrap=False)

    def build_place_furniture(bl, br, n):
        # Solid tactile wooden thud + bright confirmation snap
        rng = random.Random(601)
        ph = 0.0
        for k in range(int(0.18 * SR)):
            t = k / SR
            f = 95.0 + 130.0 * math.exp(-t * 36.0)
            ph += TWO_PI * f / SR
            env = math.exp(-t * 24.0) * min(1.0, k / 25.0)
            wood = (0.78 * math.sin(ph) + 0.22 * rng.uniform(-1, 1) * math.exp(-t * 65.0)) * env
            bl[k] += wood * 0.72
            br[k] += wood * 0.72
        add_stereo_note(bl, br, 0.035, 0.16, midi_to_hz(74), 0.34, 0.1, "marimba", n, wrap=False)

    def build_rotate(bl, br, n):
        for k in range(n):
            t = k / SR
            env = math.exp(-t * 62.0) * min(1.0, k / 18.0)
            f = 540.0 + 460.0 * (k / n)
            v = math.sin(TWO_PI * f * t) * env
            bl[k] = br[k] = v

    def build_wall_door(bl, br, n):
        # Crisp architectural glass/frame lock
        rng = random.Random(602)
        for k in range(int(0.14 * SR)):
            t = k / SR
            env = math.exp(-t * 38.0)
            v = (0.55 * math.sin(TWO_PI * 240.0 * t) + 0.30 * math.sin(TWO_PI * 620.0 * t) + 0.15 * rng.uniform(-1, 1) * math.exp(-t * 80.0)) * env
            bl[k] += v * 0.7
            br[k] += v * 0.7
        add_stereo_note(bl, br, 0.04, 0.15, midi_to_hz(76), 0.28, 0.0, "pluck", n, wrap=False)

    def build_remove(bl, br, n):
        add_stereo_note(bl, br, 0.0, 0.14, midi_to_hz(69), 0.38, -0.1, "marimba", n, wrap=False)
        add_stereo_note(bl, br, 0.055, 0.16, midi_to_hz(62), 0.42, 0.1, "marimba", n, wrap=False)

    synth_sfx("build_select", 0.12, build_select, target_peak=0.66)
    synth_sfx("build_place_furniture", 0.24, build_place_furniture, target_peak=0.80)
    synth_sfx("build_rotate", 0.11, build_rotate, target_peak=0.64)
    synth_sfx("build_wall_door", 0.22, build_wall_door, target_peak=0.76)
    synth_sfx("build_remove", 0.24, build_remove, target_peak=0.72)

    # --- Physical Space Vehicles & Pedestrians + Character/Office Interactions ---
    def make_vehicle_pass(base_hz, top_hz, noise_mix, seed):
        def fn(bl, br, n):
            rng = random.Random(seed)
            lp = 0.0
            ph1 = ph2 = 0.0
            for k in range(n):
                u = k / n
                # Bell-shaped Doppler curve approaching & receding
                prox = math.sin(u * math.pi) ** 1.35
                doppler = 1.12 - 0.24 * u
                f = (base_hz + (top_hz - base_hz) * prox) * doppler
                ph1 += TWO_PI * f / SR
                ph2 += TWO_PI * (f * 2.0) / SR
                w = rng.uniform(-1.0, 1.0)
                lp = 0.90 * lp + 0.10 * w
                eng = 0.55 * math.sin(ph1) + 0.22 * math.sin(ph2)
                tire = lp * noise_mix
                sig = (eng + tire) * prox
                # Subtle stereo pan left-to-right
                pan = -0.45 + 0.9 * u
                bl[k] = sig * math.cos((pan + 1.0) * math.pi * 0.25)
                br[k] = sig * math.sin((pan + 1.0) * math.pi * 0.25)
        return fn

    synth_sfx("veh_car_pass", 1.35, make_vehicle_pass(72.0, 108.0, 0.72, 701), target_peak=0.62)
    synth_sfx("veh_van_pass", 1.55, make_vehicle_pass(56.0, 82.0, 0.65, 702), target_peak=0.62)
    synth_sfx("veh_scooter_pass", 1.10, make_vehicle_pass(138.0, 195.0, 0.35, 703), target_peak=0.54)

    def make_footstep(seed, tone_hz, brightness):
        def fn(bl, br, n):
            rng = random.Random(seed)
            lp = 0.0
            for k in range(n):
                t = k / SR
                w = rng.uniform(-1.0, 1.0)
                lp = (1.0 - brightness) * lp + brightness * w
                env = math.exp(-t * 68.0) * min(1.0, k / 22.0)
                thud = math.sin(TWO_PI * tone_hz * t) * math.exp(-t * 85.0)
                v = (0.55 * thud + 0.45 * lp) * env
                bl[k] = br[k] = v
        return fn

    synth_sfx("step_sidewalk_1", 0.085, make_footstep(801, 185.0, 0.34), target_peak=0.58)
    synth_sfx("step_sidewalk_2", 0.085, make_footstep(802, 210.0, 0.38), target_peak=0.58)
    synth_sfx("step_sidewalk_3", 0.085, make_footstep(803, 170.0, 0.30), target_peak=0.58)
    synth_sfx("step_wood_1", 0.095, make_footstep(804, 140.0, 0.22), target_peak=0.60)
    synth_sfx("step_wood_2", 0.095, make_footstep(805, 155.0, 0.25), target_peak=0.60)

    def make_typing_burst(seed):
        def fn(bl, br, n):
            rng = random.Random(seed)
            clicks = [0.02, 0.11, 0.19, 0.31, 0.40, 0.52]
            for c_t in clicks:
                s_i = int(c_t * SR)
                d_i = int(0.028 * SR)
                f = rng.uniform(1650.0, 2650.0)
                pan = rng.uniform(-0.18, 0.18)
                gl = math.cos((pan + 1.0) * math.pi * 0.25)
                gr = math.sin((pan + 1.0) * math.pi * 0.25)
                for k in range(d_i):
                    if s_i + k >= n:
                        break
                    t = k / SR
                    env = math.exp(-t * 170.0) * min(1.0, k / 10.0)
                    v = (0.55 * math.sin(TWO_PI * f * t) + 0.45 * rng.uniform(-1, 1)) * env
                    bl[s_i + k] += v * gl
                    br[s_i + k] += v * gr
        return fn

    synth_sfx("office_typing_1", 0.62, make_typing_burst(811), target_peak=0.52)
    synth_sfx("office_typing_2", 0.62, make_typing_burst(812), target_peak=0.52)

    def office_chair_sit(bl, br, n):
        rng = random.Random(820)
        lp = 0.0
        for k in range(n):
            t = k / SR
            lp = 0.92 * lp + 0.08 * rng.uniform(-1, 1)
            env = math.sin(math.pi * k / n) * math.exp(-t * 11.0)
            v = (0.6 * lp + 0.4 * math.sin(TWO_PI * (120.0 + 45.0 * math.exp(-t * 14.0)) * t)) * env
            bl[k] = br[k] = v

    def office_door(bl, br, n):
        rng = random.Random(821)
        for k in range(n):
            t = k / SR
            c1 = math.exp(-t * 60.0) * math.sin(TWO_PI * 340.0 * t)
            c2 = (math.exp(-(t - 0.08) * 75.0) * (0.6 * math.sin(TWO_PI * 520.0 * t) + 0.4 * rng.uniform(-1, 1))) if t > 0.08 else 0.0
            bl[k] = br[k] = c1 * 0.6 + c2 * 0.55

    synth_sfx("office_chair_sit", 0.24, office_chair_sit, target_peak=0.55)
    synth_sfx("office_door", 0.22, office_door, target_peak=0.66)

    # --- AI Agent, Company Chat & Progression Milestones ---
    def agent_assign(bl, br, n):
        add_stereo_note(bl, br, 0.0, 0.18, midi_to_hz(69), 0.42, -0.18, "pluck", n, wrap=False)
        add_stereo_note(bl, br, 0.065, 0.26, midi_to_hz(76), 0.46, 0.18, "celesta", n, wrap=False)

    def agent_task_done(bl, br, n):
        add_stereo_note(bl, br, 0.0, 0.20, midi_to_hz(69), 0.38, -0.2, "pluck", n, wrap=False)
        add_stereo_note(bl, br, 0.075, 0.24, midi_to_hz(74), 0.44, 0.0, "marimba", n, wrap=False)
        add_stereo_note(bl, br, 0.15, 0.38, midi_to_hz(78), 0.48, 0.2, "celesta", n, wrap=False)

    def agent_proposal(bl, br, n):
        add_stereo_note(bl, br, 0.0, 0.20, midi_to_hz(71), 0.40, -0.15, "marimba", n, wrap=False)
        add_stereo_note(bl, br, 0.08, 0.28, midi_to_hz(78), 0.44, 0.15, "celesta", n, wrap=False)

    def chat_message(bl, br, n):
        add_stereo_note(bl, br, 0.0, 0.13, midi_to_hz(76), 0.36, 0.0, "marimba", n, wrap=False)
        add_stereo_note(bl, br, 0.05, 0.18, midi_to_hz(81), 0.38, 0.1, "celesta", n, wrap=False)

    def milestone_launch(bl, br, n):
        # Rewarding warm Dmaj9 signature fanfare (triggers subtle music ducking)
        notes = [(0.0, 62, 0.45), (0.09, 66, 0.48), (0.18, 69, 0.50), (0.28, 76, 0.65), (0.40, 74, 0.95)]
        for t_s, m, dur in notes:
            add_stereo_note(bl, br, t_s, dur, midi_to_hz(m), 0.36, -0.2 + t_s * 0.9, "rhodes", n, wrap=False)
            add_stereo_note(bl, br, t_s + 0.01, dur * 1.1, midi_to_hz(m + 12), 0.22, 0.2 - t_s * 0.5, "celesta", n, wrap=False)
        for m in [50, 57, 61, 66]:
            add_stereo_note(bl, br, 0.26, 1.05, midi_to_hz(m), 0.16, 0.0, "pad", n, wrap=False)

    def cash_register(bl, br, n):
        add_stereo_note(bl, br, 0.0, 0.16, midi_to_hz(81), 0.40, -0.1, "celesta", n, wrap=False)
        add_stereo_note(bl, br, 0.065, 0.28, midi_to_hz(86), 0.48, 0.12, "celesta", n, wrap=False)

    synth_sfx("agent_assign", 0.36, agent_assign, target_peak=0.74)
    synth_sfx("agent_task_done", 0.56, agent_task_done, target_peak=0.78)
    synth_sfx("agent_proposal", 0.40, agent_proposal, target_peak=0.72)
    synth_sfx("chat_message", 0.28, chat_message, target_peak=0.66)
    synth_sfx("milestone_launch", 1.45, milestone_launch, target_peak=0.86)
    synth_sfx("cash_register", 0.38, cash_register, target_peak=0.74)


if __name__ == "__main__":
    print("Generating original soundtrack...")
    generate_main_menu_theme()
    generate_physical_space_theme()
    generate_virtual_studio_theme()
    generate_academy_theme()
    print("Generating seamless ambient beds...")
    generate_ambient_beds()
    print("Generating layered SFX library...")
    generate_sfx_library()
    print("All audio assets generated successfully in:", OUT_ROOT)
