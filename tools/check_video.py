"""Automatic check of a rendered video, for the tester agent.

Checks the file (format, duration, sound), looks for black or frozen frames and for gaps in the sound, and extracts
contact sheets (2 frames per second), the frames around each cut, and the first and last frames (loop check),
which the tester then looks at.

Output folder: the one given, or qc/check-<episode>/ at the root of the repository (for final/<episode folder>/video.mp4
the episode is the folder name; otherwise the file name). It receives the sheets and report.json.

Usage: uv run --with pillow tools/check_video.py <video.mp4> [output folder]
       (python3 tools/check_video.py ... works too if Pillow is installed)
"""
import json
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent


def run(*a: str) -> subprocess.CompletedProcess:
    return subprocess.run(a, capture_output=True, text=True)


def default_output(video: Path) -> Path:
    name = video.stem
    if name in ("video", "video-upload"):  # final/2026-01-31-quiz-planets/video.mp4 -> quiz-planets
        name = re.sub(r"^\d{4}-\d{2}-\d{2}-", "", video.parent.name)
    return ROOT / "qc" / f"check-{name}"


def main() -> None:
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        sys.exit(0 if len(sys.argv) > 1 else 2)
    video = Path(sys.argv[1]).resolve()
    if not video.exists():
        sys.exit(f"No such file: {video}")
    out = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else default_output(video)
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob("*.jpg"):
        old.unlink()

    info = json.loads(run("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(video)).stdout)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    a = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    length = float(info["format"]["duration"])
    alerts: list[str] = []
    ok: list[str] = []

    def check(cond: bool, text_ok: str, text_ko: str) -> None:
        (ok if cond else alerts).append(text_ok if cond else text_ko)

    check((v["width"], v["height"]) == (1080, 1920), "1080x1920", f"size {v['width']}x{v['height']} instead of 1080x1920")
    check(v["codec_name"] == "h264", "H.264", f"video codec {v['codec_name']}")
    check(v["r_frame_rate"] in ("30/1", "30000/1001"), "30 fps", f"frame rate {v['r_frame_rate']}")
    check(a is not None and a["codec_name"] == "aac", "AAC audio track", "no AAC audio track")
    check(8 <= length <= 95, f"duration {length:.1f} s", f"duration {length:.1f} s outside 8 to 95 s")
    check(b"moov" in video.read_bytes()[:4096], "faststart", "'moov' header not at the start of the file (no faststart)")

    # sound: level, and long silent stretches
    det = run("ffmpeg", "-hide_banner", "-i", str(video), "-af", "volumedetect,silencedetect=n=-50dB:d=6", "-vn", "-f", "null", "-").stderr
    peak_m = re.search(r"max_volume: (-?[\d.]+) dB", det)
    mean_m = re.search(r"mean_volume: (-?[\d.]+) dB", det)
    if peak_m:
        peak = float(peak_m.group(1))
        check(-14 <= peak <= -1, f"peak level {peak} dB", f"peak level {peak} dB (expected -14 to -1 dB; -91 dB = silent)")
    silences = re.findall(r"silence_start: ([\d.]+)", det)
    if silences:
        alerts.append("stretches of more than 6 s without any sound, starting at: " + ", ".join(f"{float(x):.1f} s" for x in silences))
    # gaps: any stretch of more than 0.6 s with no voice or sound. In a short video a gap shows;
    # only the thinking time of a quiz and the very end of the video are acceptable.
    gp = run("ffmpeg", "-hide_banner", "-i", str(video), "-af", "silencedetect=n=-38dB:d=0.6", "-vn", "-f", "null", "-").stderr
    gaps = [(round(float(end) - float(d), 2), round(float(d), 2)) for end, d in re.findall(r"silence_end: ([\d.]+) \| silence_duration: ([\d.]+)", gp)]

    # picture: black frames, frozen frames, cuts
    img = run("ffmpeg", "-hide_banner", "-i", str(video), "-vf", "blackdetect=d=0.1:pix_th=0.08,freezedetect=n=0.001:d=1.5", "-an", "-f", "null", "-").stderr
    for t0 in re.findall(r"black_start:([\d.]+)", img):
        alerts.append(f"black frame at {float(t0):.2f} s")
    for t0 in re.findall(r"freeze_start: ([\d.]+)", img):
        alerts.append(f"picture frozen for more than 1.5 s from {float(t0):.2f} s (normal on an end screen, not elsewhere)")
    sc = run("ffmpeg", "-hide_banner", "-i", str(video), "-vf", "select='gt(scene,0.25)',showinfo", "-an", "-f", "null", "-").stderr
    cuts = sorted({round(float(x), 2) for x in re.findall(r"pts_time:([\d.]+)", sc)})

    def frame(t: float, path: Path, width: int = 360) -> None:
        run("ffmpeg", "-y", "-loglevel", "error", "-ss", f"{max(0, t):.3f}", "-i", str(video), "-frames:v", "1", "-vf", f"scale={width}:-1", "-q:v", "3", str(path))

    def sheet(times: list[float], name: str, cols: int = 8, width: int = 360) -> None:
        tmp = out / "_t.jpg"
        thumbs = []
        for t in times:
            frame(t, tmp, width)
            if tmp.exists():
                im = Image.open(tmp).convert("RGB")
                draw = ImageDraw.Draw(im)
                draw.rectangle((0, 0, 118, 34), fill="#000")
                draw.text((8, 8), f"{t:6.2f} s", fill="#fff")
                thumbs.append(im)
                tmp.unlink()
        if not thumbs:
            return
        w, h = thumbs[0].size
        rows = (len(thumbs) + cols - 1) // cols
        page = Image.new("RGB", (w * cols, h * rows), "#111")
        for i, im in enumerate(thumbs):
            page.paste(im, ((i % cols) * w, (i // cols) * h))
        page.save(out / name, quality=85)

    # dense sheets: 2 frames per second, 16 per page (8 columns, 2 rows)
    times = [i * 0.5 for i in range(int(length * 2))]
    for n, page in enumerate([times[i:i + 16] for i in range(0, len(times), 16)]):
        sheet(page, f"sheet-{n + 1:02d}.jpg")
    # around each cut: the frame just before, then 2, 5 and 10 frames after (where entrance animations show)
    around = [x for c in cuts for x in (c - 0.04, c + 0.07, c + 0.17, c + 0.34)]
    for n in range(0, len(around), 16):
        sheet(around[n:n + 16], f"cuts-{n // 16 + 1:02d}.jpg")
    # first and last frames, large, to check the loop
    frame(0, out / "first.jpg", 720)
    frame(length - 0.05, out / "last.jpg", 720)

    report = {
        "video": str(video), "duration": round(length, 2), "ok": ok, "alerts": alerts,
        "sound_gaps": [f"{d:.1f} s without sound from {t:.1f} s" for t, d in gaps], "cuts": cuts,
        "mean_level_db": float(mean_m.group(1)) if mean_m else None,
        "sheets": sorted(p.name for p in out.glob("*.jpg")),
    }
    (out / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1))
    print(json.dumps(report, ensure_ascii=False, indent=1))
    print("Folder:", out)


if __name__ == "__main__":
    main()
