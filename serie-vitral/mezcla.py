"""Mix a vitral reel's final MP4: render.mp4 (video) + narration + verse voices + music, loudness -14 LUFS.

Run from a reel folder after build.py and the HyperFrames render: python ../serie-vitral/mezcla.py [output.mp4]
Reads timing.json "audio" (written by build.py). Default output: ../<config "output" or folder name>.mp4.
Music: 0.6 in the first 0.7 s, 0.2 under any verse voice, 0.32 under the narration, 0.5 after it, fade out 3 s.
--dry prints the ffmpeg command instead of running it.
"""
import io
import json
import os
import subprocess
import sys

tm = json.load(io.open("timing.json", encoding="utf-8"))
cfg = json.load(io.open("config.json", encoding="utf-8"))
A, dur = tm["audio"], tm["dur"]
args = [a for a in sys.argv[1:] if a != "--dry"]
out = args[0] if args else os.path.join("..", cfg.get("output", os.path.basename(os.getcwd())) + ".mp4")
ms = lambda s: int(round(s * 1000))

inputs, chains, labels = ["render.mp4", A["voice"]], [f"[1]adelay={ms(A['off'])}|{ms(A['off'])}[v]"], ["[v]"]
quiet = []  # windows where a verse voice reads: music goes down
voices = [(m["voice"], m["at"], m["gain"], (m["s"], m["s"] + m["d"])) for m in A["mids"]]
if A.get("verse"):
    v = A["verse"]
    voices.append((v["src"], v["at"], v["gain"], (v["at"] - 0.5, A["voiceEnd"] + 0.6)))
for k, (src, at, gain, win) in enumerate(voices):
    i = len(inputs)
    inputs.append(src)
    chains.append(f"[{i}]volume={gain},adelay={ms(at)}|{ms(at)}[q{k}]")
    labels.append(f"[q{k}]")
    quiet.append(win)
mi = len(inputs)
inputs.append(A["music"])
duck = "+".join(f"between(t,{a:.2f},{b:.2f})" for a, b in quiet) or "0"
g = cfg.get("music_gain", 1)
vol = f"{g}*if(lt(t,0.7),0.6,if({duck},0.2,if(lt(t,{A['voiceEnd']:.2f}),0.32,0.5)))"
chains.append(f"[{mi}]atrim=0:{dur},volume='{vol}':eval=frame,afade=t=out:st={dur - 3:.2f}:d=3[m]")
labels.append("[m]")
graph = ";".join(chains) + ";" + "".join(labels) + \
    f"amix=inputs={len(labels)}:normalize=0:duration=longest,atrim=0:{dur},loudnorm=I=-14:TP=-1.5:LRA=11[a]"
cmd = ["ffmpeg", "-y", "-loglevel", "error"] + [x for s in inputs for x in ("-i", s)] + \
    ["-filter_complex", graph, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", out]
if "--dry" in sys.argv:
    print(graph)
else:
    subprocess.run(cmd, check=True)
    print("wrote", out)
