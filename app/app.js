/* Bible Study Review: interactive study app. Vanilla JS, no build step, works from file://.
   Data: window.BOOKS (data/books.js, made by tools/build.mjs). Logic shared with the build: window.BS (core.js). */
(() => {
  "use strict";
  const BS = window.BS, BOOKS = window.BOOKS || {};
  const slugs = Object.keys(BOOKS).sort((a, b) => BOOKS[a].spec.number - BOOKS[b].spec.number);
  const TABS = [["start", "Start", "Start here"], ["events", "Part 1", "Events"], ["passages", "Part 2", "Passages"], ["takeaways", "Part 3", "Takeaways"], ["keylines", "Part 4", "Key lines"], ["recall", "Part 5", "Recall"]];
  const CONF_LABELS = ["Not rated", "Lost", "Shaky", "Getting there", "Solid", "Could teach it"];
  const SCHEDULE = [[1, "Brain dump", "Part 5, from memory, before you look at anything."], [3, "Quiz round", "Part 5 · a round of 10 questions."], [7, "Quiz round again", "A longer round, then re-read what you missed."], [14, "Takeaways in recall mode", "Part 3 with recall mode on; re-rate your confidence."], [30, "Observe · Interpret · Apply", "Part 5 on one passage; explain the book to someone."]];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const E = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ------------------------------------------------------------------ state (saved in this browser)
  const KEY = "bible-study:v1";
  let store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { store = {}; }
  store.books = store.books || {};
  let saveTimer = 0;
  const save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* private mode: keep going */ } }, 150); };
  const flush = () => { clearTimeout(saveTimer); try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* ignore */ } };
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
  const blank = () => ({ conf: {}, read: {}, log: { start: "", done: [] }, ans: {}, chk: {}, ui: {} });
  let cur = "", tab = "start", view = "", B = null, printing = false, pendingY = null;
  const models = {};
  const S = () => (store.books[cur] = Object.assign(blank(), store.books[cur] || {}));
  const getp = (o, p) => p.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
  const setp = (o, p, v) => { const ks = p.split("."); const last = ks.pop(); const t = ks.reduce((a, k) => (a[k] = a[k] || {}), o); if (v === "" || v == null) delete t[last]; else t[last] = v; save(); };

  const tick = (ms = 8) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* not supported */ } };
  const toast = (m) => { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 2200); };

  // ------------------------------------------------------------------ small renderers
  /** text -> html: escapes, **bold**, and turns verse references into reader links */
  function rich(text) {
    let h = E(text).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
    return h.replace(BS.REF_RE, (m, a, b, c, d, off, whole) => {
      const before = whole.slice(0, off).replace(/<[^>]*>/g, "").replace(/\s+$/, "");
      if (/[A-Za-z]\.?$/.test(before) && !/\b(?:ch|vv?)\.?$/.test(before)) return m;
      return B.spanOf(m) ? refLink(m) : m;
    });
  }
  const refLink = (r, label) => `<a class="ref" href="#" data-ref="${E(r)}">${E(label || r)}</a>`;
  /** "ch. 2–3" style text -> link opening those whole chapters */
  function chapLinks(text) {
    return E(text).replace(/\bch\.\s*(\d+)(?:[–-](\d+))?/g, (m, a, b) => `<a class="ref" href="#" data-chap="${a}-${b || a}">${m}</a>`);
  }
  const roman = (i) => BS.ROMAN[i] || String(i + 1);
  const partStyle = (i) => `--a:${B.parts[i][0]}`;
  const partBadge = (i) => `<span class="rb" style="${partStyle(i)}">${roman(i)}</span>`;

  function hlText(text, phrases) {
    if (!phrases || !phrases.length) return E(text);
    const spans = [];
    for (const p of phrases) { const i = text.indexOf(p); if (i >= 0 && !spans.some((s) => i < s[1] && i + p.length > s[0])) spans.push([i, i + p.length]); }
    spans.sort((a, b) => a[0] - b[0]);
    let out = "", last = 0;
    for (const [a, b] of spans) { out += E(text.slice(last, a)) + "<mark>" + E(text.slice(a, b)) + "</mark>"; last = b; }
    return out + E(text.slice(last));
  }

  // marks on verses: key lines get a star, anchor verses of a takeaway get "T#"
  function buildMarks(b) {
    if (b._marks) return b._marks;
    const star = new Set(), tk = {};
    for (const k of b.spec.key_lines) { const sp = b.spanOf(k.ref); if (sp) for (let i = sp[0]; i <= sp[1]; i++) star.add(i); }
    for (const t of b.spec.takeaways) {
      const fs = t.focus && t.focus.length ? t.focus.map((x) => b.spanOf(x)).filter(Boolean) : BS.autoFocus(b, t.refs);
      for (const sp of fs) for (let i = sp[0]; i <= sp[1]; i++) (tk[i] = tk[i] || []).push(t.n);
    }
    return (b._marks = { star, tk });
  }

  /** one verse per line, hanging number, chapter numeral at a chapter start */
  function verseLines(i0, i1, o = {}) {
    const m = buildMarks(B); let h = "";
    for (let i = i0; i <= i1; i++) {
      const v = B.vs[i];
      const num = v.v === 1 ? `<span class="n cn" title="Chapter ${v.c}">${v.c}</span>` : `<span class="n">${v.v}</span>`;
      const badges = (m.star.has(i) ? '<span class="star" title="Part 4 key line">★</span>' : "") + (!o.noTk && m.tk[i] ? m.tk[i].map((n) => `<span class="bd tk" title="Takeaway ${n}">T${n}</span>`).join("") : "");
      const cls = o.ctx && (i < o.ctx[0] || i > o.ctx[1]) ? " ctx" : "";
      h += `<p class="vl${cls}">${num}<span class="t">${hlText(v.t, o.hl)}${badges}</span></p>`;
    }
    return h;
  }

  // ------------------------------------------------------------------ progress numbers
  function stats() {
    const s = S(), groups = getGroups();
    const items = groups.flatMap((g) => g.items.map((it) => passId(g.part, it)));
    const read = items.filter((id) => s.read[id]).length;
    const tk = B.spec.takeaways, rated = tk.filter((t) => s.conf[t.n]).length, solid = tk.filter((t) => s.conf[t.n] >= 4).length;
    return { items: items.length, read, tk: tk.length, rated, solid };
  }
  const getGroups = () => (B._groups = B._groups || BS.eventGroups(B));
  const passId = (part, it) => `${part}:${it.i0}-${it.i1}`;
  const readMin = (i0, i1) => Math.max(1, Math.round(B.words([i0, i1]) / 230));

  // ------------------------------------------------------------------ sections
  const cardsState = () => Cards.state(store);
  const lastChapter = () => B.vs[B.vs.length - 1].c;
  function readBook() {
    const n = lastChapter(), ch = Math.min(Math.max(+S().ui.rdch || 1, 1), n), book = B.spec.book;
    const opts = Array.from({ length: n }, (_, i) => `<option value="${i + 1}" ${i + 1 === ch ? "selected" : ""}>Chapter ${i + 1}</option>`).join("");
    return `<div class="readbook"><div class="rbt"><b>Read ${E(book)}</b><span>${n === 1 ? "The full text of the book." : `The full text, all ${n} chapters, one chapter at a time.`}</span></div><div class="rbb"><button class="cta" data-act="readbook" data-ch="${ch}">${ch > 1 ? `Continue · chapter ${ch}` : n === 1 ? "Read now" : "Start at chapter 1"}</button>${n > 1 ? `<select data-rbsel aria-label="Jump to a chapter">${opts}</select>` : ""}</div></div>`;
  }
  const finishedToggle = () => { const c = cardsState(); return `<label class="cardson noprint"><input type="checkbox" data-fin ${c.fin[cur] ? "checked" : ""}><span><b>I’ve finished this book</b> Counts it as finished for the daily questions. A book also counts once every passage is read and every takeaway rated.</span></label>`; };
  /** Overview: a short background and the book's main themes */
  function backgroundHtml() {
    const c = B.spec.context; if (!c) return "";
    const rows = [["History", c.history], ["Religion", c.religious], ["Culture", c.cultural], ["Why it was written", c.situation]].filter((r) => r[1]);
    return `<div class="h2">Background <span>the world the first readers lived in</span></div><div class="card ctxbox">${rows.map(([k, v]) => `<div class="cxr"><b>${k}</b><span>${rich(v)}</span></div>`).join("")}</div>`;
  }
  function themesHtml() {
    const th = B.spec.themes; if (!th || !th.length) return "";
    return `<div class="h2">Themes <span>the ideas the book keeps coming back to</span></div><div class="themes">${th.map((t) => `<div class="card theme2"><b>${E(t.t)}</b><p>${rich(t.d)}</p><div class="trefs">${(t.refs || []).map((r) => refLink(r)).join(" ")}</div></div>`).join("")}</div>`;
  }
  function secStart() {
    const sp = B.spec, st = stats();
    const dots = BS.CANON.map((n, i) => {
      const have = slugs.find((s) => BOOKS[s].spec.book === n);
      return (i === 39 ? '<span class="gap"></span>' : "") + `<button class="dot${n === sp.book ? " cur" : ""}" ${have ? `data-book="${have}"` : "disabled"} title="${i + 1}. ${E(n)}" aria-label="${E(n)}"></button>`;
    }).join("");
    const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
    const ring = (p, label, big, small) => `<div class="card prog"><div class="ring" style="--p:${p}%"><b>${p}%</b></div><div><small>${label}</small><strong>${big}</strong><small>${small}</small></div></div>`;
    const own = BS.chapterOwner(sp);
    const rib = Array.from({ length: sp.chapters }, (_, k) => { const c = k + 1, o = own[c] ?? 0; return `<button style="${partStyle(o)}" data-chap="${c}-${c}" title="Chapter ${c}" aria-label="Chapter ${c}"></button>`; }).join("");
    const tp = BS.takeParts(sp);
    const moves = sp.events.map((p, i) => {
      const ts = sp.takeaways.filter((t) => (tp[t.n] || []).includes(i)).map((t) => `<span class="tkp" style="${partStyle(i)}" title="${E(t.title)}">T${t.n}</span>`).join("");
      return `<button class="move" style="${partStyle(i)}" data-go="events" data-part="${i}"><div class="eyebrow">${roman(i)} · ${E(p.chapters || "")}</div><h3>${E(BS.plain(p.title).replace(/^Part [IVX]+ · /, ""))}</h3><p>${E(p.summary || "")}</p>${ts}</button>`;
    }).join("");
    const legend = sp.events.map((p, i) => `<span style="${partStyle(i)}"><i></i>${roman(i)} · ${E(p.chapters || "")}</span>`).join("");
    const setting = sp.setting || {};
    const chips = [["covers", "Covers"], ["when", "When"], ["where", "Where"], ["tradition", "Author"], ["kind", "Kind"]].filter(([k]) => setting[k]).map(([k, l]) => `<span class="sc"><b>${l}</b>${E(setting[k])}</span>`).join("");
    const journey = (sp.places || []).map((p) => `<div class="stop"><b>${E(p.name)}</b><span>${chapLinks(p.ref || "")}</span></div>`).join('<span class="arrow">→</span>');
    const words = (sp.words || []).map((w) => `<div class="card word"><b>${E(w.word)}</b><p>${E(w.meaning)}</p>${(w.refs || []).map((r) => refLink(r)).join(" ")}</div>`).join("");
    const tv = sp.theme_verse && B.spanOf(sp.theme_verse);
    const theme = tv ? `<div class="theme"><span class="eyebrow">Theme verse · ${refLink(sp.theme_verse)}</span>${E(B.vs.slice(tv[0], tv[1] + 1).map((v) => v.t).join(" "))}</div>` : "";
    const pool = sp.key_lines.filter((k) => k.quote.length <= 150), src = pool.length >= 3 ? pool : sp.key_lines;
    const pick = [src[0], src[Math.floor(src.length / 2)], src[src.length - 1]].filter((k, i, a) => k && a.indexOf(k) === i);
    const band = pick.length ? `<div class="band"><div class="eyebrow">Lines to carry</div><div class="bq">${pick.map((k) => `<figure><blockquote>“${E(k.quote)}”</blockquote><figcaption>${refLink(k.ref)}</figcaption></figure>`).join("")}</div></div>` : "";
    return `<section class="sec" id="s-start">
<h1 class="ptitle">${E(sp.book)}</h1>
<div class="introgrid"><div class="intro"><p class="bigidea">${E(sp.big_idea || "")}</p>${theme}<div class="chips">${chips}</div><div class="canon" aria-label="Position in the Bible">${dots}</div></div>
<div class="rings noprint">${ring(pct(st.read, st.items), "Part 2 · passages read", `${st.read} of ${st.items}`, "tick each passage when you've read it")}
${ring(pct(st.rated, st.tk), "Part 3 · takeaways rated", `${st.rated} of ${st.tk}`, `${st.solid} rated Solid or better`)}</div><div class="rtools noprint">${readBook()}${finishedToggle()}</div></div>
${band}
<div class="h2">The book at a glance <span>one cell per chapter, coloured by part (click to read it)</span></div>
<div class="ribbon" id="ribbon">${rib}</div><div class="rlegend">${legend}</div>
<div class="h2">The story in four moves <span>click one for its events</span></div><div class="moves">${moves}</div>
${backgroundHtml()}${themesHtml()}${journey ? `<div class="h2">The journey</div><div class="journey">${journey}</div>` : ""}
${words ? `<div class="h2">Six words to know first <span>learning the vocabulary before the text makes it easier to follow</span></div><div class="words">${words}</div>` : ""}
<div class="h2 noprint">How to study with this</div>
<div class="howto noprint"><div class="card"><ol>
<li><b>Skim Part 1</b> (2 minutes). Say the story in your own words.</li>
<li><b>Test yourself first.</b> Part 5 before re-reading anything. A wrong guess still helps you learn.</li>
<li><b>Read what you missed</b> in Part 2 or Part 3.</li>
<li><b>Rate your confidence</b> on each takeaway.</li>
<li><b>Come back on the schedule</b> to the right. Spacing beats cramming.</li></ol></div>
<div class="card log">${logTable()}</div></div></section>`;
  }

  const ymd = (d) => d.toISOString().slice(0, 10);
  function logTable() {
    const s = S(), log = s.log, today = ymd(new Date(new Date().getTime() - new Date().getTimezoneOffset() * 60000));
    const rows = SCHEDULE.map(([day, name, what], i) => {
      let due = "", cls = "", badge = "";
      if (log.start) {
        const d = new Date(log.start + "T12:00:00"); d.setDate(d.getDate() + day - 1); due = ymd(d);
        if (!log.done[i]) { if (due < today) { cls = "due"; badge = '<span class="badge late">overdue</span>'; } else if (due === today) { cls = "due"; badge = '<span class="badge due">today</span>'; } }
      }
      return `<tr class="${log.done[i] ? "done" : cls}" data-row="${i}"><td><input type="checkbox" data-log="${i}" ${log.done[i] ? "checked" : ""} aria-label="Done: day ${day}"></td><td><b>Day ${day}</b><br><small>${due || "set a start date"}</small></td><td>${E(name)}<br><small style="color:var(--mute)">${E(what)}</small></td><td>${badge}</td></tr>`;
    }).join("");
    return `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><b style="font:700 18px var(--serif)">Review log</b><label style="font-size:13px;color:var(--mute)">First study day <input type="date" id="logstart" value="${E(log.start)}"></label><button class="mini" data-act="startToday">Start today</button></div><table><thead><tr><th></th><th>When</th><th>Do this</th><th></th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  function secEvents() {
    const sp = B.spec, tp = BS.takeParts(sp);
    const evs = sp.events.map((p, i) => {
      const ts = sp.takeaways.filter((t) => (tp[t.n] || []).includes(i)).map((t) => `<a class="tkp" style="${partStyle(i)}" href="#" data-go="takeaways" data-n="${t.n}" title="${E(t.title)}">T${t.n} ${E(t.title.length > 26 ? t.title.slice(0, 25) + "…" : t.title)}</a>`).join("");
      return `<article class="card ev" id="ev${i}" style="${partStyle(i)}"><header><b>${E(BS.plain(p.title))}</b><span>${E(p.chapters || "")}</span></header>
${p.summary ? `<div class="evsum">${E(p.summary)}</div>` : ""}${ts ? `<div class="evtk"><span class="eyebrow">Takeaways here </span> ${ts}</div>` : ""}
${p.rows.map((r) => `<div class="erow"><span class="ch">${E(r.ch)}</span><div class="tx">${rich(r.text)}</div></div>`).join("")}
${(p.notes || []).map((n) => `<div class="enote">${rich(n)}</div>`).join("")}</article>`;
    }).join("");
    const ppl = sp.people.map((x) => `<div class="person" data-name="${E((x.name + " " + x.rel + " " + x.known).toLowerCase())}"><b>${E(x.name)}</b> <span class="rel">· ${E(x.rel)}</span><div>${rich(x.known)}</div>${x.image || x.type ? `<details><summary>Image and type</summary>${x.image ? `<p><em>Image</em>${E(x.image)}</p>` : ""}${x.type ? `<p><em>Type</em>${rich(x.type)}</p>` : ""}</details>` : ""}</div>`).join("");
    return `<section class="sec" id="s-events"><div class="pagehead"><div><div class="eyebrow">Part 1</div><h2>Key events</h2><p>Tap any verse reference to read it without leaving the page.</p></div></div>
<div class="p1"><div>${evs}</div><details class="card people" ${printing || matchMedia("(min-width:981px)").matches ? "open" : ""}><summary><b>Who's who in ${E(sp.book)}</b><span class="cnt">${sp.people.length}</span></summary><div class="pf"><input id="pfilter" class="txt" type="search" placeholder="Filter people…" aria-label="Filter people"></div>${ppl}</details></div></section>`;
  }

  function secPassages() {
    const s = S(), groups = getGroups();
    let h = `<section class="sec ${s.ui.hideRead ? "hidden-read" : ""}" id="s-passages"><div class="pagehead"><div><div class="eyebrow">Part 2</div><h2>Passages in the KJV</h2><p>Every verse cited in Part 1, one verse per line. ★ marks a Part 4 line; T# marks the anchor of a takeaway.</p></div>
<div class="toolbar noprint"><button class="btn" data-act="expandAll">Expand all</button><button class="btn" data-act="collapseAll">Collapse all</button><button class="btn" aria-pressed="${!!s.ui.hideRead}" data-act="hideRead">Hide passages I've read</button></div></div>`;
    for (const g of groups) {
      const p = B.spec.events[g.part], n = g.items.length, done = g.items.filter((it) => s.read[passId(g.part, it)]).length;
      h += `<div class="part2" style="${partStyle(g.part)}"><div class="pbar"><span class="rb" style="background:#fff;color:var(--a)">${roman(g.part)}</span><b>${E(BS.plain(p.title).toUpperCase())}</b><span>${E(p.chapters || "")}</span><span class="sp"></span><span data-pcount="${g.part}">${done} of ${n} read</span></div><div class="passages">`;
      for (const it of g.items) {
        const id = passId(g.part, it), nv = it.i1 - it.i0 + 1, rd = !!s.read[id];
        h += `<details class="pass${rd ? " read" : ""}" data-pid="${id}" data-part="${g.part}" ${printing ? "open" : ""}><summary><a class="rp ref" href="#" data-ref="${B.ref(it.i0, it.i1)}" title="Open in reader">${B.ref(it.i0, it.i1)}</a><span class="lab">${E(it.label)}</span><span class="meta">${nv} verse${nv > 1 ? "s" : ""} · ~${readMin(it.i0, it.i1)} min</span><label class="chk noprint" data-stop><input type="checkbox" data-read="${id}" ${rd ? "checked" : ""}> read</label></summary><div class="body"><div class="cols">${verseLines(it.i0, it.i1)}</div></div></details>`;
      }
      h += "</div></div>";
    }
    return h + "</section>";
  }

  function takeawayCard(t, i, forPattern) {
    const s = S(), tp = BS.takeParts(B.spec)[t.n] || [0], pi = tp[0] || 0;
    const refs = t.refs.map((x) => B.spanOf(x)).filter(Boolean);
    const focus = t.focus && t.focus.length ? t.focus.map((x) => B.spanOf(x)).filter(Boolean) : BS.autoFocus(B, t.refs);
    const cov = new Set(); focus.forEach((sp) => { for (let k = sp[0]; k <= sp[1]; k++) cov.add(k); });
    const inP2 = new Set(); getGroups().forEach((g) => g.items.forEach((it) => { for (let k = it.i0; k <= it.i1; k++) inP2.add(k); }));
    const also = t.refs.filter((x) => { const sp = B.spanOf(x); if (!sp) return false; for (let k = sp[0]; k <= sp[1]; k++) if (!cov.has(k)) return true; return false; });
    const level = s.conf[t.n] || 0;
    const dots = [1, 2, 3, 4, 5].map((n) => `<button data-conf="${t.n}:${n}" class="${level >= n ? "on" : ""}" aria-label="Confidence ${n} of 5: ${CONF_LABELS[n]}" title="${CONF_LABELS[n]}"></button>`).join("");
    const anchor = focus.map((sp) => `<div class="refline">${refLink(B.ref(sp[0], sp[1]))}</div>${verseLines(sp[0], sp[1], { hl: t.hl, noTk: true })}`).join("");
    const ar = also.map((x) => { const sp = B.spanOf(x); let all = true; for (let k = sp[0]; k <= sp[1]; k++) if (!inP2.has(k)) all = false; return `${refLink(x)}${all ? "<i>· in Part 2</i>" : ""}`; }).join(" ");
    return `<article class="card tk3" style="${partStyle(pi)}" data-t="${t.n}" id="t${t.n}"><div class="hd"><div class="tt"><span class="num">${t.n}</span><div><h3>${E(t.title)}</h3></div></div>
<p class="desc">${E(t.desc || "")}</p><div class="conf" data-confrow="${t.n}"><span class="lbl">Confidence</span>${dots}<span class="say">${level ? CONF_LABELS[level] : ""}</span></div></div>
<button class="mini recall-btn" data-act="reveal">Show it</button>
${anchor ? `<div class="anchor">${anchor}</div>` : ""}${ar ? `<div class="also"><b>ALSO READ</b>${ar}</div>` : ""}</article>`;
  }

  function secTakeaways() {
    const s = S(), tk = B.spec.takeaways, filt = s.ui.tf || "all";
    const pass = (t) => { const c = s.conf[t.n] || 0; return filt === "all" ? true : filt === "none" ? !c : filt === "weak" ? c > 0 && c <= 2 : c >= 3; };
    let list = tk.filter(pass);
    if (s.ui.weakFirst) list = list.slice().sort((a, b) => (s.conf[a.n] || 0) - (s.conf[b.n] || 0));
    const f = (k, l) => `<button class="chip" aria-pressed="${filt === k}" data-tf="${k}">${l}</button>`;
    let pat = "";
    const p = B.spec.pattern;
    if (p && filt === "all") {
      const nr = (p.note_refs || []).map((x) => B.spanOf(x)).filter(Boolean);
      const fr = p.focus ? p.focus.map((x) => B.spanOf(x)).filter(Boolean) : (nr.length && nr.reduce((a, sp) => a + B.words(sp), 0) <= 70 ? nr : []);
      const cov = new Set(); fr.forEach((sp) => { for (let k = sp[0]; k <= sp[1]; k++) cov.add(k); });
      const all = [...p.chips.flatMap((c) => c.refs), ...(p.note_refs || [])];
      const also = all.filter((x) => { const sp = B.spanOf(x); if (!sp) return false; for (let k = sp[0]; k <= sp[1]; k++) if (!cov.has(k)) return true; return false; });
      pat = `<article class="card tk3 patt" style="--a:#8a4b00"><div class="hd"><div class="eyebrow" style="color:var(--amber)">${/^Arc/.test(p.title) ? "Arc" : "Pattern"}</div><h3>${E(p.title.replace(/^(Pattern|Arc) to spot:\s*/, ""))}</h3></div>${fr.length ? `<div class="anchor">${fr.map((sp) => `<div class="refline">${refLink(B.ref(sp[0], sp[1]))}</div>${verseLines(sp[0], sp[1], { noTk: true })}`).join("")}</div>` : ""}${also.length ? `<div class="also"><b>ALSO READ</b>${also.map((x) => refLink(x)).join(" ")}</div>` : ""}</article>`;
    }
    return `<section class="sec ${s.ui.recallT ? "recallmode" : ""}" id="s-takeaways"><div class="pagehead"><div><div class="eyebrow">Part 3</div><h2>Key takeaways</h2><p>Each card states the lesson with its anchor verse. Longer passages are listed under Also read. Rate how well you could explain each one, then work on the weakest.</p></div>
<div class="toolbar noprint"><button class="btn" aria-pressed="${!!s.ui.recallT}" data-act="recallT" title="Hide the text so you have to remember it first">Recall mode</button><button class="btn" aria-pressed="${!!s.ui.weakFirst}" data-act="weakFirst">Weakest first</button></div></div>
<div class="toolbar noprint filters" style="margin-bottom:14px">${f("all", "All " + tk.length)}${f("none", "Not rated")}${f("weak", "Lost / shaky")}${f("good", "Getting there or better")}</div>
<div class="tgrid">${list.map((t, i) => takeawayCard(t, i)).join("")}${pat}</div>${list.length ? "" : '<p style="color:var(--mute)">Nothing here yet.</p>'}</section>`;
  }

  function secKeylines() {
    const sp = B.spec, s = S();
    const rows = sp.key_lines.map((k) => `<div class="klr"><div>${refLink(k.ref)}</div><div class="q"><span class="txt">“${E(k.quote)}”</span><button class="cover noprint" data-act="reveal">Show the line</button></div><div class="why">${E(k.why || "")}</div></div>`).join("");
    const p = sp.pattern;
    const pat = p ? `<div class="card pattern"><div class="eyebrow" style="color:var(--amber)">${/^Arc/.test(p.title) ? "Arc to spot" : "Pattern to spot"}</div><h3>${E(p.title.replace(/^(Pattern|Arc) to spot:\s*/, ""))}</h3><div class="pchips">${p.chips.map((c) => `<div class="pchip"><b>${E(c.bold)}</b>${E(c.line || "")}<br>${(c.refs || []).map((r) => refLink(r)).join(" ")}</div>`).join("")}</div>${p.note ? `<div class="pnote">${E(p.note)} ${(p.note_refs || []).map((r) => refLink(r)).join(" ")}</div>` : ""}</div>` : "";
    const ex = (sp.extras || []).map((x) => `<div class="card extra"><h3>${E(x.title)}</h3><ul>${x.bullets.map((b) => `<li>${rich(b)}</li>`).join("")}</ul></div>`).join("");
    const qs = (sp.questions || []).map((q, i) => `<label for="q${i}">${i + 1}. ${E(q)}</label><textarea id="q${i}" data-k="ans.q.${i}" placeholder="Your thoughts (saved on this computer)"></textarea>`).join("");
    return `<section class="sec ${s.ui.recallK ? "recallmode" : ""}" id="s-keylines"><div class="pagehead"><div><div class="eyebrow">Part 4</div><h2>Lines worth remembering</h2><p>Read each line aloud. In recall mode, try to say it before you reveal it.</p></div>
<div class="toolbar noprint"><button class="btn" aria-pressed="${!!s.ui.recallK}" data-act="recallK">Recall mode</button></div></div>
<div class="card kl">${rows}</div><div style="height:14px"></div>${pat}<div class="extras">${ex}</div>
<div class="card qs"><h3>Questions to think about</h3>${qs}</div></section>`;
  }

  function secRecall() {
    const sp = B.spec;
    const dump = sp.events.map((p, i) => `<div style="${partStyle(i)}"><div class="eyebrow">${roman(i)} · ${E(p.chapters || "")}</div><textarea data-k="ans.dump.${i}" placeholder="Who, where, what God does…"></textarea><button class="mini noprint" data-act="cmp" data-part="${i}">Compare with Part 1</button><div class="cmp" hidden>${p.summary ? `<b>${E(p.summary)}</b>` : ""}<ul>${p.rows.map((r) => `<li><b>${E(r.ch)}</b> ${rich(r.text)}</li>`).join("")}</ul></div></div>`).join("");
    const oia = [["OBSERVE", "What stood out? Repeated words, people, places.", "o"], ["INTERPRET", "What did it mean to its first readers?", "i"], ["APPLY", "What will I do, change or pray this week?", "a"]].map(([a, b, k]) => `<div><label for="oia${k}">${a}<span>${b}</span></label><textarea id="oia${k}" data-k="ans.oia.${k}"></textarea></div>`).join("");
    const qa = (sp.recall && sp.recall.qa) || [];
    const printQa = qa.length ? `<div class="printonly card rc"><h3>Questions from memory</h3><ol class="pq">${qa.map((x) => `<li>${E(x.q)}<span class="ln"></span><span class="ln"></span></li>`).join("")}</ol><p class="pk"><b>Answers:</b> ${qa.map((x, i) => `${i + 1}. ${E(x.a)}${x.ref ? ` (${E(x.ref)})` : ""}`).join(" &nbsp; ")}</p></div>` : "";
    return `<section class="sec" id="s-recall"><div class="pagehead"><div><div class="eyebrow">Part 5</div><h2>Test yourself</h2><p>Answer from memory first; checking comes last. A wrong answer still strengthens what you remember.</p></div>
<div class="toolbar noprint"><button class="btn" data-act="clearAnswers">Clear answers</button></div></div>
<div class="card quizbox noprint" id="rquiz"></div>
${printQa}
<div class="r5"><div class="card rc full"><h3>Brain dump</h3><div class="sub">Who · where · what God does, in your own words.</div><div class="dump">${dump}</div></div>
<div class="card rc full"><h3>Observe · Interpret · Apply</h3><div class="sub">Pick one passage you read this week.</div><input class="txt" data-k="ans.oia.p" placeholder="Passage (e.g. 3:1–15)" style="margin-bottom:10px"><div class="oia">${oia}</div></div></div></section>`;
  }

  // ------------------------------------------------------------------ the reading page: one chapter at a time, plain text
  const bookLabel = (slug, ch) => { const s = BOOKS[slug].spec; return s.chapters === 1 ? s.book : `${s.book} ${ch}`; };
  /** where the previous / next buttons lead: the neighbouring chapter, or the neighbouring book at its last / first chapter */
  function readNeighbours(ch, n) {
    const idx = slugs.indexOf(cur), out = { prev: null, next: null };
    if (ch > 1) out.prev = { href: `#${cur}-read-${ch - 1}`, label: bookLabel(cur, ch - 1), book: false };
    else if (idx > 0) { const p = slugs[idx - 1], c = BOOKS[p].spec.chapters; out.prev = { href: `#${p}-read-${c}`, label: bookLabel(p, c), book: true }; }
    if (ch < n) out.next = { href: `#${cur}-read-${ch + 1}`, label: bookLabel(cur, ch + 1), book: false };
    else if (idx < slugs.length - 1) { const x = slugs[idx + 1]; out.next = { href: `#${x}-read-1`, label: bookLabel(x, 1), book: true }; }
    return out;
  }
  function secRead() {
    const sp = B.spec, n = lastChapter(), own = BS.chapterOwner(sp), lines = store.rdv === "l", multi = sp.events.length > 1;
    const ch = Math.min(Math.max(+S().ui.rdch || 1, 1), n);
    S().ui.rdch = ch;
    if (store.pos && store.pos.s === cur && store.pos.t === "read") store.pos.c = ch;
    const o = own[ch] ?? 0, part = multi && sp.events[o] ? sp.events[o] : null;
    const startsPart = part && (ch === 1 || (own[ch - 1] ?? 0) !== o);
    const pname = part ? BS.plain(part.title).replace(/^Part [IVX]+ · /, "") : "";
    const vs = B.vs.filter((v) => v.c === ch);
    const text = lines
      ? `<div class="rlines">${vs.map((v) => `<p class="rl"><b class="vn">${v.v}</b><span>${E(v.t)}</span></p>`).join("")}</div>`
      : `<p class="rtext">${vs.map((v) => `${v.v === 1 ? "" : `<sup class="vn">${v.v}</sup>`}${E(v.t)} `).join("")}</p>`;
    const nb = readNeighbours(ch, n);
    const btn = (x, dir) => x
      ? `<a class="rnb ${dir}" href="${x.href}" rel="${dir}"><span class="ra" aria-hidden="true">${dir === "prev" ? "‹" : "›"}</span><span class="rl2"><small>${dir === "prev" ? "Previous" : "Next"}${x.book ? " book" : ""}</small><b>${E(x.label)}</b></span></a>`
      : `<span class="rnb ${dir} off"><span class="ra" aria-hidden="true">${dir === "prev" ? "‹" : "›"}</span><span class="rl2"><small>${dir === "prev" ? "Start of the Bible" : "End of the Bible"}</small><b>—</b></span></span>`;
    const opts = Array.from({ length: n }, (_, i) => `<option value="${i + 1}" ${i + 1 === ch ? "selected" : ""}>${i + 1}</option>`).join("");
    const fin = !!cardsState().fin[cur];
    const end = ch === n ? `<div class="rend"><div class="rorn" aria-hidden="true">· · ·</div><b>End of ${E(sp.book)}</b><div class="ractions"><button class="cta" data-act="rfin" aria-pressed="${fin}">${fin ? "Marked finished ✓" : "Mark as finished"}</button><a class="cta ghost" href="#${cur}-recall">Test yourself</a></div></div>` : "";
    return `<section class="sec rd${lines ? " lines" : ""}" id="s-read" data-c="${ch}">
<div class="rbar noprint"><a class="rback" href="#${cur}-start">‹ ${E(sp.book)}</a>${n > 1 ? `<label class="rjump"><span>Chapter</span><select data-rjump aria-label="Jump to a chapter">${opts}</select></label>` : ""}<span class="rsp"></span><button class="ib" data-act="rmode" aria-pressed="${lines}" title="${lines ? "Switch to flowing paragraphs" : "Switch to one verse per line"}" aria-label="Verse layout"><svg viewBox="0 0 24 24" aria-hidden="true">${lines ? '<path d="M4 6h16M4 10h16M4 14h16M4 18h10"/>' : '<path d="M4 7h16M4 12h16M4 17h9"/>'}</svg></button><button class="ib" data-act="ts" data-d="cycle" aria-label="Change text size" title="Text size">Aa</button></div>
<article class="rdoc">${ch === 1 ? `<header class="rhead"><div class="eyebrow">King James Version</div><h1>${E(sp.book)}</h1>${sp.tagline ? `<p>${E(sp.tagline)}</p>` : ""}</header>` : ""}
${startsPart ? `<div class="rpart" style="${partStyle(o)}"><span>${roman(o)} · ${E(part.chapters || "")}</span><b>${E(pname)}</b>${part.summary ? `<p>${E(part.summary)}</p>` : ""}</div>` : ""}
<section class="rch" id="rc${ch}"><h3 class="rchn">${n > 1 ? `<small>Chapter</small>${ch}<em>of ${n}</em>` : E(sp.book)}</h3>${part && !startsPart ? `<div class="rin" style="${partStyle(o)}">${roman(o)} · ${E(pname)}</div>` : ""}${text}</section>
${end}
<nav class="rnav noprint" aria-label="Chapters">${btn(nb.prev, "prev")}${btn(nb.next, "next")}</nav></article></section>`;
  }

  const SECTIONS = { start: secStart, events: secEvents, passages: secPassages, takeaways: secTakeaways, keylines: secKeylines, recall: secRecall, read: secRead };

  // ------------------------------------------------------------------ render
  function model(slug) {
    if (!models[slug]) { const b = BOOKS[slug]; models[slug] = BS.make(b.spec, b.kjv); }
    return models[slug];
  }
  const BANNER = { events: ["Part 1", "Key events"], passages: ["Part 2", "Passages in the KJV"], takeaways: ["Part 3", "Key takeaways"], keylines: ["Part 4", "Lines worth remembering"], recall: ["Part 5", "Test yourself"], read: ["Reading", "The full text"] };
  /** the landscape above the reading sheet: a full hero on Start, a slim banner on every other tab */
  function headHtml(kind) {
    const sp = B.spec, seed = sp.number || 1;
    if (tab === "start") {
      return `<div class="scenehero">${BSScene.svg(kind, seed, false, B.spec.motif)}<div class="hero-in"><div class="eyebrow">Book ${BS.CANON.indexOf(sp.book) + 1 || sp.number} of 66 · ${sp.chapters} chapters</div><h1>${E(sp.book)}</h1><p class="tagline">${E(sp.tagline || "")}</p>
<div class="ctas"><a class="cta" href="#" data-go="events">Start with the story</a><a class="cta ghost" href="#" data-go="recall">Test yourself</a></div></div></div>`;
    }
    const [part, title] = BANNER[tab];
    return `<div class="banner">${BSScene.svg(kind, seed, true, B.spec.motif)}<div><div class="eyebrow">${part} · ${E(sp.book)}</div><h2>${title}</h2></div></div>`;
  }
  function render(keepScroll) {
    B = model(cur);
    const y = window.scrollY;
    const html = printing ? TABS.map((t) => SECTIONS[t[0]]()).join("") : SECTIONS[tab]();
    const kind = B.spec.scene || BSScene.KINDS[((B.spec.number || 1) - 1) % BSScene.KINDS.length];
    document.documentElement.dataset.scene = kind; document.documentElement.dataset.ptab = tab;
    $("#main").innerHTML = (printing ? "" : headHtml(kind)) + `<div class="paper">${html}</div>`;
    document.title = `${B.spec.book} · ${tab === "read" ? "Read" : (TABS.find((t) => t[0] === tab) || TABS[0])[2]}`;
    $$("#tabs button,#bottomnav button").forEach((b) => b.setAttribute("aria-current", b.dataset.tab === tab ? "page" : "false"));
    markBook();
    post();
    window.scrollTo(0, keepScroll ? y : 0);
  }
  /** after each render: put saved values back into inputs, re-apply check marks */
  function post() {
    const s = S();
    $$("[data-k]").forEach((el) => { const v = getp(s, el.dataset.k); if (v != null) el.value = v; });
    if ($("#s-recall")) BSViews.mountRecall(cur);
  }

  // ------------------------------------------------------------------ progress counters updated in place
  function refreshPassageCounts() {
    const s = S(), groups = getGroups();
    for (const g of groups) { const el = $(`[data-pcount="${g.part}"]`); if (el) el.textContent = `${g.items.filter((it) => s.read[passId(g.part, it)]).length} of ${g.items.length} read`; }
  }

  // ------------------------------------------------------------------ reader drawer
  let dr = null;
  function openReader(i0, i1, title, a = 0, b = 0) {
    dr = { i0, i1, title, a, b };
    paintReader();
    $("#drawer").hidden = false; $("#scrim").hidden = false;
  }
  function paintReader() {
    const { i0, i1, a, b } = dr;
    const lo = Math.max(0, i0 - a), hi = Math.min(B.vs.length - 1, i1 + b);
    const first = B.vs[i0], last = B.vs[i1];
    const nextCh = i1 + 1 < B.vs.length ? B.vs[i1 + 1].c : null, prevCh = i0 > 0 ? B.vs[i0 - 1].c : null;
    $("#drawer").innerHTML = `<div class="grab" aria-hidden="true"></div><header><h2>${E(dr.title || B.spec.book + " " + B.ref(i0, i1))}</h2><button class="ib" data-act="ts" data-d="cycle" aria-label="Change text size" title="Text size">Aa</button><button class="ib" data-act="closeReader" aria-label="Close">✕</button></header>
<div class="dbody">${verseLines(lo, Math.min(hi, lo + 260), { ctx: a || b ? [i0, i1] : null })}</div>
<div class="dnav"><button class="mini" data-act="ctxBefore" ${i0 - a <= 0 ? "disabled" : ""}>↑ 5 verses before</button><button class="mini" data-act="ctxAfter" ${i1 + b >= B.vs.length - 1 ? "disabled" : ""}>5 verses after ↓</button>${prevCh ? `<button class="mini" data-chap="${prevCh}-${prevCh}">‹ Chapter ${prevCh}</button>` : ""}${nextCh ? `<button class="mini" data-chap="${nextCh}-${nextCh}">Chapter ${nextCh} ›</button>` : ""}</div>`;
    $("#drawer .dbody").scrollTop = 0; $("#drawer").style.setProperty("--dp", "0%");
  }
  function closeReader() { dr = null; $("#drawer").hidden = true; $("#scrim").hidden = true; }
  function openRef(ref) {
    const sp = B.spanOf(ref); if (!sp) return toast("Reference not found: " + ref);
    openReader(sp[0], sp[1], B.spec.book + " " + ref);
  }
  function openChapters(spec) {
    const [a, b] = spec.split("-").map(Number);
    const i0 = B.vs.findIndex((v) => v.c === a), i1 = (() => { for (let i = B.vs.length - 1; i >= 0; i--) if (B.vs[i].c === b) return i; return -1; })();
    if (i0 >= 0 && i1 >= 0) { openReader(i0, i1, B.spec.book + (a === b ? " " + a : ` ${a}–${b}`)); }
  }

  // ------------------------------------------------------------------ search
  function openSearch(q) {
    q = q.trim();
    if (q.length < 2) return;
    const low = q.toLowerCase(), esc = (t) => E(t).replace(new RegExp(E(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), (m) => `<mark>${m}</mark>`);
    const hits = []; for (let i = 0; i < B.vs.length && hits.length < 120; i++) if (B.vs[i].t.toLowerCase().includes(low)) hits.push(i);
    const sp = B.spec;
    const people = sp.people.filter((x) => (x.name + " " + x.rel + " " + x.known).toLowerCase().includes(low));
    const tks = sp.takeaways.filter((t) => (t.title + " " + t.desc).toLowerCase().includes(low));
    const kls = sp.key_lines.filter((k) => (k.quote + " " + k.why).toLowerCase().includes(low));
    let h = `<header><h2>Search: “${E(q)}”</h2><button class="ib" data-act="closeReader" aria-label="Close">✕</button></header><div class="dbody">`;
    if (people.length) h += `<div class="dgroup">People</div>` + people.map((x) => `<button class="hit" data-go="events" data-person="${E(x.name)}"><b>${E(x.name)}</b>${E(x.rel)}</button>`).join("");
    if (tks.length) h += `<div class="dgroup">Takeaways</div>` + tks.map((t) => `<button class="hit" data-go="takeaways" data-n="${t.n}"><b>T${t.n}</b>${esc(t.title)}</button>`).join("");
    if (kls.length) h += `<div class="dgroup">Key lines</div>` + kls.map((k) => `<button class="hit" data-ref="${E(k.ref)}"><b>${E(k.ref)}</b>${esc(k.quote)}</button>`).join("");
    h += `<div class="dgroup">Verses ${hits.length >= 120 ? "(first 120)" : "(" + hits.length + ")"}</div>` + (hits.length ? hits.map((i) => `<button class="hit" data-ref="${B.vs[i].c}:${B.vs[i].v}"><b>${B.vs[i].c}:${B.vs[i].v}</b>${esc(B.vs[i].t)}</button>`).join("") : '<p style="color:var(--mute)">No verse contains that.</p>');
    $("#drawer").innerHTML = h + "</div>"; dr = null;
    $("#drawer").hidden = false; $("#scrim").hidden = false;
  }

  // ------------------------------------------------------------------ navigation
  function go(slug, t) {
    if (slug && BOOKS[slug]) cur = slug;
    if (t && SECTIONS[t]) tab = t;
    const h = `#${cur}-${tab}`;
    if (location.hash !== h) location.hash = h; else render();
  }
  const VIEW_RE = /^#\/?(today|scores|quiz|review|timeline|settings)$/;
  function fromHash() {
    const vm = VIEW_RE.exec(location.hash);
    const m = /^#\/?([a-z0-9]+)[\/-]([a-z]+)/.exec(location.hash);
    closeReader();
    if (vm) return showView(vm[1]);
    if (m && BOOKS[m[1]]) {
      view = ""; delete document.documentElement.dataset.view; setNav(false);
      cur = m[1]; tab = SECTIONS[m[2]] ? m[2] : "start";
      store.last = cur;
      if (tab === "read") { const rm = /^#\/?[a-z0-9]+[\/-]read[\/-](\d+)/.exec(location.hash); if (rm) S().ui.rdch = +rm[1]; }
      if (tab === "read") store.pos = { s: cur, t: "read", y: 0, c: +S().ui.rdch || 1 };
      else if (tab !== "recall") store.pos = { s: cur, t: tab, y: 0 };
      else if (!store.pos || store.pos.s !== cur || store.pos.t === "recall") store.pos = { s: cur, t: "start", y: 0 };
      save();
      render(); if (pendingY != null) { window.scrollTo(0, pendingY); pendingY = null; }
      return;
    }
    showView("today");
  }
  /** the whole-Bible pages: Today, Daily review, Timeline */
  function showView(name, keepScroll) {
    view = name; document.documentElement.dataset.view = name;
    const pos = store.pos && BOOKS[store.pos.s] ? store.pos.s : slugs[0];
    const sp = BOOKS[pos].spec;
    document.documentElement.dataset.scene = sp.scene || BSScene.KINDS[((sp.number || 1) - 1) % BSScene.KINDS.length];
    const y = window.scrollY;
    const eyebrow = name === "today" ? new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }) : name === "settings" ? "Preferences" : name === "scores" ? "Your progress" : "Whole Bible";
    $("#main").innerHTML = `<div class="banner">${BSScene.svg(document.documentElement.dataset.scene, sp.number || 1, true, sp.motif)}<div><div class="eyebrow">${E(eyebrow)}</div><h2>${E(BSViews.title(name))}</h2></div></div><div class="paper">${BSViews.page(name)}</div>`;
    document.title = BSViews.title(name) + " · Bible Study";
    setNav(true);
    $("#booklabel").textContent = "Books";
    $$("#bookpanel .bk").forEach((b) => b.classList.remove("cur"));
    window.scrollTo(0, keepScroll ? y : 0);
  }
  function scrollTo(sel) { const el = $(sel); if (el) { el.scrollIntoView({ block: "start", behavior: "smooth" }); el.animate([{ outline: "3px solid var(--accent)" }, { outline: "3px solid transparent" }], { duration: 1400 }); } }

  // ------------------------------------------------------------------ events
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-ref],[data-chap],[data-go],[data-book],[data-conf],[data-act],[data-tf],[data-tab]");
    if (!t) return;
    const d = t.dataset;
    if (d.ref) { e.preventDefault(); e.stopPropagation(); return openRef(d.ref); }
    if (d.chap) { e.preventDefault(); return openChapters(d.chap); }
    if (d.tab) return go(null, d.tab);
    if (d.book) return go(d.book, "start");
    if (d.go) {
      e.preventDefault(); const was = tab; closeReader();
      go(null, d.go);
      setTimeout(() => {
        if (d.part !== undefined) scrollTo("#ev" + d.part);
        if (d.n) scrollTo("#t" + d.n);
        if (d.person) { const f = $("#pfilter"); if (f) { f.value = d.person; f.dispatchEvent(new Event("input")); } }
      }, was === d.go ? 0 : 60);
      return;
    }
    if (d.conf) {
      const [n, lv] = d.conf.split(":").map(Number), s = S();
      if (s.conf[n] === lv) delete s.conf[n]; else s.conf[n] = lv; save(); tick();
      const row = $(`[data-confrow="${n}"]`), cur_ = s.conf[n] || 0;
      $$("button", row).forEach((b, i) => b.classList.toggle("on", cur_ >= i + 1));
      $(".say", row).textContent = cur_ ? CONF_LABELS[cur_] : "";
      return;
    }
    if (d.tf) { S().ui.tf = d.tf; save(); return render(true); }
    switch (d.act) {
      case "closeReader": return closeReader();
      case "ctxBefore": dr.a += 5; return paintReader();
      case "ctxAfter": dr.b += 5; return paintReader();
      case "expandAll": return $$(".pass").forEach((p) => (p.open = true));
      case "collapseAll": return $$(".pass").forEach((p) => (p.open = false));
      case "hideRead": S().ui.hideRead = !S().ui.hideRead; save(); return $("#s-passages").classList.toggle("hidden-read", !!S().ui.hideRead), t.setAttribute("aria-pressed", !!S().ui.hideRead);
      case "recallT": S().ui.recallT = !S().ui.recallT; save(); return render(true);
      case "recallK": S().ui.recallK = !S().ui.recallK; save(); return render(true);
      case "weakFirst": S().ui.weakFirst = !S().ui.weakFirst; save(); return render(true);
      case "reveal": return t.closest(".tk3,.klr").classList.add("shown");
      case "cmp": { const c = t.nextElementSibling; c.hidden = !c.hidden; t.textContent = c.hidden ? "Compare with Part 1" : "Hide comparison"; return; }
      case "clearAnswers": if (twice(t, "clear answers")) { const s = S(); s.ans = {}; s.chk = {}; save(); render(true); } return;
      case "startToday": { const dt = new Date(); S().log.start = ymd(new Date(dt.getTime() - dt.getTimezoneOffset() * 60000)); save(); return render(true); }
      case "ts": { const i = Number.isInteger(store.ts) ? store.ts : 1; store.ts = d.d === "cycle" ? (i + 1) % 4 : Math.min(3, Math.max(0, i + Number(d.d))); save(); applySize(); return toast("Text size " + ["small", "normal", "large", "extra large"][store.ts]); }
      case "tsset": store.ts = +d.i; save(); applySize(); return BSViews.settingsRefresh();
      case "readbook": S().ui.rdch = +t.dataset.ch || 1; save(); location.hash = `#${cur}-read-${S().ui.rdch}`; return;
      case "rmode": store.rdv = store.rdv === "l" ? "p" : "l"; save(); return render(true);
      case "rfin": { const c = cardsState(); if (c.fin[cur]) delete c.fin[cur]; else c.fin[cur] = 1; save(); render(true); const f = BSViews.checkAch(); if (f.length) toast("Unlocked: " + f.join(", ")); return; }
      case "wake": return setWake(!store.wake);
      case "print": return doPrint();
    }
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.read) {
      const s = S(), id = t.dataset.read; if (t.checked) s.read[id] = 1; else delete s.read[id]; save(); tick(12);
      t.closest(".pass").classList.toggle("read", t.checked); refreshPassageCounts(); return;
    }
    if (t.dataset.log !== undefined) { const s = S(); s.log.done[+t.dataset.log] = t.checked; save(); return render(true); }
    if (t.id === "logstart") { S().log.start = t.value; save(); return render(true); }
    if (t.hasAttribute("data-rjump")) { location.hash = `#${cur}-read-${+t.value}`; return; }
    if (t.hasAttribute("data-rbsel")) { const ch = +t.value; S().ui.rdch = ch; save(); const b = $('[data-act="readbook"]'); if (b) { b.dataset.ch = ch; b.textContent = ch > 1 ? `Continue · chapter ${ch}` : "Start at chapter 1"; } return; }
    if (t.dataset.fin !== undefined) { const c = cardsState(); if (t.checked) c.fin[cur] = 1; else delete c.fin[cur]; save(); if (t.checked) { const f = BSViews.checkAch(); if (f.length) toast("Unlocked: " + f.join(", ")); } return; }
  });
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset.k && t.dataset.mi === undefined) {
      setp(S(), t.dataset.k, t.value);
    }
    if (t.id === "pfilter") { const q = t.value.trim().toLowerCase(); $$(".person").forEach((p) => (p.hidden = q && !p.dataset.name.includes(q))); }
    if (t.id === "q") { clearTimeout(input_t); input_t = setTimeout(() => (t.value.trim().length >= 2 ? openSearch(t.value) : 0), 280); }
  });
  let input_t = 0;
  $("#scrim").addEventListener("click", closeReader);
  document.addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (e.key === "Escape") closeReader();
    if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && tab === "read" && !view && !e.metaKey && !e.ctrlKey && !e.altKey && !/^(input|textarea|select)$/i.test((e.target.tagName || ""))) { const l = $(e.key === "ArrowLeft" ? ".rnb.prev[href]" : ".rnb.next[href]"); if (l) { e.preventDefault(); location.hash = l.getAttribute("href"); } }
    if (e.key === "/" && !typing) { e.preventDefault(); $("#q").focus(); $("#q").select(); }
  });
  // theme: auto (follow the system) -> light -> dark
  const MODES = ["auto", "light", "dark"], ICONS = { auto: "◐", light: "☀", dark: "☾" };
  function applyTheme() {
    const m = MODES.includes(store.theme) ? store.theme : "auto";
    if (m === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = m;
    const dark = m === "dark" || (m === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
    let tc = document.querySelector('meta[name="theme-color"]:not([media])'); if (!tc) { tc = document.createElement("meta"); tc.name = "theme-color"; document.head.appendChild(tc); }
    tc.content = dark ? "#191c24" : "#fffdf8";
    const b = $("#theme"); b.textContent = ICONS[m]; b.title = "Theme: " + m + " (click to change)"; b.setAttribute("aria-label", "Theme: " + m + ". Click to change.");
  }
  $("#theme").addEventListener("click", () => { const m = MODES.includes(store.theme) ? store.theme : "auto"; store.theme = MODES[(MODES.indexOf(m) + 1) % 3]; save(); applyTheme(); toast("Theme: " + store.theme); });
  const SIZES = [0.9, 1, 1.12, 1.25];
  function applySize() { const i = Number.isInteger(store.ts) ? Math.min(3, Math.max(0, store.ts)) : 1; document.documentElement.style.setProperty("--ts", SIZES[i]); }
  // thin reading-progress line (page) and in the reader sheet
  const bar = $("#rprog");
  window.addEventListener("scroll", () => { const h = document.documentElement.scrollHeight - innerHeight; bar.style.width = (h > 0 ? Math.min(100, (scrollY / h) * 100) : 0) + "%"; }, { passive: true });
  $("#drawer").addEventListener("scroll", (e) => { const b = e.target; if (b.classList && b.classList.contains("dbody")) { const h = b.scrollHeight - b.clientHeight; $("#drawer").style.setProperty("--dp", (h > 0 ? (b.scrollTop / h) * 100 : 0) + "%"); } }, true);
  // swipe the reader sheet down to close it (phones)
  let sy = null;
  $("#drawer").addEventListener("touchstart", (e) => { const body = $("#drawer .dbody"); if (e.target.closest(".grab,header") || (body && body.scrollTop <= 0 && e.target.closest(".dbody"))) sy = e.touches[0].clientY; else sy = null; }, { passive: true });
  $("#drawer").addEventListener("touchmove", (e) => { if (sy === null) return; const dy = e.touches[0].clientY - sy; if (dy > 0 && matchMedia("(max-width:720px)").matches) $("#drawer").style.transform = `translateY(${dy}px)`; }, { passive: true });
  $("#drawer").addEventListener("touchend", (e) => { if (sy === null) return; const dy = e.changedTouches[0].clientY - sy; $("#drawer").style.transform = ""; if (dy > 90 && matchMedia("(max-width:720px)").matches) closeReader(); sy = null; });
  let wake = null;
  async function setWake(on) {
    try { if (on) wake = await navigator.wakeLock.request("screen"); else if (wake) { await wake.release(); wake = null; } store.wake = on; save(); const b = $('[data-act="wake"]'); if (b) b.setAttribute("aria-pressed", on); toast(on ? "Screen will stay on while you read" : "Screen can sleep again"); }
    catch (e) { store.wake = false; toast("This browser can't keep the screen on"); }
  }
  document.addEventListener("visibilitychange", () => { if (store.wake && document.visibilityState === "visible" && !wake && "wakeLock" in navigator) navigator.wakeLock.request("screen").then((l) => (wake = l)).catch(() => {}); });
  window.addEventListener("hashchange", fromHash);
  window.addEventListener("afterprint", () => { if (printing) { printing = false; render(true); } });

  function doPrint() { printing = true; render(true); setTimeout(() => window.print(), 80); }
  // two taps instead of confirm(): works in every browser, and is gentler on a phone
  function twice(el, what) {
    if (el.dataset.armed) { delete el.dataset.armed; el.textContent = el._t; return true; }
    el._t = el.textContent; el.dataset.armed = "1"; el.textContent = "Tap again to " + what;
    setTimeout(() => { if (el.dataset.armed) { delete el.dataset.armed; el.textContent = el._t; } }, 4000);
    return false;
  }
  // ------------------------------------------------------------------ boot
  if (!slugs.length) { $("#main").innerHTML = "<p>No books found. Run <code>node tools/build.mjs</code>.</p>"; return; }
  applyTheme(); applySize();
  if (!("wakeLock" in navigator)) $('[data-act="wake"]').remove(); else if (store.wake) $('[data-act="wake"]').setAttribute("aria-pressed", "true");
  // ---- book picker: a wide panel grouped by testament and kind of book
  // each testament is a list of columns; each column a list of [heading, first book no., last book no.]
  const GROUPS = [
    ["Old Testament", [
      [["Law", 1, 5], ["History", 6, 14]],
      [["History · cont.", 15, 17], ["Wisdom & Poetry", 18, 22], ["Major Prophets", 23, 27]],
      [["Minor Prophets", 28, 39]]]],
    ["New Testament", [
      [["Gospels", 40, 43], ["History", 44, 44], ["Paul’s Letters", 45, 52]],
      [["Paul · cont.", 53, 57], ["General Letters", 58, 65], ["Prophecy", 66, 66]]]],
  ];
  const bySlug = (n) => slugs.find((s) => BOOKS[s].spec.number === n);
  $("#bookpanel").innerHTML = `<nav class="gl" aria-label="Whole Bible"><a href="#today">Today</a><a href="#scores">Scores</a><a href="#quiz">Self quiz</a><a href="#timeline">Timeline</a></nav>` + GROUPS.map(([tn, cols], gi) => `<section class="tst t${gi}"><h2>${tn}</h2><div class="cols c${cols.length}">${cols.map((cats) => `<div class="col">${cats.map(([cn, a, z]) => {
    const items = []; for (let n = a; n <= z; n++) { const s = bySlug(n); if (s) items.push(`<button type="button" class="bk" data-pick="${s}"><span>${E(BOOKS[s].spec.book)}</span><i>${BOOKS[s].spec.chapters}</i></button>`); }
    return items.length ? `<div class="cat"><h3>${cn}</h3>${items.join("")}</div>` : "";
  }).join("")}</div>`).join("")}</div></section>`).join("");
  function markBook() {
    $("#booklabel").textContent = view ? "Books" : B.spec.book;
    $$("#bookpanel .bk").forEach((b) => b.classList.toggle("cur", b.dataset.pick === cur));
  }
  function bookPanel(open) {
    const p = $("#bookpanel"); p.hidden = !open; $("#bookbtn").setAttribute("aria-expanded", open ? "true" : "false");
    if (open) { const c = p.querySelector(".cur"); if (c) c.scrollIntoView({ block: "nearest" }); }
  }
  $("#bookbtn").addEventListener("click", () => bookPanel($("#bookpanel").hidden));
  $("#bookpanel").addEventListener("click", (e) => { const b = e.target.closest("[data-pick]"); if (b) { bookPanel(false); go(b.dataset.pick, "start"); $("#bookbtn").focus(); } });
  document.addEventListener("pointerdown", (e) => { if (!$("#bookpanel").hidden && !e.target.closest(".bookpick")) bookPanel(false); });
  $("#bookpanel").addEventListener("click", (e) => { if (e.target.closest(".gl a")) bookPanel(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#bookpanel").hidden) { bookPanel(false); $("#bookbtn").focus(); } });
  const ICON = {
    start: '<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    events: '<circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><path d="M6 8v8M11 6h9M11 18h9M11 12h6"/>',
    passages: '<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5V19.5"/>',
    takeaways: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.7 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z"/>',
    keylines: '<path d="M9.5 7C6.5 8 4.5 10.3 4.5 14v3.5h5V12H7c.2-1.6 1.2-2.8 2.5-3.5zM19.5 7c-3 1-5 3.3-5 7v3.5h5V12H17c.2-1.6 1.2-2.8 2.5-3.5z"/>',
    recall: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/>',
  };
  const SHORT = { start: "Start", events: "Events", passages: "Passages", takeaways: "Takeaways", keylines: "Key lines", recall: "Recall" };
  const GICON = {
    today: '<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    review: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 10h8M8 14h5"/>',
    scores: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
    timeline: '<path d="M5 4v16M5 7h9M5 12h14M5 17h7"/><circle cx="5" cy="7" r="1.6"/><circle cx="5" cy="12" r="1.6"/><circle cx="5" cy="17" r="1.6"/>',
  };
  const GNAV = [["today", "Today"], ["scores", "Scores"], ["timeline", "Timeline"]];
  const bookNav = {
    bottom: TABS.map((t) => `<button data-tab="${t[0]}" aria-label="${t[2]}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[t[0]]}</svg><span>${SHORT[t[0]]}</span></button>`).join(""),
    top: TABS.map((t) => `<button data-tab="${t[0]}">${t[0] === "start" ? "" : `<span class="pn">${t[1].replace("Part ", "")}</span>`}${t[2]}</button>`).join(""),
  };
  const viewNav = {
    bottom: GNAV.map(([k, l]) => `<button data-link="#${k}" data-view="${k}" aria-label="${l}"><svg viewBox="0 0 24 24" aria-hidden="true">${GICON[k]}</svg><span>${l}</span></button>`).join(""),
    top: GNAV.map(([k, l]) => `<button data-link="#${k}" data-view="${k}">${l}</button>`).join(""),
  };
  function setNav(isView) {
    const n = isView ? viewNav : bookNav;
    if ($("#tabs").dataset.mode !== (isView ? "v" : "b")) { $("#tabs").innerHTML = n.top; $("#bottomnav").innerHTML = n.bottom; $("#tabs").dataset.mode = isView ? "v" : "b"; }
    if (isView) $$("#tabs button,#bottomnav button").forEach((b) => b.setAttribute("aria-current", b.dataset.view === view ? "page" : "false"));
    else $$("#tabs button,#bottomnav button").forEach((b) => b.setAttribute("aria-current", b.dataset.tab === tab ? "page" : "false"));
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-link]"); if (b) { e.preventDefault(); location.hash = b.dataset.link; } });
  // where you left off: remember the scroll position of the page you're reading
  let scrollT = 0;
  window.addEventListener("scroll", () => { if (view || printing) return; clearTimeout(scrollT); scrollT = setTimeout(() => { if (store.pos && tab !== "recall") { store.pos.y = Math.round(window.scrollY); save(); } }, 500); }, { passive: true });
  const started = (s) => { const b = store.books[s]; return !!b && (Object.keys(b.read || {}).length > 0 || Object.keys(b.conf || {}).length > 0); };
  function bookPct(slug) {
    if (!store.books[slug]) return 0;
    const sv = [cur, B]; cur = slug; B = model(slug);
    try { const st = stats(); const tot = st.items + st.tk; return tot ? Math.round((100 * (st.read + st.rated)) / tot) : 0; } finally { cur = sv[0]; B = sv[1]; }
  }
  // Where "Continue" lands: the saved place, unless that book is finished, then the next unfinished book (canon order) at its Start page.
  function isFinished(s) { return !!((store.cards && store.cards.fin && store.cards.fin[s]) || bookPct(s) >= 100); }
  function resume() {
    const p = store.pos && BOOKS[store.pos.s] ? store.pos : null;
    const base = p ? { ...p, t: p.t === "recall" ? "start" : p.t } : { s: slugs[0], t: "start", y: 0 };
    if (!isFinished(base.s)) return base;
    const i = slugs.indexOf(base.s), order = slugs.slice(i + 1).concat(slugs.slice(0, i));
    const nx = order.find((s) => !isFinished(s));
    return nx ? { s: nx, t: "start", y: 0, moved: base.s } : base;
  }
  window.BSViews.init({
    BOOKS, slugs, store: () => store, save, toast, pct: bookPct, started, view: () => view, cur: () => cur,
    refresh: (keep) => showView(view, keep),
    resume,
    continueReading() {
      const p = resume();
      pendingY = p.y || 0; const h = p.t === "read" ? `#${p.s}-read-${p.c || 1}` : `#${p.s}-${p.t}`;
      if (location.hash === h) fromHash(); else location.hash = h;
    },
  });
  setNav(false);
  fromHash();
})();
