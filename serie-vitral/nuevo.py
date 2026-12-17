"""Start a new vitral reel folder next to serie-vitral/.

Run from the vitral folder: python serie-vitral/nuevo.py <slug>
Creates <slug>/ with the HyperFrames files, config.json, guion.md and a scene.js to fill in.
"""
import datetime
import io
import json
import os
import shutil
import sys

slug = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
dst = os.path.join(os.path.dirname(HERE), slug)
if os.path.exists(dst):
    sys.exit(f"{dst} already exists")
os.makedirs(os.path.join(dst, "assets", "musica"))
for f in ("hyperframes.json", "guion.md", "scene.js"):
    shutil.copy(os.path.join(HERE, "plantilla", f), dst)
# HyperFrames' own agent notes (written by `npx hyperframes init`, not part of this repo): copied only when present
if os.path.exists(os.path.join(HERE, "plantilla", "CLAUDE.md")):
    shutil.copy(os.path.join(HERE, "plantilla", "CLAUDE.md"), dst)
w = lambda name, data: io.open(os.path.join(dst, name), "w", encoding="utf-8").write(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
v = "hyperframes@0.9.91"
w("package.json", {"name": slug, "private": True, "type": "module",
                   "scripts": {k: f"npx --yes {v} {k if k != 'dev' else 'preview'}" for k in ("dev", "check", "render", "publish")}})
w("meta.json", {"id": slug, "name": slug, "createdAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")})
w("config.json", {
    "title": "¿PREGUNTA FINAL?",
    "cta": "Dime en los comentarios qué piensas y sígueme para la próxima historia",
    "end_hold": 4.5,
    "follow": True,  # channel avatar with the follow «+» pops in on the spoken «sígueme» (needs it in the narration)
    "src": "assets/narracion-raw.mp3",
    "music": "assets/musica/PISTA.mp3",
    "off": 0.6,
    "captions": "kinetic",
    "duration": 90,
    "mid_verses": [{"after": 0, "voice": "assets/versiculo.mp3", "gain": 1.3, "ref": "LIBRO 0:0", "text": "«…»"}],
    "shots": [["s2", 4]],
})
print("created", dst)
