"""Measures and tightens the pace of a narration that is already generated, without generating it again (no paid call).

Works on a voice folder written by tools/voice.py (normally engine/public/voice/<episode>/): one <key>.wav per line,
durations.json and, with ElevenLabs, words.json (start and end of each word, in seconds from the start of the line).

Two commands:

  measure <voice folder>
      For each line: duration, words per second, silence at the head and at the tail, pauses inside the line (and
      before which word), and the gap between the start of a word as words.json reports it and the real sound when a
      silence comes before it (useful to time word-by-word subtitles). Changes nothing.

  tighten <source folder> <output folder> [--tempo 1.06] [--max-pause 0.18]
      Writes the same lines to the output folder:
        --tempo      sped up (or slowed down) without changing the pitch of the voice; 1.06 = 6 % faster;
        --max-pause  with the pauses inside a line brought down to this length (cut in the middle of the silence, with a
                     20 ms crossfade; --keep seconds always stay on each side, so that a soft consonant is not clipped).
      durations.json and words.json are recomputed: the engine re-times the shots and the subtitles by itself.
      The source is never modified; the output folder must be a different one.

Detection options: --threshold -38 (dB, the level under which a stretch counts as silence), --min-silence 0.08 (seconds).
Other options: measure --reported-pause 0.15 (list the inner pauses at least this long);
               tighten --keep 0.07, --algo atempo (default) or rubberband (if ffmpeg was built with librubberband).

What the tool cannot do: judge whether the voice still sounds natural. A tightened voice is always listened to before
it is published. The skill "voice-pacing" says in which order to try the levers and which values have been used.

Needs python3, ffmpeg and ffprobe.

Usage: python3 tools/voice_pace.py measure engine/public/voice/<episode>
       python3 tools/voice_pace.py tighten engine/public/voice/<episode> engine/public/voice/<episode>-tight --tempo 1.06
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

FADE = 0.02  # seconds: crossfade at each cut
# Naming conventions, both recognised: (durations file, words file, keys of a word).
# The first one is what tools/voice.py writes; the second is the same files under their French names.
CONVENTIONS = [("durations.json", "words.json", ("word", "start", "end")), ("durees.json", "mots.json", ("mot", "debut", "fin"))]


def ffmpeg(*args: str) -> str:
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", *args], capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit("ffmpeg failed: " + r.stderr[-600:])
    return r.stderr


def duration(f: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)], capture_output=True, text=True)
    return float(r.stdout.strip())


def silences(f: Path, threshold: float, shortest: float, total: float) -> list[tuple[float, float]]:
    """Silences of the file: a list of (start, end), in seconds."""
    s = ffmpeg("-i", str(f), "-af", f"silencedetect=n={threshold}dB:d={shortest}", "-vn", "-f", "null", "-")
    starts = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", s)]
    ends = [float(x) for x in re.findall(r"silence_end: (-?[\d.]+)", s)]
    return [(max(0.0, d), ends[i] if i < len(ends) else total) for i, d in enumerate(starts)]


def read(folder: Path):
    """Words and naming convention of the folder; the list of lines follows the order of the keys."""
    for durations_name, words_name, keys in CONVENTIONS:
        if (folder / durations_name).exists() or (folder / words_name).exists():
            words = json.loads((folder / words_name).read_text()) if (folder / words_name).exists() else {}
            break
    else:
        durations_name, words_name, keys = CONVENTIONS[0]
        words = {}
    lines = sorted(p.stem for p in folder.glob("*.wav") if not p.name.startswith("_"))
    if not lines:
        sys.exit(f"No .wav file in {folder}")
    return lines, words, (durations_name, words_name, keys)


def split(sil: list[tuple[float, float]], total: float):
    """Separates the silence at the head, the one at the tail, and the pauses inside."""
    head = next((e for s, e in sil if s <= 0.01), 0.0)
    tail = next((total - s for s, e in sil if e >= total - 0.01 and s > 0.01), 0.0)
    inside = [(s, e) for s, e in sil if s > 0.01 and e < total - 0.01]
    return head, tail, inside


def measure(a) -> None:
    folder = Path(a.folder)
    lines, words, (_, _, (k_word, k_start, k_end)) = read(folder)
    total_s, total_words = 0.0, 0
    print(f"{'line':<22}{'length':>7}{'words':>6}{'words/s':>8}{'head':>7}{'tail':>7}  pauses inside")
    gaps = []
    for key in lines:
        f = folder / f"{key}.wav"
        d = duration(f)
        head, tail, inside = split(silences(f, a.threshold, a.min_silence, d), d)
        w = words.get(key, [])
        n = len(w)
        total_s += d
        total_words += n

        def before(t: float) -> str:
            # the word that follows a silence: the one whose reported start is closest to the end of the silence
            if not w:
                return ""
            i = min(range(n), key=lambda j: abs(w[j][k_start] - t))
            return f' before "{w[i][k_word]}"'

        pauses = [f"{e - s:.2f} s at {s:.2f} s{before(e)}" for s, e in inside if e - s >= a.reported_pause]
        print(f"{key:<22}{d:>7.2f}{n or '':>6}{(f'{n / d:.1f}' if n else ''):>8}{head:>7.2f}{tail:>7.2f}  {'; '.join(pauses) or '-'}")
        # gap between the reported start of a word and the moment the sound resumes after a silence
        # (the first word is compared with the start of the sound: after a tone tag, the alignment sometimes places it too late)
        for s, e in [(0.0, head)] + [(s, e) for s, e in inside if e - s >= 0.1]:
            if not w:
                continue
            i = min(range(n), key=lambda j: abs(w[j][k_start] - e))
            gap = w[i][k_start] - e
            if 0.08 <= abs(gap) <= 0.4:
                gaps.append(f'  {key}: "{w[i][k_word]}" (word {i}) reported at {w[i][k_start]:.2f} s, the sound resumes at {e:.2f} s ({"+" if gap > 0 else "-"}{abs(gap):.2f} s)')
    print(f"\nTotal: {len(lines)} lines, {total_s:.2f} s of voice" + (f", {total_words} words, {total_words / total_s:.1f} words/s on average" if total_words else ""))
    print("The gaps between lines are not in these files: they are set by the timing of the composition.")
    if gaps:
        print("\nWords whose reported start is 0.08 s or more away from the sound (reference: the end of the silence before them):")
        print("\n".join(gaps))


def tighten(a) -> None:
    src, dst = Path(a.source), Path(a.output)
    if src.resolve() == dst.resolve():
        sys.exit("The output folder must differ from the source: the original take is never modified.")
    if not 0.7 <= a.tempo <= 1.5:
        sys.exit("--tempo must stay between 0.7 and 1.5.")
    lines, words, (durations_name, words_name, (k_word, k_start, k_end)) = read(src)
    dst.mkdir(parents=True, exist_ok=True)
    keep = max(a.keep, ((a.max_pause or 0) + FADE) / 2)  # silence kept on each side of a cut
    durations, new_words = {}, {}
    before_total = after_total = 0.0
    print(f"{'line':<22}{'before':>7}{'after':>7}  cuts")
    for key in lines:
        f = src / f"{key}.wav"
        d = duration(f)
        cuts = []
        if a.max_pause is not None:
            _, _, inside = split(silences(f, a.threshold, a.min_silence, d), d)
            cuts = [(round(s + keep, 4), round(e - keep, 4)) for s, e in inside if (e - s) - 2 * keep > 0.01]
        tempo = f"atempo={a.tempo}" if a.algo == "atempo" else f"rubberband=tempo={a.tempo}"
        if cuts:
            bounds = [0.0] + [x for c in cuts for x in c]
            segments = [(bounds[i], bounds[i + 1] if i + 1 < len(bounds) else None) for i in range(0, len(bounds), 2)]
            chain = [f"[0:a]atrim={s}" + (f":{e}" if e is not None else "") + f",asetpts=PTS-STARTPTS[s{i}]" for i, (s, e) in enumerate(segments)]
            current = "[s0]"
            for i in range(1, len(segments)):
                chain.append(f"{current}[s{i}]acrossfade=d={FADE}:c1=tri:c2=tri[x{i}]")
                current = f"[x{i}]"
            chain.append(f"{current}{tempo}[o]")
            graph = ";".join(chain)
        else:
            graph = f"[0:a]{tempo}[o]"
        ffmpeg("-y", "-loglevel", "error", "-i", str(f), "-filter_complex", graph, "-map", "[o]", "-c:a", "pcm_s16le", str(dst / f"{key}.wav"))
        nd = duration(dst / f"{key}.wav")
        durations[key] = round(nd, 3)

        def t(x: float) -> float:
            """A time of the source line, moved to the tightened line."""
            removed = 0.0
            for c0, c1 in cuts:
                if x >= c1:
                    removed += (c1 - c0) + FADE
                elif x > c0:
                    return round(max(0.0, c0 - removed) / a.tempo, 3)
            return round(max(0.0, x - removed) / a.tempo, 3)

        if key in words:
            new_words[key] = [{**w, k_start: t(w[k_start]), k_end: min(t(w[k_end]), round(nd, 3))} for w in words[key]]
        before_total += d
        after_total += nd
        print(f"{key:<22}{d:>7.2f}{nd:>7.2f}  " + ("; ".join(f"{c1 - c0 + FADE:.2f} s removed at {c0:.2f} s" for c0, c1 in cuts) or "-"))
    (dst / durations_name).write_text(json.dumps(durations, indent=1))
    if new_words:
        (dst / words_name).write_text(json.dumps(new_words, ensure_ascii=False, indent=1))
    saved = before_total - after_total
    print(f"\nTotal: {before_total:.2f} s -> {after_total:.2f} s ({saved:.2f} s less, {100 * saved / before_total:.1f} %); tempo {a.tempo} ({a.algo})"
          + (f", pauses brought down to {2 * keep - FADE:.2f} s" if a.max_pause is not None else "") + f" -> {dst}")
    if a.tempo > 1.1:
        print("Warning: above 1.10 the speed-up is likely to be heard. Better to shorten the text, or to generate again with the speed setting of the voice engine.")
    print("Next: listen to the whole result, then point the composition to this folder.")


def main() -> None:
    ap = argparse.ArgumentParser(description="Measures and tightens the pace of an already generated narration (no new generation).")
    sp = ap.add_subparsers(dest="command", required=True)
    common = argparse.ArgumentParser(add_help=False)
    common.add_argument("--threshold", type=float, default=-38.0, help="level, in dB, under which a stretch counts as silence (default: -38)")
    common.add_argument("--min-silence", type=float, default=0.08, help="shortest silence detected, in seconds (default: 0.08)")
    m = sp.add_parser("measure", parents=[common], help="measure without changing anything")
    m.add_argument("folder")
    m.add_argument("--reported-pause", type=float, default=0.15, help="list the inner pauses at least this long (default: 0.15)")
    m.set_defaults(f=measure)
    s = sp.add_parser("tighten", parents=[common], help="write a sped-up copy, with shorter pauses")
    s.add_argument("source")
    s.add_argument("output")
    s.add_argument("--tempo", type=float, default=1.0, help="1.06 = 6 %% faster, pitch kept (default: 1.0)")
    s.add_argument("--max-pause", type=float, default=None, help="bring the inner pauses down to this length, in seconds (default: leave them alone)")
    s.add_argument("--keep", type=float, default=0.07, help="silence always kept on each side of a cut (default: 0.07)")
    s.add_argument("--algo", choices=["atempo", "rubberband"], default="atempo")
    s.set_defaults(f=tighten)
    a = ap.parse_args()
    a.f(a)


if __name__ == "__main__":
    main()
