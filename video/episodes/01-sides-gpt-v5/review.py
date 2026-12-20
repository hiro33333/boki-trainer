"""完成した第5版から、変更した3か所だけを確認用に抜き出す。"""
import json
import subprocess
from pathlib import Path

episode = Path(__file__).resolve().parent
out = episode.parents[1] / "out" / episode.name
main = out / "narration"
timing = json.loads((main / "timing.json").read_text(encoding="utf-8"))
scenes = {s["id"]: s for s in timing["scenes"]}

def from_line(scene, key):
    return next(l["start"] for l in scenes[scene]["lines"] if l["k"] == key) - .15

cuts = [
    (scenes["mirror"]["start"]+.4, scenes["mirror"]["end"]-.04),
    (from_line("legacy", "keep"), scenes["legacy"]["end"]-.04),
    (from_line("rules", "end"), timing["total"]),
]
source = main / "video.mp4"
clip = out / "変更箇所の確認用.mp4"
args = ["ffmpeg", "-v", "error", "-y"]
for start, end in cuts:
    args += ["-ss", str(start), "-t", str(end-start), "-i", str(source)]
streams = "".join(f"[{i}:v:0][{i}:a:0]" for i in range(len(cuts)))
graph = f"{streams}concat=n={len(cuts)}:v=1:a=1[full][sound];[full]scale=1280:720:flags=lanczos[img]"
subprocess.run(args + [
    "-filter_complex", graph, "-map", "[img]", "-map", "[sound]", "-map_chapters", "-1",
    "-metadata", "title=借方・貸方 第5版 変更箇所の確認用",
    "-metadata", "comment="+timing["speakers"]["N"]["credit"],
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", str(clip)
], check=True)
duration = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries",
    "format=duration", "-of", "csv=p=0", str(clip)]))
assert abs(duration-sum(end-start for start,end in cuts)) < .15
print("Review:", duration, "s.")
