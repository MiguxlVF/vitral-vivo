
      // =================== Scene: «¿Es pecado celebrar Navidad?» (Romanos 14:5-6, Lucas 2:11) ===================
      RAGGED_RAYS = true; // rays end at different lengths: no ring around the light (user)
      const C = (i) => MARKS["c" + i];
      const NIGHT = SKY([238, 48, 12], [250, 40, 30], 0, 1300);
      const WINTER = SKY([210, 30, 58], [30, 50, 66], 0, 1300);
      const DAWN = SKY([238, 46, 30], [395, 82, 64], 150, 1200);
      const PINE = [140, 44, 28], GIFT_COLS = [[352, 66, 42], [210, 60, 42], [44, 88, 52], [128, 40, 36]];
      const MARIA = [214, 60, 42], JOSE = [26, 40, 34], WHITE = [48, 20, 90];
      // people as real stained-glass figures (engine saint()); Jesus always the same, the family/neighbours vary
      const JESUS = { beard: true, halo: true, cross: true, robe: [40, 26, 88], mantle: [354, 64, 42], hair: [24, 44, 28] }, JS = 0.8;
      const J = (x, y, s, pose = "stand", o = {}) => saint({ x, y, s, pose, ...JESUS, ...o });
      const FOLK = [
        { robe: [28, 46, 42], mantle: [210, 40, 40], hair: [24, 40, 24], short: true, beard: true },
        { robe: [356, 54, 42], mantle: [214, 56, 40], veil: true },
        { robe: [128, 34, 38], mantle: [38, 60, 46], hair: [20, 46, 22], short: true },
        { robe: [210, 46, 44], mantle: [16, 56, 40], veil: true },
        { robe: [268, 30, 44], mantle: [44, 70, 50], hair: [24, 30, 30], short: true, beard: true },
        { robe: [30, 50, 50], mantle: [150, 34, 34], veil: true },
      ];
      const ell = (x, y, rx, ry, n = 22) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * rx, y + Math.sin((i / n) * 6.2832) * ry]);

      // a Christmas tree of glass; split pulls its two halves apart, lit 0..1 per half
      function tree(x, y, s, split = 0, litL = 1, litR = 1, t = 0) {
        glassShape(rect(x - 34 * s, y - 40 * s, x + 34 * s, y + 70 * s), HUE([22, 46, 26]), 4, 9);
        const layers = [[-560, -330, 190], [-430, -170, 260], [-290, 0, 330]];
        for (const side of [-1, 1]) {
          const dx = side * split, lit = side < 0 ? litL : litR;
          ctx.save();
          ctx.translate(dx, 0);
          ctx.rotate(side * split * 0.0004);
          for (const [y0, y1, w] of layers) {
            glassShape([[x, y + y0 * s], [x + side * w * s, y + y1 * s], [x, y + y1 * s]], HUE(PINE, -8 + lit * 6), 4, 9);
          }
          for (let k = 0; k < 7; k++) {
            const oy = y + (-480 + k * 70) * s, ox = x + side * (40 + (k * 37) % 150) * s;
            const col = GIFT_COLS[k % 3], on = lit * (0.6 + 0.4 * Math.sin(t * 3 + k * 1.7));
            glassShape(circ(ox, oy, 20 * s, 14), HUE([col[0], col[1], col[2] - 18 + on * 22]), 0, 7);
            if (on > 0.3) glow(ox, oy, 60 * s, col[0], 90, 60, 0.25 * on);
          }
          ctx.restore();
        }
        star(x, y - 600 * s, 52 * s, (litL + litR) / 2);
      }
      function star(x, y, r, a = 1) {
        const pts = [];
        for (let k = 0; k < 10; k++) { const ang = -1.5708 + (k / 10) * 6.2832, rr = k % 2 ? r * 0.45 : r; pts.push([x + Math.cos(ang) * rr, y + Math.sin(ang) * rr]); }
        glow(x, y, r * 4, 46, 100, 70, 0.5 * a);
        glassShape(pts, () => [46, 95, 50 + 20 * a], 4, 8);
      }
      function fire(x, y, s, t) {
        glow(x, y - 120 * s, 340 * s, 28, 100, 58, 0.55);
        const fl = (w, h, ph, col) => glassShape([[x - w * s, y], [x - w * 0.5 * s, y - h * 0.5 * s], [x + Math.sin(t * 7 + ph) * 22 * s, y - h * s * (1 + Math.sin(t * 9 + ph) * 0.08)], [x + w * 0.5 * s, y - h * 0.55 * s], [x + w * s, y]], () => col, 3, 7);
        fl(110, 300, 0, [14, 90, 46]);
        fl(80, 230, 1.3, [32, 95, 56]);
        fl(45, 150, 2.1, [48, 100, 70]);
        for (const dx of [-90, 0, 90]) glassShape(rect(x + (dx - 70) * s, y, x + (dx + 70) * s, y + 26 * s), HUE([24, 40, 24]), 3, 7);
      }
      function bag(x, y, w, h, col) {
        glassShape([[x - w * 0.35, y - h], [x - w * 0.3, y - h - 70], [x + w * 0.3, y - h - 70], [x + w * 0.35, y - h], [x + w * 0.25, y - h], [x + w * 0.2, y - h - 46], [x - w * 0.2, y - h - 46], [x - w * 0.25, y - h]], HUE([30, 20, 30]), 0, 6);
        glassShape(rect(x - w / 2, y - h, x + w / 2, y), HUE(col), 4, 9);
      }
      function gift(x, y, w, h, col) {
        glassShape(rect(x - w / 2, y - h, x + w / 2, y), HUE(col), 4, 9);
        glassShape(rect(x - 12, y - h, x + 12, y), () => [46, 90, 62], 0, 6);
        glassShape(rect(x - w / 2, y - h * 0.55 - 12, x + w / 2, y - h * 0.55 + 12), () => [46, 90, 62], 0, 6);
      }
      // the manger: wooden crib with straw and the swaddled child, with a light of His own
      function manger(x, y, s, t, glowK = 1) {
        glow(x, y - 160 * s, 380 * s, 44, 100, 68, (0.55 + 0.08 * Math.sin(t * 2)) * glowK);
        cradle(x, y - 120 * s, s);
        child(x, y - 200 * s, s * 1.2);
      }
      // the stable: thatched roof on two rafters, a cross beam, two posts, a straw floor (y = floor line)
      function stable(x, y) {
        const d = y - 1740, X = (v) => v + x - 540;
        const roof = (k0, k1, i, sd) => { const ex = sd < 0 ? 30 : 1050; pane([[X(lerp(ex, 540, k0)), lerp(930, 600, k0) + d], [X(lerp(ex, 540, k1)), lerp(930, 600, k1) + d], [X(lerp(ex, 540, k1)), lerp(990, 670, k1) + d], [X(lerp(ex, 540, k0)), lerp(990, 670, k0) + d]], [42 + (i % 2) * 4, 66, 44 + (i % 2) * 8], 5); };
        for (let i = 0; i < 9; i++) for (const sd of [-1, 1]) roof(i / 9, (i + 1) / 9, i, sd);
        timber([X(90), 1010 + d], [X(990), 1010 + d], 22, [28, 50, 30]);
        for (const px of [130, 950]) timber([X(px), 1000 + d], [X(px), 1720 + d], 26, [24, 44, 24]);
        for (let i = -2; i < 14; i++) pane([[X(i * 95 - 20), 1700 + d + (i & 1) * 14], [X(i * 95 + 80), 1700 + d + ((i + 1) & 1) * 14], [X(i * 95 + 70), 2400], [X(i * 95 - 30), 2400]], [42, 62, 40 + (((i % 3) + 3) % 3) * 6], 6);
      }
      function ox(x, y, s) {
        glassShape(ell(x, y, 80 * s, 62 * s), HUE([24, 40, 34]), 4, 8);
        glassShape(ell(x - 20 * s, y + 46 * s, 50 * s, 34 * s), HUE([26, 30, 52]), 3, 7);
        for (const side of [-1, 1]) glassShape([[x + side * 50 * s, y - 40 * s], [x + side * 120 * s, y - 92 * s], [x + side * 70 * s, y - 24 * s]], () => [44, 30, 80], 0, 6);
      }
      function donkey(x, y, s) {
        for (const side of [-1, 1]) glassShape(ell(x + side * 30 * s, y - 100 * s, 18 * s, 62 * s), HUE([220, 8, 46]), 3, 7);
        glassShape(ell(x, y, 62 * s, 78 * s), HUE([220, 8, 52]), 4, 8);
        glassShape(ell(x + 10 * s, y + 58 * s, 42 * s, 30 * s), HUE([30, 14, 76]), 3, 7);
      }
      function sheep(x, y, s, t, i) {
        const b = Math.sin(t * 2 + i) * 4;
        glassShape(ell(x, y - 40 * s + b, 70 * s, 42 * s), () => [40, 16, 84], 3, 7);
        glassShape(ell(x + 66 * s, y - 52 * s + b, 24 * s, 20 * s), () => [30, 20, 30], 0, 6);
        for (const lx of [-40, 30]) glassShape(rect(x + (lx - 7) * s, y - 8 * s, x + (lx + 7) * s, y + 20 * s), () => [30, 20, 26], 0, 5);
      }
      function angel(x, y, s, a, t) {
        if (a <= 0) return;
        ctx.save();
        ctx.globalAlpha = a;
        glow(x, y - 200 * s, 520 * s, 48, 100, 76, 0.7);
        const flap = Math.sin(t * 2.5) * 0.08;
        for (const side of [-1, 1]) {
          ctx.save(); ctx.translate(x, y - 250 * s); ctx.rotate(side * flap);
          glassShape([[0, 0], [side * 250 * s, -170 * s], [side * 300 * s, -40 * s], [side * 180 * s, 60 * s], [side * 60 * s, 70 * s]], () => [48, 30, 88], 4, 8);
          ctx.restore();
        }
        saint({ x, y, s: s * 0.55, pose: "open", robe: WHITE, mantle: [48, 60, 80], hair: [40, 60, 52], halo: true });
        ctx.restore();
      }
      // the family dinner in front of the back wall, with the front door on the right.
      // o.open 0..1 swings the door open, o.sky = what is outside, o.out = Jesus waiting outside (light leaks round the door),
      // o.jx = Jesus' x once inside (null = not inside), o.turn 0..1 the family turns to look at the door / at Him
      const SEATS = [[160, 1], [320, 2], [480, null], [640, 3]], DOOR_X = 930, EMPTY_X = 480;
      function feast(t, o = {}) {
        const open = ease(o.open || 0), turn = o.turn || 0;
        room({ floor: 1460, wall: [18, 24, 26], panel: [18, 26, 20] }); // darker, duller wall so the figures stand out (user)
        const way = arch(DOOR_X, 1460, 250, 600);
        glassShape(arch(DOOR_X, 1460, 290, 630), HUE([24, 40, 22]), 4, 10);
        glassShape(way, o.sky || NIGHT, 4, 9, QUARRY); // doors and windows: their own diamond glass (user)
        if (o.out) {
          ctx.save(); pathPoly(way); ctx.clip();
          J(DOOR_X, 1480, JS, o.knock ? "reach" : "stand"); // same size as once inside, so He does not jump
          ctx.restore();
        }
        // the leaf narrows toward its hinge on the right as it swings into the room
        const lw = 250 * (1 - open);
        if (lw > 4) {
          const x1 = DOOR_X + 125, x0 = x1 - lw;
          glassShape(arch(x0 + lw / 2, 1460, lw, 600), HUE([24, 46, 28]), 4, 9);
          if (o.out && open < 0.2) {
            // a small window in the leaf: His light shows through it
            const win = arch(x0 + lw / 2, 1180, lw * 0.42, 170);
            glassShape(win, () => [44, 90, 72], 3, 8);
            glow(x0 + lw / 2, 1100, 200, 44, 100, 70, 0.6);
          }
        }
        // the window beside the door: from outside, Jesus looks in at the table
        const win = arch(760, 1180, 200, 250);
        glassShape(arch(760, 1190, 230, 270), HUE([24, 40, 22]), 4, 10);
        glassShape(win, o.sky || NIGHT, 4, 8, QUARRY);
        if (o.out && open < 0.2) {
          ctx.save(); pathPoly(win); ctx.clip();
          J(760, 1480, JS);
          ctx.restore();
        }
        if (o.out && open < 0.2) for (const [gx, gy] of [[DOOR_X - 125, 1250], [DOOR_X + 125, 1250], [DOOR_X, 1455]]) glow(gx, gy, 120, 44, 100, 70, 0.35 * (1 + Math.sin(t * 3)) * 0.6);
        if (open > 0) lightPool(DOOR_X - 125, DOOR_X + 125, 1460, DOOR_X - 420, DOOR_X + 200, 2100, open);
        SEATS.forEach(([sx, c]) => {
          glassShape(arch(sx, 1290, 130, 240), HUE([26, 44, 30], c === null ? ease(o.guest || 0) * 14 : 0), 4, 9);
          if (c === null) { if (o.guest) glow(sx, 1160, 220, 44, 100, 66, 0.5 * ease(o.guest) * (o.jx === EMPTY_X ? 0.35 : 1)); return; }
          saint({ x: sx, y: 1475, s: 0.8, pose: "hold", ...FOLK[c] });
        });
        if (o.jx != null) { glow(o.jx, 1150, 260, 44, 100, 70, 0.45); J(o.jx, 1480, JS, "hold", { bread: o.bread }); }
        // table with a cloth down to the floor (hides the legs of whoever sits behind it)
        glassShape([[60, 1290], [820, 1290], [840, 1470], [40, 1470]], (x, y, c) => [352, 50, 40 + c.r * 8], 4, 9, MID);
        glassShape(rect(40, 1272, 840, 1300), HUE([40, 20, 86]), 3, 8);
        for (const [px, col] of [[160, [32, 60, 52]], [320, [10, 60, 42]], [480, [44, 80, 56]], [640, [120, 40, 40]], [760, [26, 70, 48]]]) {
          glassShape(ell(px, 1262, 58, 16), () => [40, 16, 88], 3, 7);
          glassShape(ell(px, 1252, 36, 20), () => col, 3, 7);
        }
        glassShape(rect(232, 1150, 248, 1250), () => [44, 40, 86], 0, 6);
        glow(240, 1140, 110, 40, 100, 66, 0.6 + 0.1 * Math.sin(t * 9));
      }

      const SCENE = {
        // hook: one Christmas tree split in two halves, one lit and one dark
        s1(lt, d, t) {
          const split = lerp(0, 70, ease(seg(t, C(2), C(3) + 0.6)));
          cam(lerp(1.25, 1.1, ease(lt / d)), 540, 1050);
          FOCUS = [540, 380];
          LIGHT = 0.85;
          chaos(NIGHT); // a divisive question: broken glass behind the split tree
          tree(540, 1500, 1.45, split, 1, 1 - split / 90, t);
          LIGHT = 1;
        },
        // pagan bonfire under a winter sun on the left; shop windows and bags on the right
        s2(lt, d, t) {
          const shop = ease(seg(t, C(7) - 0.2, C(8) + 0.4));
          cam(1, lerp(440, 640, shop), 1000);
          FOCUS = null; // no rays round the sun: loose shapeless glass instead (user)
          chaos((x, y, c) => (x < 540 ? WINTER(x, y, c) : [300, 30, 26 + c.r * 8]));
          sun(260, 430, 70, t * 0.05, 0.8);
          hills([[1150, 40, [200, 20, 44]], [1300, 30, [150, 24, 30], 1.2]]);
          fire(270, 1500, 0.9, t);
          [110, 430].forEach((px, i) => saint({ x: px, y: 1600, s: 0.62, pose: "reach", ...FOLK[i ? 2 : 4], flip: px > 270 }));
          glassShape(rect(560, 600, 1040, 1300), () => [44, 70, 58], 5, 12);
          glassShape(rect(600, 640, 1000, 1260), (x, y, c) => [36, 80, 70 + c.r * 10], 4, 9, QUARRY);
          [[700, 1260, 120, 150, GIFT_COLS[0]], [860, 1260, 160, 110, GIFT_COLS[1]], [780, 1110, 110, 100, GIFT_COLS[2]]].forEach((g) => gift(...g));
          bag(640, 1600, 170, 210, [352, 60, 40]);
          bag(830, 1620, 200, 250, [300, 40, 40]);
          bag(1000, 1600, 150, 190, [44, 80, 50]);
          ctx.save(); ctx.strokeStyle = LEAD; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(540, -200); ctx.lineTo(540, 2200); ctx.stroke(); ctx.restore();
        },
        // a calendar whose 25 turns into a question mark; then gifts fall and bury a small manger
        s3(lt, d, t) {
          const fade = ease(seg(t, C(11), C(12) + 0.8)), pile = ease(seg(t, C(13) - 0.3, C(14) + 0.5));
          cam(lerp(1.0, 1.15, pile), 540, lerp(1000, 1330, pile));
          FOCUS = [540, 700];
          backdrop(SKY([20, 30, 22], [26, 36, 34], 0, 1900));
          glassShape(rect(270, 400, 810, 1060), CREAM, 5, 12);
          glassShape(rect(270, 400, 810, 520), RUBY, 4, 10);
          ctx.save();
          ctx.fillStyle = "#3a1a10";
          ctx.textAlign = "center";
          ctx.globalAlpha = 1 - fade * 0.85;
          ctx.font = "900 320px Nunito, sans-serif";
          ctx.fillText("25", 540, 960);
          ctx.globalAlpha = fade;
          ctx.font = "900 280px Nunito, sans-serif";
          ctx.fillText("?", 540, 950);
          ctx.restore();
          glassShape(rect(-300, 1700, 1400, 2400), HUE([30, 30, 24]), 5, 9, MID);
          manger(540, 1710, 1.25, t, 1 - pile * 0.85);
          [[400, 1770, 230, 210], [690, 1770, 250, 230], [545, 1610, 270, 220], [445, 1420, 190, 170], [650, 1440, 200, 180]].forEach(([gx, gy, w, h], i) => {
            const k = ease(seg(pile, i * 0.14, i * 0.14 + 0.36));
            if (k > 0) gift(gx, gy - (1 - k) * 1300, w, h, GIFT_COLS[i % 4]);
          });
        },
        // God looks at the heart: a glass heart lights up
        s4(lt, d, t) {
          const on = ease(seg(t, C(17) - 0.1, C(17) + 0.9));
          cam(lerp(1.0, 1.12, ease(lt / d)), 540, 960);
          FOCUS = [540, 900];
          LIGHT = 0.7 + 0.3 * on;
          backdrop((x, y, c) => mix(SKY([232, 40, 14], [250, 34, 26], 0, 1700)(x, y, c), [404, 70, 40 + c.r * 10], on * clamp(1 - Math.hypot(x - 540, y - 900) / 800, 0, 1)));
          const pts = [], beat = 1 + on * 0.04 * Math.sin(t * 6);
          for (let k = 0; k < 40; k++) {
            const a = (k / 40) * 6.2832, hx = 16 * Math.sin(a) ** 3, hy = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
            pts.push([540 + hx * 20 * beat, 920 - hy * 20 * beat]);
          }
          glow(540, 900, 520, 352, 90, 60, 0.6 * on);
          glassShape(pts, (x, y, c) => [352, 70, 26 + on * 26 + c.r * 10], 5, 12, MID);
          LIGHT = 1;
        },
        // Romanos 14: Philemon reads under a great arched window full of light
        s5(lt, d, t) {
          cam(lerp(1.08, 1.0, ease(lt / d)), 540, 1000);
          FOCUS = [540, 700];
          backdrop(() => [20, 30, 22]);
          archWindow(540, 1500, 760, 1300, [210, 60, 70], 1);
          lightPool(160, 920, 1500, -120, 1200, 2100, 1);
        },
        // two neighbour houses: one hangs Christmas lights, the other kneels in prayer; both warm
        s6(lt, d, t) {
          const pray = ease(seg(t, C(22) - 0.3, C(22) + 1.2));
          cam(1.25, lerp(330, 760, pray), 1330);
          FOCUS = [540, 700]; // the star
          backdrop(NIGHT);
          star(540, 700, 36, 1);
          hills([[1500, 20, [230, 20, 22]]]);
          house({ x: 300, y: 1520, s: 1.5, lit: 1 });
          for (let k = 0; k <= 10; k++) {
            const u = k / 10, lx = 300 + lerp(-142, 142, u) * 1.5, ly = 1520 + (-186 - (1 - Math.abs(u * 2 - 1)) * 136) * 1.5;
            const col = GIFT_COLS[k % 4], on = 0.5 + 0.5 * Math.sin(t * 4 + k);
            glassShape(circ(lx, ly - 8, 13, 10), () => [col[0], 90, 40 + 30 * on], 0, 6);
            glow(lx, ly - 8, 40, col[0], 90, 60, 0.3 * on);
          }
          saint({ x: 540, y: 1650, s: 0.6, pose: "open", ...FOLK[4] });
          house({ x: 820, y: 1520, s: 1.5, lit: 1 });
          glow(840, 1600, 160, 40, 100, 62, 0.6 + 0.1 * Math.sin(t * 8));
          glassShape(rect(832, 1560, 848, 1610), () => [44, 40, 86], 0, 6);
          saint({ x: 700, y: 1720, s: 0.78, kneel: true, pose: "pray", down: true, ...FOLK[1] });
          saint({ x: 920, y: 1720, s: 0.74, kneel: true, pose: "pray", down: true, ...FOLK[0], flip: true });
        },
        // the feast without the guest of honour: a full table, an empty chair; Jesus waits outside and knocks
        s7(lt, d, t) {
          const door = ease(seg(t, C(29) - 0.3, C(29) + 0.6)), chair = ease(seg(t, C(27) - 0.2, C(27) + 0.6));
          cam(1.25, lerp(450, 720, door), 1250);
          FOCUS = null; // indoors: plain brick wall, no rays behind the table (user)
          backdrop(() => [14, 40, 30]);
          feast(t, { out: true, knock: door > 0.5, guest: chair * 0.7 });
        },
        // Bethlehem at night: shepherds, sheep, the star; the angel appears
        s8(lt, d, t) {
          const a = ease(seg(t, C(31) - 0.2, C(31) + 0.8));
          cam(1, 540, 1050);
          FOCUS = [540, 650]; // where the angel appears
          LIGHT = 0.8 + 0.2 * a;
          backdrop(NIGHT);
          star(780, 260, 46, 1);
          hills([[1120, 50, [240, 24, 24]], [1300, 40, [150, 26, 20], 1.4]]);
          angel(540, 900, 1.1, a, t);
          sheep(260, 1620, 1.0, t, 0); sheep(800, 1660, 1.1, t, 1); sheep(560, 1720, 0.9, t, 2);
          [[150, 1660, 0], [920, 1670, 2]].forEach(([px, py, i]) => saint({ x: px, y: py, s: 0.66, pose: "staff", ...FOLK[i], flip: px > 540 }));
          LIGHT = 1;
        },
        // Lucas 2:11 over the manger: Maria kneels, José stands with his staff, the ox and the donkey, the star above
        s9(lt, d, t) {
          cam(lerp(1.2, 1.27, ease(lt / d)), 540, 1360);
          FOCUS = [540, 1560];
          backdrop(NIGHT);
          star(540, 640, 50, 1);
          beam(505, 575, 420, 660, 680, 1640, 0.6);
          stable(540, 1760);
          ox(190, 1650, 0.95);
          donkey(895, 1630, 0.95);
          manger(540, 1775, 1.25, t, 1);
          saint({ x: 320, y: 1790, s: 1.0, kneel: true, pose: "pray", down: true, veil: true, halo: true, robe: [356, 58, 42], mantle: MARIA });
          saint({ x: 790, y: 1790, s: 1.0, pose: "staff", beard: true, halo: true, robe: [132, 38, 36], mantle: [28, 52, 40], hair: [24, 30, 34], flip: true });
        },
        // "Que esta Navidad no falte Él en tu casa": the door opens at dawn and Jesus walks in to the empty chair;
        // from "Entonces," (c37) He sits with the bread while the camera pushes in slowly through the comment/follow ask
        s10(lt, d, t) {
          const open = seg(t, C(35), C(35) + 0.8), walk = ease(seg(t, C(35) + 0.9, C(37) - 0.2)), push = ease(seg(t, C(37), MARKS.voiceEnd));
          cam(lerp(1.2, 1.32, push), lerp(lerp(760, 560, walk), 500, push), lerp(1250, 1230, push));
          FOCUS = null; // same as s11: plain brick wall, so nothing jumps at the cut
          backdrop(() => [14, 40, 30]);
          feast(t, { sky: DAWN, open, out: open < 1, jx: open >= 1 ? lerp(DOOR_X, EMPTY_X, walk) : null,
            bread: walk >= 1, turn: ease(seg(t, C(35) + 0.4, C(35) + 1.2)), guest: walk });
        },
        // ending under the title: Jesus at the table with the family, dawn through the open door
        s11(lt, d, t) {
          cam(lerp(1.2, 1.1, ease(lt / d)), 520, lerp(1250, 940, ease(seg(lt, 0, 1.2)))); // table drops below the closing question
          FOCUS = null;
          LIGHT = lerp(0.95, 0.5, ease(seg(t, MARKS.titleStart - 0.3, MARKS.titleStart + 0.9)));
          backdrop(() => [14, 40, 30]);
          feast(t, { sky: DAWN, open: 1, jx: EMPTY_X, bread: true, turn: 1, guest: 1 });
        },
      };
