      // =================== Vitral engine: living stained glass on a 2D canvas ===================
      const CV = document.getElementById("glass");
      const ctx = CV.getContext("2d");
      const W = 1080, H = 1920, LEAD = "#17100b", INK = "#0d0907", RIM = "#c98a45";
      function rng(seed) {
        let a = seed >>> 0;
        return () => {
          a = (a + 0x6d2b79f5) >>> 0;
          let t = a;
          t = Math.imul(t ^ (t >>> 15), t | 1);
          t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const lerp = (a, b, k) => a + (b - a) * k;
      const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
      const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
      const mix = (c1, c2, k) => [lerp(c1[0], c2[0], k), lerp(c1[1], c2[1], k), lerp(c1[2], c2[2], k)];
      const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${clamp(l, 0, 100)}%,${a})`;

      // piece sizes a scene asks for: COARSE = the window behind the scene, MID = scenery, FINE = figures,
      // QUARRY = leaded diamonds for doors and windows, so they never share the wall's bricks
      const COARSE = "coarse", MID = "mid", FINE = "fine", QUARRY = "quarry";

      // ---------- the cut: long even pieces that follow the form ----------
      const bbox = (poly) => {
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
        return [x0, y0, x1, y1];
      };
      const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
      const cellOf = (poly, r) => {
        let cx = 0, cy = 0;
        for (const p of poly) { cx += p[0]; cy += p[1]; }
        return { poly, cx: cx / poly.length, cy: cy / poly.length, r };
      };
      // strips in a frame (origin o, axis th): bands of even width w that wave a little,
      // cut every len by slanted joints laid like bricks, so the lead runs with the form
      function bandGrid(o, th, w, len, box, wave = 0.18, sl = 0.45) {
        const ca = Math.cos(th), sa = Math.sin(th), f = 6.2832 / (len * 2.3), amp = w * wave, h = w / 2, cells = [];
        const toW = (u, v) => [o[0] + u * ca - v * sa, o[1] + u * sa + v * ca];
        const edge = (e, u) => e * w + amp * Math.sin(u * f + e * 0.9);
        const [u0, v0, u1, v1] = box;
        for (let e = Math.floor(v0 / w) - 1; e <= Math.ceil(v1 / w); e++) {
          const off = (e & 1) * len * 0.5;
          for (let j = Math.floor((u0 - off) / len) - 1; j <= Math.ceil((u1 - off) / len); j++) {
            const a = j * len + off, b = a + len, pts = [];
            for (let k = 0; k <= 4; k++) { const u = lerp(a - sl * h, b - sl * h, k / 4); pts.push(toW(u, edge(e, u))); }
            for (let k = 0; k <= 4; k++) { const u = lerp(b + sl * h, a + sl * h, k / 4); pts.push(toW(u, edge(e + 1, u))); }
            cells.push(cellOf(pts, hash(e, j)));
          }
        }
        return cells;
      }
      // a figure's frame: centroid and long axis; no clear long axis stands the strips upright, like robe folds
      function shapeFrame(poly) {
        let cx = 0, cy = 0, xx = 0, yy = 0, xy = 0;
        for (const [x, y] of poly) { cx += x; cy += y; }
        cx /= poly.length; cy /= poly.length;
        for (const [x, y] of poly) { const dx = x - cx, dy = y - cy; xx += dx * dx; yy += dy * dy; xy += dx * dy; }
        const d = Math.sqrt((xx - yy) ** 2 + 4 * xy * xy), l1 = (xx + yy + d) / 2, l2 = (xx + yy - d) / 2;
        return [[cx, cy], l1 > l2 * 1.6 ? 0.5 * Math.atan2(2 * xy, xx - yy) : Math.PI / 2];
      }
      // the window behind every scene: rays of light around the focus, even bricks beyond them
      const RAYS_R = 760;
      // RAGGED_RAYS = true (set once at the top of scene.js): no full circles in the rays. Each ray ends at its own length and the
      // seam between the inner and outer rays wanders, so the light breaks into loose glass instead of a ring (user, Navidad v2).
      // Off (default) keeps Mateo and Pedro identical when rebuilt.
      let RAGGED_RAYS = false;
      function rays(fx, fy) {
        const cells = [], tw = (r) => r * 0.00025;
        const at = (a, r) => [fx + Math.cos(a + tw(r)) * r, fy + Math.sin(a + tw(r)) * r];
        cells.push(cellOf(Array.from({ length: 20 }, (_, k) => at((k / 20) * 6.2832, 56)), 0.5));
        const seam = (j) => (RAGGED_RAYS ? 330 + (hash(700 + j, 3) - 0.5) * 200 : 330);
        const tip = (k) => (RAGGED_RAYS ? RAYS_R * (0.62 + 0.5 * hash(800 + k, 5)) : RAYS_R);
        [[56, 330, 18], [330, RAYS_R, 36]].forEach(([ra0, rb0, n], z) => {
          const da = 6.2832 / n, dr = 190;
          for (let k = 0; k < n; k++) {
            const a0 = k * da, a1 = a0 + da, ra = z ? seam(k >> 1) : ra0, rb = z ? tip(k) : seam(k);
            for (let r = ra - (k & 1) * dr * 0.5; r < rb;) {
              let r1 = r + dr;
              if (rb - r1 < 70) r1 = rb;
              const r0 = Math.max(ra, r), pts = [];
              const m = Math.max(2, Math.ceil((da * r1) / 40)), q = Math.max(1, Math.ceil((r1 - r0) / 45));
              for (let i = 0; i <= m; i++) pts.push(at(lerp(a0, a1, i / m), r0));
              for (let i = 1; i < q; i++) pts.push(at(a1, lerp(r0, r1, i / q)));
              for (let i = m; i >= 0; i--) pts.push(at(lerp(a0, a1, i / m), r1));
              for (let i = q - 1; i > 0; i--) pts.push(at(a0, lerp(r0, r1, i / q)));
              cells.push(cellOf(pts, hash(z * 100 + k, r0)));
              r = r1;
            }
          }
        });
        return cells;
      }
      const BRICKS = bandGrid([0, 0], 0, 82, 150, [-900, -900, 2000, 2900], 0.05, 0.12);
      const GROUND = bandGrid([0, 0], 0, 70, 250, [-900, -900, 2000, 2900], 0.22);
      // quarry glazing: diamonds 68 wide and 104 tall, each row offset by half a diamond, so they tile with no gaps
      const QUARRIES = [];
      for (let j = -18; j <= 56; j++) for (let i = -14; i <= 30; i++) {
        const cx = i * 68 + (j & 1) * 34, cy = j * 52;
        QUARRIES.push(cellOf([[cx, cy - 52], [cx + 34, cy], [cx, cy + 52], [cx - 34, cy]], hash(i + 300, j)));
      }
      // scenes may set FOCUS = [x, y] (world, fixed per shot) before drawing: the rays centre there
      const FOCUS_DEFAULT = [540, 1000], RAYSETS = new Map();
      let FOCUS = FOCUS_DEFAULT;
      function RAYS() {
        if (!FOCUS) return []; // FOCUS = null: this shot has no rays (plain window)
        const fx = Math.round(FOCUS[0] / 10) * 10, fy = Math.round(FOCUS[1] / 10) * 10, k = fx + "," + fy + RAGGED_RAYS;
        if (!RAYSETS.has(k)) RAYSETS.set(k, rays(fx, fy));
        return RAYSETS.get(k);
      }
      const WINDOW = () => BRICKS.concat(RAYS()); // rays drawn last, over the bricks they cover

      let LIGHT = 1; // global light through the window: storms dim it, lightning floods it
      function pathPoly(poly) {
        ctx.beginPath();
        ctx.moveTo(poly[0][0], poly[0][1]);
        for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
        ctx.closePath();
      }
      let RELIEF = 0; // > 0 while drawing a figure: its panes are domed (raised glass)
      function cellSize(c) {
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (const [x, y] of c.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        return Math.min(x1 - x0, y1 - y0);
      }
      // real glass: thicker (darker) at the lead, streaks, seeds and a glint where the light comes in
      function glassTexture(c, col, L, size) {
        const R = rng(Math.floor(c.r * 4294967295));
        ctx.save();
        pathPoly(c.poly);
        ctx.clip();
        ctx.lineWidth = Math.min(22, size * 0.22);
        ctx.strokeStyle = "rgba(10,5,2,0.30)";
        ctx.stroke();
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        const n = 2 + Math.floor(R() * 3), ang = R() * 3.1416;
        for (let i = 0; i < n; i++) {
          const ox = (R() - 0.5) * 70, oy = (R() - 0.5) * 70, len = 30 + R() * 50;
          ctx.beginPath();
          ctx.moveTo(c.cx + ox - Math.cos(ang) * len, c.cy + oy - Math.sin(ang) * len);
          ctx.quadraticCurveTo(c.cx + ox + (R() - 0.5) * 30, c.cy + oy + (R() - 0.5) * 30, c.cx + ox + Math.cos(ang) * len, c.cy + oy + Math.sin(ang) * len);
          ctx.lineWidth = 2 + R() * 4;
          ctx.strokeStyle = hsl(col[0], col[1], clamp(L + 30, 0, 95), 0.1 * LIGHT);
          ctx.stroke();
        }
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(c.cx + (R() - 0.5) * 60, c.cy + (R() - 0.5) * 60, 1.5 + R() * 2.5, 0, 6.2832);
          ctx.fillStyle = `rgba(255,245,220,${0.18 * LIGHT})`;
          ctx.fill();
        }
        const gx = c.cx - 22, gy = c.cy - 26, g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 34);
        g.addColorStop(0, hsl(col[0], col[1], 92, 0.16 * LIGHT));
        g.addColorStop(1, hsl(col[0], col[1], 92, 0));
        ctx.fillStyle = g;
        ctx.fillRect(gx - 34, gy - 34, 68, 68);
        ctx.restore();
      }
      // domed pane: lit rim at the top-left, shade at the bottom-right (lighter shade on pale glass so it stays clean)
      function glassDome(c, L, size) {
        // small or dark panes get a softer highlight, so beards and halos keep their colour
        const w = Math.max(2, size * 0.075), shade = clamp(0.3 - 0.0016 * L, 0.12, 0.3);
        const hi = 0.45 * clamp(size / 70, 0.25, 1) * clamp(0.35 + L / 100, 0.4, 1);
        ctx.save();
        pathPoly(c.poly);
        ctx.clip();
        for (const [d, col] of [[w, `rgba(255,250,232,${hi})`], [-w, `rgba(40,18,4,${shade})`]]) {
          ctx.save();
          ctx.translate(d, d);
          pathPoly(c.poly);
          ctx.lineWidth = w * 2.2;
          ctx.strokeStyle = col;
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
      // lead came: dark metal with a warm bevel on its top-left edge
      function leadLine(c, lw) {
        pathPoly(c.poly);
        ctx.lineWidth = lw;
        ctx.strokeStyle = LEAD;
        ctx.stroke();
        ctx.save();
        ctx.translate(-lw * 0.22, -lw * 0.22);
        pathPoly(c.poly);
        ctx.lineWidth = Math.max(1.2, lw * 0.22);
        ctx.strokeStyle = "rgba(255,222,160,0.26)";
        ctx.stroke();
        ctx.restore();
      }
      // one pane: tinted glass, brighter at the top-left like light coming through it
      function glassCell(c, col, lw, k = 1) {
        const L = col[2] * LIGHT * (0.13 + 0.87 * k), v = (c.r - 0.5) * 12;
        pathPoly(c.poly);
        const g = ctx.createLinearGradient(c.cx - 45, c.cy - 55, c.cx + 45, c.cy + 55);
        g.addColorStop(0, hsl(col[0], col[1], L + v + 14));
        g.addColorStop(1, hsl(col[0], col[1], L + v - 12));
        ctx.fillStyle = g;
        ctx.fill();
        const size = cellSize(c);
        if (lw) glassTexture(c, col, L, size); // skin and tiny details (lw 0) stay clean
        if (RELIEF) glassDome(c, L, size);
        if (lw) leadLine(c, lw * 1.3);
      }
      // whole background: fn(x, y, cell) -> [h, s, l]; lit(cell) -> 0..1 (unlit glass is nearly black)
      // the frame as a box in the current drawing coordinates: panes outside it are skipped
      function viewBox() {
        const m = ctx.getTransform().inverse(), xs = [], ys = [];
        for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) { const p = m.transformPoint(new DOMPoint(x, y)); xs.push(p.x); ys.push(p.y); }
        return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      }
      function onScreen(c, v) {
        if (c.rad === undefined) c.rad = Math.max(...c.poly.map((p) => Math.hypot(p[0] - c.cx, p[1] - c.cy)));
        return c.cx + c.rad > v[0] && c.cx - c.rad < v[2] && c.cy + c.rad > v[1] && c.cy - c.rad < v[3];
      }
      function backdrop(fn, lw = 9, lit) {
        const v = viewBox();
        for (const c of WINDOW()) {
          if (!onScreen(c, v)) continue;
          const col = fn(c.cx, c.cy, c);
          if (col) glassCell(c, col, lw, lit ? lit(c) : 1);
        }
      }
      // which panes fill a shape: one clean piece for lw 0 details (faces, hands), the window grid for
      // walls, wavy ground bands for big scenery, strips along its long axis for every figure
      function shapeCells(poly, lw, tess) {
        const [x0, y0, x1, y1] = bbox(poly), near = (c) => c.cx > x0 - 200 && c.cx < x1 + 200 && c.cy > y0 - 200 && c.cy < y1 + 200;
        if (!lw) return [{ poly, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, r: 0.5 }];
        if (tess === COARSE) return WINDOW().filter(near);
        if (tess === QUARRY) return QUARRIES.filter(near);
        if (Math.min(x1 - x0, y1 - y0) > 500) return GROUND.filter(near);
        const s = tess === MID ? 30 : 22, [o, th] = shapeFrame(poly), ca = Math.cos(th), sa = Math.sin(th);
        let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9;
        for (const [x, y] of poly) {
          const dx = x - o[0], dy = y - o[1], u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
          u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
        }
        return bandGrid(o, th, s * 1.15, s * 3.6, [u0, v0, u1, v1]);
      }
      // any shape becomes stained glass: clip to it, fill the panes inside, lead the outline
      function glassShape(poly, fn, lw = 5, outline = 8, tess = FINE, lit) {
        // the figure stands out of the window: a soft shadow on the glass behind it
        ctx.save();
        ctx.shadowColor = "rgba(4,2,0,0.62)";
        ctx.shadowBlur = 26;
        ctx.shadowOffsetX = 12;
        ctx.shadowOffsetY = 18;
        pathPoly(poly);
        ctx.fillStyle = LEAD;
        ctx.fill();
        ctx.restore();
        RELIEF++;
        ctx.save();
        pathPoly(poly);
        ctx.clip();
        const v = viewBox();
        for (const c of shapeCells(poly, lw, tess)) {
          if (!onScreen(c, v)) continue;
          const col = fn(c.cx, c.cy, c);
          if (col) glassCell(c, col, lw, lit ? lit(c) : 1);
        }
        ctx.restore();
        RELIEF--;
        if (outline) { pathPoly(poly); ctx.lineWidth = outline; ctx.strokeStyle = LEAD; ctx.stroke(); }
      }
      const circ = (x, y, r, n = 30) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r]);
      const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
      function glow(x, y, r, h, s, l, a) {
        if (a <= 0) return;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, hsl(h, s, l, a));
        g.addColorStop(1, hsl(h, s, l, 0));
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
        ctx.restore();
      }
      function beam(xTop0, xTop1, xBot0, xBot1, yTop, yBot, a) {
        if (a <= 0) return;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createLinearGradient(0, yTop, 0, yBot);
        g.addColorStop(0, hsl(44, 100, 70, 0.0));
        g.addColorStop(0.35, hsl(44, 100, 68, 0.22 * a));
        g.addColorStop(1, hsl(40, 100, 62, 0.34 * a));
        ctx.fillStyle = g;
        pathPoly([[xTop0, yTop], [xTop1, yTop], [xBot1, yBot], [xBot0, yBot]]);
        ctx.fill();
        ctx.restore();
      }
      // camera: (fx, fy) in the world lands at the frame centre, zoomed by z
      function cam(z, fx, fy, sx = 0, sy = 0) { ctx.setTransform(z, 0, 0, z, W / 2 - fx * z + sx, H / 2 - fy * z + sy); }

      // ---------- people: simple figures in coloured glass, posed by joint angles ----------
      const up = (a, l) => [Math.sin(a) * l, -Math.cos(a) * l];
      const dn = (a, l) => [Math.sin(a) * l, Math.cos(a) * l];
      const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
      // angles in radians: 0 = limb hanging down, positive = forward (toward +x before flip)
      function joints(p) {
        const L = p.lean || 0, Hp = [0, -(p.hy ?? 100)];
        const N = add(Hp, up(L, 90)), S = add(Hp, up(L, 80)), Hd = add(N, up(L + (p.head || 0), 30));
        const aL = p.aL || [0.12, 0.1], aR = p.aR || [-0.12, -0.1], lL = p.lL || [0.06, 0], lR = p.lR || [-0.06, 0];
        const eL = add(S, dn(L + aL[0], 42)), hL = add(eL, dn(L + aL[0] + aL[1], 40));
        const eR = add(S, dn(L + aR[0], 42)), hR = add(eR, dn(L + aR[0] + aR[1], 40));
        const kL = add(Hp, dn(lL[0], 50)), fL = add(kL, dn(lL[0] + lL[1], 50));
        const kR = add(Hp, dn(lR[0], 50)), fR = add(kR, dn(lR[0] + lR[1], 50));
        return { H: Hp, N, S, Hd, eL, hL, eR, hR, kL, fL, kR, fR };
      }
      // local joint -> world point (for props held in a hand)
      const toWorld = (p, pt) => [p.x + pt[0] * (p.s || 1) * (p.flip ? -1 : 1), p.y + pt[1] * (p.s || 1)];
      // tunic colours for people: p.c picks one, or pass p.robe / p.skin / p.hair as [h, s, l]
      const ROBES = [[28, 42, 46], [208, 42, 44], [128, 28, 40], [16, 58, 46], [44, 58, 56], [268, 26, 46]];
      const SKINS = [[26, 48, 64], [24, 44, 54], [30, 52, 70]];
      const HAIRS = [[22, 40, 22], [28, 26, 30], [20, 46, 34]];
      const tone = (c) => (x, y, cell) => [c[0], c[1], c[2] + (cell.r - 0.5) * 9];
      function hull(pts) {
        const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
        const lo = [], hi = [];
        for (const p of P) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
        for (const p of P.reverse()) { while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
        return lo.slice(0, -1).concat(hi.slice(0, -1));
      }
      // a limb segment as a quad, w = half width at a, tapering a little toward b
      function limb(a, b, w) {
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * w, ny = (dx / l) * w;
        return [[a[0] + nx, a[1] + ny], [b[0] + nx * 0.85, b[1] + ny * 0.85], [b[0] - nx * 0.85, b[1] - ny * 0.85], [a[0] - nx, a[1] - ny]];
      }
      // people are coloured glass too: tunic, sleeves, a clean face pane and hair; the pose comes from joints()
      function person(p) {
        const J = joints(p), s = p.s || 1, i = p.c || 0, lw = 3.6 / s, ol = 6.5 / s;
        const robe = p.robe || ROBES[i % ROBES.length], skin = p.skin || SKINS[i % SKINS.length], hair = p.hair || HAIRS[i % HAIRS.length];
        const sleeve = [robe[0], robe[1], robe[2] + 7], dark = [robe[0], robe[1], robe[2] - 12];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale((p.flip ? -1 : 1) * s, s);
        const arm = (e, h) => {
          glassShape(limb(J.S, e, 11), tone(sleeve), lw, ol);
          glassShape(limb(e, h, 9), tone(sleeve), lw, ol);
          glassShape(circ(h[0], h[1], 8, 12), tone(skin), 0, ol);
        };
        arm(J.eR, J.hR); // the far arm sits behind the body
        for (const [k, f] of [[J.kR, J.fR], [J.kL, J.fL]]) {
          glassShape(limb(k, f, 8), tone(skin), 0, ol);
          glassShape(circ(f[0] + 6, f[1], 9, 12), tone(dark), 0, ol);
        }
        const sp = [J.S[0] - J.H[0], J.S[1] - J.H[1]], sl = Math.hypot(sp[0], sp[1]) || 1, px = -sp[1] / sl, py = sp[0] / sl;
        const tunic = hull([
          [J.S[0] + px * 26, J.S[1] + py * 26], [J.S[0] - px * 26, J.S[1] - py * 26],
          [J.H[0] + px * 31, J.H[1] + py * 31], [J.H[0] - px * 31, J.H[1] - py * 31],
          ...[J.kL, J.kR].flatMap((k) => [[k[0] - 17, k[1] + 4], [k[0] + 17, k[1] + 4]]),
        ]);
        glassShape(tunic, tone(robe), lw, ol);
        glassShape(limb([J.H[0] + px * 30, J.H[1] + py * 30 - 6], [J.H[0] - px * 30, J.H[1] - py * 30 - 6], 5), tone(dark), lw, ol * 0.8);
        glassShape(limb(J.S, J.Hd, 9), tone(skin), 0, ol); // neck
        const [hx, hy] = J.Hd;
        glassShape(circ(hx, hy, 21, 24), tone(skin), 0, ol);
        const capOut = [], capIn = [];
        for (let k = 0; k <= 12; k++) {
          const a = Math.PI * (0.62 + (k / 12) * 1.26);
          capOut.push([hx + Math.cos(a) * 25, hy + Math.sin(a) * 25]);
          capIn.unshift([hx - 4 + Math.cos(a) * 13, hy - 3 + Math.sin(a) * 13]);
        }
        glassShape(capOut.concat(capIn), tone(hair), 0, ol);
        arm(J.eL, J.hL);
        ctx.restore();
        return J;
      }

      // ---------- Jesus: the only figure made of coloured glass, with light of His own ----------
      const CREAM = (x, y, c) => [40, 42, 84 + (c.r - 0.5) * 9];
      const SKIN = () => [26, 50, 70];
      const HAIR = (x, y, c) => [22, 42, 27 + c.r * 6];
      const RUBY = (x, y, c) => [352, 66, 40 + c.r * 8];
      const GOLD = (x, y, c) => [44, 88, 60 + c.r * 10];
      function jesus(x, y, s, o = {}) {
        const arms = o.arms ?? 0.2, lw = 4 / s, ol = 7 / s;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(s, s);
        glow(0, -240, 170, 44, 100, 62, 0.5 * (o.glow ?? 1));
        glassShape(circ(0, -242, 54), GOLD, lw, ol);
        glassShape([[-34, -206], [34, -206], [64, 0], [-64, 0]], CREAM, lw, ol);
        glassShape([[-34, -206], [-6, -206], [30, -112], [58, -6], [22, 0], [-12, -92]], RUBY, lw, ol);
        for (const side of [-1, 1]) {
          const a = lerp(0.22, 1.25, arms), sx = side * 30, sy = -194;
          const ex = sx + side * Math.sin(a) * 100, ey = sy + Math.cos(a) * 100;
          const px = (-(ey - sy) / 100) * 16, py = ((ex - sx) / 100) * 16;
          glassShape([[sx + px * 1.3, sy + py * 1.3], [ex + px, ey + py], [ex - px, ey - py], [sx - px * 1.3, sy - py * 1.3]], CREAM, lw, ol);
          glassShape(circ(ex + (ex - sx) * 0.1, ey + (ey - sy) * 0.1, 11, 16), SKIN, 0, ol);
        }
        glassShape(circ(0, -246, 29), HAIR, lw, ol);
        glassShape(circ(0, -240, 21), SKIN, 0, ol);
        glassShape([[-21, -238], [21, -238], [15, -214], [0, -204], [-15, -214]], HAIR, lw, ol);
        ctx.restore();
      }

      // ---------- houses ----------
      const WALL = (x, y, c) => [32, 34, 66 + c.r * 8];
      const ROOF = (x, y, c) => [10, 56, 40 + c.r * 8];
      const DOOR = () => [20, 40, 24];
      // collapse 0..1 breaks it into three falling panels
      function house(o) {
        const k = ease(o.collapse || 0), lit = o.lit ?? 1;
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.rotate(o.rot || 0);
        ctx.scale(o.s || 1, o.s || 1);
        const part = (pv, ang, drop, draw) => {
          ctx.save(); ctx.translate(pv[0], pv[1] + drop * k); ctx.rotate(ang * k); ctx.translate(-pv[0], -pv[1]); draw(); ctx.restore();
        };
        part([-120, 0], -1.25, 0, () => {
          glassShape(rect(-120, -190, 0, 0), WALL);
          glassShape(rect(-78, -98, -30, 0), DOOR, 0);
        });
        part([120, 0], 1.3, 0, () => {
          glassShape(rect(0, -190, 120, 0), WALL);
          glassShape(rect(36, -150, 88, -98), () => [44, 90, 30 + 36 * lit], 4);
          glow(62, -124, 90, 42, 100, 60, 0.45 * lit * (1 - k));
        });
        part([0, -190], 0.55, 200, () => glassShape([[-142, -186], [0, -322], [142, -186]], ROOF));
        ctx.restore();
      }

      // ---------- weather ----------
      const RAIN = (() => { const R = rng(31); return Array.from({ length: 220 }, () => [R(), R(), 0.8 + R() * 0.4]); })();
      const mod = (v, m) => ((v % m) + m) % m;
      function rain(t, amt, slant) {
        if (amt <= 0) return;
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = `rgba(170,205,255,${0.34 * amt})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        const n = Math.round(220 * amt);
        for (let i = 0; i < n; i++) {
          const a = RAIN[i], y = mod(a[1] * 2200 + t * 1800 * a[2], 2200) - 140, x = mod(a[0] * 1400 + y * slant, 1400) - 160;
          ctx.moveTo(x, y);
          ctx.lineTo(x + slant * 100, y + 100);
        }
        ctx.stroke();
        ctx.restore();
      }
      // lightning: sharp rise, fast fall, a small second flicker
      const flash = (t, times) => times.reduce((m, ti) => {
        const d = t - ti;
        return d < 0 ? m : Math.max(m, Math.exp(-d * 7) + 0.5 * Math.exp(-Math.abs(d - 0.18) * 30));
      }, 0);
      function bolt(x, y0, y1, seed, a) {
        if (a < 0.25) return;
        const R = rng(seed), pts = [[x, y0]];
        for (let y = y0; y < y1; y += 70) pts.push([pts[pts.length - 1][0] + (R() - 0.5) * 120, y + 70]);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.lineJoin = "round";
        for (const [w, c] of [[18, `rgba(150,180,255,${0.35 * a})`], [6, `rgba(255,255,255,${0.9 * a})`]]) {
          ctx.lineWidth = w; ctx.strokeStyle = c;
          ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
        }
        ctx.restore();
      }
      function water(level, t, amp, a = 1) {
        if (a <= 0) return;
        const pts = [];
        for (let x = -320; x <= 1400; x += 40) pts.push([x, level + Math.sin(x * 0.012 + t * 2.4) * amp + Math.sin(x * 0.031 - t * 1.6) * amp * 0.4]);
        pts.push([1400, 2400], [-320, 2400]);
        ctx.save();
        ctx.globalAlpha = a;
        glassShape(pts, (x, y, c) => [208 + c.r * 10, 55, 36 - (y - level) * 0.01 + c.r * 8], 5, 8, MID);
        ctx.restore();
      }
      function sun(x, y, r, rot, a = 1) {
        if (a <= 0) return;
        glow(x, y, r * 4, 42, 100, 65, 0.55 * a);
        for (let i = 0; i < 12; i++) {
          const ang = rot + (i / 12) * 6.2832, w = 0.17;
          glassShape([[x + Math.cos(ang - w) * r * 1.2, y + Math.sin(ang - w) * r * 1.2], [x + Math.cos(ang) * r * 2.05, y + Math.sin(ang) * r * 2.05],
            [x + Math.cos(ang + w) * r * 1.2, y + Math.sin(ang + w) * r * 1.2]], () => [i % 2 ? 36 : 46, 90, 60], 0, 6);
        }
        glassShape(circ(x, y, r), (cx, cy, c) => [46, 95, 66 + c.r * 10], 4, 8);
      }
      // vertical gradient sky; hues above 360 wrap, so 225 -> 395 runs through violet into amber
      const SKY = (top, bot, y0, y1) => (x, y, c) => {
        const k = clamp((y - y0) / (y1 - y0), 0, 1);
        return [lerp(top[0], bot[0], k), lerp(top[1], bot[1], k), lerp(top[2], bot[2], k) + (c.r - 0.5) * 7];
      };

      // ---------- places: rooms and landscapes that say where the scene happens ----------
      const HUE = (c, dl = 0) => (x, y, cell) => [c[0], c[1], c[2] + dl + (cell.r - 0.5) * 8];
      // arch: a rectangle with a round top (windows, doors, niches)
      function arch(x, y, w, h) {
        const r = w / 2, pts = [[x - r, y], [x - r, y - h + r]];
        for (let k = 1; k < 16; k++) { const a = Math.PI + (k / 16) * Math.PI; pts.push([x + Math.cos(a) * r, y - h + r + Math.sin(a) * r]); }
        pts.push([x + r, y - h + r], [x + r, y]);
        return pts;
      }
      // a window: sky glass in an arch, lead mullions, light spilling into the room
      function archWindow(x, y, w, h, sky = [205, 60, 66], light = 1) {
        glassShape(arch(x, y, w, h), HUE(sky), 4, 10);
        ctx.save();
        ctx.strokeStyle = LEAD;
        ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.moveTo(x - w / 2, y - h * 0.42); ctx.lineTo(x + w / 2, y - h * 0.42); ctx.stroke();
        ctx.restore();
        glow(x, y - h / 2, w * 1.6, 44, 100, 70, 0.4 * light);
      }
      // light falling from a window onto the floor
      function lightPool(x0, x1, yTop, xb0, xb1, yBot, a = 1) {
        if (a <= 0) return;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createLinearGradient(0, yTop, 0, yBot);
        g.addColorStop(0, hsl(44, 100, 70, 0.22 * a));
        g.addColorStop(1, hsl(40, 100, 62, 0.05 * a));
        ctx.fillStyle = g;
        pathPoly([[x0, yTop], [x1, yTop], [xb1, yBot], [xb0, yBot]]);
        ctx.fill();
        ctx.restore();
      }
      function door(x, y, w, h, wood = [24, 46, 26]) {
        glassShape(arch(x, y, w + 26, h + 14), HUE(wood, -8), 4, 10);
        glassShape(arch(x, y, w, h), HUE(wood), 4, 8);
      }
      // floor in perspective: tiles shrink toward the vanishing point, one pane each
      const FLOOR_R = rng(77);
      const FLOOR_RS = Array.from({ length: 400 }, () => FLOOR_R());
      function floorTiles(yf, cols = [[30, 40, 52], [30, 34, 40]], vpx = 540, tile = 150) {
        const vpy = yf - 900, px = (x, y) => vpx + ((x - vpx) * (y - vpy)) / (yf - vpy);
        let row = 0, idx = 0;
        for (let ya = yf, hgt = 34; ya < 2500; ya += hgt, hgt *= 1.32, row++) {
          const yb = ya + hgt;
          for (let col = -8; col <= 8; col++) {
            const xa = vpx + col * tile - tile / 2, xb = xa + tile;
            const poly = [[px(xa, ya), ya], [px(xb, ya), ya], [px(xb, yb), yb], [px(xa, yb), yb]];
            const c = { poly, cx: (poly[0][0] + poly[2][0]) / 2, cy: (ya + yb) / 2, r: FLOOR_RS[idx++ % 400] };
            glassCell(c, cols[(row + col + 16) % 2], 5);
          }
        }
      }
      // a room: wall (swirl glass), raised wainscot panels, tiled floor in perspective
      function room(o = {}) {
        const yf = o.floor ?? 1450, wall = o.wall || [12, 38, 40], panel = o.panel || [12, 40, 30];
        glassShape(rect(-320, -800, 1400, yf), HUE(wall), 5, 0, COARSE);
        glassShape(rect(-320, yf - 330, 1400, yf), HUE(panel, -4), 5, 9, COARSE);
        for (let x = -300; x < 1400; x += 280) glassShape(rect(x + 36, yf - 290, x + 244, yf - 46), HUE(panel, 6), 4, 9);
        floorTiles(yf, o.tiles, o.vpx ?? 540);
      }
      function table(x, y, w, wood = [26, 44, 34]) {
        for (const lx of [x - w / 2 + 30, x + w / 2 - 30]) glassShape(rect(lx - 14, y, lx + 14, y + 170), HUE(wood, -10), 0, 7);
        glassShape([[x - w / 2 + 40, y - 70], [x + w / 2 - 40, y - 70], [x + w / 2, y], [x - w / 2, y]], HUE(wood, 8), 4, 9);
        glassShape(rect(x - w / 2, y, x + w / 2, y + 40), HUE(wood), 4, 9);
      }
      // layered hills: far layers pale and hazy, near layers dark and saturated (depth outdoors)
      function hills(layers) {
        layers.forEach(([y, amp, col, ph = 0]) => {
          const pts = [];
          for (let x = -320; x <= 1400; x += 40) pts.push([x, y + Math.sin(x * 0.004 + ph) * amp + Math.sin(x * 0.011 + ph * 2) * amp * 0.35]);
          pts.push([1400, 2600], [-320, 2600]);
          glassShape(pts, HUE(col), 5, 9, MID);
        });
      }


      // ==================== figures in real stained glass (2026-12-16) ====================
      // ---------- figures as real stained glass: few large panes that follow the body, painted (grisaille) faces ----------
      // one pane of glass: single piece, texture, domed relief, lead outline
      function pane(poly, col, ol = 6) {
        const b = bbox(poly);
        RELIEF++;
        glassCell({ poly, cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2, r: hash(b[0] * 0.37, b[1] * 0.71) }, col, Math.max(2, ol * 0.6));
        RELIEF--;
        if (ol) { pathPoly(poly); ctx.lineWidth = ol; ctx.strokeStyle = LEAD; ctx.stroke(); }
      }
      // soft cast shadow of a whole silhouette on the window behind
      function silhouetteShadow(poly) {
        ctx.save();
        ctx.shadowColor = "rgba(4,2,0,0.6)"; ctx.shadowBlur = 26; ctx.shadowOffsetX = 12; ctx.shadowOffsetY = 18;
        pathPoly(poly); ctx.fillStyle = LEAD; ctx.fill();
        ctx.restore();
      }
      // Catmull-Rom through control points -> smooth polygon
      function smooth(pts, n = 6, closed = true) {
        const out = [], P = pts.length;
        const at = (i) => pts[closed ? (i + P) % P : clamp(i, 0, P - 1)];
        for (let i = 0; i < (closed ? P : P - 1); i++) {
          const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
          for (let k = 0; k < n; k++) {
            const t = k / n, t2 = t * t, t3 = t2 * t;
            out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
          }
        }
        if (!closed) out.push(pts[P - 1]);
        return out;
      }
      const oval = (x, y, rx, ry, n = 28) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * rx, y + Math.sin((i / n) * 6.2832) * ry]);
      const mirror = (poly) => poly.map(([x, y]) => [-x, y]).reverse();
      // grisaille: dark brown paint on the glass
      function paint(pts, w = 3, a = 0.85, closed = false) {
        ctx.save();
        ctx.strokeStyle = `rgba(36,18,8,${a})`; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.lineJoin = "round";
        const s = pts.length > 2 ? smooth(pts, 5, closed) : pts;
        ctx.beginPath(); ctx.moveTo(s[0][0], s[0][1]);
        for (const p of s.slice(1)) ctx.lineTo(p[0], p[1]);
        if (closed) ctx.closePath();
        ctx.stroke(); ctx.restore();
      }
      function dot(x, y, r, a = 0.9) { ctx.save(); ctx.fillStyle = `rgba(30,14,6,${a})`; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); ctx.restore(); }
      // soft paint shading inside a pane (matte), darker toward one side
      function shade(poly, x0, y0, x1, y1, a = 0.3) {
        ctx.save(); pathPoly(poly); ctx.clip();
        const g = ctx.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, "rgba(40,20,8,0)"); g.addColorStop(1, `rgba(40,20,8,${a})`);
        ctx.fillStyle = g; ctx.fill(); ctx.restore();
      }

      // extra lead lines across a pane: each band between two lines reads as its own piece of glass
      function cuts(poly, lines, lw = 5) {
        ctx.save(); pathPoly(poly); ctx.clip();
        const S = lines.map((L) => smooth(L, 4, false));
        for (let k = 0; k < S.length - 1; k++) { pathPoly(S[k].concat(S[k + 1].slice().reverse())); ctx.fillStyle = k % 2 ? "rgba(255,238,200,0.12)" : "rgba(28,12,4,0.16)"; ctx.fill(); }
        for (const s of S) {
          ctx.beginPath(); ctx.moveTo(s[0][0], s[0][1]); for (const q of s) ctx.lineTo(q[0], q[1]);
          ctx.lineWidth = lw; ctx.strokeStyle = LEAD; ctx.stroke();
          ctx.save(); ctx.translate(-lw * 0.25, -lw * 0.25); ctx.lineWidth = Math.max(1, lw * 0.22); ctx.strokeStyle = "rgba(255,222,160,0.25)"; ctx.stroke(); ctx.restore();
        }
        ctx.restore();
      }
      // n bowed lines crossing the direction a->b (to cut sleeves, mantles, veils into pieces)
      function across(a, b, n, span = 260, bow = 10, t0 = 0.15, t1 = 0.85) {
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, out = [];
        for (let i = 0; i < n; i++) {
          const t = lerp(t0, t1, n === 1 ? 0.5 : i / (n - 1)), c = [a[0] + dx * t, a[1] + dy * t], w = (i % 2 ? 1 : -1) * 0.12 * span;
          out.push([[c[0] - nx * span + (dx / l) * w, c[1] - ny * span + (dy / l) * w], [c[0] + (dx / l) * bow, c[1] + (dy / l) * bow], [c[0] + nx * span - (dx / l) * w, c[1] + ny * span - (dy / l) * w]]);
        }
        return out;
      }
      const TRIM = [44, 84, 56];

      // face: oval pane + painted features. o.down = eyes lowered (prayer), o.beard, o.young
      function face(o, skin, hair) {
        const F = o.young ? oval(0, 2, 38, 34) : oval(0, 0, 33, 42);
        pane(F, skin, 5);
        ctx.save(); pathPoly(F); ctx.clip();
        const g = ctx.createRadialGradient(-6, -10, 8, 0, 0, 46);
        g.addColorStop(0, "rgba(255,240,220,0.18)"); g.addColorStop(1, "rgba(90,40,16,0.35)");
        ctx.fillStyle = g; ctx.fill(); ctx.restore();
        if (o.young) { // a baby: round face, sleeping eyes set low, no brows, tiny nose and mouth, rosy cheeks
          for (const sd of [-1, 1]) {
            ctx.save(); pathPoly(oval(sd * 21, 14, 8, 6, 14)); ctx.fillStyle = "rgba(235,120,110,0.35)"; ctx.fill(); ctx.restore();
            paint([[sd * 20, 2], [sd * 13, 7], [sd * 6, 2]], 2.8, 0.85);
          }
          paint([[-3, 12], [0, 14], [3, 12]], 2, 0.6);
          paint([[-5, 21], [0, 23], [5, 21]], 2.4, 0.75);
          paint([[-6, -27], [1, -34], [6, -26]], 2.4, 0.6); // a curl of hair
          return;
        }
        if (o.beard) {
          const B = smooth([[-33, -2], [-30, 22], [-17, 46], [0, 58], [17, 46], [30, 22], [33, -2], [22, 14], [10, 22], [0, 20], [-10, 22], [-22, 14]], 4);
          pane(B, hair, 5);
          cuts(B, [[[-14, -4], [-12, 28], [-6, 66]], [[14, -4], [12, 28], [6, 66]]], 3.5);
          for (const x of [-18, -6, 6, 18]) paint([[x, 20], [x * 1.05, 36], [x * 0.7, 50]], 1.8, 0.45);
        }
        for (const sd of [-1, 1]) {
          paint([[sd * 25, -14], [sd * 16, -21], [sd * 5, -17]], 3.2, 0.9); // brow
          if (o.down) paint([[sd * 22, -6], [sd * 14, -1], [sd * 6, -5]], 2.8, 0.9); // lowered lid
          else {
            paint([[sd * 23, -5], [sd * 14, -10], [sd * 5, -5]], 2.8, 0.9);
            dot(sd * 14, -5, 3.6);
            paint([[sd * 21, -2], [sd * 14, 0], [sd * 7, -2]], 1.4, 0.4);
          }
        }
        paint([[-3, -14], [-5, 6], [-7, 12], [-1, 14], [5, 12]], 2.4, 0.75); // nose
        if (o.beard) paint([[-16, 20], [-6, 17], [0, 19], [6, 17], [16, 20]], 2.6, 0.7); // moustache
        paint([[-9, 26], [0, 27], [9, 26]], 2.6, 0.85); // mouth
        paint([[-4, 32], [4, 32]], 1.6, 0.35);
      }

      // halo: ring of gold panes around a pale disc; o.cross = Christ's cross nimbus
      function halo(cx, cy, r, cross) {
        pane(oval(cx, cy, r * 0.78, r * 0.78, 32), [48, 80, 74], 5);
        for (let i = 0; i < 12; i++) {
          const a0 = (i / 12) * 6.2832, a1 = ((i + 1) / 12) * 6.2832, P = [];
          for (let k = 0; k <= 4; k++) { const a = lerp(a0, a1, k / 4); P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
          for (let k = 4; k >= 0; k--) { const a = lerp(a0, a1, k / 4); P.push([cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78]); }
          pane(P, [42 + (i % 2) * 6, 86, 54 + (i % 2) * 8], 5);
        }
        if (cross) for (const a of [-Math.PI / 2, Math.PI, 0]) {
          const ca = Math.cos(a), sa = Math.sin(a), w = r * 0.17, r0 = r * 0.45, r1 = r * 0.98;
          pane([[cx + ca * r0 - sa * w, cy + sa * r0 + ca * w], [cx + ca * r1 - sa * w * 1.5, cy + sa * r1 + ca * w * 1.5], [cx + ca * r1 + sa * w * 1.5, cy + sa * r1 - ca * w * 1.5], [cx + ca * r0 + sa * w, cy + sa * r0 - ca * w]], [354, 70, 42], 5);
        }
      }

      // a robe made of long fold panes that follow the body
      function robeFolds(keys, col, n = 5, hemY = -8) {
        const hw = (y) => {
          for (let i = 0; i < keys.length - 1; i++) if (y <= keys[i + 1][0]) return lerp(keys[i][1], keys[i + 1][1], (y - keys[i][0]) / (keys[i + 1][0] - keys[i][0]));
          return keys[keys.length - 1][1];
        };
        const y0 = keys[0][0], ys = Array.from({ length: 15 }, (_, k) => lerp(y0, hemY, k / 14));
        const bx = (f, y, i) => -hw(y) + 2 * hw(y) * clamp(f + (i > 0 && i < n ? 0.035 * Math.sin(y * 0.018 + i * 1.7) : 0), 0, 1);
        const hem = (x) => hemY + 7 * Math.sin(x * 0.05);
        const sil = ys.map((y) => [-hw(y), y]).concat(ys.slice().reverse().map((y) => [hw(y), y]));
        for (let i = 0; i < n; i++) {
          const L = ys.map((y) => [bx(i / n, y, i), y]), R = ys.map((y) => [bx((i + 1) / n, y, i + 1), y]).reverse();
          L[L.length - 1][1] = hem(L[L.length - 1][0]); R[0][1] = hem(R[0][0]);
          const P = L.concat(R), c = [col[0], col[1], col[2] + (i % 2 ? 7 : -5)];
          pane(P, c, 6);
          const xm = (L[9][0] + R[R.length - 10][0]) / 2;
          shade(P, xm - 30, 0, xm + 30, 0, 0.32);
          // each fold is itself cut into two or three pieces, staggered between folds
          cuts(P, [0.3, 0.64].map((k, j) => { const y = lerp(y0, hemY, k) + 36 * Math.sin(i * 2.3 + k * 5), s = (i + j) % 2 ? 24 : -24; return [[xm - 120, y - s], [xm, y + 6], [xm + 120, y + s]]; }));
        }
        // embroidered hem: a band of gold and dark panes
        const hb = hw(hemY - 20), step = (2 * hb) / Math.max(6, Math.round(hb / 17));
        for (let x = -hb, k = 0; x < hb - 1; x += step, k++) pane([[x, hem(x) - 26], [x + step, hem(x + step) - 26], [x + step, hem(x + step)], [x, hem(x)]], k % 2 ? TRIM : [col[0], col[1], col[2] - 18], 4);
        return sil;
      }

      // a finger or thumb: capsule with round ends
      function capsule(a, b, r) {
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, th = Math.atan2(dy, dx), P = [];
        for (let k = 0; k <= 6; k++) { const t = th + Math.PI / 2 + (k / 6) * Math.PI; P.push([a[0] + Math.cos(t) * r, a[1] + Math.sin(t) * r]); }
        for (let k = 0; k <= 6; k++) { const t = th - Math.PI / 2 + (k / 6) * Math.PI; P.push([b[0] + Math.cos(t) * r, b[1] + Math.sin(t) * r]); }
        return P;
      }
      // raised open hand, palm toward us: four fingers, thumb, palm, painted creases
      function openHand(sd, cx, cy, skin, rot = 0) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
        [24, 31, 29, 22].forEach((len, k) => {
          const a = -Math.PI / 2 + sd * (-0.12 + k * 0.2), bx = sd * (-10 + k * 9), by = -12 + Math.abs(k - 1.5) * 3;
          pane(capsule([bx, by], [bx + Math.cos(a) * len, by + Math.sin(a) * len], 5.4), skin, 3.2);
        });
        pane(capsule([-sd * 12, 6], [-sd * 30, -10], 6), skin, 3.2);
        pane(smooth([[-17, -14], [17, -14], [19, 10], [0, 22], [-19, 10]], 3), skin, 4);
        paint([[-sd * 9, -4], [sd * 2, 4], [sd * 10, 6]], 1.4, 0.45);
        ctx.restore();
      }
      // a saint-like figure. o: x, y (feet), s, pose (stand|pray|open|hold|staff|reach), bread (with hold), kneel, robe, mantle, skin, hair,
      // beard, veil (mantle over the head), halo, cross, down (eyes lowered), flip
      function saint(o) {
        const s = o.s || 1, top = o.kneel ? 150 : 0, Y = (y) => (y < -250 ? y + top : y);
        const skin = o.skin || [26, 50, 72], hair = o.hair || [24, 46, 26], rb = o.robe || [208, 50, 44], mn = o.mantle;
        ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.lean || 0); ctx.scale((o.flip ? -1 : 1) * s, s);
        const keys = o.kneel
          ? [[-470 + top, 30], [-455 + top, 66], [-438 + top, 86], [-380 + top, 80], [-330 + top, 74], [-120, 124], [-50, 152], [-10, 160]]
          : [[-470, 30], [-455, 66], [-438, 86], [-380, 84], [-310, 72], [-250, 76], [-160, 92], [-12, 120]];
        const hx = 0, hy = -528 + top;
        // whole silhouette shadow first
        silhouetteShadow(hull([...keys.map(([y, w]) => [-w, y]), ...keys.map(([y, w]) => [w, y]), [0, hy - 60], [-60, hy], [60, hy]]));
        if (o.halo) halo(hx, hy - 6, 82, o.cross);
        if (o.veil) { // mantle falling from the head behind the shoulders
          const back = smooth([[0, hy - 62], [-58, hy - 44], [-80, hy + 20], [-118, -300 + top], [-136, -20], [136, -20], [118, -300 + top], [80, hy + 20], [58, hy - 44]], 5);
          pane(back, [mn[0], mn[1], mn[2] - 8], 6);
          cuts(back, across([0, hy - 60], [0, -20], 6, 220, 14));
        } else if (!o.short) {
          const hb = smooth([[0, hy - 50], [-46, hy - 30], [-52, hy + 30], [-50, hy + 78], [50, hy + 78], [52, hy + 30], [46, hy - 30]], 5);
          pane(hb, hair, 5); // long hair behind, in locks
          cuts(hb, [-36, -20, 20, 36].map((x) => [[x * 0.6, hy - 60], [x + 6, hy + 20], [x - 4, hy + 92]]), 3.5);
        }
        // feet under the hem
        if (!o.kneel) for (const sd of [-1, 1]) pane(oval(sd * 30, -4, 24, 11, 16), [24, 30, 22], 4);
        const sil = robeFolds(keys, rb, 7);
        pane(smooth([[-36, Y(-474)], [-50, Y(-444)], [0, Y(-426)], [50, Y(-444)], [36, Y(-474)], [0, Y(-456)]], 4), TRIM, 5); // collar
        // mantle draped across the body
        if (mn && !o.veil) {
          const band = [[-82, Y(-450)], [-36, Y(-454)], [40, Y(-330)], [92, -200], [96, -130], [52, -160], [-10, Y(-280)], [-84, Y(-330)]];
          pane(band, mn, 6); shade(band, -60, Y(-440), 60, -160, 0.3);
          cuts(band, across([-60, Y(-452)], [94, -160], 4, 200, 12));
          const hang = [[-84, Y(-330)], [-38, Y(-300)], [-50, -120], [-70, -40], [-116, -14], [-100, -200]];
          pane(hang, [mn[0], mn[1], mn[2] - 6], 6); shade(hang, -110, 0, -40, 0, 0.35);
          cuts(hang, across([-80, Y(-330)], [-100, -20], 3, 160, 10));
          pane(limb([-114, -14], [-72, -40], 9), TRIM, 4);
          paint([[-60, Y(-420)], [10, Y(-330)], [60, -210]], 2.2, 0.35);
        }
        if (o.veil) { // front edges of the veil over the shoulders
          for (const sd of [-1, 1]) {
            const fr = [[sd * 40, hy - 40], [sd * 60, hy - 10], [sd * 90, Y(-440)], [sd * 104, Y(-300)], [sd * 120, -30], [sd * 92, -26], [sd * 70, Y(-300)], [sd * 54, Y(-440)], [sd * 38, hy + 30], [sd * 36, hy - 10]];
            pane(sd < 0 ? fr : fr.reverse(), mn, 6); shade(fr, sd * 40, 0, sd * 110, 0, 0.3);
            cuts(fr, across([sd * 48, hy], [sd * 106, -28], 4, 90, 10));
          }
        }
        // arms: wide sleeves + hands
        const sl = mn && !o.veil ? [mn[0], mn[1], mn[2] + 4] : [rb[0], rb[1], rb[2] + 6];
        const hand = (pts) => { pane(pts, skin, 4); };
        const pose = o.pose || "stand";
        const sideArm = (sd, wx, wy, w = 24) => { // shoulder -> wrist at (wx, wy)
          const sx = sd * 76, sy = Y(-444), ex = lerp(sx, wx, 0.5) + sd * 22, ey = lerp(sy, wy, 0.5) + 10;
          // wide sleeve: full at the shoulder, bell-shaped cuff at the wrist
          const dx = wx - sx, dy = wy - sy, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
          const P = smooth([[sx - nx * 30, sy - ny * 30], [ex - nx * 34, ey - ny * 34], [wx - nx * (w + 12), wy - ny * (w + 12)], [wx + dx / l * 10, wy + dy / l * 10], [wx + nx * (w + 16), wy + ny * (w + 16)], [ex + nx * 30, ey + ny * 30], [sx + nx * 26, sy + ny * 26]], 4);
          pane(P, sl, 6); shade(P, ex - sd * 30, ey, ex + sd * 30, ey, 0.3);
          cuts(P, across([sx, sy], [wx, wy], 2, 80, 8, 0.32, 0.62));
          pane(limb([wx - (dx / l) * 22, wy - (dy / l) * 22], [wx - (dx / l) * 2, wy - (dy / l) * 2], w + 12), TRIM, 4); // cuff
        };
        if (pose === "pray") {
          for (const sd of [-1, 1]) sideArm(sd, sd * 14, Y(-368), 22);
          hand([[-13, Y(-342)], [-11, Y(-392)], [0, Y(-414)], [11, Y(-392)], [13, Y(-342)], [0, Y(-334)]]);
          paint([[0, Y(-412)], [0, Y(-340)]], 2, 0.6);
        } else if (pose === "open") {
          for (const sd of [-1, 1]) {
            // arms lowered and turned out, palms toward us (welcoming, like Jesus in the Pedro reel); raised palms read as surrender
            sideArm(sd, sd * 150, Y(-262), 26);
            openHand(sd, sd * 160, Y(-262) + 26, skin, Math.PI - sd * 0.45);
          }
        } else if (pose === "hold") {
          for (const sd of [-1, 1]) sideArm(sd, sd * 44, Y(-330), 24);
          if (o.bread) { pane(oval(0, Y(-330), 44, 18, 18), [32, 62, 50], 4); for (const x of [-18, 0, 18]) paint([[x - 6, Y(-342)], [x + 6, Y(-318)]], 2.2, 0.5); }
          for (const sd of [-1, 1]) hand(oval(sd * 40, Y(-322), 15, 12, 14));
        } else if (pose === "staff") {
          pane(rect(84, Y(-600), 100, -4), [26, 46, 30], 5);
          pane(smooth([[84, Y(-600)], [84, Y(-650)], [118, Y(-664)], [134, Y(-630)], [116, Y(-612)], [108, Y(-628)], [100, Y(-600)]], 3), [26, 46, 30], 5);
          sideArm(1, 90, Y(-360), 24); hand(oval(92, Y(-350), 16, 20, 14));
          sideArm(-1, -12, Y(-350), 22); hand(oval(-6, Y(-346), 15, 13, 14));
        } else if (pose === "reach") {
          sideArm(1, 220, Y(-400), 24); hand(smooth([[220, Y(-418)], [258, Y(-424)], [262, Y(-398)], [222, Y(-384)]], 3));
          sideArm(-1, -60, Y(-280), 22); hand(oval(-62, Y(-272), 14, 16, 14));
        } else {
          for (const sd of [-1, 1]) sideArm(sd, sd * 30, Y(-262), 22);
          hand(oval(0, Y(-262), 30, 15, 16));
        }
        pane(rect(-13, hy + 30, 13, Y(-452)), skin, 4); // neck
        if (!o.veil && !o.short) { const hc = smooth([[0, hy - 50], [-42, hy - 34], [-44, hy + 4], [-34, hy - 18], [0, hy - 32], [34, hy - 18], [44, hy + 4], [42, hy - 34]], 4); pane(hc, hair, 5); cuts(hc, [[[0, hy - 60], [-2, hy - 30]], [[-16, hy - 58], [-30, hy - 16]], [[16, hy - 58], [30, hy - 16]]], 3); } // hair cap
        if (o.short) pane(smooth([[0, hy - 48], [-40, hy - 30], [-38, hy - 4], [-26, hy - 22], [0, hy - 30], [26, hy - 22], [38, hy - 4], [40, hy - 30]], 4), hair, 5);
        ctx.save(); ctx.translate(hx, hy); face(o, skin, hair); ctx.restore();
        if (!o.veil && !o.short) for (const sd of [-1, 1]) paint([[sd * 10, hy - 44], [sd * 30, hy - 36], [sd * 42, hy - 12]], 1.8, 0.45);
        ctx.restore();
      }

      // the child in the manger: swaddled pane, small face, small halo
      function child(x, y, s) {
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
        halo(-58, -16, 30, true);
        const sw = smooth([[-40, -26], [40, -30], [86, -16], [92, 10], [40, 24], [-40, 22]], 4);
        pane(sw, [42, 30, 86], 5);
        for (const k of [0, 1, 2]) paint([[-10 + k * 30, -26], [6 + k * 30, 22]], 2.2, 0.45);
        ctx.save(); ctx.translate(-58, -2); ctx.scale(0.55, 0.55); face({ down: true, young: true }, [26, 50, 74]); ctx.restore();
        ctx.restore();
      }
      function cradle(x, y, s) {
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
        pane([[-130, -40], [130, -40], [100, 50], [-100, 50]], [26, 50, 34], 6);
        for (const sd of [-1, 1]) pane([[sd * 92, 40], [sd * 112, 40], [sd * 140, 120], [sd * 116, 120]], [26, 46, 26], 5);
        for (let i = 0; i < 7; i++) pane([[-120 + i * 34, -40], [-100 + i * 34, -64 - (i % 2) * 10], [-84 + i * 34, -40]], [46, 80, 60], 3);
        ctx.restore();
      }

      // irregular shard mosaic (like most real windows): jittered grid split into triangles and quads
      function shardCells(box, size, seed = 7) {
        const R = rng(seed), [x0, y0, x1, y1] = box, nx = Math.ceil((x1 - x0) / size), ny = Math.ceil((y1 - y0) / size), P = [];
        for (let j = 0; j <= ny; j++) { P.push([]); for (let i = 0; i <= nx; i++) { const edge = i === 0 || j === 0 || i === nx || j === ny; P[j].push([x0 + i * size + (edge ? 0 : (R() - 0.5) * size * 0.7), y0 + j * size + (edge ? 0 : (R() - 0.5) * size * 0.7)]); } }
        const cells = [], mk = (poly) => { let cx = 0, cy = 0; for (const p of poly) { cx += p[0]; cy += p[1]; } cells.push({ poly, cx: cx / poly.length, cy: cy / poly.length, r: R() }); };
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const a = P[j][i], b = P[j][i + 1], c = P[j + 1][i + 1], d = P[j + 1][i], k = R();
          if (k < 0.3) mk([a, b, c, d]);
          else if (k < 0.65) { mk([a, b, c]); mk([a, c, d]); } else { mk([a, b, d]); mk([b, c, d]); }
        }
        return cells;
      }

      // whole-frame shard mosaic for chaos scenes (storm, sin, doubt); calm scenes keep the rays
      const SHARDS = shardCells([-900, -900, 2000, 2900], 118, 11);
      function chaos(fn, lw = 7) {
        const v = viewBox();
        for (const c of SHARDS) { if (!onScreen(c, v)) continue; const col = fn(c.cx, c.cy, c); if (col) glassCell(c, col, lw); }
      }
      // sky colour around a light: warm glow near it, then straight into the cool colour (no hue sweep through green)
      function skyGlow(fx, fy, warm, cool, rad) {
        return (x, y, c) => {
          const k = clamp(Math.hypot(x - fx, y - fy) / rad, 0, 1), v = (c.r - 0.5) * 10;
          if (k < 0.3) return [warm[0], warm[1], lerp(warm[2] + 8, warm[2] - 6, k / 0.3) + v];
          return [cool[0] + (c.r - 0.5) * 14, cool[1], lerp(cool[2] + 22, cool[2], (k - 0.3) / 0.7) + v];
        };
      }
      function starPane(x, y, r) {
        glow(x, y, r * 4, 46, 100, 70, 0.7);
        const P = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832 - Math.PI / 2, rr = i % 2 ? r * 0.42 : r; P.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
        pane(P, [48, 90, 70], 6);
        pane(oval(x, y, r * 0.3, r * 0.3, 16), [50, 60, 90], 4);
      }
      // a wooden beam with painted grain
      function timber(a, b, w, col = [26, 46, 28]) { pane(limb(a, b, w), col, 6); paint([[lerp(a[0], b[0], 0.1), lerp(a[1], b[1], 0.1)], [lerp(a[0], b[0], 0.9), lerp(a[1], b[1], 0.9)]], 1.6, 0.35); }
      // rolling hills cut into pieces: layers = [[y, [h, s, l], phase], ...]
      function glassHills(layers) {
        for (const [y, col, ph = 0] of layers) {
          const pts = []; for (let x = -340; x <= 1420; x += 40) pts.push([x, y + Math.sin(x * 0.006 + ph) * 44]);
          const P = pts.concat([[1420, 2600], [-340, 2600]]);
          pane(P, col, 7);
          cuts(P, Array.from({ length: 17 }, (_, i) => { const x = -320 + i * 105; return [[x, y - 80], [x + 18, y + 120], [x - 10, 2620]]; }), 5);
          cuts(P, [[[-360, y + 90], [540, y + 70], [1440, y + 100]]], 5);
        }
      }

      function renderAt(t) {
        let sh = SHOTS[0];
        for (const s of SHOTS) if (t >= s.a) sh = s;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = LEAD;
        ctx.fillRect(0, 0, W, H);
        ctx.lineJoin = "round";
        LIGHT = 1;
        FOCUS = FOCUS_DEFAULT;
        (SCENE[sh.id] || (() => {}))(t - sh.a, sh.b - sh.a, t);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        const g = ctx.createRadialGradient(W / 2, H * 0.47, H * 0.28, W / 2, H * 0.47, H * 0.74);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, "rgba(8,4,2,0.6)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
