/* Whole-Bible pages that sit beside the per-book tabs: Today, Self quiz, the card session, Settings and the Timeline.
   Also the card quiz inside each book's Recall tab. Loaded before app.js; app.js hands over a small API (window.BSViews.init). */
(() => {
  "use strict";
  const Cards = window.Cards;
  const $ = (s, r = document) => r.querySelector(s);
  const E = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const CAT_NAMES = ["Law", "History", "Wisdom & Poetry", "Major Prophets", "Minor Prophets", "Gospels", "History (Acts)", "Paul’s Letters", "General Letters", "Prophecy"];
  const TAB_NAMES = { start: "Start here", read: "Reading", events: "Part 1 · Events", passages: "Part 2 · Passages", takeaways: "Part 3 · Takeaways", keylines: "Part 4 · Key lines", };
  const SCOPES = [["finished", "Finished books only", "Books you’ve marked finished, or where every passage is read and every takeaway rated."], ["progressed", "Books I’ve started", "Finished books plus any you’ve begun: a passage read or a takeaway rated."], ["all", "All books", "Every book of the Bible."]];
  const SIZE_NAMES = ["Small", "Default", "Large", "Extra large"];
  const DAILY_N = 10;
  let api = null, ses = null, shownDay = 0;
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const day = () => Cards.dayNum();
  const C = () => Cards.state(api.store());
  const inCat = (a, z) => api.slugs.filter((s) => { const n = api.BOOKS[s].spec.number; return n >= a && n <= z; });

  // ---------------------------------------------------------------- which books are "finished" or "started"
  function status(slug) {
    const c = C();
    if (c.fin[slug] || api.pct(slug) >= 100) return "finished";
    return api.started(slug) ? "progressed" : "new";
  }
  const inScope = (slug, scope) => scope === "all" || (scope === "finished" ? status(slug) === "finished" : status(slug) !== "new");
  const scopeBooks = (scope = C().scope) => api.slugs.filter((s) => inScope(s, scope));

  // ---------------------------------------------------------------- scores and achievements
  const CAT_ACH = ["Finished all the Law", "Finished all the OT history books", "Finished Wisdom & Poetry", "Finished the Major Prophets", "Finished the Minor Prophets", "Finished all four Gospels", "Finished Acts", "Finished all of Paul’s letters", "Finished the General Letters", "Finished Revelation"];
  const CAT_DESC = ["Genesis to Deuteronomy.", "Joshua to Esther.", "Job to Song of Solomon.", "Isaiah to Daniel.", "Hosea to Malachi.", "Matthew to John.", "The book of Acts.", "Romans to Philemon.", "Hebrews to Jude.", "The book of Revelation."];
  const dateOf = (d) => new Date(d * 864e5 + new Date().getTimezoneOffset() * 60000);
  const fmtDay = (d, long) => dateOf(d).toLocaleDateString(undefined, long ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short" });
  function achievements() {
    const c = C(), tot = Cards.totals(c), fin = api.slugs.filter((s) => status(s) === "finished"), fs = new Set(fin);
    const out = [], add = (id, grp, name, desc, n, of) => out.push({ id, grp, name, desc, n: Math.min(n, of), of, done: n >= of, d: c.ach[id] || 0 });
    add("b1", "Reading", "First book finished", "Finish any one book.", fin.length, 1);
    [[5, "Five books finished"], [10, "Ten books finished"], [20, "Twenty books finished"], [33, "Half the Bible"]].forEach(([n, nm]) => add("b" + n, "Reading", nm, `Finish ${n} books.`, fin.length, n));
    Cards.CATS.forEach(([a, z], i) => { const bs = inCat(a, z); add("cat" + i, "Reading", CAT_ACH[i], CAT_DESC[i], bs.filter((s) => fs.has(s)).length, bs.length); });
    const ot = api.slugs.filter((s) => api.BOOKS[s].spec.number <= 39), nt = api.slugs.filter((s) => api.BOOKS[s].spec.number > 39);
    add("ot", "Reading", "Finished the Old Testament", "All 39 books.", ot.filter((s) => fs.has(s)).length, ot.length);
    add("nt", "Reading", "Finished the New Testament", "All 27 books.", nt.filter((s) => fs.has(s)).length, nt.length);
    add("bible", "Reading", "Finished the Bible", "All 66 books.", fin.length, api.slugs.length);
    [[10, "First ten answers"], [100, "100 questions answered"], [500, "500 questions answered"], [1000, "1,000 questions answered"]].forEach(([n, nm]) => add("a" + n, "Questions", nm, `Answer ${n.toLocaleString()} questions in total.`, tot.a, n));
    add("pd1", "Questions", "A perfect day", "Get all ten of a day’s questions right.", tot.perfect, 1);
    add("pd5", "Questions", "Five perfect days", "Five days with all ten right.", tot.perfect, 5);
    const best = Math.max(c.streak.best || 0, c.streak.last === day() || c.streak.last === day() - 1 ? c.streak.n : 0);
    [[3, "Three days running"], [7, "A full week"], [30, "Thirty days running"]].forEach(([n, nm]) => add("s" + n, "Questions", nm, `Finish the daily ten ${n} days in a row.`, best, n));
    add("acc", "Questions", "Sharp", `Over 100 answers at 80% or better (now ${tot.a ? tot.pct + "%" : "none yet"}).`, tot.a >= 100 && tot.pct >= 80 ? 1 : 0, 1);
    const w1 = Cards.span(c, 7, 0), w0 = Cards.span(c, 7, 7);
    add("rise", "Questions", "On the rise", "A week 10 points better than the week before (20+ answers each).", w1.a >= 20 && w0.a >= 20 && w1.pct - w0.pct >= 10 ? 1 : 0, 1);
    const pf = Object.keys(c.perf).filter((s) => api.BOOKS[s]);
    add("pb1", "Book quizzes", "Perfect a book quiz", "A round of 10+ questions on one book, all right.", pf.length, 1);
    add("pb5", "Book quizzes", "Five perfect books", "Perfect five different book quizzes.", pf.length, 5);
    add("allq", "Book quizzes", "The whole Bible at once", "Finish a self quiz with all 66 books chosen.", c.allq ? 1 : 0, 1);
    for (const s of pf) out.push({ id: "perf:" + s, grp: "Book quizzes", name: `Perfected the book of ${api.BOOKS[s].spec.book} quiz`, desc: "10+ questions, all right.", n: 1, of: 1, done: true, d: c.ach["perf:" + s] || c.perf[s] });
    return out;
  }
  /** stamp any newly earned achievements with today's date and return their names */
  function checkAch() {
    const c = C(), fresh = [];
    for (const a of achievements()) if (a.done && !c.ach[a.id]) { c.ach[a.id] = a.d || day(); fresh.push(a.name); }
    if (fresh.length) api.save();
    return fresh;
  }

  function scores() {
    checkAch();
    const c = C(), tot = Cards.totals(c), list = achievements(), earned = list.filter((a) => a.done).length;
    const t = day(), cur = c.streak.last === t || c.streak.last === t - 1 ? c.streak.n : 0, best = Math.max(c.streak.best || 0, cur);
    const stat = (n, l) => `<div class="v-stat"><b>${n}</b><span>${l}</span></div>`;
    // the last 14 days
    const days = []; for (let i = 13; i >= 0; i--) { const d = t - i, l = c.log[d]; days.push({ d, a: l ? l.a : 0, r: l ? l.r : 0 }); }
    const bars = days.map((x) => { const p = x.a ? Math.round((x.r / x.a) * 100) : 0; return `<div class="v-day${x.d === t ? " now" : ""}" title="${x.a ? `${fmtDay(x.d, 1)}: ${x.r} of ${x.a} right (${p}%)` : `${fmtDay(x.d, 1)}: no answers`}"><span class="v-pc">${x.a ? p : ""}</span><div class="v-col">${x.a ? `<i style="height:${Math.max(p, 4)}%"></i>` : `<em></em>`}</div><b>${dateOf(x.d).getDate()}</b><small>${dateOf(x.d).toLocaleDateString(undefined, { weekday: "narrow" })}</small></div>`; }).join("");
    const w1 = Cards.span(c, 7, 0), w0 = Cards.span(c, 7, 7);
    let trend;
    if (w1.a && w0.a) { const dl = w1.pct - w0.pct; trend = `This week <b>${w1.pct}%</b> (${w1.r} of ${w1.a}) · last week <b>${w0.pct}%</b> (${w0.r} of ${w0.a}) · <b class="${dl >= 0 ? "up" : "down"}">${dl === 0 ? "level" : `${dl > 0 ? "up" : "down"} ${Math.abs(dl)} points`}</b>`; }
    else if (w1.a) trend = `This week <b>${w1.pct}%</b> (${w1.r} of ${w1.a}). Once last week has answers too, you’ll see whether you’re improving.`;
    else trend = "No answers yet this week. Today’s ten is on the Today page.";
    // books by accuracy
    const rows = Object.entries(c.bk).filter(([s, b]) => api.BOOKS[s] && b.a >= 5).map(([s, b]) => ({ s, a: b.a, r: b.r, p: Math.round((b.r / b.a) * 100) })).sort((x, y) => y.p - x.p || y.a - x.a);
    const row = (x) => `<a class="v-bkr" href="#${x.s}-start"><span>${E(api.BOOKS[x.s].spec.book)}</span><div class="v-meter" style="--p:${x.p}%"><i></i></div><b>${x.p}%</b><small>${x.r}/${x.a}</small></a>`;
    let books;
    if (!rows.length) books = `<p class="v-note">Answer at least 5 questions from a book and it shows up here.</p>`;
    else if (rows.length < 6) books = `<div class="v-bklist">${rows.map(row).join("")}</div>`;
    else { const k = Math.min(5, Math.floor(rows.length / 2)); books = `<div class="v-2col"><div><h4>Strongest</h4><div class="v-bklist">${rows.slice(0, k).map(row).join("")}</div></div><div><h4>Needs work</h4><div class="v-bklist">${rows.slice(-k).reverse().map(row).join("")}</div></div></div>`; }
    const kindName = { daily: "Daily", extra: "Another ten", quiz: "Self quiz", recall: "Recall" };
    const rounds = c.rounds.slice(0, 8).map((x) => `<li><span>${fmtDay(x.d)}</span><span>${kindName[x.k] || "Round"} · ${E(x.b || "")}</span><b>${x.r}/${x.n}</b></li>`).join("");
    const grp = (g) => list.filter((a) => a.grp === g);
    const card = (a) => `<div class="v-ach${a.done ? " got" : ""}"><span class="v-badge" aria-hidden="true">${a.done ? "✓" : ""}</span><div><b>${E(a.name)}</b><p>${E(a.desc)}</p>${a.done ? `<small>${a.d ? "Earned " + fmtDay(a.d) : "Earned"}</small>` : `<div class="v-meter sm" style="--p:${Math.round((a.n / a.of) * 100)}%"><i></i></div><small>${a.n} of ${a.of}</small>`}</div></div>`;
    const ach = ["Reading", "Questions", "Book quizzes"].map((g) => { const items = grp(g), got = items.filter((a) => a.done).length; return `<h3 class="v-gh">${g} <span>${got} of ${items.length}</span></h3><div class="v-achs">${[...items.filter((a) => a.done), ...items.filter((a) => !a.done)].map(card).join("")}</div>`; }).join("");
    return `<section class="sec v-scores">
<div class="v-tiles">${stat(tot.a.toLocaleString(), "answered")}${stat(tot.a ? tot.pct + "%" : "–", "right overall")}${stat(cur, "day streak")}${stat(best, "best streak")}${stat(`${earned}/${list.length}`, "achievements")}</div>
<div class="h2">Improvement <span>accuracy on each of the last 14 days</span></div>
<div class="v-chart" role="img" aria-label="Accuracy per day, last 14 days">${bars}</div>
<p class="v-trend">${trend}</p>
<div class="h2">By book <span>books with 5 or more answers</span></div>${books}
${rounds ? `<div class="h2">Recent rounds</div><ol class="v-rounds">${rounds}</ol>` : ""}
<div class="h2" style="margin-top:34px">Achievements <span>${earned} of ${list.length} earned</span></div>${ach}
</section>`;
  }

  function scoreStrip() {
    const c = C(), tot = Cards.totals(c), list = achievements(), earned = list.filter((a) => a.done).length;
    const last = list.filter((a) => a.done && a.d).sort((x, y) => y.d - x.d).slice(0, 3);
    const t = day(), cur = c.streak.last === t || c.streak.last === t - 1 ? c.streak.n : 0;
    return `<a class="v-strip card" href="#scores"><div class="v-sst"><div class="eyebrow">Scores</div><div class="v-sl"><span><b>${tot.a ? tot.pct + "%" : "–"}</b> right</span><span><b>${tot.a.toLocaleString()}</b> answered</span><span><b>${Math.max(cur, c.streak.best || 0)}</b> best streak</span><span><b>${earned}/${list.length}</b> achievements</span></div></div><div class="v-last">${last.length ? last.map((a) => `<span class="v-pill">${E(a.name)}</span>`).join("") : ""}</div><span class="v-go">Scores and achievements ›</span></a>`;
  }

  // ---------------------------------------------------------------- Today
  function today() {
    checkAch();
    const c = C(), d = day(), st = api.store(); shownDay = d;
    const pos = st.pos && api.BOOKS[st.pos.s] ? api.resume() : null, first = api.slugs[0];
    const cont = pos
      ? `<div class="v-continue"><div><div class="eyebrow">Continue where you left off</div><h2>${E(api.BOOKS[pos.s].spec.book)}</h2><p>${E(pos.t === "read" ? `Reading · chapter ${pos.c || 1}` : TAB_NAMES[pos.t] || "Start here")}</p></div><button class="cta" data-v="cont">Continue</button></div>`
      : `<div class="v-continue"><div><div class="eyebrow">Start here</div><h2>${E(api.BOOKS[first].spec.book)}</h2><p>The first book of the Bible.</p></div><button class="cta" data-v="cont">Begin</button></div>`;
    const books = scopeBooks(), avail = Cards.available(books, c.h);
    const scopeName = SCOPES.find((x) => x[0] === c.scope)[1];
    const dd = c.day.d === d ? c.day : null, total = dd && dd.ids.length ? dd.ids.length : Math.min(DAILY_N, avail);
    const done = dd && dd.ids.length && dd.a >= dd.ids.length, started = dd && dd.a > 0 && !done;
    const streak = c.streak.last === d || c.streak.last === d - 1 ? c.streak.n : 0;
    let box;
    if (!books.length) box = `<p class="v-note">No books match “${E(scopeName)}” yet. Read a passage or rate a takeaway in a book, mark one finished, or choose <b>All books</b> in Settings.</p><div class="v-actions"><a class="btn" href="#settings">Change in Settings</a></div>`;
    else if (done) box = `<p class="v-note"><b>Done for today.</b> ${dd.r} of ${dd.ids.length} right. Your next ${DAILY_N} arrive tomorrow.</p><div class="v-actions"><a class="cta" href="#quiz">Self quiz</a></div>`;
    else box = `<div class="v-actions"><button class="cta" data-v="daily">${started ? `Resume · ${dd.a} of ${total}` : `Start today’s ${total}`}</button><a class="btn" href="#quiz">Self quiz</a></div>`;
    const stat = (n, l) => `<div class="v-stat"><b>${n}</b><span>${l}</span></div>`;
    const chip = (s) => { const stt = status(s); return `<a class="v-chip${stt === "finished" ? " fin" : ""}" href="#${s}-start" style="--p:${api.pct(s)}%"><span>${E(api.BOOKS[s].spec.book)}</span></a>`; };
    const cats = Cards.CATS.map(([a, z], i) => `<div class="v-cat"><h3>${CAT_NAMES[i]}</h3><div class="v-chips">${inCat(a, z).map(chip).join("")}</div></div>`);
    return `<section class="sec v-today">
<div class="v-top">${cont}
<div class="v-cards card"><div class="eyebrow">Daily questions</div><div class="v-stats">${stat(done ? total : dd ? dd.a : 0, `of ${total} today`)}${stat(streak, "day streak")}</div>${box}<p class="v-scope">Asking from: <b>${E(scopeName)}</b> · ${plural(books.length, "book")} · <a href="#settings">change</a></p></div></div>
${scoreStrip()}
<div class="h2">Your progress <span>shading shows how much of each book you’ve worked through</span></div>
<div class="v-prog"><div><div class="v-tst ot">Old Testament</div>${cats.slice(0, 5).join("")}</div><div><div class="v-tst nt">New Testament</div>${cats.slice(5).join("")}</div></div>
<div class="h2">One-page timeline</div>
<a class="v-tl card" href="#timeline"><b>The whole Bible on one page</b><span>Where every book sits, from creation to Revelation, in eras.</span></a>
</section>`;
  }

  // ---------------------------------------------------------------- Self quiz setup
  function quiz() {
    const c = C(), picked = Object.keys(c.pick).filter((s) => c.pick[s] && api.BOOKS[s]);
    const avail = Cards.available(picked, c.h), n = Math.min(DAILY_N, avail);
    const grp = (a, z) => { const bs = inCat(a, z); return bs.every((s) => c.pick[s]) ? "none" : "all"; };
    const cats = Cards.CATS.map(([a, z], i) => `<div class="v-cat"><h3>${CAT_NAMES[i]} <button class="v-mini" data-v="qgrp" data-a="${a}" data-z="${z}">${grp(a, z)}</button></h3><div class="v-chips">${inCat(a, z).map((s) => `<button class="v-chip tog" aria-pressed="${c.pick[s] ? "true" : "false"}" data-v="qtog" data-s="${s}"><span>${E(api.BOOKS[s].spec.book)}</span></button>`).join("")}</div></div>`);
    return `<section class="sec v-quiz"><p class="v-lead">Choose one book, several, or all of them. You’ll get ${DAILY_N} different questions at random from your choice.</p>
<div class="v-actions v-qbar"><button class="btn" data-v="qall">All books</button><button class="btn" data-v="qot">Old Testament</button><button class="btn" data-v="qnt">New Testament</button><button class="btn quiet" data-v="qnone">Clear</button></div>
<div class="v-prog"><div><div class="v-tst ot">Old Testament</div>${cats.slice(0, 5).join("")}</div><div><div class="v-tst nt">New Testament</div>${cats.slice(5).join("")}</div></div>
<div class="v-start"><div><b>${plural(picked.length, "book")} chosen</b><span>${plural(avail, "question")} to draw from</span></div><button class="cta" data-v="qstart" ${n ? "" : "disabled"}>Start · ${n || DAILY_N} questions</button></div></section>`;
  }

  // ---------------------------------------------------------------- Settings
  function settings() {
    const c = C(), ts = Number.isInteger(api.store().ts) ? api.store().ts : 1;
    const hid = Object.keys(c.h).length;
    return `<section class="sec v-settings">
<div class="h2">Text size</div>
<div class="v-seg" role="group" aria-label="Text size">${SIZE_NAMES.map((n, i) => `<button class="btn" data-act="tsset" data-i="${i}" aria-pressed="${i === ts}">${n}</button>`).join("")}</div>
<p class="v-sample">“In the beginning God created the heaven and the earth.”</p>
<div class="h2">Daily questions <span>which books the ${DAILY_N} questions a day come from</span></div>
<div class="v-radios">${SCOPES.map(([k, name, desc]) => { const bs = scopeBooks(k); return `<label class="v-radio${c.scope === k ? " on" : ""}"><input type="radio" name="scope" value="${k}" data-v="scope" ${c.scope === k ? "checked" : ""}><span><b>${name}</b><i>${desc}</i><em>${plural(bs.length, "book")} · ${plural(Cards.available(bs, c.h), "question")}</em></span></label>`; }).join("")}</div>
<p class="v-note">Questions are picked at random each day, from the books in your choice.</p>
<div class="h2">Hidden questions</div>
<p class="v-note">${hid ? `You’ve hidden ${plural(hid, "question")}. They won’t be asked again.` : "You haven’t hidden any questions. Use “Hide this card” on a weak one."}</p>
${hid ? `<div class="v-actions"><button class="btn" data-v="unhide">Restore all hidden questions</button></div>` : ""}
</section>`;
  }

  // ---------------------------------------------------------------- the card session (daily, extra, quiz, recall)
  function begin(kind, cards, o = {}) {
    ses = { kind, q: cards.map((k) => ({ k })), i: 0, phase: "ask", right: 0, wrong: 0, miss: [], done: false, ok: null, typed: "", seed: (Math.random() * 1e9) | 0, off: 0, total: cards.length, book: o.book || null, books: o.books || null, n: o.n || cards.length, logged: false, fresh: [] };
    if (o.off) { ses.off = o.off; ses.total = o.total; ses.right = o.right || 0; }
  }
  function beginDaily() {
    const c = C(), d = day(), books = scopeBooks();
    const dd = Cards.daily(c, books, d, DAILY_N);
    const cards = dd.ids.map((id) => Cards.byId(id)).filter(Boolean);
    begin("daily", cards.slice(dd.a), { off: dd.a, total: cards.length, right: dd.r });
    api.save();
  }
  function review() {
    if (!ses || ses.kind === "recall") return `<section class="sec v-review"><div class="v-empty card"><h2>Nothing running</h2><p>Start today’s questions or a self quiz.</p><div class="v-actions"><a class="cta" href="#today">Back to Today</a><a class="btn" href="#quiz">Self quiz</a></div></div></section>`;
    return `<section class="sec v-review"><div id="rv">${rvHtml()}</div></section>`;
  }
  const TYPE_Q = { kc: "Type the missing word", kr: "Which verse is this?", wd: "What term is this?", pw: "Who is this?", tl: "Which lesson does this verse support?", ev: "Which chapters tell this?", bk: "Which book is this?", qa: "Answer from memory" };
  function rvHtml() {
    const s = ses;
    if (s.i >= s.q.length) return summaryHtml();
    const it = s.q[s.i], k = Cards.prepare(it.k, s.seed);
    const n = s.off + s.i + 1, pct = Math.round(((s.off + s.i) / s.total) * 100);
    const head = `<div class="v-rhead" data-id="${E(k.id)}"><span>${E(k.book)} · ${E(k.label)}</span><span>${n} / ${s.total}</span></div><div class="v-bar" style="--p:${pct}%"></div>`;
    let body = `<div class="v-q"><div class="eyebrow">${TYPE_Q[k.type]}</div>`;
    const pr = E(k.prompt);
    if (k.type === "kc") body += `<p class="v-quote">“${pr.replace("_____", '<span class="blank"></span>')}”</p>`;
    else if (k.type === "kr" || k.type === "tl") body += `<p class="v-quote">${k.type === "kr" ? pr : `“${pr}”`}</p>`;
    else body += `<p class="v-text">${pr}</p>`;
    if (k.cite && k.cite !== k.book && k.type !== "kr") body += `<p class="v-cite">${E(k.cite)}</p>`;
    body += `</div>`;
    if (s.phase === "ask") {
      if (k.mode === "choice") body += `<div class="v-opts">${k.options.map((o, i) => `<button class="v-opt" data-v="opt" data-i="${i}"><kbd>${i + 1}</kbd><span>${E(k.chapters ? "ch. " + o : o)}</span></button>`).join("")}</div>`;
      else if (k.mode === "typed") body += `<div class="v-type"><input id="vans" class="v-in" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" placeholder="Type your answer" aria-label="Your answer"><div class="v-actions"><button class="cta" data-v="check">Check</button><button class="btn" data-v="hint">Hint</button><button class="btn" data-v="skip">I don’t know</button></div><p class="v-hint" id="vhint" hidden>${E(k.hint || "")}</p></div>`;
      else body += `<div class="v-type"><textarea id="vans" class="v-in" rows="2" placeholder="Say or type your answer, then reveal it" aria-label="Your answer"></textarea><div class="v-actions"><button class="cta" data-v="reveal">Show answer</button></div></div>`;
    } else body += fbHtml(k);
    return head + body;
  }
  /** the KJV text that proves the answer: shown under the verdict */
  function srcHtml(k) {
    const p = Cards.passage(k); if (!p) return "";
    const marks = (p.hi || []).filter(Boolean).map((w) => String(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const hl = (t) => { let h = E(t); if (marks.length) h = h.replace(new RegExp(`\\b(${marks.join("|")})`, "gi"), "<mark>$1</mark>"); return h; };
    const one = (q) => `<figure class="v-src"><figcaption><b>${E(q.label)}</b><span>KJV</span></figcaption><blockquote>${q.verses.map((x) => `<span class="v-sv"><sup>${x.v}</sup>${hl(x.t)}</span>`).join(" ")}</blockquote></figure>`;
    return one(p) + (p.more || []).map(one).join("");
  }
  function fbHtml(k) {
    const s = ses;
    if (k.mode === "self" && s.ok === null) {
      return `<div class="v-fb"><div class="v-ans"><b>Answer</b><p>${E(k.answer)}</p>${k.back[1] ? `<span class="v-cite">${E(k.back[1])}</span>` : ""}</div>${srcHtml(k)}${s.typed ? `<p class="v-note">You wrote: ${E(s.typed)}</p>` : ""}<div class="v-actions"><button class="cta" data-v="got">I got it</button><button class="btn" data-v="missed">Missed it</button></div></div>`;
    }
    const ans = k.mode === "self" ? "" : `<p class="v-given">${s.ok ? "" : "Answer: "}<strong>${E(k.chapters ? "ch. " + k.answer : k.answer)}</strong></p>`;
    const typed = (k.mode === "typed" || k.mode === "choice") && !s.ok && s.typed ? `<p class="v-note">${k.mode === "typed" ? "You typed" : "You chose"}: ${E(k.chapters && k.mode === "choice" ? "ch. " + s.typed : s.typed)}</p>` : "";
    const src = srcHtml(k);
    const back = k.mode === "self" ? "" : k.back.filter(Boolean).filter((l, i) => !(src && k.type === "kc" && i === 0)).map((l, i) => `<p class="${i ? "v-why" : "v-line"}">${E(l)}</p>`).join("");
    const can = !s.ok && (k.mode === "typed" || k.mode === "choice");
    const last = s.i + 1 >= s.q.length;
    return `<div class="v-fb ${s.ok ? "ok" : "no"}"><div class="v-verdict">${s.ok ? "Correct" : (k.mode === "self" ? "Marked as missed" : "Not quite")}</div>${ans}${typed}${src}${back}
<div class="v-actions"><button class="cta" data-v="next" id="vnext">${last ? "Finish" : "Next"}</button>${can ? `<button class="btn" data-v="override">I was right</button>` : ""}<button class="btn quiet" data-v="hide">Hide this card</button></div></div>`;
  }
  function summaryHtml() {
    const s = ses, c = C();
    s.done = true;
    const right = s.right, total = s.kind === "daily" ? s.total : s.right + s.wrong, pct = total ? Math.round((right / total) * 100) : 0;
    if (!s.logged) {
      s.logged = true;
      const nb = s.books ? s.books.length : 0;
      const label = s.kind === "daily" ? "Daily questions" : s.kind === "extra" ? "Another ten" : nb === 1 ? api.BOOKS[s.books[0]].spec.book : nb === api.slugs.length ? "All books" : `${plural(nb, "book")}`;
      Cards.addRound(c, { d: day(), k: s.kind, n: total, r: right, b: label });
      if ((s.kind === "quiz" || s.kind === "recall") && nb === 1 && total >= 10 && right === total) c.perf[s.books[0]] = day();
      if (s.kind === "quiz" && nb === api.slugs.length) c.allq = day();
      s.fresh = checkAch();
      api.save();
      if (s.fresh.length) api.toast("Unlocked: " + s.fresh.join(", "));
    }
    const byBook = {}; for (const m of s.miss) byBook[m] = (byBook[m] || 0) + 1;
    const weak = Object.entries(byBook).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([b, n]) => `${E(b)} (${n})`).join(", ");
    const streak = s.kind === "daily" && c.streak.last === day() ? c.streak.n : 0;
    let acts;
    if (s.kind === "recall") acts = `<button class="cta" data-v="rc" data-n="${s.n}">Another round</button><button class="btn" data-v="rcdone">Done</button>`;
    else if (s.kind === "quiz") acts = `<button class="cta" data-v="qstart">Another ${DAILY_N}</button><a class="btn" href="#quiz">Change books</a><a class="btn" href="#today">Today</a>`;
    else acts = `<a class="cta" href="#quiz">Self quiz</a><a class="btn" href="#today">Back to Today</a>`;
    return `<div class="v-sum card"><div class="eyebrow">${s.kind === "daily" ? "Today’s questions complete" : "Round complete"}</div><h2>${right} of ${total} right · ${pct}%</h2>
<p>${streak > 1 ? `${streak}-day streak. ` : ""}${weak ? `Most misses: ${weak}.` : "No misses. Nicely done."}</p>${s.fresh && s.fresh.length ? `<p class="v-unlock"><b>Unlocked</b> ${s.fresh.map(E).join(" · ")}</p>` : ""}<p class="v-note"><a href="#scores">See your scores</a></p><div class="v-actions">${acts}</div></div>`;
  }
  function paint() { const r = $("#rv"); if (r) { r.innerHTML = rvHtml(); const i = $("#vans"); if (i && ses.phase === "ask") i.focus({ preventScroll: true }); } }
  const current = () => { const it = ses.q[ses.i]; return it && Cards.prepare(it.k, ses.seed); };
  function answer(ok, typed) {
    const s = ses, k = s.q[s.i].k, c = C();
    s.ok = ok; s.typed = typed || "";
    if (ok) s.right++; else { s.wrong++; s.miss.push(k.book); }
    Cards.record(c, k.slug, ok);
    if (s.kind === "daily") {
      c.day.a++; if (ok) c.day.r++;
      if (c.day.a >= c.day.ids.length && c.streak.last !== day()) { c.streak = { last: day(), n: c.streak.last === day() - 1 ? c.streak.n + 1 : 1, best: c.streak.best || 0 }; c.streak.best = Math.max(c.streak.best, c.streak.n); }
    }
    s.phase = "fb"; api.save(); paint();
    const n = $("#vnext"); if (n) n.focus({ preventScroll: true });
  }
  function next() { ses.i++; ses.phase = "ask"; ses.ok = null; ses.typed = ""; paint(); if (ses.kind !== "recall") window.scrollTo(0, 0); }

  function pickBooksFor() { return Object.keys(C().pick).filter((s) => C().pick[s] && api.BOOKS[s]); }
  function setHash(h) { if (location.hash === h) api.refresh(); else location.hash = h; }

  function onClick(e) {
    const t = e.target.closest("[data-v]"); if (!t || t.tagName === "INPUT" || t.tagName === "SELECT") return;
    const v = t.dataset.v, c = C();
    if (v === "cont") return api.continueReading();
    if (v === "daily") { const dd = c.day.d === day() ? c.day : null; if (dd && dd.ids.length && dd.a >= dd.ids.length) { api.toast("Today’s questions are done. Try a self quiz."); return api.refresh(true); } beginDaily(); return setHash("#review"); }
    if (v === "qtog") { const s = t.dataset.s; if (c.pick[s]) delete c.pick[s]; else c.pick[s] = 1; api.save(); return api.refresh(true); }
    if (v === "qgrp") { const bs = inCat(+t.dataset.a, +t.dataset.z), all = bs.every((s) => c.pick[s]); for (const s of bs) { if (all) delete c.pick[s]; else c.pick[s] = 1; } api.save(); return api.refresh(true); }
    if (v === "qall" || v === "qot" || v === "qnt") { const bs = v === "qall" ? api.slugs : api.slugs.filter((s) => (api.BOOKS[s].spec.number <= 39) === (v === "qot")); for (const s of bs) c.pick[s] = 1; api.save(); return api.refresh(true); }
    if (v === "qnone") { c.pick = {}; api.save(); return api.refresh(true); }
    if (v === "qstart") { const cards = Cards.sample(pickBooksFor("quiz"), DAILY_N, c.h); if (!cards.length) return; begin("quiz", cards, { books: pickBooksFor("quiz") }); return setHash("#review"); }
    if (v === "unhide") { c.h = {}; api.save(); return api.refresh(true); }
    if (v === "rc") { const all = Cards.sample([api.cur()], 999, c.h); const n = t.dataset.n === "all" ? all.length : +t.dataset.n; begin("recall", all.slice(0, n), { book: api.cur(), books: [api.cur()], n: t.dataset.n === "all" ? "all" : +t.dataset.n }); const box = $("#rquiz"); if (box) { box.innerHTML = `<div id="rv">${rvHtml()}</div>`; const i = $("#vans"); if (i) i.focus({ preventScroll: true }); } return; }
    if (v === "rcdone") { ses = null; return mountRecall(api.cur()); }
    if (!ses) return;
    if (v === "opt") { const k = current(), i = +t.dataset.i; return answer(k.options[i] === k.answer, k.options[i]); }
    if (v === "check") { const i = $("#vans"); return answer(Cards.match(i.value, current().answer), i.value.trim()); }
    if (v === "skip") return answer(false, "");
    if (v === "hint") { const h = $("#vhint"); if (h) h.hidden = false; return; }
    if (v === "reveal") { const i = $("#vans"); ses.typed = i ? i.value.trim() : ""; ses.phase = "fb"; ses.ok = null; return paint(); }
    if (v === "got") return answer(true, ses.typed);
    if (v === "missed") return answer(false, ses.typed);
    if (v === "next") return next();
    if (v === "override") {
      const k = ses.q[ses.i].k;
      ses.wrong--; ses.right++; ses.ok = true;
      const m = ses.miss.lastIndexOf(k.book); if (m >= 0) ses.miss.splice(m, 1);
      if (ses.kind === "daily") c.day.r++;
      Cards.fix(c, k.slug);
      api.save(); return paint();
    }
    if (v === "hide") {
      const k = ses.q[ses.i].k; c.h[k.id] = 1; api.save(); api.toast("Card hidden. It won’t be asked again.");
      return next();
    }
  }
  function onChange(e) {
    const t = e.target;
    if (t.dataset.v === "scope") { const c = C(); c.scope = t.value; if (c.day.d === day() && c.day.a === 0) c.day.ids = []; api.save(); api.refresh(true); }
  }
  function onKey(e) {
    if (!ses || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!$("#rv")) return;
    const it = ses.q[ses.i]; if (!it) return;
    const tag = (e.target.tagName || "").toLowerCase();
    if (ses.phase === "fb") { if (e.key === "Enter" && tag !== "button") { if (ses.ok === null && it.k.mode === "self") return; e.preventDefault(); next(); } return; }
    const card = current();
    if (card.mode === "choice" && /^[1-4]$/.test(e.key) && tag !== "input" && tag !== "textarea") { const i = +e.key - 1; if (card.options[i] !== undefined) { e.preventDefault(); answer(card.options[i] === card.answer, card.options[i]); } }
    if (card.mode === "typed" && e.key === "Enter" && tag === "input") { e.preventDefault(); const i = $("#vans"); answer(Cards.match(i.value, card.answer), i.value.trim()); }
  }

  // ---------------------------------------------------------------- Recall tab: a card quiz on this book
  function mountRecall(slug) {
    const el = $("#rquiz"); if (!el) return;
    if (ses && ses.kind === "recall" && ses.book === slug && !ses.done) { el.innerHTML = `<div id="rv">${rvHtml()}</div>`; return; }
    const c = C(), n = Cards.available([slug], c.h);
    el.innerHTML = `<div class="v-rstart"><div><h3>Card quiz</h3><p class="sub">Questions from this book: key lines, people, takeaways, events and terms. Typed or multiple choice, in random order.</p></div><div class="v-actions"><button class="cta" data-v="rc" data-n="10">10 questions</button><button class="btn" data-v="rc" data-n="20">20</button><button class="btn" data-v="rc" data-n="all">All ${n}</button></div></div>`;
  }

  // ---------------------------------------------------------------- Timeline
  /* [slug, note]. Each book appears where its story is set or, for letters and prophets, where it was written or its author worked.
     Dates are approximate and some are debated; the page says so. */
  const ERAS = [
    ["Beginnings", "before recorded history · no fixed date", "Creation, the Fall, the flood and the tower of Babel.", [["genesis", "ch. 1–11"]]],
    ["The patriarchs", "c. 2100–1800 BC", "Abraham, Isaac, Jacob and Joseph: one family carries the promise into Egypt.", [["genesis", "ch. 12–50"], ["job", "setting uncertain"]]],
    ["Egypt, Exodus and the wilderness", "c. 1500–1200 BC · the Exodus date is debated (c. 1446 or c. 1260 BC)", "Slavery, the exodus, Sinai and the law, forty years in the wilderness.", [["exodus"], ["leviticus"], ["numbers"], ["deuteronomy"]]],
    ["Conquest and the judges", "c. 1400–1050 BC", "Entering Canaan, then a cycle of failure and rescue before there is a king.", [["joshua"], ["judges"], ["ruth"]]],
    ["The united kingdom", "c. 1050–930 BC", "Saul, David and Solomon; the temple is built; the psalms and wisdom books are tied to David and Solomon.", [["1samuel"], ["2samuel"], ["1chronicles"], ["1kings", "ch. 1–11"], ["2chronicles", "ch. 1–9"], ["psalms", "many by David"], ["proverbs", "mostly Solomon"], ["ecclesiastes", "traditionally Solomon"], ["songofsolomon", "traditionally Solomon"]]],
    ["The divided kingdom", "930–586 BC · Israel falls in 722, Judah in 586", "The nation splits north and south. Prophets warn kings and people; the northern kingdom falls to Assyria.", [["1kings", "ch. 12–22"], ["2kings"], ["2chronicles", "ch. 10–36"], ["jonah"], ["amos"], ["hosea"], ["isaiah"], ["micah"], ["nahum"], ["zephaniah"], ["habakkuk"], ["jeremiah"], ["joel", "date uncertain"], ["obadiah", "date uncertain"]]],
    ["Exile in Babylon", "586–539 BC", "Jerusalem and the temple are destroyed; the people live far from home, and the prophets promise a return.", [["lamentations"], ["ezekiel"], ["daniel"]]],
    ["Return and rebuilding", "539–c. 400 BC · Persian rule", "Exiles go home, rebuild the temple and the walls, and the Old Testament closes with a promise still waiting.", [["ezra"], ["nehemiah"], ["esther", "set in Persia"], ["haggai"], ["zechariah"], ["malachi"]]],
    ["Between the Testaments", "c. 400–5 BC · Greek, then Roman rule", "Alexander’s conquests, the Maccabean revolt and Rome’s rise set the scene for Jesus.", []],
    ["Jesus", "c. 5 BC–AD 30 · dates approximate", "Birth, ministry, death and resurrection. The four Gospels were written later, probably in the AD 50s–90s.", [["matthew"], ["mark"], ["luke"], ["john"]]],
    ["The church begins and spreads", "AD 30–60", "Pentecost, the gospel reaches non-Jews, and Paul’s first letters to young churches.", [["acts", "covers AD 30–62"], ["james", "possibly the earliest letter"], ["galatians"], ["1thessalonians"], ["2thessalonians"], ["1corinthians"], ["2corinthians"], ["romans"]]],
    ["Letters from prison and the last letters", "AD 60–68 · several dates debated", "Paul writes from prison and then near the end of his life; Peter, Hebrews and Jude write to suffering believers.", [["ephesians", "authorship debated"], ["philippians"], ["colossians"], ["philemon"], ["1timothy", "authorship debated"], ["titus", "authorship debated"], ["2timothy", "authorship debated"], ["hebrews", "author unknown"], ["1peter"], ["2peter", "authorship debated"], ["jude"]]],
    ["The later church", "c. AD 70–100", "After the temple falls, John’s letters and Revelation encourage churches under pressure.", [["1john"], ["2john"], ["3john"], ["revelation", "c. AD 95 traditional"]]],
  ];
  function timeline() {
    const items = ERAS.map(([name, when, what, books], i) => {
      const nt = i >= 9;
      const chips = books.map(([s, note]) => api.BOOKS[s] ? `<a class="v-chip" href="#${s}-start"><span>${E(api.BOOKS[s].spec.book)}</span>${note ? `<i>${E(note)}</i>` : ""}</a>` : "").join("");
      return `<li class="v-era ${nt ? "nt" : "ot"}" style="--k:${i % 6}"><div class="v-dot"></div><div class="v-ecard"><div class="v-ehead"><h3>${E(name)}</h3><span class="v-when">${E(when)}</span></div><p>${E(what)}</p>${chips ? `<div class="v-chips">${chips}</div>` : `<p class="v-quiet">No book of the Protestant Bible comes from these centuries.</p>`}</div></li>`;
    }).join("");
    return `<section class="sec v-timeline"><p class="v-lead">Every book of the Bible placed by when its story happens or was written. Tap a book to open it.</p>
<ol class="v-spine">${items}</ol>
<p class="v-foot"><b>How sure are the dates?</b> Dates are approximate. Scholars disagree about several: the date of the Exodus (c. 1446 or c. 1260 BC), when Job, Joel and Obadiah were written, who wrote Hebrews, Ephesians, the pastoral letters and 2 Peter, and whether Revelation was written in the 60s or the 90s. The era a book sits in follows the traditional or most common view.</p></section>`;
  }

  const PAGES = { today: ["Today", today], scores: ["Scores", scores], quiz: ["Self quiz", quiz], review: ["Questions", review], timeline: ["Timeline", timeline], settings: ["Settings", settings] };
  window.BSViews = {
    page: (name) => PAGES[name][1](),
    title: (name) => PAGES[name][0],
    mountRecall,
    checkAch,
    settingsRefresh: () => api.refresh(true),
    init(a) {
      api = a;
      document.addEventListener("click", onClick);
      document.addEventListener("change", onChange);
      document.addEventListener("keydown", onKey);
      // left open past midnight: the Today page picks up the new day's questions when you come back to it
      const roll = () => { if (!document.hidden && api.view() === "today" && shownDay && shownDay !== day()) api.refresh(true); };
      document.addEventListener("visibilitychange", roll); window.addEventListener("focus", roll);
    },
  };
})();
