"""Rebuild facial animation from the local narration MP3s (FFmpeg and NumPy)."""

import json
from pathlib import Path
import subprocess

import numpy as np


ROOT = Path(__file__).resolve().parents[1]
FRAME = 320  # 40 ms at 8 kHz


def cues(recording):
    audio = subprocess.check_output(
        ["ffmpeg", "-loglevel", "error", "-i", recording, "-ar", "8000",
         "-ac", "1", "-f", "s16le", "-"]
    )
    samples = np.frombuffer(audio, dtype="<i2").astype(float)
    frames = np.pad(samples, (0, -len(samples) % FRAME)).reshape(-1, FRAME)
    energy = np.sqrt(np.mean(frames**2, axis=1))
    level = np.maximum(0, energy / max(1, np.percentile(energy, 95)) - .04)**.62
    # Estimate lip rounding from the balance of low and high frequencies.
    # This is a soft visual cue, not a transcription of the phonemes.
    spectrum = np.abs(np.fft.rfft(frames * np.hanning(FRAME), axis=1))
    low = spectrum[:, 8:42].sum(axis=1)
    high = spectrum[:, 42:120].sum(axis=1)
    brightness = np.clip((high / (1 + low + high) - .16) * 2.4, 0, 1)
    brightness = np.convolve(brightness, [.2, .6, .2], "same")
    # Two hexadecimal digits per frame, loudness then brightness.
    values = np.column_stack((level, brightness))
    return "".join(format(int(x), "x") for x in np.clip(values * 15, 0, 15).flat)


if __name__ == "__main__":
    tracks = sorted((ROOT / "public/audio/presentations").glob("*.mp3"))
    output = ROOT / "src/content/en/speech.json"
    data = {p.name: cues(p) for p in tracks}
    for stop in ["welcome", "nido", "shapes", "cubes", "coasts", "halves", "leaf", "garden"]:
        name = stop + ".mp3"
        data["tour-" + name] = cues(ROOT / "public/audio/tours" / name)
    output.write_text(json.dumps(data, indent=2) + "\n")
