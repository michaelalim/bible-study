/* Daily cards: builds question cards from the book specs and schedules them (Leitner-style spacing).
   Pure logic, no DOM. window.Cards. Cards are made from data the books already hold, so nothing here is new content. */
(() => {
  "use strict";
  const BOOKS = window.BOOKS || {};
  const slugs = Object.keys(BOOKS).sort((a, b) => BOOKS[a].spec.number - BOOKS[b].spec.number);
  /** kinds of book, by canon number (same split as the book picker) */
  const CATS = [[1, 5], [6, 17], [18, 22], [23, 27], [28, 39], [40, 43], [44, 44], [45, 57], [58, 65], [66, 66]];
  const catOf = (n) => CATS.findIndex(([a, z]) => n >= a && n <= z);
  const TYPES = {
    kc: ["Finish the line", "typed"],
    kr: ["Where is this line?", "choice"],
    wd: ["Term", "typed"],
    pw: ["Who is this?", "choice"],
    tl: ["Which lesson?", "choice"],
    ev: ["Which chapters?", "choice"],
    bk: ["Which book?", "choice"],
    qa: ["Recall", "self"],
  };

  // ---------------------------------------------------------------- helpers
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const norm = (s) => String(s || "").toLowerCase().replace(/[’‘`']/g, "").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  const lev = (a, b) => {
    if (a === b) return 0; if (!a.length) return b.length; if (!b.length) return a.length;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  };
  /** is the typed answer close enough? (case, punctuation, a small typo, an extra "the") */
  function match(typed, answer) {
    const t = norm(typed), a = norm(answer); if (!t) return false;
    const strip = (x) => x.replace(/^(the|a|an) /, "");
    if (t === a || strip(t) === strip(a)) return true;
    const tol = a.length >= 11 ? 2 : a.length >= 5 ? 1 : 0;
    if (lev(t, a) <= tol) return true;
    const at = a.split(" ").filter((w) => w.length > 2), tt = t.split(" ");
    return at.length > 1 && at.every((w) => tt.some((x) => x === w || (w.length > 4 && lev(x, w) <= 1)));
  }

  const STOP = new Set("the and for that with this thou thee thy thine his her they them their there then than shall unto have hath from were was are not but who whom which what when into upon also all any one our out you your yea nay let may will would should these those been being doth saith said".split(" "));
  /** choose one word to blank: the longest content word that occurs once */
  function blankOf(quote) {
    const words = [...quote.matchAll(/[A-Za-z][A-Za-z’'-]*/g)].map((m) => ({ w: m[0], i: m.index }));
    const count = {}; for (const x of words) count[norm(x.w)] = (count[norm(x.w)] || 0) + 1;
    for (const min of [4, 3]) {
      const c = words.filter((x) => norm(x.w).length >= min && !STOP.has(norm(x.w)) && count[norm(x.w)] === 1).sort((a, b) => norm(b.w).length - norm(a.w).length || a.i - b.i);
      if (c.length) return c[0];
    }
    return null;
  }
  const verseText = (b, ref) => {
    const m = /^(\d+):(\d+)/.exec(ref || ""); if (!m) return null;
    const ch = b.kjv && b.kjv.chapters && b.kjv.chapters[+m[1] - 1];
    return ch && +ch.c === +m[1] ? ch.v[+m[2] - 1] || null : null;
  };
  const range = (s) => { const m = /(\d+)(?:\s*[–-]\s*(\d+))?/.exec(s || ""); return m ? [+m[1], +(m[2] || m[1])] : null; };
  const overlap = (a, b) => a[0] <= b[1] && b[0] <= a[1];
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const dedupe = (a) => [...new Set(a)];

  // ---------------------------------------------------------------- card factory
  const cache = {};
  function forBook(slug) {
    if (cache[slug]) return cache[slug];
    const b = BOOKS[slug]; if (!b) return (cache[slug] = []);
    const sp = b.spec, book = sp.book, out = [];
    const R = (ref) => `${book} ${sp.chapters === 1 ? String(ref).replace(/^1:/, "") : ref}`;
    const add = (type, key, o) => out.push(Object.assign({ id: `${slug}:${type}:${key}`, slug, book, type, mode: TYPES[type][1], label: TYPES[type][0] }, o));

    sp.key_lines.forEach((k, i) => {
      const bl = blankOf(k.quote);
      if (bl) {
        const answer = bl.w.replace(/[’']s$/, (m) => m);
        add("kc", k.ref, { prompt: k.quote.slice(0, bl.i) + "_____" + k.quote.slice(bl.i + bl.w.length), cite: R(k.ref), answer, src: k.ref, hint: `${norm(bl.w).length} letters, starts with “${bl.w[0]}”`, back: [`“${k.quote}”`, k.why] });
      }
      const refs = dedupe(sp.key_lines.map((x) => x.ref)).filter((r) => r !== k.ref);
      if (refs.length >= 3) add("kr", k.ref, { prompt: `“${k.quote}”`, cite: book, answer: R(k.ref), src: k.ref, pool: refs.map(R), back: [k.why] });
    });

    (sp.words || []).forEach((w) => {
      if (norm(w.meaning).includes(norm(w.word))) return;
      add("wd", w.word, { prompt: w.meaning, cite: `${book}`, answer: w.word, srcs: w.refs || [], hint: `${norm(w.word).replace(/ /g, "").length} letters`, back: [`${w.word}: ${w.meaning}`, (w.refs || []).join("; ")] });
    });

    const names = dedupe(sp.people.map((p) => p.name));
    sp.people.forEach((p) => {
      const clue = `${cap(p.rel)}. ${p.known}`.replace(/\.\./g, ".");
      const toks = norm(p.name).split(" ").filter((t) => t.length >= 3);
      if (toks.some((t) => norm(clue).split(" ").includes(t))) return;
      add("pw", p.name, { prompt: clue, cite: book, answer: p.name, srcs: BS.refsIn(String(p.known || "")), pool: names.filter((n) => n !== p.name), back: [`${p.name}: ${p.image}`] });
    });

    const tks = sp.takeaways;
    tks.forEach((t) => {
      const ref = (t.focus && t.focus[0]) || (t.refs && t.refs[0]);
      const v = verseText(b, ref);
      if (!v || tks.length < 4) return;
      add("tl", t.n, { prompt: v, cite: R(ref), answer: t.title, src: ref, pool: tks.filter((x) => x.n !== t.n).map((x) => x.title), back: [t.desc] });
    });

    if (sp.chapters > 1) {
      const rows = sp.events.flatMap((p) => p.rows.map((r) => ({ r, rg: range(r.ch) }))).filter((x) => x.rg);
      rows.forEach((x, i) => {
        const txt = x.r.text.replace(/\*\*/g, "").replace(/\s*\((?:ch\.?\s*)?\d[^)]*\)/g, "").replace(/\s+/g, " ").trim();
        if (txt.length < 25) return;
        const pool = dedupe(rows.filter((y) => !overlap(x.rg, y.rg)).map((y) => y.r.ch));
        if (pool.length < 3) return;
        add("ev", `${x.r.ch}-${i}`, { prompt: txt, cite: book, answer: x.r.ch, src: x.r.ch, pool, chapters: true, back: [x.r.text.replace(/\*\*/g, "")] });
      });
    }

    const core = book.replace(/^\d\s+/, "");
    const bi = (sp.big_idea || "").replace(new RegExp(`\\b(${book.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}|${core})\\b`, "g"), "___");
    if (bi.length > 40) {
      const mates = slugs.filter((s) => s !== slug).sort((a, z) => (catOf(BOOKS[a].spec.number) === catOf(sp.number) ? 0 : 1) - (catOf(BOOKS[z].spec.number) === catOf(sp.number) ? 0 : 1) || Math.abs(BOOKS[a].spec.number - sp.number) - Math.abs(BOOKS[z].spec.number - sp.number));
      add("bk", "idea", { prompt: bi, cite: "", answer: book, src: sp.theme_verse || (sp.key_lines[0] && sp.key_lines[0].ref) || "", pool: mates.slice(0, 8).map((s) => BOOKS[s].spec.book), back: [sp.tagline] });
    }

    (sp.recall && sp.recall.qa || []).forEach((q, i) => add("qa", i, { prompt: q.q, cite: book, answer: q.a, src: q.ref, back: [q.a, q.ref] }));
    return (cache[slug] = out);
  }

  // ---------------------------------------------------------------- the passage that proves an answer
  const toks = (s) => dedupe(norm(s).split(" ").filter((w) => w.length >= 4 && !STOP.has(w)));
  function versesIn(b, c1, v1, c2, v2) {
    const out = [];
    for (let c = c1; c <= c2; c++) {
      const ch = b.kjv.chapters[c - 1]; if (!ch) continue;
      const a = c === c1 ? v1 : 1, z = Math.min(c === c2 ? v2 : ch.v.length, ch.v.length);
      for (let v = a; v <= z; v++) out.push({ c, v, t: ch.v[v - 1] });
    }
    return out;
  }
  /** a reference such as "12:1–3", "1:1–2:3", "6–9" or "Ch. 12" as the verses it names */
  function spanOf(b, ref) {
    ref = String(ref || "").replace(/^ch\.?\s*/i, "").trim();
    let m = /^(\d+):(\d+)(?:\s*[–-]\s*(?:(\d+):)?(\d+))?/.exec(ref);
    if (m) { const c1 = +m[1], v1 = +m[2], c2 = m[3] ? +m[3] : c1, v2 = m[4] ? +m[4] : v1; return versesIn(b, c1, v1, c2, v2); }
    m = /^(\d+)(?:\s*[–-]\s*(\d+))?$/.exec(ref);
    if (m) return versesIn(b, +m[1], 1, +(m[2] || m[1]), 9999);
    return [];
  }
  /** the run of n verses that shares the most words with the question (the first n if none do) */
  function bestRun(vs, tk, n) {
    if (vs.length <= n) return vs;
    const sc = vs.map((v) => { const w = new Set(norm(v.t).split(" ")); return tk.filter((x) => w.has(x)).length; });
    let best = 0, at = 0;
    for (let i = 0; i + n <= vs.length; i++) { let s = 0; for (let j = i; j < i + n; j++) s += sc[j]; if (s > best) { best = s; at = i; } }
    return vs.slice(at, at + n);
  }
  const labelOf = (book, single, vs) => {
    const a = vs[0], z = vs[vs.length - 1], p = (c, v) => (single ? `${v}` : `${c}:${v}`);
    if (vs.length === 1) return `${book} ${p(a.c, a.v)}`;
    if (a.c === z.c) return `${book} ${p(a.c, a.v)}–${z.v}`;
    return `${book} ${p(a.c, a.v)}–${p(z.c, z.v)}`;
  };
  /** { label, verses:[{c,v,t}], hi:[words] }: KJV verses from the book itself that show the card's answer, or null */
  function passage(card) {
    const b = BOOKS[card.slug]; if (!b || !b.kjv || !b.kjv.chapters) return null;
    const sp = b.spec, single = sp.chapters === 1, N = 5;
    let vs = [], hi = [];
    if (card.type === "pw") {
      const nm = [...String(card.answer).matchAll(/[A-Z][\p{L}’'-]+/gu)].map((m) => m[0].replace(/[’']s$/, "")).filter((w) => w.length >= 2);
      const flat = (t) => t.toLowerCase().replace(/[-’']/g, "");
      const pre = nm.map((w) => flat(w).slice(0, 6)); // KJV spells some names differently (Bezaleel, Adonizedek), so match the start of the name
      const has = (t) => { const f = flat(t); return pre.some((w) => new RegExp(`\\b${w}`).test(f)); };
      hi = nm;
      for (const r of card.srcs || []) { const s = spanOf(b, r); if (s.some((v) => has(v.t))) { const hit = s.filter((v) => has(v.t)); vs = bestRun(s, toks(card.prompt), Math.min(N, s.length)); if (!vs.some((v) => has(v.t))) vs = hit.slice(0, 1); break; } }
      if (!vs.length && nm.length) {
        const clue = toks(card.prompt).filter((w) => !nm.some((x) => norm(x) === w));
        let best = -1;
        for (const ch of b.kjv.chapters) ch.v.forEach((t, i) => { if (!has(t)) return; const w = new Set(norm(t).split(" ")), s = clue.filter((x) => w.has(x)).length; if (s > best) { best = s; vs = [{ c: +ch.c, v: i + 1, t }]; } });
      }
    } else if (card.type === "wd") {
      const w = norm(card.answer);
      for (const r of card.srcs || []) { const s = spanOf(b, r); if (s.some((v) => norm(v.t).includes(w))) { vs = bestRun(s, [w], Math.min(N, s.length)); break; } }
      if (!vs.length) for (const r of card.srcs || []) { const s = spanOf(b, r); if (s.length) { vs = s.slice(0, 3); break; } }
      hi = [card.answer];
    } else {
      const tk = toks(card.prompt + " " + (card.type === "qa" || card.type === "kc" ? card.answer : ""));
      const parts = String(card.src || "").split(/\s*;\s*/).filter(Boolean);
      if (parts.length > 1) {
        // an answer drawn from several places: one short passage for each, up to three
        const runs = parts.slice(0, 3).map((r) => bestRun(spanOf(b, r), tk, 2)).filter((r) => r.length);
        if (runs.length) return { label: labelOf(sp.book, single, runs[0]), verses: runs[0], hi: [], more: runs.slice(1).map((r) => ({ label: labelOf(sp.book, single, r), verses: r })) };
      }
      vs = bestRun(spanOf(b, parts[0] || ""), tk, card.type === "ev" ? 4 : N);
      if (card.type === "kc") hi = [card.answer];
    }
    if (!vs.length) return null;
    return { label: labelOf(sp.book, single, vs), verses: vs, hi, more: [] };
  }
  const count = (slug) => forBook(slug).length;
  const byId = (id) => { const s = id.split(":")[0]; return forBook(s).find((c) => c.id === id); };

  /** give a choice card its four options (shuffled; different each day so the right answer's position can't be memorised) */
  function prepare(card, day) {
    if (card.mode !== "choice") return card;
    const r = rng(hash(card.id + ":" + day));
    const pool = shuffle(card.pool, r).filter((x) => x !== card.answer).slice(0, 3);
    const opts = shuffle([card.answer, ...pool], r);
    return Object.assign({}, card, { options: opts });
  }

  // ---------------------------------------------------------------- choosing questions
  const dayNum = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
  /** card settings kept inside the saved progress */
  function state(st) {
    st.cards = st.cards || {};
    const c = st.cards;
    c.scope = ["finished", "progressed", "all"].includes(c.scope) ? c.scope : "progressed"; // which books the daily questions come from
    if (c.fin === undefined) c.fin = { genesis: 1, exodus: 1 }; // first run on a device: the books already finished (untick on the Start page if wrong)
    c.h = c.h || {};                     // cards hidden as bad
    c.pick = c.pick || {};               // books ticked for the self quiz
    c.day = c.day || { d: 0, ids: [], a: 0, r: 0 };
    c.streak = c.streak || { last: 0, n: 0 };
    c.log = c.log || {};                 // {dayNum: {a, r}}  every question answered, any kind
    c.bk = c.bk || {};                   // {slug: {a, r}}    per-book totals
    c.dd = c.dd || {};                   // {dayNum: [right, total]} finished daily sets
    c.rounds = c.rounds || [];           // latest finished rounds
    c.ach = c.ach || {};                 // {achievementId: dayNum earned}
    c.perf = c.perf || {};               // {slug: dayNum} book quiz answered 100% right
    const today = dayNum();
    if (c.day.d && c.day.d !== today && c.day.ids.length && c.day.a >= c.day.ids.length) c.dd[c.day.d] = [c.day.r, c.day.ids.length];
    return c;
  }
  /** count one answered question */
  function record(c, slug, ok, day = dayNum()) {
    const l = (c.log[day] = c.log[day] || { a: 0, r: 0 }); l.a++; if (ok) l.r++;
    const b = (c.bk[slug] = c.bk[slug] || { a: 0, r: 0 }); b.a++; if (ok) b.r++;
    const old = Object.keys(c.log).map(Number).filter((d) => d < day - 400); for (const d of old) delete c.log[d];
  }
  /** a wrong answer turned into a right one ("I was right") */
  function fix(c, slug, day = dayNum()) {
    if (c.log[day]) c.log[day].r++;
    if (c.bk[slug]) c.bk[slug].r++;
  }
  function addRound(c, o) { c.rounds.unshift(o); c.rounds.length = Math.min(c.rounds.length, 30); }
  /** all-time numbers */
  function totals(c) {
    let a = 0, r = 0, days = 0;
    for (const k of Object.keys(c.log)) { const l = c.log[k]; a += l.a; r += l.r; if (l.a) days++; }
    let perfect = Object.values(c.dd).filter((x) => x[0] === x[1]).length;
    if (c.day.ids.length && c.day.a >= c.day.ids.length && c.day.r === c.day.ids.length && !c.dd[c.day.d]) perfect++;
    return { a, r, days, perfect, pct: a ? Math.round((r / a) * 100) : 0 };
  }
  /** accuracy over the last n days ending today (offset moves the window back) */
  function span(c, n, offset = 0, today = dayNum()) {
    let a = 0, r = 0;
    for (let i = offset; i < offset + n; i++) { const l = c.log[today - i]; if (l) { a += l.a; r += l.r; } }
    return { a, r, pct: a ? Math.round((r / a) * 100) : null };
  }
  const allCards = (list, hidden) => { const out = []; for (const s of list) for (const k of forBook(s)) if (!hidden[k.id]) out.push(k); return out; };
  /** n different questions, picked at random from the given books */
  function sample(list, n, hidden, r = Math.random) { return shuffle(allCards(list, hidden || {}), r).slice(0, n); }
  const available = (list, hidden) => allCards(list, hidden || {}).length;
  /** the set of ten for today: made once, then kept, so closing the app and coming back resumes the same ten */
  function daily(c, books, day, n = 10) {
    if (c.day.d !== day) c.day = { d: day, ids: [], a: 0, r: 0 };
    if (!c.day.ids.length) c.day.ids = sample(books, n, c.h).map((k) => k.id);
    return c.day;
  }

  window.Cards = { TYPES, forBook, count, byId, prepare, match, norm, dayNum, state, sample, available, daily, catOf, CATS, shuffle, hash, rng, passage, record, fix, addRound, totals, span };
})();
