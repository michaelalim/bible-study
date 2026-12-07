/* Original landscape scenes for the hero and the page banners (no photos, no downloads).
   Colours come from CSS variables, so one drawing serves light ("misty morning") and dark ("dusk"). */
(function (root) {
  "use strict";
  const W = 1600, H = 560, HZ = 358;
  const KINDS = ["water", "hills", "desert", "mountain"];

  function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function comps(r, n, amp, f0) { return Array.from({ length: n }, (_, i) => ({ a: (amp / (i + 1)) * (0.7 + r() * 0.6), f: (i + 1) * f0 * (0.8 + r() * 0.5), p: r() * 6.283 })); }
  const smooth = (r, base, amp, n = 3) => { const k = comps(r, n, amp, 0.0032); return (x) => base - k.reduce((s, c) => s + c.a * Math.sin(x * c.f + c.p), 0); };
  const jagged = (r, base, amp) => { const k = comps(r, 4, 1, 0.0045); const t = k.reduce((s, c) => s + c.a, 0); return (x) => base - amp * (k.reduce((s, c) => s + c.a * (1 - Math.abs(Math.sin(x * c.f + c.p))), 0) / t); };
  const area = (fn, step = 8) => { let d = ""; for (let x = 0; x <= W; x += step) d += (x ? "L" : "M") + x + "," + fn(x).toFixed(1); return d + `L${W},${H}L0,${H}Z`; };
  const fillp = (d, cls) => `<path class="${cls}" d="${d}"/>`;

  function layers(kind, r) {
    if (kind === "desert") return fillp(area(jagged(r, 350, 80)), "r1") + fillp(area(smooth(r, 402, 26)), "r2") + fillp(area(smooth(r, 462, 30)), "r3") + fillp(area(smooth(r, 528, 20, 2)), "r4");
    if (kind === "mountain") return fillp(area(jagged(r, 336, 120)), "r1") + fillp(area(jagged(r, 396, 92)), "r2") + fillp(area(smooth(r, 478, 24)), "r3") + fillp(area(smooth(r, 534, 14, 2)), "r4");
    if (kind === "hills") return fillp(area(smooth(r, 364, 26)), "r1") + fillp(area(smooth(r, 416, 28)), "r2") + fillp(area(smooth(r, 476, 30)), "r3") + fillp(area(smooth(r, 534, 16, 2)), "r4");
    // water: far shore, a lake with a path of light, reeds in front
    let s = fillp(area(smooth(r, 352, 15)), "r1");
    s += `<rect class="wt" x="0" y="${HZ}" width="${W}" height="${H - HZ}"/>`;
    for (let i = 0; i < 46; i++) { const y = HZ + 10 + Math.pow(r(), 1.6) * 150, w = 40 + r() * 220, x = r() * (W - w); s += `<rect class="rip" x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${(1 + r() * 1.6).toFixed(1)}" rx="1"/>`; }
    s += fillp(area(smooth(r, 548, 10, 2)), "r4");
    for (let i = 0; i < 70; i++) { const x = r() * W, h = 28 + r() * 62, lean = (r() - 0.5) * 26; s += `<path class="reed" d="M${x.toFixed(0)},${H} Q${(x + lean / 2).toFixed(0)},${(H - h / 2).toFixed(0)} ${(x + lean).toFixed(0)},${(H - h).toFixed(0)}"/>`; }
    return s;
  }


  /* ---- one emblem per book, drawn over the landscape (original vector art) ---- */
  const MOTIFS = ["dawn", "sea", "tabernacle", "camp", "nebo", "walls", "jars", "harvest", "shepherd", "citadel", "temple", "ruin", "lineage", "menorah", "foundation", "rampart", "crown", "whirlwind", "harp", "paths", "hourglass", "garden", "shoot", "potter", "tears", "wheel", "statue", "dew", "locusts", "plumbline", "cliffs", "fish", "plow", "flood", "watch", "candles", "signet", "olives", "sunwings", "star", "boat", "lantern", "vine", "tongues", "scales", "cup", "cracked", "chain", "armor", "race", "cross", "trumpet", "storm", "pillar", "parchments", "basin", "letter", "anchor", "rudder", "stones", "daystar", "lamp", "doorway", "sandals", "stars", "throne"];
  const f0 = (n) => n.toFixed(0);
  /** Genesis: the first dawn. Rays fan out from the rising sun; the tree of life stands on a green island. */
  function dawn(r, sunx) {
    let s = "";
    const n = 17;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI + ((i + 0.5) * Math.PI) / n, hw = 0.016 + r() * 0.03, R = 1000;
      const p = (t) => `${f0(sunx + Math.cos(t) * R)},${f0(HZ - 6 + Math.sin(t) * R)}`;
      s += `<path class="ray" d="M${sunx},${HZ - 6} L${p(a - hw)} L${p(a + hw)}Z"/>`;
    }
    s += `<circle class="sun" cx="${sunx}" cy="${HZ - 8}" r="62"/>`;
    const x = 340, y = 468;
    s += `<ellipse class="r3" cx="${x}" cy="${y + 8}" rx="200" ry="30"/><ellipse class="r4" cx="${x}" cy="${y + 20}" rx="150" ry="16"/>`;
    s += `<path class="md" d="M${x - 11},${y + 4} C${x - 8},${y - 40} ${x - 18},${y - 72} ${x - 28},${y - 100} L${x + 28},${y - 100} C${x + 18},${y - 72} ${x + 8},${y - 40} ${x + 11},${y + 4}Z"/>`;
    for (const [dx, dy, rr] of [[0, -150, 46], [-52, -128, 42], [52, -130, 44], [-24, -170, 38], [30, -172, 40], [-84, -104, 30], [84, -106, 32]]) s += `<circle class="md" cx="${x + dx}" cy="${y + dy}" r="${rr}"/>`;
    for (let i = 0; i < 9; i++) s += `<circle class="gl2" cx="${f0(x - 78 + r() * 156)}" cy="${f0(y - 188 + r() * 100)}" r="${(3 + r() * 2).toFixed(1)}"/>`;
    return s;
  }
  /** Exodus: the sea held back as two walls of water, dry ground between them, and the pillar of cloud and fire ahead. */
  function sea(id) {
    const wall = (sx) => { // sx = 1 for the left wall, -1 for the right; a scalloped crest, a steep inner face
      const X = (x) => (sx > 0 ? x : W - x);
      let d = `M${X(0)},96`;
      for (let x = 0; x < 470; x += 47) d += ` Q${X(x + 23)},${70 + (x % 94 ? 14 : 0)} ${X(x + 47)},${100 + (x / 470) * 30}`;
      d += ` C${X(500)},170 ${X(560)},250 ${X(660)},${HZ} L${X(0)},${HZ}Z`;
      return `<path d="${d}" fill="url(#${id}w)"/>`;
    };
    let s = `<linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="gl" stop-opacity="0"/><stop offset=".6" class="gl" stop-opacity=".5"/><stop offset="1" class="gl" stop-opacity=".9"/></linearGradient>`;
    s += wall(1) + wall(-1);
    for (let i = 0; i < 26; i++) { const k = i % 13, x = 18 + k * 34 + (i > 12 ? 11 : 0), y = 120 + ((k * 37) % 150), h = 26 + ((k * 23) % 60); s += `<rect class="rip" opacity=".45" x="${x}" y="${y}" width="2" height="${h}" rx="1"/><rect class="rip" opacity=".45" x="${W - x - 2}" y="${y}" width="2" height="${h}" rx="1"/>`; }
    s += `<path class="dry" d="M700,${HZ} L900,${HZ} L1260,${H} L340,${H}Z"/>`;
    s += `<circle class="halo" cx="800" cy="${HZ - 20}" r="130" fill="url(#${id}o)"/>`;
    s += `<path d="M789,${HZ} L785,150 Q800,128 815,150 L811,${HZ}Z" fill="url(#${id}p)"/>`;
    for (let i = 0; i < 12; i++) { const t = i / 11, y = HZ + 8 + t * 120, x = 800 + (i % 2 ? 1 : -1) * (6 + t * 70); s += `<ellipse class="step" cx="${f0(x)}" cy="${f0(y)}" rx="${(3 + t * 6).toFixed(1)}" ry="${(1.6 + t * 3).toFixed(1)}"/>`; }
    return s;
  }
  /** Leviticus: the tabernacle courtyard, the altar fire and its smoke rising. */
  function tabernacle() {
    const gy = 444, x0 = 830, x1 = 1320, tc = 960, ax = 1130; // tent on the left, the altar of burnt offering before it on the right
    let s = `<path class="r3" d="M${x0 - 20},${gy} L${W},${gy} L${W},${gy + 14} L${x0 - 20},${gy + 14}Z"/>`;
    s += `<rect class="md" x="${x0}" y="${gy - 26}" width="${x1 - x0}" height="3"/>`;
    for (let x = x0; x <= x1; x += 28) s += `<rect class="md" x="${x}" y="${gy - 32}" width="3" height="32"/>`;
    s += `<path class="md" d="M${tc - 110},${gy} L${tc - 106},${gy - 74} Q${tc},${gy - 106} ${tc + 106},${gy - 74} L${tc + 110},${gy}Z"/>`;
    s += `<rect class="fire" x="${tc + 6}" y="${gy - 46}" width="38" height="46" opacity=".6"/>`;
    s += `<rect class="md" x="${ax - 24}" y="${gy - 28}" width="48" height="28"/><rect class="md" x="${ax - 28}" y="${gy - 34}" width="6" height="8"/><rect class="md" x="${ax + 22}" y="${gy - 34}" width="6" height="8"/>`;
    s += `<circle class="fire" cx="${ax}" cy="${gy - 46}" r="54" opacity=".16"/>`;
    s += `<path class="fire" d="M${ax},${gy - 28} C${ax - 14},${gy - 48} ${ax + 4},${gy - 54} ${ax - 1},${gy - 74} C${ax + 18},${gy - 56} ${ax + 16},${gy - 42} ${ax},${gy - 28}Z"/>`;
    s += `<path class="smoke" stroke-width="12" d="M${ax},${gy - 76} C${ax - 24},${gy - 100} ${ax + 28},${gy - 120} ${ax + 4},${gy - 150} S${ax + 40},${gy - 190} ${ax + 18},${gy - 232}"/><path class="smoke" stroke-width="6" opacity=".35" d="M${ax + 6},${gy - 80} C${ax + 36},${gy - 110} ${ax - 14},${gy - 140} ${ax + 14},${gy - 180} S${ax - 16},${gy - 210} ${ax + 8},${gy - 236}"/>`;
    return s;
  }

  /** Numbers: rows of tents around the tabernacle under the pillar of cloud, and a trail of footprints through the wilderness. */
  function camp(r) {
    let s = "";
    const row = (y, n, sc, a, b) => { for (let i = 0; i < n; i++) { const x = a + ((b - a) * (i + 0.5)) / n + (r() - 0.5) * 18, w = 32 * sc * (0.85 + r() * 0.3), h = 26 * sc * (0.85 + r() * 0.3); s += `<path class="md" d="M${f0(x - w)},${y} L${f0(x)},${f0(y - h)} L${f0(x + w)},${y}Z"/>`; } };
    row(404, 17, 0.75, 50, 1550); row(438, 12, 1.05, 110, 1490);
    const cx = 1340;
    s += `<path class="md" d="M${cx - 74},452 L${cx - 66},398 Q${cx},378 ${cx + 66},398 L${cx + 74},452Z"/><rect class="fire" x="${cx - 10}" y="418" width="20" height="34" opacity=".55"/>`;
    s += `<path class="pil" d="M${cx - 16},398 C${cx - 24},330 ${cx - 8},250 ${cx - 19},160 L${cx + 19},160 C${cx + 8},250 ${cx + 24},330 ${cx + 16},398Z"/>`;
    for (const [dx, dy, rr] of [[0, 140, 44], [-40, 158, 32], [42, 156, 34], [0, 116, 30]]) s += `<circle class="cloudp" cx="${cx + dx}" cy="${dy}" r="${rr}"/>`;
    for (let i = 0; i < 20; i++) { const t = i / 19, x = 110 + t * 1050 + Math.sin(t * 6) * 16, y = 548 - t * 70; s += `<ellipse class="step" cx="${f0(x)}" cy="${f0(y + (i % 2 ? 5 : -5))}" rx="${(8 - t * 3.5).toFixed(1)}" ry="${(3.6 - t * 1.6).toFixed(1)}"/>`; }
    return s;
  }
  /** Deuteronomy: Moses on the heights of Nebo, looking over the Jordan plain to the land he will not enter. */
  const slopeY = (x) => (x <= 300 ? 314 - (300 - x) * 0.04 : 314 + (x - 300) * 0.16);
  function nebo(r) {
    let s = fillp(area(smooth(r, 346, 14)), "r1");
    s += `<path class="plain" d="M0,${HZ - 2} C300,${HZ - 8} 700,${HZ + 2} 1000,${HZ - 4} S1450,${HZ - 6} ${W},${HZ - 2} L${W},440 L0,440Z"/>`;
    s += `<ellipse class="gl2" cx="1150" cy="${HZ + 4}" rx="560" ry="26" opacity=".35"/>`;
    s += `<path class="river" d="M900,${HZ + 2} C1000,${HZ + 12} 1050,${HZ - 2} 1150,${HZ + 8} S1360,${HZ + 4} 1500,${HZ + 12}"/>`;
    for (let i = 0; i < 9; i++) {
      const x = 900 + i * 56 + (r() - 0.5) * 18, y = HZ + 6 + (r() - 0.5) * 6, h = 30 + r() * 14, lean = (r() - 0.5) * 10;
      s += `<path d="M${f0(x)},${f0(y)} Q${f0(x + lean)},${f0(y - h / 2)} ${f0(x + lean * 1.4)},${f0(y - h)}" style="fill:none;stroke:var(--land);stroke-width:2.6;stroke-linecap:round"/>`;
      const tx = x + lean * 1.4, ty = y - h;
      for (const [dx, dy] of [[-17, 9], [-12, -2], [0, -9], [12, -2], [17, 9]]) s += `<path d="M${f0(tx)},${f0(ty)} Q${f0(tx + dx * 0.6)},${f0(ty - 8 + dy * 0.2)} ${f0(tx + dx)},${f0(ty + dy)}" style="fill:none;stroke:var(--land);stroke-width:2.2;stroke-linecap:round"/>`;
    }
    s += fillp("M0,560 L0,330 C180,336 340,360 620,396 C900,430 1250,448 1600,456 L1600,560Z", "r2");
    s += fillp("M0,560 L0,296 C90,288 200,296 300,314 C440,338 560,384 800,432 C1050,478 1300,498 1600,512 L1600,560Z", "r3");
    s += fillp(area(smooth(r, 540, 12, 2)), "r4");
    s += `<g transform="translate(330,${f0(slopeY(330))}) scale(1.4)"><path class="md" d="M-14,0 L14,0 L8,-38 L-8,-38Z"/><circle class="md" cx="0" cy="-46" r="7.5"/><path d="M20,0 L22,-56" style="stroke:var(--land);stroke-width:2.4"/></g>`;
    return s;
  }


  /** Joshua: the wall of Jericho fallen at its middle, dust above the rubble, and twelve stones set up at Gilgal. */
  function walls(r) {
    const gy = 424;
    const blk = (x, w, h) => `<rect class="md" x="${x}" y="${gy - h}" width="${w}" height="${h}"/>`;
    const cren = (x0, x1, y) => { let t = ""; for (let x = x0; x + 10 <= x1; x += 19) t += `<rect class="md" x="${x}" y="${y - 10}" width="11" height="10"/>`; return t; };
    let s = blk(380, 72, 98) + cren(380, 452, gy - 98) + blk(452, 112, 62) + cren(452, 564, gy - 62);
    s += blk(724, 112, 48) + cren(724, 836, gy - 48) + blk(836, 72, 98) + cren(836, 908, gy - 98);
    s += `<path class="md" d="M560,${gy} L596,${gy - 34} L640,${gy - 22} L690,${gy - 40} L728,${gy}Z"/>`;
    for (let i = 0; i < 26; i++) { const x = 548 + r() * 196, w = 8 + r() * 16, h = 6 + r() * 11, y = gy - h - r() * 10; s += `<rect class="md" x="${f0(x)}" y="${f0(y)}" width="${f0(w)}" height="${f0(h)}" transform="rotate(${f0((r() - 0.5) * 50)} ${f0(x)} ${f0(y)})"/>`; }
    s += `<path d="M418,${gy - 94} l10,24 l-8,18 l12,24 M870,${gy - 92} l-9,22 l9,20 l-8,22 M500,${gy - 56} l8,18 l-6,14" style="fill:none;stroke:var(--sky3);stroke-width:2;opacity:.7"/>`;
    for (const [dx, dy, rr] of [[0, 38, 40], [-48, 52, 32], [52, 50, 34], [-14, 74, 30], [28, 78, 28]]) s += `<circle class="cloudp" cx="${644 + dx}" cy="${gy - dy}" r="${rr}" style="opacity:.32"/>`;
    const rows = [[5, 12], [4, 34], [3, 56]]; // the twelve stones of the Jordan, in a small cairn
    rows.forEach(([n, y], ri) => { for (let i = 0; i < n; i++) { const x = 1250 + (i - (n - 1) / 2) * 40; s += `<ellipse class="stone" cx="${f0(x)}" cy="${gy - y}" rx="${17 + (i % 2)}" ry="${11 + (ri % 2)}"/>`; } });
    return s;
  }
  /** Judges: lit torches in clay jars, one jar broken, and a ring of tiny flames in the dark valley. */
  function jars(r) {
    const gy = 436;
    const jar = (x, sc) => `<path class="md" transform="translate(${x} ${gy}) scale(${sc})" d="M-15,0 C-30,-22 -30,-50 -11,-62 L-9,-74 L9,-74 L11,-62 C30,-50 30,-22 15,0Z"/>`;
    const flame = (x, y, sc) => `<circle class="fire" cx="${x}" cy="${y - 8 * sc}" r="${34 * sc}" opacity=".16"/><path class="fire" transform="translate(${x} ${y}) scale(${sc})" d="M0,0 C-11,-10 4,-20 -1,-38 C14,-24 14,-10 0,0Z"/>`;
    let s = "";
    for (let i = 0; i < 34; i++) { const t = i / 33, x = 470 + t * 700, y = gy - 6 - Math.sin(t * Math.PI) * 26 + (r() - 0.5) * 6; s += `<circle class="fire" cx="${f0(x)}" cy="${f0(y)}" r="${(7).toFixed(1)}" opacity=".16"/><circle class="fire" cx="${f0(x)}" cy="${f0(y)}" r="2.6" opacity=".95"/>`; }
    s += jar(250, 1.15) + flame(250, gy - 90, 1.1) + jar(342, 1);
    for (const [dx, dy, a] of [[-16, -4, -20], [4, -2, 15], [22, -6, 40]]) s += `<path class="md" transform="translate(${420 + dx} ${gy + dy}) rotate(${a})" d="M-12,0 L-2,-14 L10,-2 L6,6Z"/>`;
    s += flame(342, gy - 80, 0.9);
    s += jar(1240, 1.1) + flame(1240, gy - 86, 1.05) + jar(1330, 1.2) + flame(1330, gy - 94, 1.15);
    s += `<path class="md" d="M1050,${gy} q40,-46 82,-22 q-34,2 -52,22Z"/>`; // a ram’s horn resting on the ground
    return s;
  }
  /** Ruth: a gold barley field, sheaves bound and stood up, low in the middle so the title stays clear. */
  function harvest(r) {
    const gy = 436;
    let s = "";
    for (let i = 0; i < 96; i++) {
      const x = 20 + (i / 95) * 1560 + (r() - 0.5) * 14, edge = Math.abs(x - 800) / 780, h = 34 + edge * 66 * (0.7 + r() * 0.5), lean = (r() - 0.5) * 12;
      s += `<path class="stalk" d="M${f0(x)},${gy + r() * 6} Q${f0(x + lean * 0.4)},${f0(gy - h * 0.5)} ${f0(x + lean)},${f0(gy - h)}"/><ellipse class="grain" cx="${f0(x + lean)}" cy="${f0(gy - h - 8)}" rx="3.2" ry="10" transform="rotate(${f0(lean * 2)} ${f0(x + lean)} ${f0(gy - h)})"/>`;
    }
    const sheaf = (x, sc) => { let t = ""; for (let j = -3; j <= 3; j++) t += `<path class="stalk" style="stroke-width:2.4" d="M${x + j * 2.4 * sc},${gy + 4} L${x + j * 8 * sc},${gy - 64 * sc}"/><ellipse class="grain" cx="${x + j * 8.4 * sc}" cy="${gy - 70 * sc}" rx="3.6" ry="9" transform="rotate(${j * 9} ${x + j * 8.4 * sc} ${gy - 66 * sc})"/>`; return t + `<rect class="md" x="${x - 11 * sc}" y="${gy - 26 * sc}" width="${22 * sc}" height="4.5"/>`; };
    s += sheaf(300, 1.25) + sheaf(352, 1.1) + sheaf(1260, 1.2) + sheaf(1316, 1.3) + sheaf(1372, 1.1);
    return s;
  }
  /** 1 Samuel: a shepherd with his staff watching a small flock, and five smooth stones and a sling on the right. */
  function shepherd(r) {
    const gy = 432;
    let s = `<g class="md"><path d="M334,${gy} L342,${gy - 44} Q358,${gy - 54} 372,${gy - 44} L378,${gy}Z"/><circle cx="357" cy="${gy - 58}" r="9"/></g><path d="M392,${gy} L394,${gy - 78} q0,-14 -14,-12" style="fill:none;stroke:var(--land);stroke-width:3.4;stroke-linecap:round"/>`;
    const sheep = (x, y, sc) => `<g transform="translate(${x} ${y}) scale(${sc})"><ellipse class="wool" cx="0" cy="-16" rx="23" ry="15"/><circle class="wool" cx="-12" cy="-24" r="10"/><circle class="wool" cx="10" cy="-26" r="9"/><circle class="md" cx="24" cy="-18" r="7"/><path class="md" d="M20,-24 l-4,-9 l9,4Z"/><path d="M-12,-3 L-12,6 M-3,-3 L-3,6 M9,-3 L9,6 M17,-3 L17,6" style="fill:none;stroke:var(--land);stroke-width:2.8;stroke-linecap:round"/></g>`;
    [[470, 428, 1.0], [540, 436, 1.12], [618, 426, 0.9], [690, 436, 1.08], [768, 430, 0.95], [840, 436, 1.1], [905, 428, 0.85]].forEach(([x, y, sc]) => { s += sheep(x, y, sc); });
    for (let i = 0; i < 5; i++) s += `<ellipse class="stone" cx="${1180 + i * 26 + (r() - 0.5) * 6}" cy="${gy - 4 - (i % 2) * 5}" rx="9" ry="6.5"/>`;
    return s;
  }

  /** 2 Samuel: Jerusalem on its hill, walls and towers, and the ark’s tent pitched at the foot with a glow in the door. */
  function citadel(r) {
    const gy = 438;
    let s = `<path class="md" d="M430,${gy} C520,${gy - 10} 560,${gy - 70} 640,${gy - 92} L860,${gy - 92} C940,${gy - 70} 990,${gy - 10} 1090,${gy}Z"/>`;
    const blk = (x, w, h) => `<rect class="md" x="${x}" y="${gy - 92 - h}" width="${w}" height="${h}"/>`;
    const cren = (x0, x1, y) => { let t = ""; for (let x = x0; x + 9 <= x1; x += 17) t += `<rect class="md" x="${x}" y="${y - 9}" width="9" height="9"/>`; return t; };
    s += blk(640, 220, 22) + cren(640, 860, gy - 92 - 22);
    s += blk(660, 44, 66) + cren(660, 704, gy - 92 - 66) + blk(796, 44, 54) + cren(796, 840, gy - 92 - 54);
    s += blk(716, 70, 36) + `<path class="md" d="M716,${gy - 128} L751,${gy - 150} L786,${gy - 128}Z"/>`;
    s += `<rect class="fire" x="739" y="${gy - 112}" width="9" height="14" opacity=".8"/>`;
    s += `<path class="md" d="M1130,${gy} L1148,${gy - 46} L1196,${gy - 58} L1244,${gy - 46} L1262,${gy}Z"/><path class="fire" d="M1190,${gy} L1196,${gy - 34} L1202,${gy}Z"/><circle class="fire" cx="1196" cy="${gy - 18}" r="40" opacity=".14"/>`;
    s += `<path class="md" d="M1270,${gy} L1270,${gy - 36} M1060,${gy} L1060,${gy - 10}" style="stroke:var(--land)"/>`;
    return s;
  }
  /** 1 Kings: the temple front with two bronze pillars, a window of lamplight and the cloud of glory above the roof. */
  function temple(r) {
    const gy = 440;
    let s = `<rect class="md" x="560" y="${gy - 14}" width="360" height="14"/><rect class="md" x="580" y="${gy - 24}" width="320" height="10"/>`;
    s += `<rect class="md" x="620" y="${gy - 104}" width="240" height="80"/><rect class="md" x="604" y="${gy - 112}" width="272" height="10"/>`;
    s += `<rect class="md" x="680" y="${gy - 148}" width="120" height="44"/><rect class="md" x="672" y="${gy - 156}" width="136" height="8"/>`;
    for (const x of [570, 898]) s += `<rect class="md" x="${x}" y="${gy - 118}" width="14" height="94"/><ellipse class="md" cx="${x + 7}" cy="${gy - 122}" rx="15" ry="8"/><circle class="md" cx="${x + 7}" cy="${gy - 132}" r="7"/>`;
    for (let i = 0; i < 5; i++) s += `<rect class="fire" x="${648 + i * 40}" y="${gy - 90}" width="9" height="30" opacity=".55"/>`;
    for (const [dx, dy, rr] of [[0, 0, 44], [-52, 14, 34], [54, 12, 36], [-22, -26, 32], [26, -28, 30]]) s += `<circle class="cloudp" cx="${740 + dx}" cy="${gy - 170 + dy}" r="${rr}" style="opacity:.34"/>`;
    s += `<circle class="fire" cx="740" cy="${gy - 190}" r="86" opacity=".12"/>`;
    for (const x of [1180, 1226, 1272]) s += `<rect class="md" x="${x}" y="${gy - 22}" width="22" height="22"/><rect class="md" x="${x - 3}" y="${gy - 26}" width="28" height="5"/>`;
    return s;
  }
  /** 2 Kings: a broken gate and wall under rising smoke, with embers where the houses stood. */
  function ruin(r) {
    const gy = 440;
    let s = `<path class="md" d="M420,${gy} L420,${gy - 92} L452,${gy - 80} L470,${gy - 100} L500,${gy - 84} L500,${gy}Z"/>`;
    s += `<path class="md" d="M610,${gy} L610,${gy - 70} L640,${gy - 60} L664,${gy - 74} L690,${gy - 62} L690,${gy}Z"/>`;
    s += `<rect class="md" x="690" y="${gy - 14}" width="120" height="14"/><path class="md" d="M830,${gy} L842,${gy - 34} L900,${gy - 26} L930,${gy}Z"/>`;
    for (let i = 0; i < 18; i++) { const x = 470 + r() * 520, w = 8 + r() * 18, h = 5 + r() * 9; s += `<rect class="md" x="${f0(x)}" y="${f0(gy - h)}" width="${f0(w)}" height="${f0(h)}" transform="rotate(${f0((r() - 0.5) * 40)} ${f0(x)} ${f0(gy)})"/>`; }
    for (const [x, sc] of [[560, 1], [760, 1.15], [1040, 0.9]]) {
      s += `<path class="smoke" stroke-width="${f0(14 * sc)}" d="M${x},${gy - 14} C${x - 20},${gy - 40} ${x + 22},${gy - 62} ${x + 4},${gy - 92} S${x + 24},${gy - 120} ${x + 10},${gy - 140}"/>`;
      s += `<circle class="fire" cx="${x}" cy="${gy - 10}" r="${f0(30 * sc)}" opacity=".16"/><path class="fire" transform="translate(${x} ${gy}) scale(${sc})" d="M0,0 C-9,-8 3,-16 -1,-30 C11,-20 11,-8 0,0Z"/>`;
    }
    for (let i = 0; i < 14; i++) s += `<circle class="fire" cx="${f0(500 + r() * 560)}" cy="${f0(gy - 30 - r() * 150)}" r="${(1 + r() * 1.4).toFixed(1)}" opacity=".7"/>`;
    s += `<path class="md" d="M1180,${gy} L1190,${gy - 64} M1190,${gy - 40} L1218,${gy - 58} M1190,${gy - 30} L1168,${gy - 46}" style="stroke:var(--land);stroke-width:4;stroke-linecap:round;fill:none"/>`;
    return s;
  }
  /** 1 Chronicles: a family tree whose branches end in small lit names. */
  function lineage(r) {
    const gy = 440, nodes = [];
    let s = "";
    const br = (x, y, len, ang, depth) => {
      const x2 = x + Math.sin(ang) * len, y2 = y - Math.cos(ang) * len;
      s += `<path d="M${f0(x)},${f0(y)} L${f0(x2)},${f0(y2)}" style="fill:none;stroke:color-mix(in srgb,var(--land) 78%,#000);stroke-width:${(1.6 + depth * 1.8).toFixed(1)};stroke-linecap:round"/>`;
      if (depth === 0) { nodes.push([x2, y2]); return; }
      br(x2, y2, len * 0.72, ang - 0.46 - r() * 0.18, depth - 1);
      br(x2, y2, len * 0.72, ang + 0.46 + r() * 0.18, depth - 1);
      if (depth === 3) br(x2, y2, len * 0.6, ang + (r() - 0.5) * 0.2, 1);
    };
    br(1180, gy, 58, 0, 4);
    br(500, gy, 30, 0.1, 2);
    for (const [x, y] of nodes) s += `<circle class="gl2" cx="${f0(x)}" cy="${f0(y)}" r="9" opacity=".22"/><circle class="md" cx="${f0(x)}" cy="${f0(y)}" r="4"/>`;
    s += `<path class="md" d="M380,${gy} Q700,${gy - 14} 1000,${gy - 4} T1420,${gy}Z"/>`;
    return s;
  }

  /** 2 Chronicles: the seven-branched lampstand with its flames, beside the pillars of a courtyard. */
  function menorah(r) {
    const gy = 440, x = 1180, top = gy - 150;
    const line = (d, w) => `<path d="${d}" style="fill:none;stroke:color-mix(in srgb,var(--land) 78%,#000);stroke-width:${w};stroke-linecap:round"/>`;
    let s = `<path class="md" d="M${x - 40},${gy} L${x - 24},${gy - 14} L${x + 24},${gy - 14} L${x + 40},${gy}Z"/>` + line(`M${x},${gy - 14} L${x},${top}`, 7);
    const tips = [];
    for (let i = 1; i <= 3; i++) { const dx = i * 34, by = gy - 52 - (i - 1) * 8; for (const sg of [-1, 1]) { s += line(`M${x},${by} C${x + sg * dx * 0.2},${by + 18} ${x + sg * dx},${by + 18} ${x + sg * dx},${top + 14}`, 5); tips.push(x + sg * dx); } }
    tips.push(x);
    for (const tx of tips) {
      s += `<path class="md" d="M${tx - 7},${top + 16} L${tx - 5},${top + 4} L${tx + 5},${top + 4} L${tx + 7},${top + 16}Z"/><circle class="fire" cx="${tx}" cy="${top - 10}" r="26" opacity=".15"/><path class="fire" transform="translate(${tx} ${top + 4}) scale(.62)" d="M0,0 C-11,-10 4,-20 -1,-38 C14,-24 14,-10 0,0Z"/>`;
    }
    for (const px of [520, 566]) s += `<rect class="md" x="${px}" y="${gy - 70}" width="12" height="70"/><rect class="md" x="${px - 4}" y="${gy - 76}" width="20" height="7"/>`;
    return s;
  }
  /** Ezra: stone courses of a new foundation laid in rows, a few stones waiting, and a low wall rising on the right. */
  function foundation(r) {
    const gy = 440;
    let s = "";
    const course = (x0, n, y, w, h) => { let t = ""; for (let i = 0; i < n; i++) t += `<rect class="md" x="${x0 + i * (w + 3)}" y="${y - h}" width="${w}" height="${h}" rx="1.5"/>`; return t; };
    s += course(420, 10, gy, 44, 14) + course(436, 9, gy - 14, 44, 14) + course(420, 6, gy - 28, 44, 14);
    s += course(1080, 7, gy, 42, 16) + course(1096, 6, gy - 16, 42, 16) + course(1080, 5, gy - 32, 42, 16) + course(1100, 3, gy - 48, 42, 16);
    for (const [x, y, a] of [[780, 8, -8], [838, 6, 6], [896, 10, -3], [960, 4, 9]]) s += `<rect class="md" x="${x}" y="${gy - 14 + y * 0.2}" width="${46 + (x % 7)}" height="16" rx="2" transform="rotate(${a} ${x} ${gy})"/>`;
    s += `<path d="M1010,${gy} L1010,${gy - 84} L1060,${gy - 84}" style="fill:none;stroke:var(--land);stroke-width:4;stroke-linecap:round"/><path d="M1060,${gy - 84} L1060,${gy - 52}" style="fill:none;stroke:var(--sky3);stroke-width:1.6"/><rect class="md" x="1054" y="${gy - 52}" width="12" height="10" rx="2"/>`;
    return s;
  }
  /** Nehemiah: a wall half built with scaffolding, one tower finished, and torches along the walk. */
  function rampart(r) {
    const gy = 440;
    const blk = (x, w, h) => `<rect class="md" x="${x}" y="${gy - h}" width="${w}" height="${h}"/>`;
    let s = blk(400, 120, 40) + blk(520, 120, 58) + blk(640, 120, 76) + blk(760, 120, 94);
    let cr = ""; for (let x = 770; x + 10 <= 880; x += 19) cr += `<rect class="md" x="${x}" y="${gy - 104}" width="11" height="10"/>`; s += cr;
    s += blk(1020, 64, 96);
    cr = ""; for (let x = 1020; x + 10 <= 1084; x += 18) cr += `<rect class="md" x="${x}" y="${gy - 106}" width="10" height="10"/>`; s += cr;
    s += `<path d="M900,${gy} L900,${gy - 116} M956,${gy} L956,${gy - 116} M900,${gy - 40} L956,${gy - 40} M900,${gy - 80} L956,${gy - 80} M900,${gy - 40} L956,${gy - 80} M900,${gy - 80} L956,${gy - 116}" style="fill:none;stroke:var(--land);stroke-width:3.2;stroke-linecap:round"/>`;
    for (const tx of [470, 700, 1052]) s += `<rect class="md" x="${tx - 2}" y="${gy - (tx === 1052 ? 126 : tx === 470 ? 70 : 108)}" width="4" height="18"/><circle class="fire" cx="${tx}" cy="${gy - (tx === 1052 ? 134 : tx === 470 ? 78 : 116)}" r="22" opacity=".16"/><path class="fire" transform="translate(${tx} ${gy - (tx === 1052 ? 126 : tx === 470 ? 70 : 108)}) scale(.55)" d="M0,0 C-11,-10 4,-20 -1,-38 C14,-24 14,-10 0,0Z"/>`;
    for (let i = 0; i < 12; i++) { const x = 1130 + r() * 190, w = 8 + r() * 16, h = 5 + r() * 9; s += `<rect class="md" x="${f0(x)}" y="${f0(gy - h)}" width="${f0(w)}" height="${f0(h)}" transform="rotate(${f0((r() - 0.5) * 40)} ${f0(x)} ${f0(gy)})"/>`; }
    return s;
  }
  /** Esther: the crown on a cushion with the golden sceptre, and a row of palace arches. */
  function crown(r) {
    const gy = 440, x = 1170;
    let s = `<ellipse class="md" cx="${x}" cy="${gy - 6}" rx="70" ry="10"/><path class="md" d="M${x - 52},${gy - 8} Q${x},${gy - 34} ${x + 52},${gy - 8}Z"/>`;
    s += `<path class="md" d="M${x - 42},${gy - 28} L${x - 50},${gy - 82} L${x - 24},${gy - 58} L${x},${gy - 96} L${x + 24},${gy - 58} L${x + 50},${gy - 82} L${x + 42},${gy - 28}Z"/>`;
    for (const [dx, dy] of [[-50, -86], [0, -100], [50, -86]]) s += `<circle class="fire" cx="${x + dx}" cy="${gy + dy}" r="5.5"/><circle class="fire" cx="${x + dx}" cy="${gy + dy}" r="18" opacity=".18"/>`;
    s += `<path d="M${x + 96},${gy} L${x + 128},${gy - 150}" style="fill:none;stroke:color-mix(in srgb,var(--land) 78%,#000);stroke-width:6;stroke-linecap:round"/><circle class="fire" cx="${x + 130}" cy="${gy - 160}" r="10"/>`;
    for (let i = 0; i < 4; i++) { const ax = 420 + i * 96; s += `<path class="md" d="M${ax},${gy} L${ax},${gy - 76} Q${ax + 40},${gy - 120} ${ax + 80},${gy - 76} L${ax + 80},${gy} L${ax + 66},${gy} L${ax + 66},${gy - 74} Q${ax + 40},${gy - 102} ${ax + 14},${gy - 74} L${ax + 14},${gy}Z"/>`; }
    s += `<rect class="md" x="410" y="${gy - 6}" width="400" height="6"/>`;
    return s;
  }

  const LINE = (d, w) => `<path d="${d}" style="fill:none;stroke:color-mix(in srgb,var(--land) 78%,#000);stroke-width:${w};stroke-linecap:round"/>`;
  /** Job: a whirlwind over the ash heap, with the three friends sitting in silence on the left. */
  function whirlwind(r) {
    const gy = 440, cx = 1180;
    let s = "";
    for (let i = 0; i < 16; i++) { const t = i / 15, y = gy - 200 + t * 190, w = 78 - t * 66, x = cx + Math.sin(t * 5) * 18 * (1 - t * 0.4); s += `<ellipse class="smoke" cx="${f0(x)}" cy="${f0(y)}" rx="${f0(w)}" ry="${(7 - t * 3).toFixed(1)}" stroke-width="${(5 - t * 2).toFixed(1)}" opacity="${(0.62 - t * 0.2).toFixed(2)}"/>`; }
    s += `<path class="md" d="M${cx - 60},${gy} Q${cx},${gy - 16} ${cx + 60},${gy}Z"/>`;
    for (let i = 0; i < 6; i++) s += `<circle class="smoke" style="fill:var(--sky3);stroke:none" cx="${f0(cx + (r() - 0.5) * 200)}" cy="${f0(gy - 30 - r() * 120)}" r="${(1.5 + r() * 2).toFixed(1)}" opacity=".5"/>`;
    s += `<path class="md" d="M520,${gy} Q560,${gy - 38} 610,${gy}Z"/><circle class="md" cx="565" cy="${gy - 40}" r="8"/>`;
    for (const x of [430, 474, 650]) s += `<path class="md" d="M${x - 16},${gy} Q${x},${gy - 34} ${x + 16},${gy}Z"/><circle class="md" cx="${x}" cy="${gy - 36}" r="7"/>`;
    return s;
  }
  /** Psalms: a lyre with its strings and a few notes rising. */
  function harp(r) {
    const gy = 440, x = 1180;
    let s = `<path class="md" d="M${x - 44},${gy} L${x - 30},${gy - 16} L${x + 30},${gy - 16} L${x + 44},${gy}Z"/>`;
    s += LINE(`M${x - 40},${gy - 18} C${x - 70},${gy - 80} ${x - 66},${gy - 140} ${x - 34},${gy - 156}`, 8) + LINE(`M${x + 40},${gy - 18} C${x + 70},${gy - 80} ${x + 66},${gy - 140} ${x + 34},${gy - 156}`, 8);
    s += `<rect class="md" x="${x - 42}" y="${gy - 162}" width="84" height="9" rx="4"/>`;
    for (let i = 0; i < 7; i++) { const sx = x - 30 + i * 10; s += `<path d="M${sx},${gy - 154} L${sx},${gy - 20}" style="fill:none;stroke:var(--glow);stroke-width:1.6;opacity:.85"/>`; }
    for (let i = 0; i < 5; i++) s += `<circle class="gl2" cx="${f0(x + 70 + i * 30 + (r() - 0.5) * 10)}" cy="${f0(gy - 120 - i * 18)}" r="${(7 - i * 0.7).toFixed(1)}" opacity=".6"/>`;
    s += `<path class="md" d="M520,${gy} Q540,${gy - 44} 520,${gy - 80} M520,${gy - 80} q-30,-10 -44,12 M520,${gy - 80} q30,-14 44,8 M520,${gy - 62} q-26,-6 -38,14 M520,${gy - 62} q26,-8 38,12" style="fill:none;stroke:var(--land);stroke-width:4;stroke-linecap:round"/>`;
    return s;
  }
  /** Proverbs: a path that forks, one branch to a house with seven pillars and a light, the other into thorns. */
  function paths(r) {
    const gy = 440;
    let s = `<path d="M770,${gy + 14} C780,${gy - 20} 640,${gy - 30} 560,${gy - 52} L600,${gy - 52} C690,${gy - 28} 830,${gy - 18} 850,${gy + 14}Z" style="fill:color-mix(in srgb,var(--land) 70%,var(--sky3))"/>`;
    s += `<path d="M830,${gy + 14} C820,${gy - 18} 960,${gy - 26} 1060,${gy - 48} L1098,${gy - 48} C990,${gy - 16} 880,${gy - 14} 872,${gy + 14}Z" style="fill:color-mix(in srgb,var(--land) 70%,var(--sky3))"/>`;
    s += `<rect class="md" x="420" y="${gy - 62}" width="150" height="8"/><path class="md" d="M414,${gy - 62} L495,${gy - 90} L576,${gy - 62}Z"/>`;
    for (let i = 0; i < 7; i++) s += `<rect class="md" x="${424 + i * 21}" y="${gy - 54}" width="9" height="54"/>`;
    s += `<circle class="fire" cx="495" cy="${gy - 100}" r="34" opacity=".16"/><circle class="fire" cx="495" cy="${gy - 100}" r="5"/>`;
    for (let i = 0; i < 9; i++) { const bx = 1100 + i * 28 + (r() - 0.5) * 10; s += LINE(`M${f0(bx)},${gy} l${f0((r() - 0.5) * 18)},-${f0(22 + r() * 34)} l${f0((r() - 0.5) * 20)},-${f0(8 + r() * 20)} M${f0(bx)},${gy - 14} l${f0(12 + r() * 12)},-${f0(10 + r() * 10)}`, 2.6); }
    return s;
  }
  /** Ecclesiastes: an hourglass with the sand running, and wind-blown dunes. */
  function hourglass(r) {
    const gy = 440, x = 1180;
    let s = `<path class="md" d="M${x - 60},${gy} Q${x - 10},${gy - 26} ${x + 20},${gy - 12} Q${x + 70},${gy - 24} ${x + 110},${gy}Z"/>`;
    s += `<rect class="md" x="${x - 42}" y="${gy - 150}" width="84" height="9" rx="3"/><rect class="md" x="${x - 42}" y="${gy - 26}" width="84" height="9" rx="3"/>`;
    s += `<path class="md" opacity=".55" d="M${x - 34},${gy - 141} L${x + 34},${gy - 141} C${x + 34},${gy - 108} ${x + 4},${gy - 96} ${x + 4},${gy - 88} C${x + 4},${gy - 80} ${x + 34},${gy - 68} ${x + 34},${gy - 35} L${x - 34},${gy - 35} C${x - 34},${gy - 68} ${x - 4},${gy - 80} ${x - 4},${gy - 88} C${x - 4},${gy - 96} ${x - 34},${gy - 108} ${x - 34},${gy - 141}Z"/>`;
    s += `<path class="fire" d="M${x - 24},${gy - 138} L${x + 24},${gy - 138} C${x + 22},${gy - 118} ${x + 4},${gy - 104} ${x},${gy - 98} C${x - 4},${gy - 104} ${x - 22},${gy - 118} ${x - 24},${gy - 138}Z" opacity=".75"/>`;
    s += `<path class="fire" d="M${x - 28},${gy - 35} Q${x},${gy - 66} ${x + 28},${gy - 35}Z" opacity=".85"/><path d="M${x},${gy - 98} L${x},${gy - 60}" style="stroke:var(--sun);stroke-width:2;fill:none"/>`;
    s += `<rect class="md" x="${x - 44}" y="${gy - 152}" width="6" height="128"/><rect class="md" x="${x + 38}" y="${gy - 152}" width="6" height="128"/>`;
    for (let i = 0; i < 4; i++) s += `<path class="smoke" stroke-width="4" opacity=".45" d="M${460 + i * 20},${gy - 40 - i * 22} c60,-14 110,14 190,-6 s80,6 130,-10"/>`;
    return s;
  }
  /** Song of Solomon: lilies and vine rows, a low garden wall with a sealed spring, and a gazelle leaping on the hill. */
  function garden(r) {
    const gy = 440;
    let s = "";
    for (let i = 0; i < 8; i++) { const x = 320 + i * 22 + (r() - 0.5) * 6, h = 30 + r() * 26; s += `<path d="M${f0(x)},${gy} Q${f0(x + 4)},${f0(gy - h * 0.5)} ${f0(x)},${f0(gy - h)}" style="fill:none;stroke:var(--land);stroke-width:2.2"/><ellipse class="cloudp" cx="${f0(x)}" cy="${f0(gy - h - 6)}" rx="6" ry="10" style="opacity:.85"/>`; }
    s += `<rect class="md" x="1030" y="${gy - 30}" width="84" height="30"/><rect class="md" x="1025" y="${gy - 36}" width="94" height="7"/>`;
    s += `<path class="river" d="M1050,${gy - 9} q17,-6 34,0" opacity=".9"/>`;
    s += `<path class="md" d="M1140,${gy} Q1230,${gy - 50} 1340,${gy}Z"/>`;
    s += `<g transform="translate(1215 ${gy - 36}) scale(.8)"><ellipse class="md" cx="0" cy="-30" rx="26" ry="11" transform="rotate(-12)"/><path class="md" d="M18,-36 L34,-62 L42,-60 L28,-32Z"/><ellipse class="md" cx="44" cy="-62" rx="9" ry="5" transform="rotate(-20 44 -62)"/>`;
    s += `<path d="M42,-66 Q36,-80 30,-82 M46,-66 Q46,-80 42,-86 M16,-24 L44,-10 L52,-14 M8,-22 L28,-6 L36,-8 M-18,-26 L-36,-8 L-46,-14 M-24,-26 L-40,-12 L-52,-16" style="fill:none;stroke:color-mix(in srgb,var(--land) 78%,#000);stroke-width:3;stroke-linecap:round"/></g>`;
    return s;
  }


  /** Prophets: seventeen small pictures, kept to the left (x<500) and right (x>1100) of the title and buttons. */
  const DK = "color-mix(in srgb,var(--land) 78%,#000)";
  const STR = (d, w, c) => `<path d="${d}" style="fill:none;stroke:${c || DK};stroke-width:${w};stroke-linecap:round;stroke-linejoin:round"/>`;
  /** Isaiah: a cut stump with a green shoot, and a live coal on the altar at the left. */
  function shoot(r) {
    const gy = 440, x = 1210;
    let s = `<ellipse class="gl2" cx="${x}" cy="${gy - 100}" rx="70" ry="70" opacity=".14"/>`;
    s += `<path class="md" d="M${x - 34},${gy} L${x - 28},${gy - 50} Q${x},${gy - 58} ${x + 30},${gy - 52} L${x + 36},${gy}Z"/><ellipse class="md" cx="${x + 1}" cy="${gy - 53}" rx="30" ry="7" opacity=".7"/>`;
    s += STR(`M${x + 4},${gy - 54} C${x + 2},${gy - 90} ${x + 12},${gy - 118} ${x + 8},${gy - 150}`, 4, "light-dark(#4f8a4c,#7fc07a)");
    s += `<path d="M${x + 8},${gy - 150} q-36,-6 -46,-34 q32,-4 46,34Z M${x + 7},${gy - 118} q36,-4 48,-30 q-34,-6 -48,30Z M${x + 8},${gy - 150} q8,-26 30,-34 q4,26 -30,34Z" style="fill:light-dark(#5a9a55,#86c982)"/>`;
    s += `<rect class="md" x="330" y="${gy - 34}" width="96" height="34" rx="3"/><rect class="md" x="322" y="${gy - 40}" width="112" height="8" rx="3"/>`;
    s += `<ellipse class="fire" cx="378" cy="${gy - 46}" rx="13" ry="9"/><path class="gl2" d="M378,${gy - 56} q-8,-18 0,-36 q8,18 0,36Z" opacity=".7"/>`;
    return s;
  }
  /** Jeremiah: a potter's wheel with a vessel taking shape, and a broken jar on the left. */
  function potter(r) {
    const gy = 440, x = 1210;
    let s = `<rect class="md" x="${x - 5}" y="${gy - 54}" width="10" height="54"/><ellipse class="md" cx="${x}" cy="${gy}" rx="42" ry="7"/><ellipse class="md" cx="${x}" cy="${gy - 56}" rx="48" ry="9"/>`;
    s += `<path class="md" d="M${x - 20},${gy - 62} C${x - 36},${gy - 84} ${x - 30},${gy - 104} ${x - 12},${gy - 114} L${x - 11},${gy - 128} L${x + 11},${gy - 128} L${x + 12},${gy - 114} C${x + 30},${gy - 104} ${x + 36},${gy - 84} ${x + 20},${gy - 62}Z"/>`;
    s += `<ellipse class="gl2" cx="${x}" cy="${gy - 128}" rx="12" ry="3" opacity=".6"/><path class="smoke" stroke-width="2" opacity=".5" d="M${x - 70},${gy - 50} q10,-6 20,0"/>`;
    s += `<path class="md" d="M330,${gy} L338,${gy - 36} L352,${gy - 22} L362,${gy - 40} L372,${gy}Z"/><path class="md" d="M392,${gy} L408,${gy - 18} L420,${gy}Z"/><path class="md" d="M438,${gy} L446,${gy - 12} L458,${gy}Z"/>`;
    return s;
  }
  /** Lamentations: a ruined gate with one pillar broken, a lamp on the ground, and tears falling. */
  function tears(r) {
    const gy = 440, x = 1200;
    let s = `<path class="md" d="M${x - 70},${gy} L${x - 70},${gy - 118} L${x - 44},${gy - 118} L${x - 44},${gy}Z"/><path class="md" d="M${x + 20},${gy} L${x + 20},${gy - 70} L${x + 30},${gy - 82} L${x + 38},${gy - 66} L${x + 48},${gy - 76} L${x + 48},${gy}Z"/>`;
    s += `<path class="md" d="M${x - 76},${gy - 118} L${x - 38},${gy - 118} L${x - 30},${gy - 132} L${x - 4},${gy - 128} L${x - 8},${gy - 118} L${x - 14},${gy - 112}Z" opacity=".9"/>`;
    for (let i = 0; i < 9; i++) s += `<rect class="md" x="${f0(x - 30 + r() * 80)}" y="${f0(gy - 10 - r() * 10)}" width="${f0(10 + r() * 14)}" height="${f0(8 + r() * 8)}" rx="2" transform="rotate(${f0((r() - 0.5) * 30)} ${x} ${gy})"/>`;
    s += `<ellipse class="fire" cx="${x - 6}" cy="${gy - 12}" rx="5" ry="8"/><circle class="gl2" cx="${x - 6}" cy="${gy - 14}" r="22" opacity=".16"/>`;
    for (let i = 0; i < 4; i++) { const tx = x - 10 + i * 18, ty = gy - 190 + i * 26 + (i % 2) * 14; s += `<path class="gl2" opacity="${(0.8 - i * 0.12).toFixed(2)}" d="M${tx},${ty} c4,8 9,13 0,19 c-9,-6 -4,-11 0,-19Z"/>`; }
    return s;
  }
  /** Ezekiel: a wheel within a wheel, rims full of eyes, in a cloud of fire, with the Chebar canal below. */
  function wheel(r) {
    const gy = 440, x = 1210, cy = gy - 128;
    let s = `<ellipse class="cloudp" cx="${x}" cy="${cy}" rx="104" ry="64" opacity=".4"/><ellipse class="fire" cx="${x}" cy="${cy}" rx="84" ry="52" opacity=".14"/>`;
    s += `<circle cx="${x}" cy="${cy}" r="48" style="fill:none;stroke:${DK};stroke-width:9"/><circle cx="${x}" cy="${cy}" r="26" style="fill:none;stroke:${DK};stroke-width:7"/>`;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; s += STR(`M${f0(x + Math.cos(a) * 26)},${f0(cy + Math.sin(a) * 26)} L${f0(x + Math.cos(a) * 48)},${f0(cy + Math.sin(a) * 48)}`, 3); }
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s += `<circle class="gl2" cx="${f0(x + Math.cos(a) * 48)}" cy="${f0(cy + Math.sin(a) * 48)}" r="3"/>`; }
    s += `<circle class="fire" cx="${x}" cy="${cy}" r="7"/>`;
    s += `<path class="river" d="M290,${gy - 6} q50,-16 100,0 t100,0" /><path class="river" opacity=".45" d="M300,${gy + 4} q50,-12 100,0 t100,0"/>`;
    return s;
  }
  /** Daniel: the great statue (gold head, silver chest, bronze belly, iron legs, clay feet) and the stone that strikes it. */
  function statue(r) {
    const gy = 440, x = 1210;
    let s = `<circle class="fire" cx="${x}" cy="${gy - 178}" r="14"/><rect class="md" x="${x - 5}" y="${gy - 166}" width="10" height="8" opacity=".9"/>`;
    s += `<rect class="md" x="${x - 26}" y="${gy - 160}" width="52" height="38" rx="5" opacity=".62"/><rect class="md" x="${x - 22}" y="${gy - 122}" width="44" height="28" rx="3" opacity=".82"/>`;
    s += `<rect class="md" x="${x - 20}" y="${gy - 94}" width="16" height="64"/><rect class="md" x="${x + 4}" y="${gy - 94}" width="16" height="64"/>`;
    s += `<path class="stone" d="M${x - 24},${gy - 30} L${x - 2},${gy - 30} L${x + 2},${gy} L${x - 28},${gy}Z"/><path class="stone" d="M${x + 2},${gy - 30} L${x + 24},${gy - 30} L${x + 28},${gy} L${x - 2},${gy}Z"/>`;
    s += `<path class="md" d="M1290,${gy} L1330,${gy - 40} L1346,${gy}Z" opacity=".7"/><circle class="stone" cx="${x + 54}" cy="${gy - 22}" r="11"/><path d="M${x + 76},${gy - 50} L${x + 62},${gy - 32}" style="stroke:var(--glow);stroke-width:2;opacity:.6"/>`;
    s += `<rect class="md" x="340" y="${gy - 54}" width="70" height="54" rx="4"/><ellipse class="fire" cx="375" cy="${gy - 24}" rx="14" ry="20"/><path class="smoke" stroke-width="3" opacity=".5" d="M375,${gy - 58} q-8,-20 4,-38 q10,-16 -2,-34"/>`;
    return s;
  }
  /** Hosea: a lily wet with dew, and a gold ring on a stone for the wife bought back. */
  function dew(r) {
    const gy = 440, x = 1200;
    let s = STR(`M${x},${gy} C${x - 6},${gy - 50} ${x + 6},${gy - 90} ${x},${gy - 126}`, 4, "light-dark(#4f8a4c,#7fc07a)");
    s += `<path d="M${x},${gy - 40} q-30,-8 -42,-34 q30,-2 42,34Z M${x},${gy - 56} q30,-8 40,-34 q-30,-2 -40,34Z" style="fill:light-dark(#5a9a55,#86c982)"/>`;
    for (const [rot, dx] of [[-38, -4], [0, 0], [38, 4]]) s += `<ellipse class="cloudp" cx="${x + dx}" cy="${gy - 142}" rx="12" ry="30" opacity=".95" transform="rotate(${rot} ${x} ${gy - 126})"/>`;
    for (let i = 0; i < 9; i++) s += `<path class="gl2" opacity=".75" d="M${f0(x - 90 + r() * 180)},${f0(gy - 210 + r() * 120)} c3,6 6,9 0,13 c-6,-4 -3,-7 0,-13Z"/>`;
    s += `<rect class="stone" x="360" y="${gy - 14}" width="80" height="14" rx="3"/><circle cx="400" cy="${gy - 30}" r="15" style="fill:none;stroke:var(--sun,#e0a23a);stroke-width:5"/><circle class="fire" cx="400" cy="${gy - 46}" r="5"/>`;
    return s;
  }
  /** Joel: a swarm of locusts over a stripped field, and a ram's horn trumpet at the left. */
  function locusts(r) {
    const gy = 440;
    let s = "";
    for (let i = 0; i < 34; i++) { const lx = 1090 + r() * 250, ly = gy - 190 + r() * 140, a = (r() - 0.5) * 50; s += `<g transform="translate(${f0(lx)} ${f0(ly)}) rotate(${f0(a)})"><ellipse class="md" cx="0" cy="0" rx="7" ry="2.4"/><path d="M-1,-1 l-5,-7 M2,-1 l5,-7" style="stroke:${DK};stroke-width:1.4;opacity:.8"/><circle class="md" cx="7" cy="0" r="1.8"/></g>`; }
    for (let i = 0; i < 9; i++) { const sx = 1110 + i * 26; s += STR(`M${sx},${gy} l${f0((r() - 0.5) * 8)},-${f0(10 + r() * 10)}`, 2, "light-dark(#a89155,#b69f62)"); }
    s += `<path class="md" d="M350,${gy} C350,${gy - 22} 380,${gy - 44} 430,${gy - 52} C444,${gy - 54} 450,${gy - 40} 440,${gy - 36} C410,${gy - 30} 390,${gy - 12} 388,${gy}Z"/><ellipse class="gl2" cx="452" cy="${gy - 50}" rx="9" ry="6" opacity=".6"/>`;
    return s;
  }
  /** Amos: a wall hung with a plumb line, and a basket of summer fruit. */
  function plumbline(r) {
    const gy = 440, x = 1200;
    let s = `<path class="md" d="M${x - 40},${gy} L${x - 34},${gy - 170} L${x + 22},${gy - 170} L${x + 28},${gy}Z"/>`;
    for (let i = 0; i < 6; i++) s += `<path d="M${x - 40 + i * 0.3},${gy - 28 * i - 24} L${x + 28 - i * 0.2},${gy - 28 * i - 24}" style="stroke:var(--land-line,rgba(255,255,255,.22));stroke-width:1.5;opacity:.55"/>`;
    s += `<rect class="md" x="${x + 40}" y="${gy - 176}" width="50" height="6" rx="2"/>`;
    s += `<path d="M${x + 76},${gy - 170} L${x + 76},${gy - 62}" style="stroke:${DK};stroke-width:2"/><path class="fire" d="M${x + 68},${gy - 62} L${x + 84},${gy - 62} L${x + 76},${gy - 38}Z"/>`;
    s += `<path class="md" d="M340,${gy} Q336,${gy - 30} 360,${gy - 34} L430,${gy - 34} Q454,${gy - 30} 450,${gy}Z"/>`;
    const fr = [[364, -42, 11], [388, -48, 13], [414, -42, 11], [376, -56, 10], [402, -58, 12]]; for (const [fx, fy, fr_] of fr) s += `<circle class="fire" cx="${fx}" cy="${gy + fy}" r="${fr_}" opacity=".9"/>`;
    return s;
  }
  /** Obadiah: a rock cliff with a carved doorway, an eagle's nest above, and the eagle brought down. */
  function cliffs(r) {
    const gy = 440, x = 1220;
    let s = `<path class="md" d="M${x - 90},${gy} L${x - 80},${gy - 120} L${x - 54},${gy - 150} L${x - 30},${gy - 140} L${x - 6},${gy - 190} L${x + 24},${gy - 168} L${x + 52},${gy - 180} L${x + 70},${gy - 120} L${x + 96},${gy}Z"/>`;
    s += `<path d="M${x - 24},${gy} L${x - 24},${gy - 66} L${x},${gy - 82} L${x + 24},${gy - 66} L${x + 24},${gy}Z" style="fill:var(--sky3);opacity:.8"/><rect x="${x - 30}" y="${gy - 70}" width="6" height="70" style="fill:${DK}"/><rect x="${x + 24}" y="${gy - 70}" width="6" height="70" style="fill:${DK}"/>`;
    s += STR(`M${x - 4},${gy - 192} q-18,-12 -4,-20 q14,-6 18,4`, 3) + `<ellipse class="gl2" cx="${x - 4}" cy="${gy - 198}" rx="8" ry="4" opacity=".5"/>`;
    s += `<path class="md" d="M${x + 118},${gy - 216} q22,-14 42,4 q-22,-4 -42,-4Z M${x + 118},${gy - 216} q-20,-16 -44,2 q22,-4 44,-4Z"/><circle class="gl2" cx="${x + 126}" cy="${gy - 232}" r="2" opacity=".7"/><circle class="gl2" cx="${x + 80}" cy="${gy - 250}" r="2" opacity=".7"/>`;
    return s;
  }
  /** Jonah: the great fish rising from a swell, and a small ship tossed on the left. */
  function fish(r) {
    const gy = 440, x = 1210;
    let s = `<path class="md" d="M${x - 90},${gy - 28} C${x - 70},${gy - 80} ${x + 10},${gy - 96} ${x + 60},${gy - 62} C${x + 86},${gy - 46} ${x + 100},${gy - 30} ${x + 100},${gy - 22} L${x + 130},${gy - 62} L${x + 132},${gy - 14} L${x + 100},${gy - 18} C${x + 40},${gy - 12} ${x - 50},${gy - 6} ${x - 90},${gy - 28}Z"/>`;
    s += `<circle cx="${x - 52}" cy="${gy - 52}" r="5" style="fill:var(--sky3)"/><circle cx="${x - 52}" cy="${gy - 52}" r="2" style="fill:${DK}"/>`;
    s += `<path class="smoke" stroke-width="3" opacity=".6" d="M${x - 10},${gy - 92} q-8,-22 0,-40 M${x - 10},${gy - 132} q-18,-4 -26,6 M${x - 10},${gy - 132} q18,-4 26,6"/>`;
    s += `<path class="river" d="M${x - 130},${gy - 6} q22,-18 44,0 t44,0 t44,0 t44,0 t44,0 t44,0"/><path class="river" opacity=".5" d="M${x - 130},${gy + 6} q22,-14 44,0 t44,0 t44,0 t44,0 t44,0"/>`;
    s += `<path class="md" d="M326,${gy - 16} L470,${gy - 20} L444,${gy + 2} L352,${gy + 2}Z" transform="rotate(-8 400 ${gy})"/><rect class="md" x="394" y="${gy - 98}" width="4" height="82" transform="rotate(-8 400 ${gy})"/><path class="wool" d="M398,${gy - 94} L398,${gy - 34} L440,${gy - 38}Z" transform="rotate(-8 400 ${gy})" opacity=".9"/>`;
    return s;
  }
  /** Micah: a plow turning a furrow, and a vine and fig tree for each to sit under. */
  function plow(r) {
    const gy = 440, x = 1170;
    let s = STR(`M${x - 40},${gy - 8} L${x + 70},${gy - 66}`, 6) + STR(`M${x + 30},${gy - 44} L${x + 60},${gy - 110} L${x + 70},${gy - 112}`, 5);
    s += `<path class="md" d="M${x - 52},${gy} L${x - 26},${gy - 18} L${x - 20},${gy - 4}Z"/><path class="stone" d="M${x - 72},${gy - 2} q-20,-12 -44,0"/>`;
    for (let i = 0; i < 4; i++) s += STR(`M${x - 150 + i * 6},${gy - 4 + i * 5} L${x + 80 + i * 6},${gy - 4 + i * 5}`, 1.8, "light-dark(#9d8456,#a78d5e)");
    s += `<path class="md" d="M${x + 110},${gy} L${x + 108},${gy - 70}" style="stroke:${DK};stroke-width:7"/>` + `<circle class="md" cx="${x + 108}" cy="${gy - 90}" r="26"/><circle class="md" cx="${x + 84}" cy="${gy - 76}" r="18"/><circle class="md" cx="${x + 132}" cy="${gy - 78}" r="18"/>`;
    s += `<circle class="grain" cx="${x + 96}" cy="${gy - 82}" r="3.5"/><circle class="grain" cx="${x + 120}" cy="${gy - 96}" r="3.5"/>`;
    s += STR(`M330,${gy} L330,${gy - 60} M470,${gy} L470,${gy - 60} M322,${gy - 60} L478,${gy - 60}`, 3) + `<path class="md" d="M340,${gy - 60} q20,-24 40,0 t40,0 t40,0 M350,${gy - 60} q4,30 -6,52" style="fill:none;stroke:light-dark(#5a8a4d,#7fa874);stroke-width:3"/>`;
    return s;
  }
  /** Nahum: the river rushing through the city gates, and a broken tower. */
  function flood(r) {
    const gy = 440, x = 1210;
    let s = `<rect class="md" x="${x - 80}" y="${gy - 120}" width="40" height="120"/><rect class="md" x="${x + 40}" y="${gy - 110}" width="40" height="110"/><path class="md" d="M${x - 80},${gy - 120} L${x - 70},${gy - 132} L${x - 58},${gy - 120} L${x - 48},${gy - 132} L${x - 40},${gy - 120}Z"/>`;
    s += `<path class="md" d="M${x - 40},${gy - 120} q40,-34 80,0 L${x + 40},${gy - 96} q-40,-26 -80,0Z"/><path d="M${x - 40},${gy} L${x - 40},${gy - 80} q40,-30 80,0 L${x + 40},${gy}Z" style="fill:var(--sky3);opacity:.55"/>`;
    s += `<path class="river" style="stroke-width:8" d="M${x - 190},${gy - 14} q30,-26 60,0 t60,0 t60,0 t60,0 t60,0"/><path class="river" d="M${x - 190},${gy - 36} q26,-22 52,0 t52,0 t52,0 t52,0 t52,0" opacity=".5"/>`;
    s += `<path class="md" d="M${x + 96},${gy} L${x + 100},${gy - 26} L${x + 116},${gy - 40} L${x + 130},${gy - 20} L${x + 136},${gy}Z" opacity=".9"/><rect class="md" x="${x - 130}" y="${gy - 14}" width="22" height="14" rx="2" transform="rotate(14 ${x - 120} ${gy})"/>`;
    return s;
  }
  /** Habakkuk: a watchtower with the watchman at the top, and the tablet of the vision. */
  function watch(r) {
    const gy = 440, x = 1200;
    let s = `<path class="md" d="M${x - 26},${gy} L${x - 18},${gy - 150} L${x + 18},${gy - 150} L${x + 26},${gy}Z"/><path class="md" d="M${x - 34},${gy - 150} L${x - 34},${gy - 170} L${x - 22},${gy - 170} L${x - 22},${gy - 160} L${x - 8},${gy - 160} L${x - 8},${gy - 170} L${x + 8},${gy - 170} L${x + 8},${gy - 160} L${x + 22},${gy - 160} L${x + 22},${gy - 170} L${x + 34},${gy - 170} L${x + 34},${gy - 150}Z"/>`;
    s += `<circle class="md" cx="${x}" cy="${gy - 184}" r="6"/><path class="md" d="M${x - 8},${gy - 170} Q${x},${gy - 190} ${x + 8},${gy - 170}Z"/><rect x="${x - 4}" y="${gy - 110}" width="8" height="16" rx="3" style="fill:var(--sky3);opacity:.7"/>`;
    s += STR(`M${x + 8},${gy - 182} L${x + 40},${gy - 196}`, 2.4);
    s += `<rect class="stone" x="360" y="${gy - 76}" width="64" height="76" rx="12"/><rect class="stone" x="436" y="${gy - 64}" width="54" height="64" rx="10"/>`;
    for (let i = 0; i < 4; i++) s += `<path d="M372,${gy - 60 + i * 14} L412,${gy - 60 + i * 14}" style="stroke:${DK};stroke-width:2;opacity:.7"/>`;
    return s;
  }
  /** Zephaniah: a night city with lamps carried through its streets. */
  function candles(r) {
    const gy = 440, x0 = 1110;
    let s = "";
    const hs = [[0, 54, 46], [52, 70, 52], [112, 48, 40], [158, 80, 58], [236, 56, 44]];
    for (const [dx, w, h] of hs) { s += `<rect class="md" x="${x0 + dx}" y="${gy - h}" width="${w}" height="${h}"/><path class="md" d="M${x0 + dx - 4},${gy - h} L${x0 + dx + w / 2},${gy - h - 14} L${x0 + dx + w + 4},${gy - h}Z"/>`; s += `<rect class="fire" x="${x0 + dx + w / 2 - 4}" y="${gy - h + 12}" width="8" height="10" opacity=".85"/>`; }
    for (const [cx, cy] of [[1140, gy - 80], [1235, gy - 112], [1318, gy - 70]]) s += `<circle class="gl2" cx="${cx}" cy="${cy}" r="26" opacity=".18"/><rect class="md" x="${cx - 3}" y="${cy}" width="6" height="16" rx="2"/><path class="fire" d="M${cx},${cy - 10} q-6,8 0,12 q6,-4 0,-12Z"/>`;
    s += `<circle class="gl2" cx="400" cy="${gy - 60}" r="40" opacity=".14"/><rect class="md" x="394" y="${gy - 40}" width="12" height="40" rx="2"/><path class="fire" d="M400,${gy - 76} q-10,14 0,22 q10,-8 0,-22Z"/><ellipse class="md" cx="400" cy="${gy - 40}" rx="16" ry="4"/>`;
    return s;
  }
  /** Haggai: a gold signet ring on a stone, beside the rebuilt temple's first courses. */
  function signet(r) {
    const gy = 440, x = 1210;
    let s = `<rect class="stone" x="${x - 56}" y="${gy - 18}" width="112" height="18" rx="4"/><ellipse class="gl2" cx="${x}" cy="${gy - 70}" rx="70" ry="60" opacity=".14"/>`;
    s += `<ellipse cx="${x}" cy="${gy - 70}" rx="40" ry="48" style="fill:none;stroke:light-dark(#d79a2b,#f0be5a);stroke-width:9"/><path class="fire" d="M${x},${gy - 128} L${x + 17},${gy - 112} L${x},${gy - 96} L${x - 17},${gy - 112}Z"/><path d="M${x},${gy - 122} L${x + 9},${gy - 112} L${x},${gy - 102} L${x - 9},${gy - 112}Z" style="fill:var(--sky3);opacity:.8"/>`;
    for (let i = 0; i < 3; i++) for (let j = 0; j <= 2 - i; j++) s += `<rect class="stone" x="${f0(330 + j * 54 + i * 27)}" y="${gy - 24 - i * 22}" width="50" height="20" rx="2"/>`;
    return s;
  }
  /** Zechariah: a lampstand with its bowl, between two olive trees dripping oil. */
  function olives(r) {
    const gy = 440, x = 1210;
    let s = `<rect class="md" x="${x - 4}" y="${gy - 112}" width="8" height="112"/><path class="md" d="M${x - 24},${gy - 112} Q${x},${gy - 90} ${x + 24},${gy - 112}Z"/>`;
    for (let i = -3; i <= 3; i++) s += `<ellipse class="fire" cx="${x + i * 7}" cy="${gy - 120}" rx="2.6" ry="5"/>`;
    s += `<circle class="gl2" cx="${x}" cy="${gy - 118}" r="34" opacity=".14"/>`;
    for (const sx of [-1, 1]) { const tx = x + sx * 78; s += `<path class="md" d="M${tx - 5},${gy} Q${tx - 2},${gy - 40} ${tx + sx * 2},${gy - 80} L${tx + 6},${gy - 80} Q${tx + 4},${gy - 40} ${tx + 8},${gy}Z"/>`; for (const [ox, oy, rr] of [[0, -96, 24], [-18, -82, 17], [18, -84, 17], [0, -112, 15]]) s += `<circle class="md" cx="${tx + ox}" cy="${gy + oy}" r="${rr}"/>`; s += STR(`M${tx - sx * 18},${gy - 90} q${-sx * 18},-4 ${-sx * 36},14`, 2, "light-dark(#7ea46a,#99c283)"); s += `<path class="gl2" opacity=".7" d="M${tx - sx * 56},${gy - 76} c2,5 5,8 0,12 c-5,-4 -2,-7 0,-12Z"/>`; }
    return s;
  }
  /** Malachi: the sun of righteousness rising with healing in its wings. */
  function sunwings(r) {
    const gy = 440, x = 1250;
    let s = "";
    for (let i = 0; i < 9; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 9; s += `<path class="ray" style="opacity:.17" d="M${x},${gy - 10} L${f0(x + Math.cos(a - 0.05) * 120)},${f0(gy - 10 + Math.sin(a - 0.05) * 120)} L${f0(x + Math.cos(a + 0.05) * 120)},${f0(gy - 10 + Math.sin(a + 0.05) * 120)}Z"/>`; }
    for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) s += `<path class="md" opacity="${(0.9 - i * 0.1).toFixed(2)}" d="M${x + sx * 30},${gy - 46 - i * 5} Q${x + sx * (52 + i * 12)},${gy - 92 - i * 14} ${x + sx * (92 + i * 6)},${gy - 70 - i * 12} Q${x + sx * (62 + i * 8)},${gy - 66 - i * 8} ${x + sx * 30},${gy - 40 - i * 5}Z"/>`;
    s += `<circle class="fire" cx="${x}" cy="${gy - 50}" r="32"/><circle class="gl2" cx="${x}" cy="${gy - 50}" r="46" opacity=".2"/>`;
    s += `<path class="md" d="M${x - 104},${gy} Q${x},${gy - 20} ${x + 104},${gy}Z"/>`;
    return s;
  }
  // ---------------------------------------------------------------- New Testament motifs
  const GRN = "light-dark(#4f8a4c,#7fc07a)";
  const starPts = (cx, cy, R, r, n) => { let p = []; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, d = i % 2 ? r : R; p.push(`${(cx + Math.cos(a) * d).toFixed(1)},${(cy + Math.sin(a) * d).toFixed(1)}`); } return p.join(" "); };
  const waves = (x0, y, n, c) => `<path class="river" d="M${x0},${y} q22,-16 44,0` + " t44,0".repeat(n) + `"/>`;
  /** Matthew: the star over a stable, and three gifts. */
  function star(r) {
    const gy = 440, x = 1210;
    let s = `<circle class="gl2" cx="${x}" cy="250" r="90" opacity=".16"/><polygon class="fire" points="${starPts(x, 250, 46, 15, 8)}"/><polygon class="gl2" points="${starPts(x, 250, 22, 8, 8)}" opacity=".9"/>`;
    s += `<path class="ray" d="M${x - 8},290 L${x - 60},${gy} L${x + 60},${gy} L${x + 8},290Z"/>`;
    s += `<path class="md" d="M${x - 70},${gy} L${x - 70},${gy - 52} L${x},${gy - 92} L${x + 70},${gy - 52} L${x + 70},${gy}Z"/><rect class="fire" x="${x - 14}" y="${gy - 40}" width="28" height="40" rx="3" opacity=".75"/>`;
    for (const [bx, c] of [[330, 0], [372, 1], [414, 2]]) s += `<rect class="md" x="${bx}" y="${gy - 30 - c * 6}" width="30" height="${30 + c * 6}" rx="3"/><rect class="grain" x="${bx - 2}" y="${gy - 36 - c * 6}" width="34" height="8" rx="3"/>`;
    return s;
  }
  /** Mark: a fishing boat with its sail up, a squall coming. */
  function boat(r) {
    const gy = 440, x = 1210;
    let s = `<path class="md" d="M${x - 100},${gy - 38} L${x + 100},${gy - 38} L${x + 70},${gy - 6} L${x - 70},${gy - 6}Z"/><rect class="md" x="${x - 3}" y="${gy - 190}" width="6" height="154"/>`;
    s += `<path class="wool" d="M${x + 6},${gy - 184} L${x + 6},${gy - 50} L${x + 92},${gy - 50}Z" opacity=".92"/><path class="wool" d="M${x - 6},${gy - 160} L${x - 6},${gy - 50} L${x - 66},${gy - 50}Z" opacity=".8"/>`;
    s += waves(x - 150, gy - 2, 6) + waves(x - 130, gy + 10, 5);
    s += `<ellipse class="cloudp" cx="380" cy="250" rx="70" ry="24"/><ellipse class="cloudp" cx="338" cy="262" rx="44" ry="18"/><ellipse class="cloudp" cx="426" cy="264" rx="48" ry="18"/>`;
    for (let i = 0; i < 6; i++) s += STR(`M${340 + i * 18},${290 + (i % 2) * 8} l-8,26`, 2, "var(--glow)");
    return s;
  }
  /** Luke: a lantern on a post, and one lost sheep on the hill. */
  function lantern(r) {
    const gy = 440, x = 1210;
    let s = STR(`M${x},${gy} L${x},${gy - 190} Q${x},${gy - 214} ${x - 30},${gy - 214} L${x - 54},${gy - 214}`, 5);
    s += `<circle class="gl2" cx="${x - 54}" cy="${gy - 160}" r="70" opacity=".18"/><path class="md" d="M${x - 72},${gy - 212} L${x - 36},${gy - 212} L${x - 40},${gy - 200} L${x - 68},${gy - 200}Z"/><rect class="md" x="${x - 70}" y="${gy - 112}" width="32" height="6" rx="2"/>`;
    s += `<rect x="${x - 68}" y="${gy - 200}" width="28" height="88" rx="4" style="fill:var(--glow);opacity:.35"/><path class="fire" d="M${x - 54},${gy - 180} q-12,18 0,34 q12,-16 0,-34Z"/><path d="M${x - 68},${gy - 200} L${x - 68},${gy - 112} M${x - 40},${gy - 200} L${x - 40},${gy - 112}" style="stroke:${DK};stroke-width:3;fill:none"/>`;
    s += `<ellipse class="wool" cx="380" cy="${gy - 30}" rx="40" ry="24"/><circle class="md" cx="${380 - 40}" cy="${gy - 36}" r="12"/><rect class="md" x="360" y="${gy - 10}" width="5" height="14"/><rect class="md" x="394" y="${gy - 10}" width="5" height="14"/>`;
    return s;
  }
  /** John: a vine on a trellis, heavy with grapes, and a well. */
  function vine(r) {
    const gy = 440, x = 1210, PUR = "light-dark(#6b3f7a,#a47ab8)";
    let s = STR(`M${x - 100},${gy} L${x - 100},${gy - 170} M${x + 100},${gy} L${x + 100},${gy - 170} M${x - 110},${gy - 160} L${x + 110},${gy - 160} M${x - 110},${gy - 110} L${x + 110},${gy - 110}`, 5);
    s += STR(`M${x},${gy} C${x - 6},${gy - 60} ${x - 60},${gy - 90} ${x - 70},${gy - 150} M${x},${gy - 60} C${x + 30},${gy - 100} ${x + 70},${gy - 110} ${x + 80},${gy - 160}`, 4, GRN);
    for (const [lx, ly] of [[-70, 150], [-40, 128], [-90, 116], [80, 160], [50, 128], [100, 120], [10, 140]]) s += `<path d="M${x + lx},${gy - ly} q-20,-8 -26,-26 q22,0 26,26Z" style="fill:${GRN}"/>`;
    for (const [gx, gyy] of [[-40, 98], [-12, 84], [50, 100], [70, 80]]) { for (let i = 0; i < 6; i++) s += `<circle cx="${x + gx + (i % 3) * 9 - 9}" cy="${gy - gyy + Math.floor(i / 3) * 10 + (i % 3 === 1 ? 6 : 0)}" r="6" style="fill:${PUR}"/>`; }
    s += `<ellipse class="stone" cx="380" cy="${gy - 22}" rx="44" ry="10"/><rect class="stone" x="338" y="${gy - 40}" width="84" height="20" rx="3"/><ellipse class="md" cx="380" cy="${gy - 40}" rx="38" ry="8"/>` + STR(`M340,${gy - 40} L340,${gy - 100} M420,${gy - 40} L420,${gy - 100} M334,${gy - 100} L426,${gy - 100}`, 4) + `<rect class="md" x="374" y="${gy - 92}" width="12" height="16" rx="2"/>`;
    return s;
  }
  /** Acts: tongues of fire over a row of gathered people. */
  function tongues(r) {
    const gy = 440;
    let s = "";
    for (let i = 0; i < 5; i++) {
      const x = 1128 + i * 48, h = 46 + (i % 2) * 8;
      s += `<circle class="gl2" cx="${x}" cy="${gy - h - 52}" r="26" opacity=".2"/><path class="fire" d="M${x},${gy - h - 76} q-12,18 0,34 q12,-16 0,-34Z"/>`;
      s += `<circle class="md" cx="${x}" cy="${gy - h - 18}" r="11"/><path class="md" d="M${x - 17},${gy} L${x - 12},${gy - h - 4} L${x + 12},${gy - h - 4} L${x + 17},${gy}Z"/>`;
    }
    s += `<path class="md" d="M290,${gy} L290,${gy - 70} L350,${gy - 108} L410,${gy - 70} L410,${gy}Z"/><rect class="fire" x="336" y="${gy - 62}" width="28" height="28" rx="3" opacity=".7"/><rect class="md" x="342" y="${gy - 34}" width="16" height="34"/>`;
    return s;
  }
  /** Romans: balance scales, and a scroll. */
  function scales(r) {
    const gy = 440, x = 1210;
    let s = `<rect class="md" x="${x - 6}" y="${gy - 190}" width="12" height="190"/><rect class="md" x="${x - 40}" y="${gy - 10}" width="80" height="10" rx="3"/><circle class="fire" cx="${x}" cy="${gy - 196}" r="9"/>`;
    s += STR(`M${x - 96},${gy - 172} L${x + 96},${gy - 164}`, 6);
    for (const [px, py] of [[-96, 172], [96, 164]]) { s += STR(`M${x + px},${gy - py} L${x + px - 34},${gy - py + 62} M${x + px},${gy - py} L${x + px + 34},${gy - py + 62}`, 2) + `<path class="md" d="M${x + px - 44},${gy - py + 62} Q${x + px},${gy - py + 94} ${x + px + 44},${gy - py + 62}Z"/>`; }
    s += `<rect class="wool" x="320" y="${gy - 44}" width="110" height="34" rx="6"/><rect class="md" x="312" y="${gy - 48}" width="16" height="42" rx="7"/><rect class="md" x="422" y="${gy - 48}" width="16" height="42" rx="7"/>` + STR(`M340,${gy - 32} L410,${gy - 32} M340,${gy - 22} L400,${gy - 22}`, 2);
    return s;
  }
  /** 1 Corinthians: the cup and the loaf on a table. */
  function cup(r) {
    const gy = 440, x = 1210;
    let s = `<rect class="md" x="${x - 120}" y="${gy - 70}" width="240" height="14" rx="3"/><rect class="md" x="${x - 104}" y="${gy - 56}" width="10" height="56"/><rect class="md" x="${x + 94}" y="${gy - 56}" width="10" height="56"/>`;
    s += `<path class="grain" d="M${x - 92},${gy - 70} q4,-40 46,-40 q42,0 46,40Z"/>` + STR(`M${x - 66},${gy - 94} l10,14 M${x - 44},${gy - 100} l6,18 M${x - 24},${gy - 94} l-6,14`, 2, "light-dark(#a47a2a,#8a6420)");
    s += `<path d="M${x + 20},${gy - 140} L${x + 90},${gy - 140} Q${x + 88},${gy - 100} ${x + 55},${gy - 96} Q${x + 22},${gy - 100} ${x + 20},${gy - 140}Z" style="fill:light-dark(#d8b23f,#e6c25a)"/><rect x="${x + 51}" y="${gy - 98}" width="8" height="18" style="fill:light-dark(#d8b23f,#e6c25a)"/><rect x="${x + 36}" y="${gy - 84}" width="38" height="8" rx="3" style="fill:light-dark(#d8b23f,#e6c25a)"/><ellipse cx="${x + 55}" cy="${gy - 138}" rx="35" ry="5" class="fire" opacity=".8"/>`;
    s += `<circle class="gl2" cx="${x}" cy="${gy - 130}" r="110" opacity=".1"/>`;
    s += `<ellipse class="md" cx="360" cy="${gy - 22}" rx="26" ry="22"/><rect class="md" x="344" y="${gy - 66}" width="32" height="40" rx="6"/><rect class="md" x="350" y="${gy - 78}" width="20" height="14" rx="3"/>`;
    return s;
  }
  /** 2 Corinthians: a cracked clay jar with light streaming out. */
  function cracked(r) {
    const gy = 440, x = 1210;
    let s = `<circle class="gl2" cx="${x}" cy="${gy - 100}" r="120" opacity=".14"/>`;
    s += `<path class="ray" d="M${x - 6},${gy - 90} L${x - 130},${gy - 190} L${x - 110},${gy - 140}Z M${x + 6},${gy - 110} L${x + 130},${gy - 200} L${x + 120},${gy - 130}Z M${x},${gy - 150} L${x - 20},${gy - 270} L${x + 24},${gy - 270}Z"/>`;
    s += `<path class="md" d="M${x - 26},${gy - 184} L${x + 26},${gy - 184} L${x + 22},${gy - 164} Q${x + 78},${gy - 130} ${x + 62},${gy - 60} Q${x + 54},${gy} ${x},${gy} Q${x - 54},${gy} ${x - 62},${gy - 60} Q${x - 78},${gy - 130} ${x - 22},${gy - 164}Z"/>`;
    s += STR(`M${x - 4},${gy - 164} l8,26 l-12,24 l10,28 l-6,30`, 3, "var(--glow)") + STR(`M${x + 40},${gy - 100} l-18,16 l8,22`, 3, "var(--glow)");
    for (const [jx, h] of [[330, 56], [388, 44], [440, 36]]) s += `<path class="md" d="M${jx - 8},${gy - h} L${jx + 8},${gy - h} Q${jx + 22},${gy - h / 2} ${jx + 16},${gy - 4} L${jx - 16},${gy - 4} Q${jx - 22},${gy - h / 2} ${jx - 8},${gy - h}Z"/>`;
    return s;
  }
  /** Galatians: a yoke and a broken chain, and a bird going free. */
  function chain(r) {
    const gy = 440, x = 1210;
    let s = "";
    for (let i = 0; i < 4; i++) s += `<ellipse cx="${x - 120 + i * 30}" cy="${gy - 96 + i * 8}" rx="18" ry="10" style="fill:none;stroke:${DK};stroke-width:6" transform="rotate(${i % 2 ? 0 : 90} ${x - 120 + i * 30} ${gy - 96 + i * 8})"/>`;
    for (let i = 0; i < 4; i++) s += `<ellipse cx="${x + 36 + i * 30}" cy="${gy - 64 + i * 10}" rx="18" ry="10" style="fill:none;stroke:${DK};stroke-width:6" transform="rotate(${i % 2 ? 0 : 90} ${x + 36 + i * 30} ${gy - 64 + i * 10})"/>`;
    s += `<path class="fire" d="M${x - 8},${gy - 100} l10,-18 l8,16 l12,-14 l-6,24 l-12,6 l-4,-12Z" opacity=".9"/><circle class="gl2" cx="${x + 4}" cy="${gy - 96}" r="40" opacity=".18"/>`;
    s += `<path d="M360,260 q30,-30 60,-4 q-24,-6 -30,16 q-6,-14 -30,-12Z" class="md"/><path d="M420,256 q22,-16 44,4 q-22,-2 -26,12Z" class="md"/>`;
    return s;
  }
  /** Ephesians: helmet, shield and sword of the whole armour. */
  function armor(r) {
    const gy = 440;
    let s = `<path class="md" d="M1108,${gy - 6} L1108,${gy - 64} Q1108,${gy - 104} 1142,${gy - 104} Q1176,${gy - 104} 1176,${gy - 64} L1176,${gy - 6}Z"/><rect x="1118" y="${gy - 70}" width="48" height="10" rx="3" style="fill:var(--sky3);opacity:.7"/><path class="fire" d="M1142,${gy - 104} l-6,-30 l12,0Z"/>`;
    s += `<path class="md" d="M1196,${gy - 150} L1286,${gy - 150} L1286,${gy - 80} Q1286,${gy - 22} 1241,${gy - 2} Q1196,${gy - 22} 1196,${gy - 80}Z"/><path class="gl2" d="M1241,${gy - 140} L1241,${gy - 18} M1206,${gy - 100} L1276,${gy - 100}" style="stroke:var(--glow);stroke-width:7;fill:none;opacity:.7"/>`;
    s += `<path class="stone" d="M1316,${gy - 220} L1326,${gy - 220} L1330,${gy - 80} L1312,${gy - 80}Z"/><rect class="md" x="1298" y="${gy - 82}" width="46" height="10" rx="3"/><rect class="md" x="1316" y="${gy - 72}" width="10" height="46" rx="3"/>`;
    for (let i = 0; i < 3; i++) s += STR(`M${310 + i * 34},${gy} L${340 + i * 34},${gy - 190}`, 4) + `<path class="md" d="M${340 + i * 34},${gy - 190} l-6,-22 l12,0Z"/>`;
    return s;
  }
  /** Philippians: a finish line with a ribbon, and a runner. */
  function race(r) {
    const gy = 440, x = 1210;
    let s = STR(`M${x - 70},${gy} L${x - 70},${gy - 170} M${x + 70},${gy} L${x + 70},${gy - 170}`, 6);
    s += `<path class="fire" d="M${x - 70},${gy - 160} Q${x},${gy - 130} ${x + 70},${gy - 160} L${x + 70},${gy - 138} Q${x},${gy - 108} ${x - 70},${gy - 138}Z" opacity=".9"/><path class="grain" d="M${x + 70},${gy - 170} L${x + 120},${gy - 154} L${x + 70},${gy - 138}Z"/>`;
    for (let i = 0; i < 6; i++) s += STR(`M${x - 150 + i * 60},${gy} l40,-8`, 2, "var(--glow)");
    s += `<circle class="gl2" cx="${x}" cy="${gy - 150}" r="90" opacity=".12"/>`;
    s += `<circle class="md" cx="360" cy="${gy - 94}" r="12"/>` + STR(`M360,${gy - 82} L350,${gy - 46} M352,${gy - 74} L378,${gy - 62} M352,${gy - 74} L330,${gy - 56} M350,${gy - 46} L372,${gy - 30} L380,${gy} M350,${gy - 46} L334,${gy - 18} L316,${gy - 8}`, 6);
    return s;
  }
  /** Colossians: a plain cross on a hill, the record of debt nailed to it. */
  function cross(r) {
    const gy = 440, x = 1210;
    let s = `<circle class="gl2" cx="${x}" cy="${gy - 160}" r="120" opacity=".14"/><path class="md" d="M${x - 130},${gy} Q${x - 60},${gy - 64} ${x},${gy - 66} Q${x + 60},${gy - 64} ${x + 130},${gy}Z"/>`;
    s += `<rect class="md" x="${x - 8}" y="${gy - 250}" width="16" height="190" rx="2"/><rect class="md" x="${x - 56}" y="${gy - 206}" width="112" height="14" rx="2"/>`;
    s += `<rect class="wool" x="${x + 18}" y="${gy - 170}" width="42" height="30" rx="2" transform="rotate(6 ${x + 39} ${gy - 155})"/>` + STR(`M${x + 25},${gy - 160} l28,2 M${x + 25},${gy - 152} l22,2`, 1.6) + `<circle class="stone" cx="${x + 10}" cy="${gy - 168}" r="3"/>`;
    s += `<rect class="md" x="338" y="${gy - 36}" width="12" height="36"/><rect class="md" x="380" y="${gy - 30}" width="12" height="30"/><rect class="md" x="422" y="${gy - 40}" width="12" height="40"/>`;
    return s;
  }
  /** 1 Thessalonians: the trumpet of God above the clouds. */
  function trumpet(r) {
    const gy = 440, x = 1210;
    let s = `<path class="ray" d="M${x - 40},${gy - 180} L${x - 220},${gy - 20} L${x + 160},${gy - 20}Z"/>`;
    s += `<path d="M${x - 130},${gy - 214} L${x + 40},${gy - 190} L${x + 40},${gy - 168} L${x - 130},${gy - 194}Z" style="fill:light-dark(#d8b23f,#e6c25a)"/><path d="M${x + 40},${gy - 196} L${x + 112},${gy - 236} Q${x + 126},${gy - 200} ${x + 112},${gy - 148} L${x + 40},${gy - 168}Z" style="fill:light-dark(#e6c25a,#f0d070)"/><ellipse cx="${x - 134}" cy="${gy - 204}" rx="8" ry="12" style="fill:light-dark(#b8902a,#c9a64a)"/>`;
    s += `<path class="gl2" d="M${x + 126},${gy - 210} q30,12 36,38 M${x + 130},${gy - 236} q44,24 54,66" style="fill:none;stroke:var(--glow);stroke-width:4;opacity:.6"/>`;
    for (const [cx, cy, rx] of [[x - 80, gy - 40, 80], [x + 50, gy - 20, 100], [x + 130, gy - 56, 70], [x - 150, gy - 10, 60]]) s += `<ellipse class="cloudp" cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.34}"/>`;
    s += `<ellipse class="cloudp" cx="380" cy="${gy - 60}" rx="72" ry="22"/><ellipse class="cloudp" cx="330" cy="${gy - 48}" rx="48" ry="16"/>`;
    s = `<g transform="translate(0 70)">` + s + `</g>`;
    return s;
  }
  /** 2 Thessalonians: a storm cloud and lightning, and a rock that stands. */
  function storm(r) {
    const gy = 440, x = 1210;
    let s = `<ellipse class="cloudp" cx="${x}" cy="${gy - 250}" rx="120" ry="38" style="opacity:.8"/><ellipse class="cloudp" cx="${x - 70}" cy="${gy - 234}" rx="70" ry="28"/><ellipse class="cloudp" cx="${x + 76}" cy="${gy - 236}" rx="76" ry="28"/>`;
    s += `<path class="fire" d="M${x + 8},${gy - 224} L${x - 26},${gy - 150} L${x - 2},${gy - 150} L${x - 22},${gy - 80} L${x + 30},${gy - 164} L${x + 6},${gy - 164} L${x + 30},${gy - 224}Z"/>`;
    for (let i = 0; i < 7; i++) s += STR(`M${x - 100 + i * 32},${gy - 210 + (i % 3) * 8} l-10,34`, 2, "var(--glow)");
    s += `<path class="stone" d="M${x - 70},${gy} Q${x - 66},${gy - 50} ${x - 20},${gy - 58} Q${x + 36},${gy - 62} ${x + 66},${gy - 28} L${x + 80},${gy}Z"/>`;
    s += `<rect class="md" x="360" y="${gy - 90}" width="12" height="90"/><rect class="md" x="346" y="${gy - 98}" width="40" height="10" rx="3"/>`;
    s = `<g transform="translate(0 80)">` + s + `</g>`;
    return s;
  }
  /** 1 Timothy: a pillar of the house of God. */
  function pillar(r) {
    const gy = 440, x = 1210;
    let s = `<rect class="stone" x="${x - 70}" y="${gy - 20}" width="140" height="20" rx="3"/><rect class="stone" x="${x - 56}" y="${gy - 34}" width="112" height="14" rx="3"/>`;
    s += `<rect class="md" x="${x - 38}" y="${gy - 220}" width="76" height="188"/>`;
    for (let i = -2; i <= 2; i++) s += `<path d="M${x + i * 14},${gy - 214} L${x + i * 14},${gy - 40}" style="stroke:var(--sky3);stroke-width:2;opacity:.5;fill:none"/>`;
    s += `<rect class="stone" x="${x - 56}" y="${gy - 236}" width="112" height="16" rx="3"/><rect class="stone" x="${x - 70}" y="${gy - 252}" width="140" height="16" rx="3"/>`;
    s += `<circle class="gl2" cx="${x}" cy="${gy - 130}" r="130" opacity=".1"/>`;
    s += `<rect class="stone" x="330" y="${gy - 14}" width="100" height="14" rx="3"/><rect class="stone" x="346" y="${gy - 28}" width="68" height="14" rx="3"/><rect class="stone" x="362" y="${gy - 42}" width="36" height="14" rx="3"/>`;
    return s;
  }
  /** 2 Timothy: scrolls and a cloak in a cell. */
  function parchments(r) {
    const gy = 440, x = 1210;
    let s = "";
    for (const [dx, dy, w, rot] of [[-70, 18, 130, -6], [-50, 40, 130, 4], [-84, 62, 140, -2]]) s += `<rect class="wool" x="${x + dx}" y="${gy - dy - 14}" width="${w}" height="16" rx="8" transform="rotate(${rot} ${x + dx + w / 2} ${gy - dy})"/><circle class="md" cx="${x + dx}" cy="${gy - dy - 6}" r="9" transform="rotate(${rot} ${x + dx + w / 2} ${gy - dy})"/><circle class="md" cx="${x + dx + w}" cy="${gy - dy - 6}" r="9" transform="rotate(${rot} ${x + dx + w / 2} ${gy - dy})"/>`;
    s += `<path class="md" d="M${x + 70},${gy - 200} L${x + 120},${gy - 200} L${x + 138},${gy - 96} Q${x + 100},${gy - 80} ${x + 62},${gy - 96}Z"/><rect class="md" x="${x + 76}" y="${gy - 216}" width="38" height="8" rx="3"/>`;
    s += `<rect class="md" x="290" y="${gy - 190}" width="140" height="190" rx="4"/><rect x="306" y="${gy - 170}" width="108" height="100" rx="3" style="fill:var(--sky2);opacity:.8"/>` + STR(`M334,${gy - 170} L334,${gy - 70} M360,${gy - 170} L360,${gy - 70} M386,${gy - 170} L386,${gy - 70}`, 5) + `<circle class="gl2" cx="360" cy="${gy - 120}" r="30" opacity=".2"/>`;
    return s;
  }
  /** Titus: a basin and pitcher, washing and renewal. */
  function basin(r) {
    const gy = 440, x = 1210;
    let s = `<rect class="md" x="${x - 6}" y="${gy - 110}" width="12" height="110"/><rect class="md" x="${x - 44}" y="${gy - 10}" width="88" height="10" rx="3"/><path class="md" d="M${x - 90},${gy - 130} Q${x - 80},${gy - 96} ${x},${gy - 94} Q${x + 80},${gy - 96} ${x + 90},${gy - 130}Z"/><ellipse class="river" cx="${x}" cy="${gy - 128}" rx="84" ry="9" style="fill:var(--glow);stroke:none;opacity:.55"/>`;
    s += `<path class="md" d="M${x - 150},${gy - 230} q-8,-30 18,-32 l44,0 q26,2 18,32 l6,56 q-30,22 -72,0Z" transform="rotate(-24 ${x - 110} ${gy - 220})"/>`;
    s += `<path class="river" d="M${x - 44},${gy - 200} q10,30 20,66" style="stroke-width:5;opacity:.8"/><circle class="gl2" cx="${x - 24}" cy="${gy - 130}" r="5"/>`;
    s += `<rect class="wool" x="${x + 76}" y="${gy - 150}" width="34" height="70" rx="3"/>` + STR(`M${x + 80},${gy - 130} l26,0 M${x + 80},${gy - 112} l26,0`, 1.6);
    s += `<rect class="md" x="360" y="${gy - 76}" width="10" height="76"/><circle class="md" cx="365" cy="${gy - 96}" r="34"/><circle cx="350" cy="${gy - 104}" r="22" style="fill:${GRN}"/><circle cx="382" cy="${gy - 100}" r="20" style="fill:${GRN}"/>`;
    s = `<g transform="translate(45 0)">` + s + `</g>`;
    return s;
  }
  /** Philemon: a sealed letter, and a quill. */
  function letter(r) {
    const gy = 440, x = 1210;
    let s = `<rect class="md" x="${x - 120}" y="${gy - 60}" width="240" height="14" rx="3"/><rect class="md" x="${x - 104}" y="${gy - 46}" width="10" height="46"/><rect class="md" x="${x + 94}" y="${gy - 46}" width="10" height="46"/>`;
    s += `<g transform="rotate(-6 ${x} ${gy - 100})"><rect class="wool" x="${x - 84}" y="${gy - 130}" width="168" height="72" rx="3"/>` + STR(`M${x - 84},${gy - 130} L${x},${gy - 86} L${x + 84},${gy - 130} M${x - 84},${gy - 58} L${x - 30},${gy - 98} M${x + 84},${gy - 58} L${x + 30},${gy - 98}`, 2) + `<circle class="fire" cx="${x}" cy="${gy - 86}" r="12"/><circle cx="${x}" cy="${gy - 86}" r="6" style="fill:none;stroke:var(--sky3);stroke-width:2"/></g>`;
    s += `<circle class="gl2" cx="${x}" cy="${gy - 100}" r="120" opacity=".1"/>`;
    s += `<path class="md" d="M340,${gy} L340,${gy - 36} L400,${gy - 36} L400,${gy}Z"/><path class="wool" d="M380,${gy - 40} Q400,${gy - 110} 440,${gy - 170} Q430,${gy - 110} 392,${gy - 36}Z"/>`;
    return s;
  }
  /** Hebrews: an anchor holding in the sea. */
  function anchor(r) {
    const gy = 440, x = 1210;
    let s = `<circle cx="${x}" cy="${gy - 250}" r="16" style="fill:none;stroke:${DK};stroke-width:8"/>` + STR(`M${x},${gy - 234} L${x},${gy - 30} M${x - 50},${gy - 200} L${x + 50},${gy - 200} M${x - 86},${gy - 76} Q${x - 80},${gy - 24} ${x},${gy - 24} Q${x + 80},${gy - 24} ${x + 86},${gy - 76}`, 10);
    s += `<path class="md" d="M${x - 106},${gy - 70} L${x - 82},${gy - 92} L${x - 70},${gy - 62}Z M${x + 106},${gy - 70} L${x + 82},${gy - 92} L${x + 70},${gy - 62}Z"/>`;
    s += STR(`M${x},${gy - 266} Q${x + 60},${gy - 330} ${x + 40},${gy - 400}`, 4, "light-dark(#9d8456,#a78d5e)");
    s += `<path class="river" d="M${x - 200},${gy - 2} q22,-18 44,0 t44,0 t44,0 t44,0 t44,0 t44,0 t44,0 t44,0 t44,0"/><path class="river" opacity=".5" d="M${x - 190},${gy + 10} q22,-14 44,0 t44,0 t44,0 t44,0 t44,0 t44,0 t44,0"/>`;
    s += `<circle class="gl2" cx="${x}" cy="${gy - 140}" r="120" opacity=".1"/>`;
    return s;
  }
  /** James: a ship's small rudder, and a tiny flame in a forest. */
  function rudder(r) {
    const gy = 440, x = 1210;
    let s = `<path class="md" d="M${x - 130},${gy - 140} L${x + 120},${gy - 140} L${x + 90},${gy - 50} Q${x},${gy - 30} ${x - 100},${gy - 50}Z"/><rect class="md" x="${x + 66}" y="${gy - 190}" width="8" height="52"/>`;
    s += `<path class="md" d="M${x + 96},${gy - 90} L${x + 126},${gy - 90} L${x + 134},${gy + 10} Q${x + 112},${gy + 24} ${x + 90},${gy + 10}Z"/><circle class="stone" cx="${x + 110}" cy="${gy - 78}" r="4"/>`;
    s += waves(x - 190, gy + 4, 7) + waves(x - 170, gy + 16, 6);
    for (const [tx, h] of [[320, 90], [360, 120], [402, 96], [440, 74]]) s += `<rect class="md" x="${tx - 4}" y="${gy - h}" width="8" height="${h}"/><circle cx="${tx}" cy="${gy - h - 10}" r="24" style="fill:${GRN}"/>`;
    s += `<path class="fire" d="M372,${gy - 168} q-16,20 0,40 q18,-18 0,-40Z"/><circle class="gl2" cx="372" cy="${gy - 150}" r="34" opacity=".25"/>`;
    return s;
  }
  /** 1 Peter: living stones built into a house, with one chosen cornerstone. */
  function stones(r) {
    const gy = 440, x = 1210;
    let s = "";
    const rows = [[-110, 4], [-70, 3], [-30, 3]];
    let yy = gy;
    for (let row = 0; row < 5; row++) {
      const n = 4 - (row > 2 ? row - 2 : 0), w = 56, h = 32, x0 = x - (n * w) / 2 + (row % 2 ? w / 4 : 0);
      yy -= h + 2;
      for (let i = 0; i < n; i++) s += `<rect class="stone" x="${x0 + i * (w + 2)}" y="${yy}" width="${w}" height="${h}" rx="6"/>`;
    }
    s += `<circle class="gl2" cx="${x - 110}" cy="${gy - 18}" r="34" opacity=".3"/><rect class="fire" x="${x - 138}" y="${gy - 34}" width="56" height="32" rx="6" opacity=".8"/>`;
    s += STR(`M340,${gy} L340,${gy - 150} Q340,${gy - 186} 372,${gy - 186} Q396,${gy - 186} 396,${gy - 160}`, 5) + `<ellipse class="wool" cx="414" cy="${gy - 24}" rx="26" ry="16"/><circle class="md" cx="392" cy="${gy - 28}" r="9"/>`;
    return s;
  }
  /** 2 Peter: the day star over a lamp in a dark place. */
  function daystar(r) {
    const gy = 440, x = 1210;
    let s = `<circle class="gl2" cx="${x}" cy="${gy - 250}" r="110" opacity=".2"/><polygon class="fire" points="${starPts(x, gy - 250, 40, 8, 4)}"/><circle class="gl2" cx="${x}" cy="${gy - 250}" r="9"/>`;
    s += `<path class="ray" d="M${x},${gy - 230} L${x - 110},${gy} L${x + 110},${gy}Z"/>`;
    s += `<path class="md" d="M${x - 150},${gy} Q${x - 70},${gy - 60} ${x},${gy - 56} Q${x + 70},${gy - 60} ${x + 150},${gy}Z"/>`;
    s += `<rect class="md" x="${340}" y="${gy - 20}" width="70" height="20" rx="3"/><path class="md" d="M${352},${gy - 20} q-10,-26 22,-30 l22,0 q16,6 -2,30Z"/><path class="fire" d="M375,${gy - 74} q-12,20 0,34 q12,-14 0,-34Z"/><circle class="gl2" cx="375" cy="${gy - 52}" r="40" opacity=".22"/>`;
    return s;
  }
  /** 1 John: an oil lamp and its light. */
  function lamp(r) {
    const gy = 440, x = 1210;
    let s = `<circle class="gl2" cx="${x}" cy="${gy - 130}" r="150" opacity=".14"/><circle class="gl2" cx="${x}" cy="${gy - 130}" r="90" opacity=".16"/>`;
    for (let i = 0; i < 9; i++) { const a = -Math.PI + (i * Math.PI) / 8; s += STR(`M${(x + Math.cos(a) * 66).toFixed(0)},${(gy - 120 + Math.sin(a) * 66).toFixed(0)} L${(x + Math.cos(a) * 118).toFixed(0)},${(gy - 120 + Math.sin(a) * 118).toFixed(0)}`, 3, "var(--glow)"); }
    s += `<rect class="md" x="${x - 6}" y="${gy - 60}" width="12" height="60"/><rect class="md" x="${x - 40}" y="${gy - 12}" width="80" height="12" rx="3"/>`;
    s += `<path class="md" d="M${x - 70},${gy - 100} Q${x - 70},${gy - 52} ${x},${gy - 50} Q${x + 60},${gy - 52} ${x + 70},${gy - 84} L${x + 106},${gy - 96} L${x + 72},${gy - 104} Q${x},${gy - 112} ${x - 70},${gy - 100}Z"/><path class="md" d="M${x - 70},${gy - 92} Q${x - 108},${gy - 96} ${x - 96},${gy - 66}" style="fill:none;stroke:${DK};stroke-width:6"/>`;
    s += `<path class="fire" d="M${x + 100},${gy - 104} q-10,-26 6,-46 q4,22 14,30 q-2,18 -20,16Z" transform="translate(-30 0)"/><circle class="fire" cx="${x + 76}" cy="${gy - 112}" r="3"/>`;
    s += `<rect class="md" x="330" y="${gy - 14}" width="100" height="14" rx="3"/><path class="wool" d="M350,${gy - 14} L350,${gy - 60} L410,${gy - 60} L410,${gy - 14}Z"/><path class="fire" d="M380,${gy - 92} q-10,16 0,28 q10,-12 0,-28Z"/>`;
    return s;
  }
  /** 2 John: a door standing ajar, a staff and a bundle at the step. */
  function doorway(r) {
    const gy = 440, x = 1210;
    let s = `<rect class="md" x="${x - 120}" y="${gy - 190}" width="240" height="190"/><path d="M${x - 46},${gy} L${x - 46},${gy - 120} Q${x - 46},${gy - 156} ${x},${gy - 156} Q${x + 46},${gy - 156} ${x + 46},${gy - 120} L${x + 46},${gy}Z" style="fill:var(--glow);opacity:.7"/>`;
    s += `<path class="md" d="M${x - 46},${gy} L${x - 46},${gy - 120} Q${x - 46},${gy - 156} ${x - 6},${gy - 154} L${x - 6},${gy + 4}Z" style="opacity:.96"/><circle class="fire" cx="${x - 16}" cy="${gy - 70}" r="4"/>`;
    s += `<rect class="stone" x="${x - 70}" y="${gy - 8}" width="140" height="8" rx="2"/>`;
    s += STR(`M340,${gy} L360,${gy - 170}`, 5) + `<circle class="md" cx="392" cy="${gy - 26}" r="26"/>` + STR(`M370,${gy - 50} L414,${gy - 8} M392,${gy - 52} L392,${gy}`, 2, "var(--sky3)");
    s = `<g transform="translate(60 0)">` + s.slice(0) + `</g>`;
    return s;
  }
  /** 3 John: sandals and a staff for the road, a loaf for the guest. */
  function sandals(r) {
    const gy = 440, x = 1210;
    let s = `<path class="dry" d="M${x - 200},${gy} Q${x - 60},${gy - 40} ${x + 200},${gy - 6} L${x + 200},${gy}Z"/>`;
    for (const [dx, rot] of [[-70, -8], [34, 4]]) {
      s += `<g transform="rotate(${rot} ${x + dx} ${gy - 30})"><path class="md" d="M${x + dx - 26},${gy - 8} Q${x + dx - 34},${gy - 40} ${x + dx - 18},${gy - 60} Q${x + dx},${gy - 70} ${x + dx + 20},${gy - 56} Q${x + dx + 34},${gy - 34} ${x + dx + 22},${gy - 8}Z"/>` + STR(`M${x + dx - 24},${gy - 44} Q${x + dx},${gy - 62} ${x + dx + 24},${gy - 42} M${x + dx - 18},${gy - 26} Q${x + dx},${gy - 40} ${x + dx + 18},${gy - 24}`, 3, "var(--sky3)") + `</g>`;
    }
    s += STR(`M${x + 104},${gy} L${x + 130},${gy - 200} Q${x + 134},${gy - 222} ${x + 112},${gy - 222}`, 6);
    s += `<circle class="gl2" cx="${x}" cy="${gy - 40}" r="110" opacity=".1"/>`;
    s += `<ellipse class="md" cx="380" cy="${gy - 8}" rx="50" ry="8"/><path class="md" d="M340,${gy - 12} Q346,${gy - 40} 380,${gy - 42} Q416,${gy - 40} 420,${gy - 12}Z"/><ellipse class="grain" cx="380" cy="${gy - 52}" rx="30" ry="14"/>` + STR(`M360,${gy - 56} l8,10 M380,${gy - 60} l4,14 M398,${gy - 56} l-6,10`, 2, "light-dark(#a47a2a,#8a6420)");
    return s;
  }
  /** Jude: wandering stars falling, and a dry tree. */
  function stars(r) {
    const gy = 440, x = 1210;
    let s = "";
    for (const [sx, sy, len] of [[x - 40, 250, 150], [x + 70, 300, 120], [x + 10, 360, 100]]) {
      s += `<path class="ray" d="M${sx},${sy} L${sx + len},${sy - len * 0.5} L${sx + len},${sy - len * 0.5 + 10}Z" style="opacity:.2"/><polygon class="fire" points="${starPts(sx, sy, 16, 6, 5)}"/><circle class="gl2" cx="${sx}" cy="${sy}" r="30" opacity=".16"/>`;
    }
    s += `<ellipse class="cloudp" cx="${x - 120}" cy="${gy - 170}" rx="60" ry="20" style="opacity:.4"/><ellipse class="cloudp" cx="${x + 120}" cy="${gy - 120}" rx="50" ry="16" style="opacity:.4"/>`;
    s += `<path class="dry" d="M${x - 200},${gy} Q${x},${gy - 50} ${x + 200},${gy}Z"/>`;
    s += STR(`M370,${gy} L370,${gy - 100} M370,${gy - 60} L336,${gy - 100} M370,${gy - 76} L404,${gy - 110} M370,${gy - 100} L360,${gy - 140} M370,${gy - 100} L388,${gy - 134}`, 5);
    return s;
  }
  /** Revelation: the throne with its rainbow, a Lamb, and seven lamps. */
  function throne(r) {
    const gy = 440, x = 1210;
    let s = "";
    ["#c94f4f", "#e0a33a", "#d8c93a", "#5aa05a", "#4f9fc9", "#4f6fc9", "#8a5ac9"].forEach((c, i) => { s += `<path d="M${x - 120 + i * 5},${gy - 100} A${120 - i * 5},${120 - i * 5} 0 0 1 ${x + 120 - i * 5},${gy - 100}" style="fill:none;stroke:${c};stroke-width:5;opacity:.6"/>`; });
    s += `<circle class="gl2" cx="${x}" cy="${gy - 150}" r="100" opacity=".16"/><rect class="md" x="${x - 44}" y="${gy - 210}" width="88" height="110" rx="10"/><rect class="md" x="${x - 56}" y="${gy - 100}" width="112" height="26" rx="4"/><rect class="md" x="${x - 66}" y="${gy - 76}" width="132" height="76" rx="4"/><rect class="gl2" x="${x - 30}" y="${gy - 190}" width="60" height="80" rx="8" opacity=".35"/>`;
    s += `<ellipse class="wool" cx="${x + 100}" cy="${gy - 20}" rx="28" ry="16"/><circle class="md" cx="${x + 126}" cy="${gy - 30}" r="9"/><rect class="md" x="${x + 86}" y="${gy - 8}" width="5" height="10"/><rect class="md" x="${x + 108}" y="${gy - 8}" width="5" height="10"/><path class="fire" d="M${x + 96},${gy - 32} l4,-10 l4,10Z" opacity=".9"/>`;
    for (let i = 0; i < 7; i++) s += `<rect class="md" x="${300 + i * 26 - 2}" y="${gy - 48}" width="4" height="48"/><path class="fire" d="M${300 + i * 26},${gy - 76} q-7,12 0,22 q7,-10 0,-22Z"/><circle class="gl2" cx="${300 + i * 26}" cy="${gy - 64}" r="16" opacity=".18"/>`;
    s += `<rect class="md" x="292" y="${gy - 6}" width="170" height="6" rx="2"/>`;
    return s;
  }
  const DRAW = { dawn: (c) => dawn(c.r, c.sunx), sea: (c) => sea(c.id), tabernacle: () => tabernacle(), camp: (c) => camp(c.r), walls: (c) => walls(c.r), jars: (c) => jars(c.r), harvest: (c) => harvest(c.r), shepherd: (c) => shepherd(c.r), citadel: (c) => citadel(c.r), temple: (c) => temple(c.r), ruin: (c) => ruin(c.r), lineage: (c) => lineage(c.r), menorah: (c) => menorah(c.r), foundation: (c) => foundation(c.r), rampart: (c) => rampart(c.r), crown: (c) => crown(c.r), whirlwind: (c) => whirlwind(c.r), harp: (c) => harp(c.r), paths: (c) => paths(c.r), hourglass: (c) => hourglass(c.r), garden: (c) => garden(c.r), shoot: (c) => shoot(c.r), potter: (c) => potter(c.r), tears: (c) => tears(c.r), wheel: (c) => wheel(c.r), statue: (c) => statue(c.r), dew: (c) => dew(c.r), locusts: (c) => locusts(c.r), plumbline: (c) => plumbline(c.r), cliffs: (c) => cliffs(c.r), fish: (c) => fish(c.r), plow: (c) => plow(c.r), flood: (c) => flood(c.r), watch: (c) => watch(c.r), candles: (c) => candles(c.r), signet: (c) => signet(c.r), olives: (c) => olives(c.r), sunwings: (c) => sunwings(c.r), star: (c) => star(c.r), boat: (c) => boat(c.r), lantern: (c) => lantern(c.r), vine: (c) => vine(c.r), tongues: (c) => tongues(c.r), scales: (c) => scales(c.r), cup: (c) => cup(c.r), cracked: (c) => cracked(c.r), chain: (c) => chain(c.r), armor: (c) => armor(c.r), race: (c) => race(c.r), cross: (c) => cross(c.r), trumpet: (c) => trumpet(c.r), storm: (c) => storm(c.r), pillar: (c) => pillar(c.r), parchments: (c) => parchments(c.r), basin: (c) => basin(c.r), letter: (c) => letter(c.r), anchor: (c) => anchor(c.r), rudder: (c) => rudder(c.r), stones: (c) => stones(c.r), daystar: (c) => daystar(c.r), lamp: (c) => lamp(c.r), doorway: (c) => doorway(c.r), sandals: (c) => sandals(c.r), stars: (c) => stars(c.r), throne: (c) => throne(c.r) };

  /** compact = a short strip for the page banners (the sky and the ridges, no foreground) */
  function svg(kind, seed, compact, motif) {
    if (!KINDS.includes(kind)) kind = KINDS[(seed || 0) % KINDS.length];
    const r = rng((seed || 1) * 7919 + kind.length * 31);
    const sunx = Math.round(W * (0.56 + r() * 0.18)), suny = HZ - 6;
    let stars = "";
    for (let i = 0; i < 46; i++) stars += `<circle class="st" cx="${(r() * W).toFixed(0)}" cy="${(r() * 250).toFixed(0)}" r="${(0.6 + r() * 1.1).toFixed(1)}" style="opacity:${(0.25 + r() * 0.6).toFixed(2)}"/>`;
    const vb = compact ? `0 150 ${W} 300` : `0 0 ${W} ${H}`;
    const id = "g" + Math.abs(seed || 0) + (compact ? "c" : "h");
    let reflect = "";
    if (!MOTIFS.includes(motif)) motif = "";
    if (kind === "water" && motif !== "sea") for (let i = 0; i < 9; i++) reflect += `<rect class="sunref" x="${(sunx - 70 + i * 6).toFixed(0)}" y="${HZ + 8 + i * 15}" width="${140 - i * 12}" height="3.4" rx="1.7"/>`;
    return `<svg class="scene" viewBox="${vb}" preserveAspectRatio="${compact ? "xMidYMid slice" : "xMidYMax slice"}" aria-hidden="true" focusable="false">
<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="s1"/><stop offset=".55" class="s2"/><stop offset="1" class="s3"/></linearGradient>
<radialGradient id="${id}o"><stop offset="0" class="gl" stop-opacity=".95"/><stop offset=".35" class="gl" stop-opacity=".35"/><stop offset="1" class="gl" stop-opacity="0"/></radialGradient>
<linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="mist" stop-opacity="0"/><stop offset=".55" class="mist" stop-opacity=".55"/><stop offset="1" class="mist" stop-opacity="0"/></linearGradient>
<linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="w1"/><stop offset="1" class="w2"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#${id}s)"/>${stars}
${motif === "sea" ? "" : `<circle class="halo" cx="${sunx}" cy="${suny}" r="170" fill="url(#${id}o)"/><circle class="sun" cx="${sunx}" cy="${suny - 6}" r="38"/>`}
${motif === "nebo" ? nebo(r) : layers(kind, r)}${reflect}${DRAW[motif] ? DRAW[motif]({ r, sunx, id }) : ""}
<rect x="0" y="${HZ - 70}" width="${W}" height="150" fill="url(#${id}m)"/></svg>`.replace(/class="wt"/g, `fill="url(#${id}w)"`);
  }

  const api = { svg, KINDS, MOTIFS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.BSScene = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
