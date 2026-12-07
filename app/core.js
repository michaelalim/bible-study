/* Shared logic: runs in the browser (window.BS) and in Node (tools/build.mjs). No dependencies. */
(function (root) {
  "use strict";
  const BS = {};

  BS.ROMAN = ["I", "II", "III", "IV", "V", "VI"];
  BS.PALETTE = [["#0e5a5a", "#dff0ee"], ["#7a4a12", "#f3e6d2"], ["#6b2d5c", "#f0e0ec"], ["#1f3a8a", "#e0e6f6"]];

  BS.CANON = ["Genesis","Exodus","Leviticus","Numbers","Deuteronomy","Joshua","Judges","Ruth","1 Samuel","2 Samuel","1 Kings","2 Kings","1 Chronicles","2 Chronicles","Ezra","Nehemiah","Esther","Job","Psalms","Proverbs","Ecclesiastes","Song of Solomon","Isaiah","Jeremiah","Lamentations","Ezekiel","Daniel","Hosea","Joel","Amos","Obadiah","Jonah","Micah","Nahum","Habakkuk","Zephaniah","Haggai","Zechariah","Malachi","Matthew","Mark","Luke","John","Acts","Romans","1 Corinthians","2 Corinthians","Galatians","Ephesians","Philippians","Colossians","1 Thessalonians","2 Thessalonians","1 Timothy","2 Timothy","Titus","Philemon","Hebrews","James","1 Peter","2 Peter","1 John","2 John","3 John","Jude","Revelation"];

  // ---------------------------------------------------------------- references
  const REF_RE = /(?<![\w.])(\d{1,3}):(\d{1,3})(?:[–-](?:(\d{1,3}):)?(\d{1,3}))?/g;
  BS.REF_RE = REF_RE;

  BS.parseRange = function (s) {
    const m = /^\s*(\d+):(\d+)(?:[–-](?:(\d+):)?(\d+))?\s*$/.exec(s);
    if (!m) return null;
    const c1 = +m[1], v1 = +m[2];
    return [c1, v1, m[3] ? +m[3] : c1, m[4] ? +m[4] : v1];
  };
  BS.fmtRange = function (r) {
    const [c1, v1, c2, v2] = r;
    if (c1 === c2 && v1 === v2) return c1 + ":" + v1;
    if (c1 === c2) return c1 + ":" + v1 + "–" + v2;
    return c1 + ":" + v1 + "–" + c2 + ":" + v2;
  };
  BS.plain = (s) => String(s).replace(/\*\*(.+?)\*\*/g, "$1");

  /** verse references in running text; skips cross-book refs such as "Gen. 50:25" or "1 Kings 6:1". */
  BS.refsIn = function (text) {
    const out = [];
    for (const m of text.matchAll(REF_RE)) {
      const before = text.slice(0, m.index).replace(/\s+$/, "");
      if (/[A-Za-z]\.?$/.test(before) && !/\b(?:ch|vv?)\.?$/.test(before)) continue;
      out.push(m[0]);
    }
    return out;
  };

  // ---------------------------------------------------------------- book model
  /** raw = {chapters:[{c:1, v:["text of v1", ...]}]}; spec = the study spec. */
  BS.make = function (spec, raw) {
    const B = { spec, vs: [], num: [], ix: {} };
    for (const ch of raw.chapters) {
      ch.v.forEach((t, j) => {
        const i = B.vs.length;
        B.vs.push({ c: ch.c, v: j + 1, t });
        B.num.push(ch.c * 1000 + j + 1);
        B.ix[ch.c + ":" + (j + 1)] = i;
      });
    }
    B.span = function (r) {              // verse-index span of a range, or null
      const lo = r[0] * 1000 + r[1], hi = r[2] * 1000 + r[3];
      let i0 = B.num.findIndex((n) => n >= lo), i1 = -1;
      for (let i = B.num.length - 1; i >= 0; i--) if (B.num[i] <= hi) { i1 = i; break; }
      return i0 < 0 || i1 < i0 ? null : [i0, i1];
    };
    B.spanOf = (s) => { const r = BS.parseRange(s); return r ? B.span(r) : null; };
    B.ref = (i0, i1) => BS.fmtRange([B.vs[i0].c, B.vs[i0].v, B.vs[i1].c, B.vs[i1].v]);
    B.words = (sp) => { let n = 0; for (let i = sp[0]; i <= sp[1]; i++) n += B.vs[i].t.split(/\s+/).length; return n; };
    B.parts = BS.partColors(spec);
    return B;
  };

  BS.chapterSpan = function (p) {
    const m = /(\d+)(?:\s*[–-]\s*(\d+))?/.exec(p.chapters || "");
    if (!m) return [1, 1];
    return [+m[1], +(m[2] || m[1])];
  };
  BS.partColors = (spec) => spec.events.map((p, i) => (p.color && p.tint ? [p.color, p.tint] : BS.PALETTE[i % 4]));
  BS.chapterOwner = function (spec) {
    const own = {};
    spec.events.forEach((p, i) => { const [a, b] = BS.chapterSpan(p); for (let c = a; c <= b; c++) own[c] = i; });
    return own;
  };
  /** takeaway number -> event-part indexes where its verses fall */
  BS.takeParts = function (spec) {
    const own = BS.chapterOwner(spec), out = {};
    for (const t of spec.takeaways) {
      const ps = [];
      for (const r of t.refs) {
        const pr = BS.parseRange(r);
        const i = pr ? own[pr[0]] : undefined;
        if (i !== undefined && !ps.includes(i)) ps.push(i);
      }
      out[t.n] = ps;
    }
    return out;
  };

  BS.firstSentenceLabel = function (text, limit = 46) {
    const m = /^\*\*(.+?)\*\*/.exec(text);
    if (m) return m[1].replace(/[.:; ]+$/, "");
    let t = BS.plain(text).replace(/\s*\(.*?\)/g, "");
    let s = t.split(/(?<=[.;:])\s/)[0].replace(/[.;: ]+$/, "");
    if (s.length > limit) s = s.slice(0, limit).replace(/\s+\S*$/, "");
    return s;
  };

  /** Part 2: every reference cited in Part 1, grouped per part, in book order, touching ranges merged.
   Each passage is titled from spec.verse_labels (keyed by the passage's final reference, e.g. "12:7–13"), else from the row that cites it. */
  BS.eventGroups = function (B) {
    const overrides = B.spec.verse_labels || {};
    return B.spec.events.map((p, pi) => {
      const found = [];
      const scan = (text, fromRow) => {
        const lab = BS.firstSentenceLabel(text);
        for (const s of BS.refsIn(BS.plain(text))) {
          const sp = B.spanOf(s);
          if (sp) found.push({ sp, label: overrides[s] || lab, row: fromRow });
        }
      };
      p.rows.forEach((r) => scan(r.text, true));
      (p.notes || []).forEach((n) => scan(n, false));
      found.sort((a, b) => a.sp[0] - b.sp[0] || b.sp[1] - a.sp[1]);
      const merged = [];
      for (const f of found) {
        const m = merged.find((x) => f.sp[0] <= x.sp[1] + 1 && f.sp[1] >= x.sp[0] - 1);
        if (m) {
          m.sp = [Math.min(m.sp[0], f.sp[0]), Math.max(m.sp[1], f.sp[1])];
          if (f.row && !m.row) { m.label = f.label; m.row = true; }
        } else merged.push({ sp: f.sp.slice(), label: f.label, row: f.row });
      }
      return { part: pi, items: merged.map((m) => ({ i0: m.sp[0], i1: m.sp[1], label: overrides[B.ref(m.sp[0], m.sp[1])] || m.label })) };
    });
  };

  /** anchor verses when a takeaway gives no `focus`: short whole refs within a word budget */
  BS.autoFocus = function (B, refs, budget = 60) {
    const spans = refs.map((x) => B.spanOf(x)).filter(Boolean);
    const out = []; let used = 0;
    for (const sp of spans) {
      const n = B.words(sp);
      if (sp[1] - sp[0] + 1 <= 4 && used + n <= budget) { out.push(sp); used += n; }
    }
    if (!out.length && spans.length) {
      const best = spans.slice().sort((a, b) => B.words(a) - B.words(b))[0];
      out.push([best[0], best[0]]);
    }
    return out;
  };

  // ---------------------------------------------------------------- recall helpers
  const STOP = new Set("about after again against among because before being between could every first great their there these those through under until which while with without would shall should unto upon thee thou thy thine hath doth saith".split(" "));
  BS.cloze = function (quote, n = 3) {
    const toks = [...quote.matchAll(/[A-Za-z’']+/g)];
    let cand = toks.map((m, i) => i).filter((i) => toks[i][0].length >= 5 && !STOP.has(toks[i][0].toLowerCase()));
    if (cand.length > n) {
      const step = cand.length / n;
      cand = Array.from({ length: n }, (_, k) => cand[Math.floor(step * k + step / 2)]);
    }
    const parts = []; let last = 0;
    for (const i of cand) {
      const m = toks[i];
      parts.push({ t: quote.slice(last, m.index) });
      parts.push({ blank: m[0] });
      last = m.index + m[0].length;
    }
    parts.push({ t: quote.slice(last) });
    return parts;
  };
  BS.maskName = function (text, name) {
    for (const part of name.split(/\s*[,/]\s*/)) for (const w of part.split(/\s+/)) {
      if (w.length > 2) text = text.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), "____");
    }
    return text;
  };
  BS.normWords = (s) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[-—–]+/g, " ").replace(/[^a-z0-9 ]+/g, "").split(/\s+/).filter(Boolean);
  BS.normAnswer = (s) => BS.normWords(s).join(" ");
  /** accepted answers for a "who am I" name such as "Abram / Abraham" or "Sarai, Sarah" */
  BS.nameAnswers = (name) => name.split(/\s*[,/]\s*/).flatMap((p) => { const w = BS.normAnswer(p); return w ? [w, ...w.split(" ").filter((x) => x.length > 3)] : []; });

  /** recall defaults, same rules as the print sheet */
  BS.recallPlan = function (spec) {
    const R = spec.recall || {};
    const step = (a) => Math.max(1, Math.floor(a.length / 6));
    const who = R.who || spec.people.filter((_, i) => i % step(spec.people) === 0).slice(0, 6).map((x) => x.name);
    const cloze = R.cloze || spec.key_lines.filter((_, i) => i % step(spec.key_lines) === 0).slice(0, 6).map((x) => x.ref);
    const match = R.match || spec.takeaways.filter((_, i) => i % step(spec.takeaways) === 0).slice(0, 6).map((x) => x.n);
    return { who, cloze, match, qa: R.qa || [] };
  };

  if (typeof module !== "undefined" && module.exports) module.exports = BS;
  root.BS = BS;
})(typeof globalThis !== "undefined" ? globalThis : this);
