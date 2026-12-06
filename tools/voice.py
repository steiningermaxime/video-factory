"""Generates the narration of an episode: one WAV per line, with the account's voice, and measures the durations.

Input: a narration script, engine/scripts/<episode>.voice.json:
  {"note": "...",
   "engine": {"elevenlabs": {"voice_id": "...", "model_id": "eleven_v4", "voice_settings": {"stability": 0.4, ...}}}
          or {"piper": {"model": "path/to/voice.onnx", "length_scale": 1.0}},
   "lines": {"01-signature": "[excited] Text of the line", ...}}
  ElevenLabs (paid API) understands performance tags such as [excited]; they are never shown in subtitles.
  Piper (local, free) has no tags: they are removed before synthesis.
  The ElevenLabs API key is never stored in the project: it is read from the ELEVENLABS_API_KEY environment variable,
  or else from ~/.config/video-factory/elevenlabs.key (chmod 600).

Output, in the output folder (normally engine/public/voice/<episode>/):
  <key>.wav        each line, silence trimmed at both ends, mean level about -21 dB (peak at most -3 dB), 48 kHz true stereo
  durations.json   {"<key>": seconds}
  words.json       ElevenLabs only: {"<key>": [{"word": "Hello", "start": 0.0, "end": 0.31}, ...]} (times relative to the line)
The engine reads these files and times every shot from them. The level is final: templates add no make-up gain.

Usage: python3 tools/voice.py engine/scripts/<episode>.voice.json engine/public/voice/<episode>
       uv run --python 3.11 --with piper-tts tools/voice.py ...   (Piper voices)
       python3 tools/voice.py --models                            (list the ElevenLabs models your key can use)
"""
import argparse
import base64
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
import wave
from pathlib import Path

KEY_FILE = Path.home() / ".config/video-factory/elevenlabs.key"
DEFAULT_MODEL = "eleven_v4"
TARGET_MEAN, MAX_PEAK = -21.0, -3.0  # dB


def api_key() -> str:
    k = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not k and KEY_FILE.exists():
        k = KEY_FILE.read_text().strip()
    if not k:
        sys.exit(f"No ElevenLabs key: set ELEVENLABS_API_KEY or create {KEY_FILE} (chmod 600)")
    return k


def api(path: str, body: dict | None = None) -> bytes:
    req = urllib.request.Request("https://api.elevenlabs.io" + path, data=json.dumps(body).encode() if body else None,
                                 headers={"xi-api-key": api_key(), "Content-Type": "application/json", "User-Agent": "video-factory-voice/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        sys.exit(f"ElevenLabs refused the request ({e.code}): {e.read().decode(errors='replace')[:400]}")


def list_models() -> None:
    for m in json.loads(api("/v1/models")):
        if m.get("can_do_text_to_speech"):
            langs = ", ".join(sorted(lang["language_id"] for lang in m.get("languages", [])))
            print(f"{m['model_id']:32s} {m['name']:30s} {langs[:60]}")


def duration(f: Path) -> float:
    with wave.open(str(f)) as w:
        return w.getnframes() / w.getframerate()


def ffmpeg(*args: str) -> None:
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *args], check=True)


def words_from_alignment(al: dict) -> list[dict]:
    """Words and their times from ElevenLabs' character alignment; [tags] are not words."""
    words, cur, in_tag = [], None, False
    for c, t0, t1 in zip(al.get("characters", []), al.get("character_start_times_seconds", []), al.get("character_end_times_seconds", [])):
        if c == "[":
            in_tag = True
        if in_tag or c.isspace():
            if cur:
                words.append(cur)
                cur = None
            if c == "]":
                in_tag = False
            continue
        if cur is None:
            cur = {"word": c, "start": t0, "end": t1}
        else:
            cur["word"] += c
            cur["end"] = t1
    if cur:
        words.append(cur)
    # lone punctuation ("?", "!", ":") sticks to the previous word
    merged: list[dict] = []
    for w in words:
        if merged and not re.search(r"\w", w["word"]):
            merged[-1]["word"] += " " + w["word"]
            merged[-1]["end"] = w["end"]
        else:
            merged.append(w)
    return merged


def synthesize(engine: dict, key: str, text: str, out: Path, raw: Path) -> list[dict] | None:
    """Writes the raw WAV of one line; returns its words (ElevenLabs) or None (Piper)."""
    if "elevenlabs" in engine:
        e = engine["elevenlabs"]
        body = {"text": text, "model_id": e.get("model_id", DEFAULT_MODEL)}
        if e.get("voice_settings"):
            body["voice_settings"] = e["voice_settings"]
        rep = json.loads(api(f"/v1/text-to-speech/{e['voice_id']}/with-timestamps?output_format=mp3_44100_128", body))
        mp3 = out / f"_{key}.mp3"
        mp3.write_bytes(base64.b64decode(rep["audio_base64"]))
        ffmpeg("-i", str(mp3), str(raw))
        mp3.unlink()
        return words_from_alignment(rep.get("alignment") or rep.get("normalized_alignment") or {})
    p = engine["piper"]
    plain = re.sub(r"\s+", " ", re.sub(r"\[[^\]]*\]", " ", text)).strip()
    subprocess.run([sys.executable, "-m", "piper", "-m", p["model"], "--length-scale", str(p.get("length_scale", 1)), "-f", str(raw)],
                   input=plain.encode(), check=True, capture_output=True)
    return None


def main() -> None:
    ap = argparse.ArgumentParser(description="Generate the narration of an episode (one WAV per line, durations.json, words.json).",
                                 epilog="Example: python3 tools/voice.py engine/scripts/example-quiz.voice.json engine/public/voice/example-quiz")
    ap.add_argument("script", nargs="?", help="narration script, engine/scripts/<episode>.voice.json")
    ap.add_argument("output", nargs="?", help="output folder, normally engine/public/voice/<episode>")
    ap.add_argument("--models", action="store_true", help="list the ElevenLabs text-to-speech models available to your key, then exit")
    a = ap.parse_args()
    if a.models:
        list_models()
        return
    if not a.script or not a.output:
        ap.error("give a script and an output folder (or --models)")

    script = json.loads(Path(a.script).read_text())
    engine = script.get("engine") or {k: script[k] for k in ("elevenlabs", "piper") if k in script}
    if not ("elevenlabs" in engine or "piper" in engine):
        sys.exit('The script needs "engine": {"elevenlabs": {...}} or {"piper": {...}}')
    if "elevenlabs" in engine:
        voice_id = str(engine["elevenlabs"].get("voice_id", "")).strip()
        if not voice_id or voice_id.startswith("<"):
            sys.exit('Set "voice_id" in the script to your ElevenLabs voice id')
    out = Path(a.output)
    out.mkdir(parents=True, exist_ok=True)
    durations: dict[str, float] = {}
    all_words: dict[str, list[dict]] = {}

    for key, text in script["lines"].items():
        raw = out / f"_{key}.wav"
        words = synthesize(engine, key, text, out, raw)
        # trim leading silence (word times move back by the same amount), then trailing silence (reverse, trim, reverse)
        head = out / f"_{key}-head.wav"
        ffmpeg("-i", str(raw), "-af", "silenceremove=start_periods=1:start_threshold=-45dB", str(head))
        shift = duration(raw) - duration(head)
        trimmed = out / f"_{key}-trim.wav"
        ffmpeg("-i", str(head), "-af", "areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse", str(trimmed))
        head.unlink()
        if words is not None:
            for w in words:
                w["start"] = round(max(0.0, w["start"] - shift), 3)
                w["end"] = round(max(0.0, w["end"] - shift), 3)
            all_words[key] = words
        # one measured gain per line (one-pass "loudnorm" is unreliable under 3 s: short lines came out far too quiet)
        m = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(trimmed), "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr
        mean = float(m.split("mean_volume:")[1].split("dB")[0])
        peak = float(m.split("max_volume:")[1].split("dB")[0])
        gain = min(TARGET_MEAN - mean, MAX_PEAK - peak)  # aim for the target mean without exceeding the peak limit
        final = out / f"{key}.wav"
        # true stereo by copying the channel ("-ac 2" would spread the mono at -3 dB on each side)
        ffmpeg("-i", str(trimmed), "-af", f"volume={gain:.2f}dB,aresample=48000,pan=stereo|c0=c0|c1=c0", str(final))
        trimmed.unlink()
        raw.unlink()
        durations[key] = round(duration(final), 2)
        print(f"{key:16s} {durations[key]:5.2f} s  mean {mean + gain:6.1f} dB  peak {peak + gain:5.1f} dB  {text}")

    (out / "durations.json").write_text(json.dumps(durations, indent=1))
    if all_words:
        (out / "words.json").write_text(json.dumps(all_words, ensure_ascii=False, indent=1))
    elif (out / "words.json").exists():
        (out / "words.json").unlink()  # left over from another engine: the engine estimates word times instead
    print("total spoken:", round(sum(durations.values()), 1), "s")


if __name__ == "__main__":
    main()
