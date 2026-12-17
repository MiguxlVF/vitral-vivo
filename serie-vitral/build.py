"""Build a vitral reel's index.html from serie-vitral/base.html + engine.js and the reel's scene.js.

Run from a reel folder: python ../serie-vitral/build.py
Reads config.json and assets/transcript.json. The narration plays as recorded (no silence cuts),
so caption times are the transcript times plus config "off".
Shots come from config.json "shots" ([id, caption index] or [id, caption index, true] for a cut
without the dark dip); "s1" starts at 0 and the last shot starts after the voice ends.
Scenes read caption start times as MARKS["c<index>"].
"""
import io
import json
import os
import re
import shutil
import subprocess
import sys

cfg = json.load(io.open("config.json", encoding="utf-8"))
# base.html and engine.js come from the engine folder named in config "engine", a sibling of the reel folder
LIB = os.path.abspath(os.path.join("..", cfg.get("engine", "serie-vitral")))
OFF = cfg.get("off", 0.6)
DUR = cfg["duration"]
words = json.load(io.open("assets/transcript.json", encoding="utf-8"))
# no "groups" in config: captions of up to 3 words, cut after punctuation.
# python build.py --groups prints the numbered groups (shot starts use these numbers) and stops.
if "groups" not in cfg:
    gs, cur = [], []
    for w in words:
        cur.append(w["text"])
        if len(cur) == 3 or w["text"][-1:] in ",.?!:;»":
            gs.append(" ".join(cur))
            cur = []
    cfg["groups"] = gs + [" ".join(cur)] * bool(cur)
if "--groups" in sys.argv:
    for i, g in enumerate(cfg["groups"]):
        print(i, g if isinstance(g, str) else g[0])
    sys.exit(0)


def hl(text):
    return re.sub(r"\*([^*]+)\*", r'<span class="hl">\1</span>', text)


def probe(path):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                                capture_output=True, text=True, check=True).stdout)


# mid_verses: [{"after": group index, "voice": mp3, "text": ..., "ref": ..., "gain": 1.3}]
# A second voice reads a verse between two narration groups: the narration is cut after that group,
# a silence as long as the verse (plus lead-in and reading time) is inserted, and the later words
# shift by it, so captions and shots keep following the voice.
MID_LEAD, MID_TAIL = 0.6, 1.4
mids = []
if cfg.get("mid_verses"):
    ends, k = [], 0
    for g in cfg["groups"]:
        k += g[1] if isinstance(g, list) else len(g.split())
        ends.append(k)
    shift, cuts = 0.0, []
    raw = [(w["start"], w["end"]) for w in words]  # cut points in the recording, before any shift
    for mv in sorted(cfg["mid_verses"], key=lambda m: m["after"]):
        n = ends[mv["after"]]
        assert 0 < n < len(words), f"mid verse after group {mv['after']} is not between two words"
        cut = round((raw[n - 1][1] + raw[n][0]) / 2, 3)
        vd = probe(mv["voice"])
        gap = round(MID_LEAD + vd + MID_TAIL, 3)
        at = cut + shift + OFF  # timeline time where the silence starts
        mids.append({**mv, "s": round(at, 3), "d": gap, "vs": round(at + MID_LEAD, 3)})
        cuts.append((cut, gap))
        for w in words[n:]:
            w["start"] = round(w["start"] + gap, 3)
            w["end"] = round(w["end"] + gap, 3)
        shift += gap
    # rebuild the narration with the silences in place
    src, out = cfg["src"], "assets/narracion-montada.wav"
    bounds = [0.0] + [c for c, _ in cuts]
    parts = []
    for i, a in enumerate(bounds):
        b = bounds[i + 1] if i + 1 < len(bounds) else None
        trim = f"atrim=start={a}" + (f":end={b}" if b is not None else "")
        pad = f",apad=pad_dur={cuts[i][1]}" if i < len(cuts) else ""
        parts.append(f"[0:a]{trim},asetpts=PTS-STARTPTS{pad}[p{i}]")
    graph = ";".join(parts) + ";" + "".join(f"[p{i}]" for i in range(len(bounds))) + f"concat=n={len(bounds)}:v=0:a=1[a]"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-filter_complex", graph, "-map", "[a]", out], check=True)
    cfg["src"] = out


# groups -> caption timings; a group may be ["text", n] when the transcript splits words differently
wi, caps = 0, []
for g in cfg["groups"]:
    text, n = (g[0], g[1]) if isinstance(g, list) else (g, len(g.split()))
    seg = words[wi:wi + n]
    wi += n
    caps.append({"text": text, "start": seg[0]["start"] + OFF, "end": seg[-1]["end"] + OFF,
                 "said": " ".join(w["text"] for w in seg)})
assert wi == len(words), f"groups use {wi} tokens, transcript has {len(words)}"

# caption windows: open just before the first word, close at the next group (or after a pause)
cap_items, cap_html = [], []
for i, c in enumerate(caps):
    s = round(c["start"] - 0.06, 3)
    nxt = caps[i + 1] if i + 1 < len(caps) else None
    if nxt is None:
        e = c["end"] + 0.3
    elif nxt["start"] - c["end"] < 0.6:
        e = nxt["start"] - 0.06
    else:
        e = c["end"] + 0.35
    e = round(e, 3)
    cid = f"cap-{i + 1:02d}"
    cap_items.append({"id": cid, "s": s, "e": e})
    cap_html.append(
        f'      <div id="{cid}" class="cap clip" data-start="{s}" data-duration="{round(e - s, 3)}" '
        f'data-track-index="2"><span class="ci">{hl(c["text"])}</span></div>'
    )

if cfg.get("captions") == "kinetic":
    # kinetic captions: chunks of up to 3 words that light up word by word
    toks, start = [], 0
    for g in cfg["groups"]:
        text = g[0] if isinstance(g, list) else g
        n = g[1] if isinstance(g, list) else len(text.split())
        parts, inhl = [], False
        for w in text.split():
            inhl = inhl or w.startswith("*")
            parts.append((w.replace("*", ""), inhl))
            if "*" in w[1:]:
                inhl = False
        for k, (w, hlw) in enumerate(parts):
            ww = words[min(start + k, start + n - 1)]
            toks.append({"w": w, "hl": hlw, "s": round(ww["start"] + OFF, 3), "e": round(ww["end"] + OFF, 3), "brk": k == len(parts) - 1})
        start += n
    # split each phrase (group end or punctuation) into even chunks of at most 3 words: 4 -> 2+2, 5 -> 3+2
    chunks, seg = [], []
    def even(seg):
        k = -(-len(seg) // 3)
        q, r = divmod(len(seg), k)
        i = 0
        for j in range(k):
            m = q + (1 if j < r else 0)
            chunks.append(seg[i:i + m]); i += m
    for tk in toks:
        seg.append(tk)
        if tk["brk"] or re.search(r"[,.:?»]$", tk["w"]):
            even(seg); seg = []
    if seg: even(seg)
    cap_items, cap_html = [], []
    for i, ch in enumerate(chunks):
        s = round(ch[0]["s"] - 0.06, 3)
        nxt = chunks[i + 1] if i + 1 < len(chunks) else None
        e = nxt[0]["s"] - 0.1 if nxt and nxt[0]["s"] - ch[-1]["e"] < 0.6 else ch[-1]["e"] + 0.35
        e = round(e, 3)
        cid = f"cap-{i + 1:02d}"
        spans = "".join(f'<span class="w{" hl" if t["hl"] else ""}">{t["w"]}</span> '
                        for t in ch)
        cap_items.append({"id": cid, "s": s, "e": e, "tilt": (-2.2, 1.6, -1.2, 2.4)[i % 4], "words": [t["s"] for t in ch]})
        cap_html.append(f'      <div id="{cid}" class="cap clip" data-start="{s}" data-duration="{round(e - s, 3)}" '
                        f'data-track-index="2"><div class="cartela">{spans.strip()}</div></div>')

voice_end = round(caps[-1]["end"], 3)
verse_start = round(voice_end + 0.5, 3)
VV = cfg.get("verse_voice")  # optional second voice reading the verse over its card
vv_audio = None
END_VERSE = bool(cfg.get("verse_text"))  # a reel whose verses are all mid_verses has no end card
if not END_VERSE:
    verse_start = title_start = round(voice_end + 0.8, 3)
    DUR = round(title_start + cfg.get("end_hold", 6.5), 1)  # seconds the end card holds; shorter = less dead time
    audio_end, vv_html = voice_end, ""
elif VV:
    vdur = probe(VV)
    vv_start = round(verse_start + 0.5, 3)
    title_start = round(vv_start + vdur + 0.6, 3)
    DUR = round(title_start + cfg.get("end_hold", 6.5), 1)  # seconds the end card holds; shorter = less dead time
    audio_end = round(vv_start + vdur, 3)
    vv_audio = {"src": VV, "at": vv_start, "gain": cfg.get("verse_voice_gain", 1)}
    vv_html = (f'      <audio id="versiculo" class="clip" src="{VV}" data-start="{vv_start}" data-track-index="12" '
               f'data-volume="{cfg.get("verse_voice_gain", 1)}"></audio>')
else:
    title_start = round(verse_start + cfg.get("verse_hold", 5.4), 3)
    audio_end, vv_html = voice_end, ""
shots = [{"id": "s1", "a": 0}]
for sh in cfg["shots"]:
    # a shot starts at a caption index, or at a mid verse given as "mv1", "mv2"...
    a = mids[int(sh[1][2:]) - 1]["s"] if isinstance(sh[1], str) else caps[sh[1]]["start"] - 0.05
    shots.append({"id": sh[0], "a": round(a, 3), "nodip": len(sh) > 2 and sh[2]})
shots.append({"id": f"s{len(shots) + 1}", "a": round(voice_end + 0.25, 3)})
for i, s in enumerate(shots):
    s["b"] = shots[i + 1]["a"] if i + 1 < len(shots) else DUR
marks = {f"c{i}": round(c["start"], 3) for i, c in enumerate(caps)}
marks.update(voiceEnd=voice_end, verseStart=verse_start, titleStart=title_start)
for i, m in enumerate(mids):
    marks[f"mv{i + 1}"] = m["s"]

html = io.open(os.path.join(LIB, "base.html"), encoding="utf-8").read()
if not END_VERSE:
    html = re.sub(r'      <div id="verse".*?\n      </div>\n', "", html, count=1, flags=re.S)
    html = re.sub(r'      tl\.[^\n]*#vplate[^\n]*\n', "", html)
    cfg.update(verse_text="", verse_ref="")
if mids:
    # mid verse cards reuse the end card's look
    html = re.sub(r"#verse( \.\w+)? \{", lambda m: f"#verse{m.group(1) or ''}, .mv{m.group(1) or ''} {{", html)
    cards = "".join(
        f'      <div id="mv{i}" class="mv clip" data-start="{m["s"]}" data-duration="{m["d"]}" data-track-index="3">\n'
        f'        <div class="plate" id="mvp{i}">\n          <div class="vt">{m["text"]}</div>\n'
        f'          <div class="vr">{m["ref"]}</div>\n        </div>\n      </div>\n'
        for i, m in enumerate(mids, 1))
    html = html.replace("<!--CAPTIONS-->", "<!--CAPTIONS-->\n" + cards.rstrip("\n"))
    vv_html = "\n".join(
        [vv_html] * bool(vv_html) +
        [f'      <audio id="mva{i}" class="clip" src="{m["voice"]}" data-start="{m["vs"]}" data-track-index="{12 + i}" '
         f'data-volume="{m.get("gain", 1)}"></audio>' for i, m in enumerate(mids, 1)])
    anim = "".join(
        f'      tl.fromTo("#mvp{i}", {{ opacity: 0, y: 30 }}, {{ opacity: 1, y: 0, duration: 0.7, ease: "power2.out" }}, {m["s"]});\n'
        f'      tl.to("#mvp{i}", {{ opacity: 0, duration: 0.5, ease: "power2.in" }}, {round(m["s"] + m["d"] - 0.5, 3)});\n'
        for i, m in enumerate(mids, 1))
    html = html.replace('      tl.fromTo("#tl1"', anim + '      tl.fromTo("#tl1"', 1)
# follow avatar (config "follow": true, user 2026-12-16): the app's own follow control, big. On the spoken «sígueme» a round
# avatar (serie-vitral/avatar.png, the channel logo) with a red «+» badge and a gold «SÍGUEME» label pops in;
# the «+» pulses, turns into a check and gold glass bursts out; it holds until the voice ends. Off: the markers just go away.
follow_html = follow_anim = ""
if cfg.get("follow"):
    norm = lambda s: re.sub(r"[^a-zñ]", "", s.lower().replace("í", "i"))
    fw = next((w for w in words if norm(w["text"]) == "sigueme"), None)
    assert fw, 'config "follow": true needs the word «sígueme» in the narration'
    if not os.path.exists("assets/avatar.png"):
        shutil.copyfile(os.path.join(LIB, "avatar.png"), "assets/avatar.png")
    fa = round(fw["start"] + OFF, 3)
    fs, fe = round(fa - 0.2, 3), round(voice_end + 0.4, 3)
    svg = lambda d: f'<svg width="56" height="56" viewBox="0 0 56 56"><path d="{d}" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    plus, check = svg("M28 8v40M8 28h40").replace("<path", '<path stroke="#fff"'), svg("M9 29l12 12 26-27").replace("<path", '<path stroke="#f0304a"')
    N = 10
    follow_html = (f'      <div id="follow" class="clip" data-start="{fs}" data-duration="{round(fe - fs, 3)}" data-track-index="5">\n'
                   f'        <div class="ring"></div><div class="av"><img src="assets/avatar.png" alt=""></div>\n'
                   + "".join(f'        <div class="sp" id="sp{i}"></div>\n' for i in range(N)) +
                   f'        <div class="bd plus">{plus}</div><div class="bd done">{check}</div>\n'
                   f'        <div class="lb">Sígueme</div>\n      </div>')
    t = lambda d: round(fa + d, 3)
    # set + to, not fromTo, for anything whose start is visible: fromTo paints its start from time 0
    ring = lambda d: [f'      tl.set("#follow .ring", {{ opacity: 0.9, scale: 1 }}, {t(d)});',
                      f'      tl.to("#follow .ring", {{ opacity: 0, scale: 1.55, duration: 0.55, ease: "power2.out" }}, {t(d)});']
    burst = []
    for i in range(N):
        import math
        ang = i / N * 2 * math.pi - math.pi / 2
        burst += [f'      tl.set("#sp{i}", {{ opacity: 1, x: 0, y: 0, scale: 0.5 }}, {t(0.9)});',
                  f'      tl.to("#sp{i}", {{ opacity: 0, x: {round(math.cos(ang) * 280)}, y: {round(math.sin(ang) * 280 - 60)}, scale: 1.1, '
                  f'duration: 0.75, ease: "power2.out" }}, {t(0.9)});']
    follow_anim = "\n".join([
        f'      tl.fromTo("#follow .av", {{ opacity: 0, scale: 0.2 }}, {{ opacity: 1, scale: 1, duration: 0.5, ease: "back.out(2)" }}, {t(-0.15)});',
        f'      tl.fromTo("#follow .plus", {{ opacity: 0, scale: 0 }}, {{ opacity: 1, scale: 1, duration: 0.35, ease: "back.out(3)" }}, {t(0.1)});',
        f'      tl.fromTo("#follow .lb", {{ opacity: 0, scale: 0.5, y: 30, rotation: -6 }}, {{ opacity: 1, scale: 1, y: 0, rotation: -2, duration: 0.4, ease: "back.out(2.6)" }}, {t(0.05)});',
        *ring(0.3), *ring(0.62),
        f'      tl.to("#follow .plus", {{ scale: 1.3, duration: 0.14, ease: "power2.out", yoyo: true, repeat: 1 }}, {t(0.35)});',
        f'      tl.to("#follow .plus", {{ scale: 0, rotation: 90, duration: 0.14, ease: "power2.in" }}, {t(0.78)});',
        f'      tl.to("#follow .av", {{ scale: 0.9, duration: 0.1, ease: "power2.in", yoyo: true, repeat: 1 }}, {t(0.8)});',
        f'      tl.fromTo("#follow .done", {{ opacity: 0, scale: 0 }}, {{ opacity: 1, scale: 1, duration: 0.4, ease: "back.out(3)" }}, {t(0.9)});',
        *ring(0.9), *burst,
        f'      tl.to("#follow .av, #follow .done, #follow .lb", {{ opacity: 0, scale: 0.85, duration: 0.3, ease: "power2.in" }}, {round(fe - 0.3, 3)});',
    ])
html = html.replace("<!--FOLLOW-->\n", follow_html + "\n" * bool(follow_html)).replace("<!--FOLLOW_ANIM-->\n", follow_anim + "\n" * bool(follow_anim))
engine = io.open(os.path.join(LIB, "engine.js"), encoding="utf-8").read()
scene = io.open("scene.js", encoding="utf-8").read()
html = (html.replace("<!--ENGINE-->", engine)
            .replace("<!--SCENE-->", scene)
            .replace("<!--CAPTIONS-->", "\n".join(cap_html))
            .replace("<!--VERSE_VOICE-->", vv_html)
            .replace("__CAPS__", json.dumps(cap_items))
            .replace("__SHOTS__", json.dumps(shots))
            .replace("__MARKS__", json.dumps(marks))
            .replace("__TITLE_START__", str(title_start))
            .replace("__TITLE_DUR__", str(round(DUR - title_start, 3)))
            .replace("__TITLE__", cfg["title"])
            .replace("__CTA_START__", str(round(title_start + 1.8, 3)))
            .replace("__CTA__", cfg.get("cta", ""))
            .replace("__VERSE_START__", str(verse_start))
            .replace("__VERSE_END__", str(title_start))
            .replace("__VERSE_DUR__", str(round(title_start - verse_start, 3)))
            .replace("__VERSE_TEXT__", cfg["verse_text"])
            .replace("__VERSE_REF__", cfg["verse_ref"])
            .replace("__VOICE_END__", str(audio_end))
            .replace("__VOICE__", cfg["src"])
            .replace("__MUSIC__", cfg["music"])
            .replace("__OFF__", str(OFF))
            .replace("__DUCK__", str(OFF + 0.1))
            .replace("__SWELL__", str(round(audio_end + 1.2, 3)))
            .replace("__DUR__", str(DUR)))
assert "__" not in re.sub(r"window\.__\w+|__hf\w*", "", html), "unreplaced placeholder"
assert title_start < DUR - 4, f"title starts too late ({title_start})"
io.open("index.html", "w", encoding="utf-8").write(html)
# everything the audio mix needs (serie-vitral/mezcla.py reads it)
audio = {"voice": cfg["src"], "off": OFF, "music": cfg["music"], "voiceEnd": audio_end, "verse": vv_audio,
         "mids": [{"voice": m["voice"], "at": m["vs"], "s": m["s"], "d": m["d"], "gain": m.get("gain", 1)} for m in mids]}
json.dump({"dur": DUR, "shots": shots, "marks": marks, "audio": audio}, io.open("timing.json", "w", encoding="utf-8"))
print(json.dumps(shots))
print("duration", DUR, "voice end", voice_end, "audio end", audio_end, "verse", verse_start, "title", title_start, "captions", len(cap_items))
