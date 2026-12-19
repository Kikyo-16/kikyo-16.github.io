(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- pixel avatar: pixel-art photo.png, or a built-in sprite ---------- */
  const cv = document.getElementById('avatar');
  if (cv) {
  const ctx = cv.getContext('2d');
  const SPRITE = [
    '....pppppppp....',
    '...hhhhhhhhhh...',
    '..hhhhhhhhhhhh..',
    '.pphhhhhhhhhhpp.',
    '.pphsssssssshpp.',
    '.ppsksssssskspp.',
    '.ppsssssssssspp.',
    '...sssmmmmsss...',
    '....ssssssss....',
    '.....ssssss.....',
    '...cccccccccc...',
    '..cccccccccccc..',
    '.cccccyyycccccc.',
    '.cccccycccccccc.',
    '.ccccyycccccccc.',
    '.cccccccccccccc.',
  ];
  const COLORS = { p: '#ff5c8a', h: '#1b1530', s: '#f3c9a5', k: '#1b1530', m: '#d9466f', c: '#5ef2c1', y: '#1b1530' };
  function drawSprite() {
    cv.width = 16; cv.height = 16;
    SPRITE.forEach((row, y) => [...row.padEnd(16, '.').slice(0, 16)].forEach((ch, x) => {
      if (COLORS[ch]) { ctx.fillStyle = COLORS[ch]; ctx.fillRect(x, y, 1, 1); }
    }));
  }
  drawSprite();
  const photo = new Image();
  photo.onload = () => {             // photo.png is already pixel art (48x48, 16 colours); CSS scales it up crisply
    const s = Math.min(photo.width, photo.height), n = Math.min(s, 64);
    cv.width = n; cv.height = n;
    ctx.imageSmoothingEnabled = s > n;
    ctx.drawImage(photo, (photo.width - s) / 2, (photo.height - s) / 2, s, s, 0, 0, n, n);
  };
  photo.src = 'photo.png';
  }

  /* ---------- beat clock (120 BPM) ---------- */
  const BPM = 120, BEAT = 60000 / BPM;
  const t0 = performance.now();

  /* ---------- pixel-animation previews on the level cards (96x40 canvases, synced to the beat) ---------- */
  const PAL = { ink: '#0b0918', grid: '#1d1940', dim: '#3b3478', soft: '#8d86c9', text: '#ece8ff',
                mint: '#5ef2c1', pink: '#ff5c8a', yellow: '#ffd34e', sky: '#6ec8ff', panel: '#231e4d' };
  const hash = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const mod = (a, n) => ((a % n) + n) % n;
  function L(c, x0, y0, x1, y1, col) {               // Bresenham pixel line
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy; c.fillStyle = col;
    for (let i = 0; i < 300; i++) {
      c.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  function bg(c) { R(c, 0, 0, 96, 40, PAL.ink); for (let x = 3; x < 96; x += 8) for (let y = 3; y < 40; y += 8) R(c, x, y, 1, 1, PAL.grid); }
  const clipX = (c, x, w, f) => { c.save(); c.beginPath(); c.rect(x, 0, w, 40); c.clip(); f(); c.restore(); };

  const GLYPH = { C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'],
                  F: ['111', '100', '110', '100', '100'], G: ['011', '100', '101', '101', '011'], A: ['111', '101', '111', '101', '101'],
                  B: ['110', '101', '110', '101', '110'], '#': ['01010', '11111', '01010', '11111', '01010'] };   // pixel letters for pitch names
  const glyphW = s => [...s].reduce((w, ch) => w + GLYPH[ch][0].length + 1, -1);
  const text = (c, s, x, y, col) => { for (const ch of s) { GLYPH[ch].forEach((row, j) => [...row].forEach((p, i) => { if (p === '1') R(c, x + i, y + j, 1, 1, col); })); x += GLYPH[ch][0].length + 1; } };

  const ANIMS = {
    unified(c, b) {                                   // mixture + query -> encoder -> [symbolic pitch roll | timbre] -> decoder -> source
      bg(c);
      const NOTES = [[0, .22, 4], [.25, .2, 2], [.47, .12, 3], [.62, .16, 1], [.8, .18, 3]];              // [start, len, pitch row]
      const act = t => NOTES.some(([s0, l]) => t >= s0 && t < s0 + l);
      const VIOLIN = ['.bbb...bbbb.....',                                                    // query example: a violin, lying on its side
                      'bbbbbbbbbbb.....',
                      'bbbfbbbfbbb...pS',
                      'bbbbkkkkkkkkkkp.',
                      'bbbfbbbfbbb...p.',
                      'bbbbbbbbbbb.....',
                      '.bbb...bbbb.....'];
      const VC = { b: '#d9823f', f: PAL.ink, k: '#5a2f1a', p: '#8a4a24', S: '#d9823f' };
      VIOLIN.forEach((row, y) => [...row].forEach((ch, x) => { if (VC[ch]) R(c, 3 + x, 4 + y, 1, 1, VC[ch]); }));
      R(c, 19, 7, 7, 1, PAL.soft); R(c, 25, 7, 1, 5, PAL.soft);                                 // query conditions the encoder
      for (let i = 0; i < 9; i++) {                                                                      // mixture: violin (red) + another source (green)
        const a = 1 + Math.round(3 * (0.5 + 0.5 * Math.sin(i * 1.3 + b * 2.5))), g = 1 + Math.round(3 * (0.5 + 0.5 * Math.sin(i * 0.7 - b * 1.7)));
        R(c, 3 + i * 2, 25 - a - g, 1, 2 * (a + g), PAL.mint); R(c, 3 + i * 2, 25 - a, 1, 2 * a, PAL.pink);
      }
      const block = x => { R(c, x, 12, 6, 25, PAL.pink); R(c, x + 1, 13, 4, 23, PAL.panel); };
      block(23); block(66);                                                                              // encoder, decoder
      [21, 29, 64, 72].forEach(x => R(c, x, 24, 2, 1, PAL.soft));
      R(c, 31, 9, 33, 1, PAL.dim); R(c, 31, 38, 33, 1, PAL.dim); R(c, 31, 9, 1, 30, PAL.dim); R(c, 63, 9, 1, 30, PAL.dim);
      for (const [s0, l, row] of NOTES) R(c, 33 + s0 * 28, 12 + row * 3, Math.max(1, l * 28 - 1), 2, PAL.yellow);   // pitch: symbolic roll
      for (let x = 33; x < 62; x += 2) R(c, x, 28, 1, 1, PAL.dim);
      for (let k = 0; k < 7; k++) { const h = 2 + Math.floor(hash(k + 7) * 5); R(c, 34 + k * 4, 37 - h, 3, h, PAL.pink); }  // timbre
      for (let i = 0; i < 10; i++) {                                                                     // separated / synthesized source
        const t = i / 10, h = act(t) ? 3 + Math.round(2 * (0.5 + 0.5 * Math.sin(i * 1.9 + b * 4))) : 0;
        R(c, 75 + i * 2, 24 - h, 1, 2 * h + 1, PAL.pink);
      }
    },
    coco(c, b) {                                      // chord / piano-roll / drum controls slide right -> adapter -> LM -> audio
      bg(c);
      clipX(c, 2, 39, () => {                         // conditions scroll right and vanish into the adapter
        for (let k = 0; k < 6; k++) {                 // chords: a stacked triad column per chord
          const x = 2 + mod(k * 12 + b * 6, 60) - 10, root = 10 - Math.floor(hash(k + 20) * 3);
          for (let v = 0; v < 3; v++) R(c, x, root - v * 3, 7, 2, PAL.yellow);
        }
        for (let k = 0; k < 9; k++) R(c, 2 + mod(k * 8 + b * 6, 64) - 5, 14 + Math.floor(hash(k) * 9), 5, 2, PAL.sky);
        for (let k = 0; k < 10; k++) R(c, 2 + mod(k * 6 + b * 6, 54) - 3, 30, 3, 3, PAL.pink);
      });
      R(c, 41, 4, 7, 32, PAL.yellow); R(c, 42, 5, 5, 30, PAL.panel);   // adapter (PEFT)
      for (let j = 0; j < 6; j++) R(c, 44, 8 + j * 5, 1, 2, PAL.yellow);
      [10, 20, 30].forEach(y => R(c, 48, y, 4, 1, PAL.soft));
      R(c, 52, 6, 15, 28, PAL.text); R(c, 53, 7, 13, 26, PAL.panel);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++)
        if (hash(i * 7 + j) > 0.5) R(c, 55 + i * 4, 10 + j * 5, 2, 2, PAL.soft);
      R(c, 68, 19, 3, 2, PAL.soft);
      for (let i = 0; i < 11; i++) {
        const h = 1 + Math.round(6 * Math.abs(Math.sin(i * 0.8 - b * 3)) * (0.6 + 0.4 * Math.sin(i * 0.3 + b)));
        R(c, 73 + i * 2, 20 - h, 1, 2 * h, PAL.mint);
      }
    },
    airgen(c, b) {                                    // fill the gap in a long waveform, guided by controls
      bg(c);
      const p = mod(b, 8) / 8, g0 = 17, g1 = 31, cur = g0 + Math.floor(Math.min(1, p * 1.6) * (g1 - g0));
      for (let i = 0; i < 47; i++) {
        const x = 2 + i * 2, gap = i >= g0 && i < g1;
        if (gap && i >= cur) { R(c, x, 15, 1, 1, PAL.dim); continue; }
        const h = 1 + Math.floor(7 * hash(i + (gap ? 99 : 0)) * (0.55 + 0.45 * Math.sin(i * 0.5)));
        R(c, x, 15 - h, 1, 2 * h, gap ? PAL.yellow : PAL.soft);
      }
      if (p * 1.6 < 1) R(c, 2 + cur * 2, 4, 1, 23, PAL.sky);
      R(c, 2 + g0 * 2 - 1, 2, 1, 2, PAL.yellow); R(c, 2 + g1 * 2 - 1, 2, 1, 2, PAL.yellow);
      for (let x = 2; x < 94; x += 6) R(c, x, 30, 2, 3, PAL.pink);
      for (let x = 2; x < 94; x += 12) R(c, x, 35, 10, 2, PAL.mint);
    },
    funcalign(c, b) {                                 // melody roll -> generated chord blocks via an adapter
      bg(c);
      const ph = 4 + mod(b, 8) * 11;
      for (let k = 0; k < 16; k++) R(c, 4 + k * 5.5, 4 + Math.floor(hash(k + 3) * 11), 4, 2, PAL.sky);
      for (let j = 0; j < 4; j++) {
        const x = 4 + j * 22, w = Math.max(0, Math.min(20, ph - x));
        if (!w) continue;
        const y0 = 23 + Math.floor(hash(j + 20) * 4);
        [0, 4, 8].forEach(dy => R(c, x, y0 + dy - (j % 2) * 2, w, 2, PAL.mint));
      }
      R(c, 0, 19, 96, 1, PAL.dim);
      R(c, Math.round(ph), 2, 1, 36, PAL.soft);
      for (let y = 17; y < 23; y += 2) R(c, Math.round(ph) - 1, y, 3, 1, PAL.yellow);
    },
    sae(c, b) {                                       // orbit recovery without data (poster panel), 30-beat loop
      bg(c);
      b = b / 2;                                       // half speed: one orbit step every two beats
      const CYC = 15, t = mod(b, CYC), cyc = Math.floor(b / CYC);
      const col = PAL.pink, MID = '#6a62b4';                         // MID: brighter than PAL.dim so structure stays visible
      const step = Math.min(12, Math.floor(t)), f = t - Math.floor(t);
      const P = k => mod(k * 7 + cyc * 5, 12);                         // feature index visited at orbit step k
      const X1 = 12, X2 = 30, Y = i => 3 + i * 3;
      const lerp = (x0, y0, x1, y1, u, cl) => L(c, x0, y0, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, cl);
      [12, 20, 28].forEach(y => { R(c, 3, y, 2, 2, PAL.soft); R(c, 40, y, 2, 2, PAL.soft); });   // decoder outputs (SAE-1 mirrored)
      const hideR = t < 12 && f >= 0.5, hideL = hideR && f >= 0.85;   // a highlighted decoder vector replaces that side's background fan
      for (let i = 0; i < 12; i += 3) { if (!hideL) L(c, 5, 20, X1 - 1, Y(i) + 1, MID); if (!hideR) L(c, 39, 20, X2 + 2, Y(i) + 1, MID); }
      const seen = new Set(); for (let k = 0; k <= Math.min(step, 11); k++) seen.add(P(k));
      for (let i = 0; i < 12; i++) { R(c, X1, Y(i), 2, 2, seen.has(i) ? col : MID); R(c, X2, Y(i), 2, 2, MID); }
      const prev = t < 12 ? step - 1 : 11, fresh = (t < 12 ? f : t - 12) < 0.5;   // while a line grows, only the line just before it stays
      if (prev >= 0 && (fresh || t >= 12)) {
        const pa = P(prev), pn = P(prev + 1);
        L(c, X2 - 1, Y(pa) + 1, X1 + 2, Y(pn) + 1, fresh ? PAL.sky : PAL.soft);
        if (fresh) { R(c, X2 - 1, Y(pa) - 1, 4, 4, PAL.pink); R(c, X2, Y(pa), 2, 2, PAL.ink); }
      }
      if (t >= 12) { const a = P(0); R(c, X1 - 1, Y(a) - 1, 4, 4, PAL.text); R(c, X1, Y(a), 2, 2, col); }   // ring closed: back at the C feature
      if (t < 12) {
        const a = P(step), n = P(step + 1);
        R(c, X1 - 1, Y(a) - 1, 4, 4, PAL.text); R(c, X1, Y(a), 2, 2, col);
        if (f < 0.5) lerp(X1 + 2, Y(a) + 1, X2 - 1, Y(a) + 1, f * 2, PAL.pink);                 // step 1: same index in SAE-2
        else {                                                                                   // step 2: closest decoder vector in SAE-1
          const u = (f - 0.5) * 2, OUT = [12, 20, 28];
          L(c, X1 + 2, Y(a) + 1, X2 - 1, Y(a) + 1, PAL.soft);
          for (const y of OUT) { L(c, X2 + 2, Y(a) + 1, 39, y + 1, PAL.sky); R(c, 40, y, 2, 2, PAL.sky); }   // decoder vector of v_i^2
          if (u >= 0.7) {                                                                        // most similar decoder vector: v_j^1
            for (const y of OUT) { L(c, X1 - 1, Y(n) + 1, 5, y + 1, PAL.sky); R(c, 3, y, 2, 2, PAL.sky); }
            R(c, X1 - 1, Y(n) - 1, 4, 4, PAL.sky); R(c, X1, Y(n), 2, 2, col);
          }
          R(c, X2 - 1, Y(a) - 1, 4, 4, PAL.pink); R(c, X2, Y(a), 2, 2, PAL.ink);
          lerp(X2 - 1, Y(a) + 1, X1 + 2, Y(n) + 1, Math.min(1, u / 0.7), PAL.sky);
        }
      }
      R(c, 45, 2, 1, 36, MID);
      const cx = 70, cy = 20, ang = k => -Math.PI / 2 + k * Math.PI / 6;
      const node = k => [Math.round(cx + 14 * Math.cos(ang(k))), Math.round(cy + 14 * Math.sin(ang(k)))];   // ring of transpositions, one semitone per step
      const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
      const label = (k, cl) => {                                                     // pitch name inside the ring, toward the centre from node k
        const s = NOTE[k], w = glyphW(s);
        const x = Math.round(cx + 6 * Math.cos(ang(k)) - w / 2), y = Math.round(cy + 6 * Math.sin(ang(k)) - 2.5);
        text(c, s, x, y, cl);
      };
      const lit = t < 12 ? step + 1 : 12, closed = t >= 12;
      for (let k = 1; k < lit; k++) L(c, ...node(k - 1), ...node(k), PAL.soft);
      if (closed) L(c, ...node(11), ...node(0), PAL.soft);
      for (let k = 0; k < lit; k++) { const [x, y] = node(k); R(c, x - 1, y - 1, 3, 3, col); }
      label(closed ? 0 : step, PAL.text);                                           // only the newest pitch name; back to C once the ring closes
      { const [x, y] = node(closed ? 0 : step); R(c, x - 2, y - 2, 5, 1, PAL.text); R(c, x - 2, y + 2, 5, 1, PAL.text); }
    },
  };

  const previews = [...document.querySelectorAll('canvas.preview')].map(el => ({ el, ctx: el.getContext('2d'), on: true }));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      const p = previews.find(q => q.el === en.target); if (p) p.on = en.isIntersecting;
    }));
    previews.forEach(p => io.observe(p.el));
  }
  function drawPreviews(beatF, all) {
    for (const p of previews) if (all || p.on) {
      try { ANIMS[p.el.dataset.anim](p.ctx, beatF); } catch (err) { p.on = false; console.error(err); }  // one broken preview must not stop the loop
    }
  }
  if (reduce) drawPreviews(6.4, true);               // one still frame when motion is reduced

  function frame(now) {
    const beatF = Math.max(0, (now - t0) / BEAT);
    if (!reduce) drawPreviews(beatF);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
