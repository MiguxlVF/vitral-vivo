
      // =================== Scene: «TÍTULO» (CITA) ===================
      // One story world that changes with the story; each shot shows literally what its caption groups say.
      // Chaos moments: chaos(fn) (broken shards). God's moments: backdrop(fn) with FOCUS on the light (rays).
      // Each scenery part gets its own glass (user, 2026-12-16): indoors the wall is plain bricks with no rays (FOCUS = null),
      // doors and windows use glassShape(..., QUARRY) diamonds, the floor stays as is, and figures must stand out by their
      // silhouettes (if they blend, darken or dull the wall in room({ wall, panel }), never the figures).
      RAGGED_RAYS = true; // rays end at different lengths: no ring around the light (user, 2026-12-16)
      const C = (i) => MARKS["c" + i];
      const NIGHT = skyGlow(540, 380, [46, 90, 66], [228, 60, 24], 950);
      const DAY = skyGlow(540, 520, [46, 92, 70], [205, 62, 44], 950);
      // Jesus is always the same figure; people: saint({ x, y, s, pose, robe, mantle, hair, beard, veil, short, kneel, down, halo, flip, lean })
      // poses: stand | pray | open | hold | staff | reach
      const JESUS = { beard: true, halo: true, cross: true, robe: [40, 26, 88], mantle: [354, 64, 42], hair: [24, 44, 28] };
      const J = (x, y, s, pose = "stand", o = {}) => saint({ x, y, s, pose, ...JESUS, ...o });
      const HERO = { robe: [210, 46, 44], mantle: [28, 50, 40], hair: [24, 40, 24], short: true, beard: true };

      const SCENE = {
        // hook: the main character in trouble (first 2 s decide the scroll)
        s1(lt, d, t) {
          cam(lerp(1.2, 1.08, ease(lt / d)), 540, 1100);
          chaos(NIGHT);
          glassHills([[1350, [230, 30, 24]], [1500, [240, 34, 18], 1.5]]);
          saint({ x: 540, y: 1720, s: 1.1, pose: "pray", down: true, ...HERO });
        },
        // the turn: Jesus arrives as light
        s2(lt, d, t) {
          const k = ease(seg(lt, 0, 1.2));
          cam(1.05, 540, 1050);
          FOCUS = [540, 620];
          backdrop(DAY);
          glassHills([[1380, [120, 34, 46]], [1520, [130, 42, 32], 2]]);
          glow(540, 900, 600, 46, 100, 70, 0.5 * k);
          J(540, 1760, 1.4, "open");
        },
      };
