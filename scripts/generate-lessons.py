"""Render the family lessons with local Kokoro 1.0 voices and FFmpeg.

Run with a Python environment containing kokoro-onnx and soundfile.
The model directory contains kokoro-v1.0.onnx and voices-v1.0.bin.
Existing clips are preserved unless --replace is given for a named clip.
Then run scripts/build-speech-cues.py to update the facial animation.
"""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile

import numpy as np
import soundfile
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parents[1]
# Voices stay with their speaking roles when the school changes hosts.
VOICES = {
    "Clara": "af_heart", "Olivia": "af_kore", "Mia": "bf_lily",
    "Aisha": "af_sarah", "Ella": "af_bella", "Anna": "bf_alice",
    "Sofia": "bf_emma",
}


def clips():
    # The reviewed text lives in one place. Read it with the project's
    # installed TypeScript compiler without running the browser UI.
    js = """
      import ts from 'typescript';
      import {readFileSync} from 'node:fs';
      const url = name => 'src/content/en/' + name + '.ts';
      const cache = {};
      function load(name) {
        if (cache[name]) return cache[name];
        const out = cache[name] = {};
        const result = ts.transpileModule(readFileSync(url(name), 'utf8'), {
          compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
        });
        new Function('exports', 'require', result.outputText)(out, path => load(path.slice(2)));
        return out;
      }
      const {presentations, otherRooms} = load('presentations');
      const {tourHost, welcome} = load('assistant');
      const {stops} = load('tours');
      const lessons = [...Object.entries(presentations), ...Object.entries(otherRooms)];
      const introductions = ['color-tablets', 'cylinder-blocks'];
      const clips = [];
      for (const [id, lesson] of lessons) {
        lesson.steps.forEach((step, index) => {
          const presenter = index === 0 && introductions.includes(id) ? tourHost : lesson.presenter;
          clips.push([step.audio, [presenter, step.caption]]);
        });
      }
      clips.push(['audio/presentations/welcome.mp3', [tourHost, welcome]]);
      clips.push(['audio/tours/leaf.mp3', [tourHost, stops.leaf.caption],
                  [presentations['cell-model'].presenter, stops.leaf.reply.caption]]);
      console.log(JSON.stringify(clips));
    """
    data = subprocess.check_output(["node", "--input-type=module", "-e", js], cwd=ROOT)
    for name, *lines in json.loads(data):
        yield ROOT / "public" / name, lines


def record(model, lines):
    parts = []
    for speaker, text in lines:
        voice = VOICES[speaker]
        samples, rate = model.create(text, voice=voice, speed=0.98,
                                     lang="en-gb" if voice.startswith("b") else "en-us")
        if parts:
            # Switch speakers in the middle of the pause, including FFmpeg's lead-in.
            print(f"Set reply.at in tours.ts to {len(parts[0]) / rate + .08 + .16:.3f}")
            parts.append(np.zeros(round(rate * .32), dtype=samples.dtype))
        parts.append(samples)
    return np.concatenate(parts), rate


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("models", type=Path)
    parser.add_argument("--replace", action="append", default=[], metavar="FILENAME.mp3")
    args = parser.parse_args()
    model = Kokoro(str(args.models / "kokoro-v1.0.onnx"), str(args.models / "voices-v1.0.bin"))
    with tempfile.TemporaryDirectory() as work:
        wav = Path(work) / "spoken.wav"
        for path, lines in clips():
            if path.exists() and path.name not in args.replace:
                continue
            samples, rate = record(model, lines)
            soundfile.write(wav, samples, rate)
            mp3 = subprocess.check_output([
                "ffmpeg", "-loglevel", "error", "-i", str(wav), "-af",
                "adelay=80,apad=pad_dur=0.2,loudnorm=I=-18:TP=-2:LRA=7",
                "-ar", "24000", "-ac", "1", "-b:a", "64k", "-f", "mp3", "-"
            ])
            path.write_bytes(mp3)
            print(f"{path.name}  {len(samples) / rate:.2f} s  {[VOICES[name] for name, _ in lines]}", flush=True)


if __name__ == "__main__":
    main()
