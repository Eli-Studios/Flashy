/* ============================================================
   RemFlash — vanilla JS. No frameworks, no dependencies.
   State lives in localStorage; UI is re-rendered per view.
   ============================================================ */

"use strict";

/* ---------- Helpers ---------- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const esc = (s) => {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
};

const DAY = 86400000;
const MIN = 60000;

const fmtDate = (iso) =>
  new Date(iso + "T12:00:00").toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/* Exams: subject + date, with decks and individual cards assigned to them */

const getExam = (id) => state.exams.find((e) => e.id === id);

function examCards(exam) {
  return state.cards.filter(
    (c) => exam.deckIds.includes(c.deckId) || exam.cardIds.includes(c.id)
  );
}

function cardExams(card) {
  return state.exams.filter(
    (e) => e.deckIds.includes(card.deckId) || e.cardIds.includes(card.id)
  );
}

function cardExamTs(card) {
  const ends = cardExams(card)
    .map((e) => new Date(e.date + "T23:59:59").getTime())
    .filter((t) => t > Date.now());
  return ends.length ? Math.min(...ends) : Infinity;
}

function examInfo(exam) {
  const end = new Date(exam.date + "T23:59:59").getTime();
  const cards = examCards(exam);
  const learned = cards.filter((c) => c.reps > 0).length;
  const fresh = cards.filter(isNew).length;
  const daysLeft = Math.max(0, Math.ceil((end - Date.now()) / DAY));
  return {
    end,
    daysLeft,
    learned,
    total: cards.length,
    fresh,
    needPerDay: daysLeft > 0 ? Math.ceil(fresh / daysLeft) : fresh,
    passed: end < Date.now(),
  };
}

function fmtInterval(ms) {
  if (ms < MIN) return "<1m";
  const m = ms / MIN;
  if (m < 60) return `${Math.round(m)}m`;
  const h = m / 60;
  if (h < 24) return `${Math.round(h)}h`;
  const d = h / 24;
  if (d < 31) return d < 10 ? `${d.toFixed(1)}d` : `${Math.round(d)}d`;
  return `${(d / 30.4).toFixed(1)}mo`;
}

/* ---------- State ---------- */

const STORAGE_KEY = "remflash.v1";

let state = load();
let view = { name: "home", deckId: null };
let session = null; // active review session
let viewHistory = []; // previous views, for the ← back buttons

function sameView(a, b) {
  return a.name === b.name && a.deckId === b.deckId && a.examId === b.examId;
}

function setView(v) {
  if (sameView(v, view)) return;
  viewHistory.push({ ...view });
  view = v;
}

function goBack() {
  const prev = viewHistory.pop();
  view = prev && !sameView(prev, view) ? prev : { name: "home", deckId: null };
  render();
}

function backBtnHtml() {
  return `<button class="back-btn" id="btn-back" aria-label="Back">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"
         stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/>
    </svg>
  </button>`;
}

function bindBack(main) {
  const b = $("#btn-back", main);
  if (b) b.onclick = goBack;
}

function defaults() {
  return {
    theme: "dark",
    typeAnswer: false,
    decks: [],
    cards: [],
    exams: [],
    streak: 0,
    lastStudyDay: null,
    log: [],
  };
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const s = raw ? { ...defaults(), ...JSON.parse(raw) } : seed();
    migrate(s);
    return s;
  } catch {
    return seed();
  }
}

/* Older versions stored the exam date on each deck. */
function migrate(s) {
  s.exams = s.exams || [];
  s.log = Array.isArray(s.log) ? s.log : [];
  for (const deck of s.decks) {
    if (deck.examDate) {
      s.exams.push({
        id: uid(),
        subject: deck.name,
        date: deck.examDate,
        deckIds: [deck.id],
        cardIds: [],
      });
      delete deck.examDate;
    }
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function seed() {
  const s = defaults();
  const deck = { id: uid(), name: "Welcome", createdAt: Date.now() };
  s.decks.push(deck);
  const mk = (front, back, due) => ({
    id: uid(),
    deckId: deck.id,
    type: "basic",
    front,
    back,
    clozeIndex: 0,
    ease: 2.5,
    interval: 0,
    due,
    reps: 0,
    lapses: 0,
  });
  s.cards.push(
    mk(
      "How do you create a card?",
      "Open a deck and click “Add card”. Cloze cards wrap text in {{double braces}}.",
      0
    ),
    mk(
      "Want to type your answers?",
      "Enable ⌨ Type answers — globally in the sidebar, per deck, or per card.",
      0
    ),
    mk(
      "RemFlash schedules reviews using {{spaced repetition}}.",
      "spaced repetition",
      0
    ),
    mk("Keyboard: flip the card", "Space or Enter", 0),
    mk("Keyboard: grade your answer", "1 Again · 2 Hard · 3 Good · 4 Easy", 0)
  );
  return s;
}

/* ---------- Theme ---------- */

function setTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  $$(".theme-switch button").forEach((b) =>
    b.classList.toggle("active", b.dataset.themeOpt === theme)
  );
  save();
}

/* ---------- Model ---------- */

const getDeck = (id) => state.decks.find((d) => d.id === id);
const deckCards = (deckId) => state.cards.filter((c) => c.deckId === deckId);

/* Type-answer resolution: card override > deck override > global default */
function typeAnswerFor(card) {
  if (card.typeAnswer !== undefined) return card.typeAnswer;
  const deck = getCardDeck(card);
  if (deck && deck.typeAnswer !== undefined) return deck.typeAnswer;
  return !!state.typeAnswer;
}

const isDue = (c) => c.reps > 0 && c.due <= Date.now();
const isNew = (c) => c.reps === 0;

function dueCount(deckId = null) {
  const cards = deckId ? deckCards(deckId) : state.cards;
  return cards.filter((c) => isDue(c) || isNew(c)).length;
}

function cardStatus(c) {
  if (isNew(c)) return { label: "New", cls: "new" };
  if (isDue(c)) return { label: "Due", cls: "due" };
  return { label: `in ${fmtInterval(c.due - Date.now())}`, cls: "later" };
}

/* SM-2 inspired scheduler. grade: 0 again, 1 hard, 2 good, 3 easy */
function schedule(card, grade) {
  let ease = card.ease ?? 2.5;
  let interval = card.interval ?? 0;

  if (grade === 0) {
    ease = Math.max(1.3, ease - 0.2);
    interval = 0;
  } else if (grade === 1) {
    ease = Math.max(1.3, ease - 0.15);
    interval = interval > 0 ? interval * 1.2 : 0.5;
  } else if (grade === 2) {
    interval = interval > 0 ? interval * ease : 1;
  } else {
    ease = Math.min(3, ease + 0.15);
    interval = interval > 0 ? interval * ease * 1.3 : 3;
  }

  return {
    ease,
    interval,
    due: grade === 0 ? Date.now() + MIN : Date.now() + interval * DAY,
  };
}

function updateStreak() {
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - DAY).toDateString();
  if (state.lastStudyDay === today) return;
  state.streak = state.lastStudyDay === yesterday ? state.streak + 1 : 1;
  state.lastStudyDay = today;
}

/* ---------- Cloze ---------- */

const CLOZE_RE = /\{\{(.+?)\}\}/g;

function clozeParts(text) {
  return [...text.matchAll(CLOZE_RE)].map((m) => m[1].trim());
}

function renderSide(text, revealIdx = -1) {
  let i = 0;
  return esc(text)
    .replace(CLOZE_RE, (_, inner) => {
      const idx = i++;
      if (idx === revealIdx) {
        return `<span class="cloze">${esc(inner.trim())}</span>`;
      }
      return '<span class="cloze">[…]</span>';
    })
    .replace(/\n/g, "<br>");
}

/* ---------- Router / render ---------- */

let renderedView = null;

function render() {
  const viewChanged = !renderedView || !sameView(renderedView, view);
  renderSidebar();
  const main = $("#main");
  if (view.name === "home") renderHome(main);
  else if (view.name === "deck") renderDeck(main, view.deckId);
  else if (view.name === "exam") renderExam(main, view.examId);
  else if (view.name === "exams") renderExams(main);
  else if (view.name === "stats") renderStats(main);
  else if (view.name === "review") renderReview(main);
  if (viewChanged) main.scrollTop = 0;
  renderedView = { ...view };
}

function renderSidebar() {
  const list = $("#deck-list");
  list.innerHTML = "";
  const gt = $("#btn-global-type");
  gt.textContent = `⌨ Type answers: ${state.typeAnswer ? "On" : "Off"}`;
  gt.classList.toggle("toggled", !!state.typeAnswer);
  for (const deck of state.decks) {
    const n = dueCount(deck.id);
    const btn = document.createElement("button");
    btn.className = "deck-item" + (view.deckId === deck.id && view.name !== "review" ? " active" : "");
    const hasExam = state.exams.some((e) => e.deckIds.includes(deck.id));
    btn.innerHTML = `<span class="name">${esc(deck.name)}${hasExam ? " 📅" : ""}</span>
      <span class="badge ${n ? "" : "zero"}">${n}</span>`;
    btn.onclick = () => {
      setView({ name: "deck", deckId: deck.id });
      render();
    };
    list.appendChild(btn);
  }
  $$(".nav [data-nav]").forEach((b) =>
    b.classList.toggle("active", b.dataset.nav === view.name)
  );
}

/* ---------- Home ---------- */

function renderHome(main) {
  const due = state.cards.filter(isDue).length;
  const fresh = state.cards.filter(isNew).length;
  const total = state.cards.length;
  const allStudied = total > 0 && due + fresh === 0;
  const title = greeting();
  const exams = state.exams
    .map((e) => ({ exam: e, info: examInfo(e) }))
    .filter((x) => !x.info.passed)
    .sort((a, b) => a.info.end - b.info.end);

  main.innerHTML = `
    <div class="view">
      <div class="view-header">
        <div>
          <h1>${title}</h1>
          <p class="subtitle">${
            allStudied
              ? "Everything studied — review it all again anytime."
              : "Let’s get those cards reviewed."
          }</p>
        </div>
        <div class="actions">
          <button class="btn btn-ghost" id="btn-new-exam">📅 New exam</button>
          <button class="btn btn-primary" id="btn-study-all" ${
            allStudied || due + fresh ? "" : "disabled"
          }>
            ${allStudied ? `🔁 Study again (${total})` : `▶ Study all (${due + fresh})`}
          </button>
          <button class="btn btn-ghost" id="btn-new-deck-2">+ New deck</button>
        </div>
      </div>

      <div class="stats">
        <div class="stat accent"><div class="value">${due}</div><div class="label">Due now</div></div>
        <div class="stat"><div class="value">${fresh}</div><div class="label">New cards</div></div>
        <div class="stat"><div class="value">${state.cards.length}</div><div class="label">Total cards</div></div>
        <div class="stat"><div class="value">${state.streak}${state.streak ? "🔥" : ""}</div><div class="label">Day streak</div></div>
      </div>

      ${
        exams.length
          ? `<div class="row-header"><h2>Exams</h2></div>
      <div class="exam-list">
        ${exams
          .map(({ exam, info }) => {
            const pct = info.total
              ? Math.round((info.learned / info.total) * 100)
              : 0;
            return `
          <button class="exam-chip" data-exam="${exam.id}">
            <span class="name">📅 ${esc(exam.subject)} — ${fmtDate(exam.date)} · in ${
              info.daysLeft
            } day${info.daysLeft === 1 ? "" : "s"}</span>
            <span class="meta">${info.learned}/${info.total} learned${
              info.fresh ? ` · ~${info.needPerDay} new/day` : " · all learned"
            }</span>
            <div class="progress"><div class="progress-bar" style="width:${pct}%"></div></div>
          </button>`;
          })
          .join("")}
      </div>`
          : ""
      }

      <div class="row-header"><h2>Decks</h2></div>
      <div class="deck-grid" id="deck-grid"></div>
    </div>`;

  $$(".exam-chip", main).forEach((el) => {
    el.onclick = () => {
      setView({ name: "exam", examId: el.dataset.exam });
      render();
    };
  });
  $("#btn-new-exam", main).onclick = () => examDialog();

  const grid = $("#deck-grid", main);
  if (!state.decks.length) {
    grid.innerHTML = `<div class="empty">No decks yet.<br>Create your first deck to start adding cards.</div>`;
  }
  for (const deck of state.decks) {
    const cards = deckCards(deck.id);
    const n = cards.filter((c) => isDue(c) || isNew(c)).length;
    const el = document.createElement("button");
    el.className = "deck-card";
    el.innerHTML = `
      <span class="name">${esc(deck.name)}</span>
      <span class="meta">${cards.length} card${cards.length === 1 ? "" : "s"} ·
        ${n ? `<strong>${n} to study</strong>` : "all caught up 🎉"}</span>`;
    el.onclick = () => {
      setView({ name: "deck", deckId: deck.id });
      render();
    };
    grid.appendChild(el);
  }

  $("#btn-study-all", main).onclick = () => startSession(null, allStudied);
  $("#btn-new-deck-2", main).onclick = newDeckDialog;
}

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Burning the midnight oil 🌙";
  if (h < 12) return "Good morning ☀️";
  if (h < 18) return "Good afternoon 👋";
  return "Good evening 🌆";
}

/* ---------- Deck view ---------- */

function renderDeck(main, deckId) {
  const deck = getDeck(deckId);
  if (!deck) {
    view = { name: "home", deckId: null };
    return render();
  }
  const cards = deckCards(deckId);
  const n = cards.filter((c) => isDue(c) || isNew(c)).length;
  const allStudied = cards.length > 0 && n === 0;

  main.innerHTML = `
    <div class="view">
    ${backBtnHtml()}
    <div class="view">
      <div class="view-header">
        <div>
          <h1>${esc(deck.name)}</h1>
          <p class="subtitle">${cards.length} card${cards.length === 1 ? "" : "s"} · ${
            allStudied ? "all studied" : `${n} to study`
          }</p>
        </div>
        <div class="actions">
          <button class="btn btn-primary" id="btn-study" ${
            cards.length ? "" : "disabled"
          }>${allStudied ? "🔁 Study again" : "▶ Study"}</button>
          <button class="btn btn-ghost" id="btn-add-card">+ Add card</button>
          <button class="btn btn-ghost ${deck.typeAnswer ? "toggled" : ""}" id="btn-type"
                  title="Type-answer mode for this deck: Default (follow global) → On → Off">
            ⌨ Type answers: ${
              deck.typeAnswer === undefined ? "Default" : deck.typeAnswer ? "On" : "Off"
            }
          </button>
          <button class="btn btn-ghost" id="btn-rename">Rename</button>
          <button class="btn btn-danger" id="btn-delete-deck">Delete</button>
        </div>
      </div>

      <div class="card-list" id="card-list"></div>
    </div>`;

  const list = $("#card-list", main);
  if (!cards.length) {
    list.innerHTML = `<div class="empty">This deck is empty.<br>Click “Add card” to create your first card.</div>`;
  }
  for (const card of cards) {
    const st = cardStatus(card);
    const row = document.createElement("div");
    row.className = "card-row";
    row.innerHTML = `
      <span class="front">${renderSide(card.front)}</span>
      <span class="due-tag ${st.cls}">${st.label}</span>`;
    if (card.typeAnswer !== undefined) {
      const flag = document.createElement("span");
      flag.className = "card-flag " + (card.typeAnswer ? "on" : "off");
      flag.textContent = "⌨";
      flag.title = `Type answer: ${card.typeAnswer ? "On" : "Off"} (card override)`;
      row.appendChild(flag);
    }
    const edit = document.createElement("button");
    edit.className = "icon-btn";
    edit.title = "Edit card";
    edit.textContent = "✏️";
    edit.onclick = () => editCardDialog(card);
    row.appendChild(edit);
    row.style.cursor = "pointer";
    row.onclick = (e) => {
      if (e.target === edit) return;
      editCardDialog(card);
    };
    list.appendChild(row);
  }

  bindBack(main);
  $("#btn-study", main).onclick = () => startSession(deckId, allStudied);
  $("#btn-add-card", main).onclick = () => addCardDialog(deckId);
  $("#btn-type", main).onclick = () => {
    deck.typeAnswer =
      deck.typeAnswer === undefined ? true : deck.typeAnswer === true ? false : undefined;
    save();
    render();
    toast(
      deck.typeAnswer === undefined
        ? "Deck follows the global setting"
        : deck.typeAnswer
          ? "Type answers enabled for this deck"
          : "Type answers disabled for this deck"
    );
  };
  $("#btn-rename", main).onclick = () => renameDeckDialog(deck);
  $("#btn-delete-deck", main).onclick = () => deleteDeckDialog(deck);
}

/* ---------- Review ---------- */

function startSession(deckId, cram = false) {
  const base = deckId ? deckCards(deckId) : state.cards;
  buildAndStart(base, cram, null);
}

function startExamSession(examId) {
  const exam = getExam(examId);
  if (exam) buildAndStart(examCards(exam), false, exam.subject);
}

function buildAndStart(base, cram, label) {
  const pool = cram ? base.slice() : base.filter((c) => isDue(c) || isNew(c));
  if (!pool.length) {
    toast("Nothing to study right now 🎉");
    return;
  }
  // Due cards first (oldest due first), then new cards — the soonest exam goes first.
  // Cram sessions take all cards in order.
  const queue = cram
    ? pool.map((c) => c.id)
    : [
        ...pool.filter(isDue).sort((a, b) => a.due - b.due),
        ...pool.filter(isNew).sort((a, b) => cardExamTs(a) - cardExamTs(b)),
      ].map((c) => c.id);
  session = {
    label,
    queue,
    total: queue.length,
    done: 0,
    again: 0,
    flipped: false,
    startedAt: Date.now(),
  };
  setView({ name: "review", deckId: null, examId: null });
  render();
}

function currentCard() {
  return state.cards.find((c) => c.id === session?.queue[0]);
}

function renderReview(main) {
  const card = currentCard();
  if (!card) return renderSessionEnd(main);

  const deck = getCardDeck(card);
  const typeOn = typeAnswerFor(card);
  main.innerHTML = `
    ${backBtnHtml()}
    <div class="review-wrap">
      <div class="progress"><div class="progress-bar" style="width:${(session.done / session.total) * 100}%"></div></div>
      <div class="progress-label">
        <span>${esc(session.label || (deck ? deck.name : "All decks"))}</span>
        <span>${session.done} / ${session.total}</span>
      </div>

      <div class="flashcard" id="flashcard" role="button" aria-label="Flip card" tabindex="0">
        <span class="side-label">${session.flipped ? "Answer" : "Question"}</span>
        <div class="content">${
          session.flipped ? answerHtml(card) : renderSide(card.front)
        }</div>
        ${typedFeedbackHtml()}
        ${session.flipped ? "" : `<span class="hint">${
          typeOn ? "Type the answer below, or click the card to reveal" : "Click or press Space to reveal"
        }</span>`}
      </div>

      ${!session.flipped && typeOn ? typeRowHtml() : ""}
      ${session.flipped ? gradeRowHtml(card) : ""}
      <div style="text-align:center; margin-top:1.25rem;">
        <button class="btn btn-ghost" id="btn-exit">✕ Exit review</button>
      </div>
    </div>`;

  $("#flashcard", main).onclick = flip;
  bindBack(main);
  $("#btn-exit", main).onclick = exitReview;
  if (!session.flipped && typeOn) {
    const ti = $("#type-input", main);
    ti.focus();
    ti.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        submitTyped();
      }
    });
    $("#btn-check", main).onclick = submitTyped;
  }
  if (session.flipped) bindGradeButtons(main, card);
}

function typeRowHtml() {
  return `
    <div class="type-row">
      <input id="type-input" autocomplete="off" autocapitalize="off" spellcheck="false"
             placeholder="Type the answer, then press Enter" />
      <button class="btn btn-primary" id="btn-check">Check</button>
    </div>`;
}

function typedFeedbackHtml() {
  if (!session.flipped || session.typed === undefined) return "";
  return session.typedOk
    ? `<div class="typed-feedback correct">✔ Correct</div>`
    : `<div class="typed-feedback wrong">✘ You typed: ${esc(session.typed)}</div>`;
}

function normAnswer(s) {
  return s
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.,!?;:'"„“”()\[\]]+/g, "");
}

function submitTyped() {
  const card = currentCard();
  if (!session || session.flipped || !card) return;
  const input = $("#type-input");
  session.typed = input ? input.value : "";
  session.typedOk = normAnswer(session.typed) === normAnswer(card.back || "");
  session.flipped = true;
  render();
}

function renderExam(main, examId) {
  const exam = getExam(examId);
  if (!exam) {
    view = { name: "home", examId: null };
    return render();
  }
  const info = examInfo(exam);
  const studyable = examCards(exam).filter((c) => isDue(c) || isNew(c)).length;
  const pct = info.total ? Math.round((info.learned / info.total) * 100) : 0;
  const pace = info.fresh
    ? ` · learn ~${info.needPerDay} new card${info.needPerDay === 1 ? "" : "s"}/day to be ready`
    : " · all cards learned — keep up your reviews";

  const assignedDecks = state.decks.filter((d) => exam.deckIds.includes(d.id));
  const assignedDeckIds = new Set(assignedDecks.map((d) => d.id));
  const looseCards = state.cards.filter((c) => !assignedDeckIds.has(c.deckId));

  main.innerHTML = `
    <div class="view">
    ${backBtnHtml()}
    <div class="view">
      <div class="view-header">
        <div>
          <h1>📅 ${esc(exam.subject)}</h1>
          <p class="subtitle">${
            info.passed
              ? `${fmtDate(exam.date)} — date passed`
              : `${fmtDate(exam.date)} — in ${info.daysLeft} day${info.daysLeft === 1 ? "" : "s"}`
          }</p>
        </div>
        <div class="actions">
          <button class="btn btn-primary" id="btn-study-exam" ${
            studyable ? "" : "disabled"
          }>▶ Study (${studyable})</button>
          <button class="btn btn-ghost" id="btn-edit-exam">Edit</button>
          <button class="btn btn-danger" id="btn-delete-exam">Delete</button>
        </div>
      </div>

      <div class="exam-banner">
        <strong>${info.learned} of ${info.total} assigned cards learned${pace}</strong>
        <div class="progress"><div class="progress-bar" style="width:${pct}%"></div></div>
      </div>

      <div class="row-header"><h2>Decks</h2></div>
      <div class="assign-list" id="deck-assign">
        ${
          state.decks.length
            ? state.decks
                .map(
                  (d) => `
          <label class="assign-row">
            <input type="checkbox" data-deck-id="${d.id}" ${
                    exam.deckIds.includes(d.id) ? "checked" : ""
                  } />
            <span class="name">${esc(d.name)}</span>
            <span class="meta">${deckCards(d.id).length} cards</span>
          </label>`
                )
                .join("")
            : `<div class="empty">No decks yet — create one first, or assign cards below.</div>`
        }
      </div>

      <div class="row-header" style="margin-top:1.5rem;"><h2>Individual cards</h2></div>
      <p class="subtitle" style="margin-bottom:0.75rem;">
        Cards from the decks above are already included — these are the rest.
      </p>
      <div class="assign-list" id="card-assign">
        ${
          looseCards.length
            ? looseCards
                .map((c) => {
                  const d = getCardDeck(c);
                  return `
          <label class="assign-row">
            <input type="checkbox" data-card-id="${c.id}" ${
                    exam.cardIds.includes(c.id) ? "checked" : ""
                  } />
            <span class="name">${renderSide(c.front)}</span>
            <span class="meta">${d ? esc(d.name) : ""}</span>
          </label>`;
                })
                .join("")
            : `<div class="empty">All cards are covered through their decks.</div>`
        }
      </div>
    </div>`;

  bindBack(main);
  $("#btn-study-exam", main).onclick = () => startExamSession(examId);
  $("#btn-edit-exam", main).onclick = () => examDialog(exam);
  $("#btn-delete-exam", main).onclick = () => deleteExamDialog(exam);

  $$("#deck-assign input", main).forEach((cb) => {
    cb.onchange = () => {
      exam.deckIds = exam.deckIds.filter((id) => id !== cb.dataset.deckId);
      if (cb.checked) exam.deckIds.push(cb.dataset.deckId);
      save();
      render();
    };
  });
  $$("#card-assign input", main).forEach((cb) => {
    cb.onchange = () => {
      exam.cardIds = exam.cardIds.filter((id) => id !== cb.dataset.cardId);
      if (cb.checked) exam.cardIds.push(cb.dataset.cardId);
      save();
      render();
    };
  });
}

function renderExams(main) {
  const exams = state.exams
    .map((e) => ({ exam: e, info: examInfo(e) }))
    .sort((a, b) => a.info.end - b.info.end);

  main.innerHTML = `
    <div class="view">
    ${backBtnHtml()}
    <div class="view">
      <div class="view-header">
        <div>
          <h1>Exams</h1>
          <p class="subtitle">${
            exams.length
              ? "Your exams at a glance."
              : "Schedule an exam to pace your learning."
          }</p>
        </div>
        <div class="actions">
          <button class="btn btn-primary" id="btn-new-exam-page">📅 New exam</button>
        </div>
      </div>

      <div class="exam-list">
        ${
          exams.length
            ? exams
                .map(({ exam, info }) => {
                  const pct = info.total
                    ? Math.round((info.learned / info.total) * 100)
                    : 0;
                  return `
          <button class="exam-chip" data-exam="${exam.id}">
            <span class="name">📅 ${esc(exam.subject)} — ${fmtDate(
                    exam.date
                  )} · ${
                    info.passed
                      ? "date passed"
                      : `in ${info.daysLeft} day${
                          info.daysLeft === 1 ? "" : "s"
                        }`
                  }</span>
            <span class="meta">${info.learned}/${info.total} learned${
                    info.fresh
                      ? ` · ~${info.needPerDay} new/day`
                      : " · all learned"
                  }</span>
            <div class="progress"><div class="progress-bar" style="width:${pct}%"></div></div>
          </button>`;
                })
                .join("")
            : `<div class="empty">No exams yet.<br>Click “📅 New exam” to schedule one.</div>`
        }
      </div>
    </div>`;

  $$(".exam-chip", main).forEach((el) => {
    el.onclick = () => {
      setView({ name: "exam", examId: el.dataset.exam });
      render();
    };
  });
  bindBack(main);
  $("#btn-new-exam-page", main).onclick = () => examDialog();
}

function getCardDeck(card) {
  return state.decks.find((d) => d.id === card.deckId);
}

function answerHtml(card) {
  if (card.type === "cloze") {
    return (
      renderSide(card.front, card.clozeIndex) +
      `<span class="hint">Cloze answer: <strong>${esc(card.back)}</strong></span>`
    );
  }
  return renderSide(card.back);
}

function gradeRowHtml(card) {
  const previews = [0, 1, 2, 3].map((g) => {
    const s = schedule(card, g);
    return g === 0 ? "1m" : fmtInterval(s.due - Date.now());
  });
  const defs = [
    ["again", "Again", "0", previews[0]],
    ["hard", "Hard", "1", previews[1]],
    ["good", "Good", "2", previews[2]],
    ["easy", "Easy", "3", previews[3]],
  ];
  return `
    <div class="grade-row">
      ${defs
        .map(
          ([cls, label, key, next]) => `
        <button class="grade-btn ${cls}" data-grade="${key}">
          <span>${label}</span>
          <span class="key">${key} · ${next}</span>
        </button>`
        )
        .join("")}
    </div>`;
}

function bindGradeButtons(main, card) {
  $$(".grade-btn", main).forEach((btn) => {
    btn.onclick = () => gradeCard(card, Number(btn.dataset.grade));
  });
}

function flip() {
  if (!session || session.flipped || !currentCard()) return;
  session.flipped = true;
  render();
}

function gradeCard(card, grade) {
  session.typed = undefined;
  session.typedOk = undefined;
  const s = schedule(card, grade);

  /* Statistics: remember every review (grades 0-3) for retention & activity */
  state.log.push({ t: Date.now(), g: grade });
  if (state.log.length > 2000) state.log = state.log.slice(-2000);

  /* Exam scheduler: never push a review past the exam date */
  const examEnd = cardExamTs(card);
  if (examEnd !== Infinity && s.due > examEnd) s.due = examEnd;
  Object.assign(card, s, {
    reps: card.reps + 1,
    lapses: card.lapses + (grade === 0 ? 1 : 0),
  });

  session.queue.shift();
  session.done++;
  if (grade === 0) {
    session.again++;
    session.queue.splice(Math.min(3, session.queue.length), 0, card.id);
  }

  if (!session.queue.length) {
    updateStreak();
  }
  save();
  session.flipped = false;
  render();
}

/* ---------- Statistics ---------- */

const LONG_TERM_DAYS = 21;

function memoryStage(c) {
  if (c.reps === 0) return "new";
  return c.interval >= LONG_TERM_DAYS ? "long" : "short";
}

function cardStrength(c) {
  if (c.reps === 0) return 0;
  return Math.max(3, Math.min(100, Math.round((c.interval / 60) * 100)));
}

function retentionOf(entries) {
  if (!entries.length) return null;
  return Math.round((entries.filter((e) => e.g > 0).length / entries.length) * 100);
}

function barChart(counts, labels) {
  const max = Math.max(...counts, 1);
  return `<div class="chart">
    ${counts
      .map(
        (v, i) => `
    <div class="chart-col" title="${labels[i]}: ${v}">
      <span class="chart-value">${v || ""}</span>
      <div class="chart-track"><div class="chart-bar" style="height:${Math.round((v / max) * 100)}%"></div></div>
      <span class="chart-label">${labels[i]}</span>
    </div>`
      )
      .join("")}
  </div>`;
}

function renderStats(main) {
  const cards = state.cards;
  const log = state.log;
  const total = cards.length;
  const due = cards.filter(isDue).length;
  const fresh = cards.filter(isNew).length;
  const now = Date.now();

  const startToday = new Date();
  startToday.setHours(0, 0, 0, 0);
  const todayStart = startToday.getTime();

  /* memory distribution: new vs short-term vs long-term */
  const stages = { new: 0, short: 0, long: 0 };
  cards.forEach((c) => stages[memoryStage(c)]++);
  const pct = (n) => (total ? Math.round((n / total) * 100) : 0);
  const avgStrength = total
    ? Math.round(cards.reduce((a, c) => a + cardStrength(c), 0) / total)
    : 0;

  /* remembering: retention + grade mix */
  const retAll = retentionOf(log);
  const ret30 = retentionOf(log.filter((e) => e.t >= now - 30 * DAY));
  const gradeCounts = [0, 0, 0, 0];
  log.forEach((e) => gradeCounts[e.g]++);
  const pctOfLog = (n) => (log.length ? Math.round((n / log.length) * 100) : 0);
  const gradeNames = ["Again", "Hard", "Good", "Easy"];
  const gradeColors = ["var(--again)", "var(--hard)", "var(--good)", "var(--easy)"];

  /* activity: reviews per day, last 14 days */
  const ACT_DAYS = 14;
  const perDay = Array.from({ length: ACT_DAYS }, () => 0);
  log.forEach((e) => {
    const idx = ACT_DAYS - 1 - Math.floor((todayStart - e.t) / DAY);
    if (idx >= 0 && idx < ACT_DAYS) perDay[idx]++;
  });
  const dayLabel = (t) =>
    new Date(t)
      .toLocaleDateString(undefined, { weekday: "short" })
      .slice(0, 2);
  const actLabels = Array.from({ length: ACT_DAYS }, (_, i) =>
    dayLabel(todayStart + (i - ACT_DAYS + 1) * DAY)
  );

  /* workload forecast: reviews due over the next 7 days */
  const forecast = Array.from({ length: 7 }, () => 0);
  cards.forEach((c) => {
    if (c.reps === 0) return;
    const idx = Math.floor((c.due - todayStart) / DAY);
    if (idx < 0) forecast[0]++;
    else if (idx < 7) forecast[idx]++;
  });
  const fcLabels = Array.from({ length: 7 }, (_, i) =>
    i === 0 ? "Today" : dayLabel(todayStart + i * DAY)
  );

  main.innerHTML = `
    <div class="view">
      ${backBtnHtml()}
      <div class="view-header">
        <div>
          <h1>📊 Statistics</h1>
          <p class="subtitle">Your memory at a glance.</p>
        </div>
      </div>

      <div class="stats">
        <div class="stat accent"><div class="value">${due}</div><div class="label">Due now</div></div>
        <div class="stat"><div class="value">${fresh}</div><div class="label">New cards</div></div>
        <div class="stat"><div class="value">${ret30 === null ? "—" : ret30 + "%"}</div><div class="label">Retention · 30 days</div></div>
        <div class="stat"><div class="value">${state.streak}${state.streak ? "🔥" : ""}</div><div class="label">Day streak</div></div>
      </div>

      <div class="row-header"><h2>Memory</h2></div>
      <div class="stat-card">
        ${
          total
            ? `<div class="mem-bar">
          <div class="seg seg-new" style="flex:${stages.new}"></div>
          <div class="seg seg-short" style="flex:${stages.short}"></div>
          <div class="seg seg-long" style="flex:${stages.long}"></div>
        </div>`
            : `<div class="empty">No cards yet — start studying to build memory.</div>`
        }
        <div class="legend">
          <span class="legend-item"><i class="dot seg-new"></i>New · ${stages.new} (${pct(stages.new)}%)</span>
          <span class="legend-item"><i class="dot seg-short"></i>Short-term memory · ${stages.short} (${pct(stages.short)}%)</span>
          <span class="legend-item"><i class="dot seg-long"></i>Long-term memory · ${stages.long} (${pct(stages.long)}%)</span>
        </div>
        <p class="hint">Cards reach long-term memory once their review interval grows past ${LONG_TERM_DAYS} days.</p>
        <div class="strength-row">
          <span>Average memory strength</span>
          <strong>${avgStrength}%</strong>
        </div>
        <div class="progress"><div class="progress-bar" style="width:${avgStrength}%"></div></div>
      </div>

      <div class="row-header"><h2>Remembering</h2></div>
      <div class="stat-card">
        <div class="ret-row">
          <div><div class="ret-value">${retAll === null ? "—" : retAll + "%"}</div><div class="ret-label">Remembered · all time</div></div>
          <div><div class="ret-value">${ret30 === null ? "—" : ret30 + "%"}</div><div class="ret-label">Remembered · 30 days</div></div>
          <div><div class="ret-value">${log.length}</div><div class="ret-label">Reviews total</div></div>
        </div>
        ${
          log.length
            ? gradeNames
                .map(
                  (n, i) => `
        <div class="grade-row">
          <span class="grade-name">${n}</span>
          <div class="grade-track"><div class="grade-fill" style="width:${pctOfLog(gradeCounts[i])}%; background:${gradeColors[i]}"></div></div>
          <span class="grade-pct">${gradeCounts[i]} · ${pctOfLog(gradeCounts[i])}%</span>
        </div>`
                )
                .join("")
            : `<div class="empty">Review some cards to see how well you remember.</div>`
        }
      </div>

      <div class="row-header"><h2>Reviews · last 14 days</h2></div>
      <div class="stat-card">
        ${log.length ? barChart(perDay, actLabels) : `<div class="empty">No reviews yet.</div>`}
      </div>

      <div class="row-header"><h2>Upcoming reviews · next 7 days</h2></div>
      <div class="stat-card">
        ${
          total
            ? barChart(forecast, fcLabels)
            : `<div class="empty">No cards yet.</div>`
        }
      </div>
    </div>`;

  bindBack(main);
}

function renderSessionEnd(main) {
  const mins = Math.max(1, Math.round((Date.now() - session.startedAt) / MIN));
  const total = session.done;
  main.innerHTML = `
    <div class="review-wrap">
      <div class="session-done">
        <h2>Session complete! 🎉</h2>
        <p>${total} card${total === 1 ? "" : "s"} reviewed in ${mins} min ·
           ${session.again} needed repetition</p>
        <button class="btn btn-primary" id="btn-done">Done</button>
      </div>
    </div>`;
  $("#btn-done", main).onclick = exitReview;
}

function exitReview() {
  session = null;
  const prev = viewHistory.pop();
  view = prev && prev.name !== "review" ? prev : { name: "home", deckId: null };
  render();
}

/* ---------- Keyboard ---------- */

document.addEventListener("keydown", (e) => {
  if ($("#modal").open) return;
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

  if (view.name === "review" && session && currentCard()) {
    if (e.key === "Escape") return exitReview();
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      return session.flipped ? gradeCard(currentCard(), 2) : flip();
    }
    if (session.flipped && ["1", "2", "3", "4"].includes(e.key)) {
      e.preventDefault();
      return gradeCard(currentCard(), Number(e.key) - 1);
    }
  }
  if (view.name === "deck" && e.key.toLowerCase() === "a" && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    addCardDialog(view.deckId);
  }
});

/* ---------- Dialogs ---------- */

const modal = $("#modal");
const modalForm = $("#modal-form");

function openModal(html) {
  modalForm.innerHTML = html;
  modal.showModal();
  const first = modalForm.querySelector("input, textarea");
  if (first) first.focus();
}

modalForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const action = modalForm.dataset.action;
  if (action === "new-deck") submitNewDeck();
  else if (action === "rename-deck") submitRenameDeck();
  else if (action === "card") submitCard();
  else if (action === "exam") submitExam();
});

modal.addEventListener("click", (e) => {
  if (e.target === modal) modal.close();
});

function fieldErr(name, show) {
  const f = modalForm.querySelector(`[name="${name}"]`)?.closest(".field");
  if (f) f.classList.toggle("invalid", show);
  return !show;
}

function newDeckDialog() {
  openModal(`
    <div class="modal-inner">
      <h2>New deck</h2>
      <div class="field">
        <label for="f-name">Deck name</label>
        <input id="f-name" name="name" placeholder="e.g. Spanish vocabulary" autocomplete="off" />
        <div class="error">Please enter a name.</div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" id="btn-cancel">Cancel</button>
        <button type="submit" class="btn btn-primary">Create deck</button>
      </div>
    </div>`);
  modalForm.dataset.action = "new-deck";
  $("#btn-cancel", modalForm).onclick = () => modal.close();
}

function submitNewDeck() {
  const name = modalForm.elements.name.value.trim();
  if (!fieldErr("name", !name)) return;
  state.decks.push({ id: uid(), name, createdAt: Date.now() });
  save();
  modal.close();
  setView({ name: "deck", deckId: state.decks.at(-1).id });
  render();
  toast("Deck created");
}

function renameDeckDialog(deck) {
  openModal(`
    <div class="modal-inner">
      <h2>Rename deck</h2>
      <div class="field">
        <label for="f-name">Deck name</label>
        <input id="f-name" name="name" value="${esc(deck.name)}" autocomplete="off" />
        <div class="error">Please enter a name.</div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" id="btn-cancel">Cancel</button>
        <button type="submit" class="btn btn-primary">Save</button>
      </div>
    </div>`);
  modalForm.dataset.action = "rename-deck";
  modalForm.dataset.deckId = deck.id;
  $("#btn-cancel", modalForm).onclick = () => modal.close();
}

function submitRenameDeck() {
  const deck = getDeck(modalForm.dataset.deckId);
  const name = modalForm.elements.name.value.trim();
  if (!deck) return modal.close();
  if (!fieldErr("name", !name)) return;
  deck.name = name;
  save();
  modal.close();
  render();
  toast("Deck renamed");
}

function deleteDeckDialog(deck) {
  const n = deckCards(deck.id).length;
  openModal(`
    <div class="modal-inner">
      <h2>Delete “${esc(deck.name)}”?</h2>
      <p class="subtitle">This will also delete its ${n} card${n === 1 ? "" : "s"}. This cannot be undone.</p>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" id="btn-cancel">Cancel</button>
        <button type="button" class="btn btn-danger" id="btn-confirm">Delete deck</button>
      </div>
    </div>`);
  modalForm.dataset.action = "";
  $("#btn-cancel", modalForm).onclick = () => modal.close();
  $("#btn-confirm", modalForm).onclick = () => {
    state.decks = state.decks.filter((d) => d.id !== deck.id);
    state.cards = state.cards.filter((c) => c.deckId !== deck.id);
    for (const exam of state.exams) {
      exam.deckIds = exam.deckIds.filter((id) => id !== deck.id);
      exam.cardIds = exam.cardIds.filter(
        (cid) => !state.cards.some((c) => c.id === cid)
      );
    }
    save();
    modal.close();
    setView({ name: "home", deckId: null });
    render();
    toast("Deck deleted");
  };
}

function addCardDialog(deckId) {
  openModal(`
    <div class="modal-inner">
      <h2>Add card</h2>
      <div class="field">
        <div class="seg" id="type-seg">
          <button type="button" data-type="basic" class="active">Basic</button>
          <button type="button" data-type="cloze">Cloze</button>
        </div>
      </div>
      <div class="field" data-for="front">
        <label for="f-front">Front</label>
        <textarea id="f-front" name="front" placeholder="Question…"></textarea>
        <div class="error">The front cannot be empty.</div>
      </div>
      <div class="field" data-for="back">
        <label for="f-back">Back</label>
        <textarea id="f-back" name="back" placeholder="Answer…"></textarea>
        <div class="error">The back cannot be empty.</div>
      </div>
      <p class="cloze-tip" hidden>Wrap the hidden part in <code>{{double braces}}</code>.<br>
        Example: <code>The capital of France is {{Paris}}</code> — one card is created per cloze.</p>
      <div class="field">
        <label>Type answer</label>
        <div class="seg seg-3" id="ta-seg">
          <button type="button" data-ta="default" class="active">Default</button>
          <button type="button" data-ta="on">On</button>
          <button type="button" data-ta="off">Off</button>
        </div>
        <div class="field-note">“Default” follows the deck setting, which follows the global one.</div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" id="btn-cancel">Cancel</button>
        <button type="submit" class="btn btn-primary">Add card</button>
      </div>
    </div>`);
  modalForm.dataset.action = "card";
  modalForm.dataset.deckId = deckId;
  modalForm.dataset.editing = "";
  modalForm.dataset.type = "basic";
  modalForm.dataset.ta = "default";

  const seg = $("#type-seg", modalForm);
  seg.onclick = (e) => {
    const btn = e.target.closest("[data-type]");
    if (!btn) return;
    modalForm.dataset.type = btn.dataset.type;
    $$("button", seg).forEach((b) => b.classList.toggle("active", b === btn));
    syncCardFields();
  };
  syncCardFields();
  $("#ta-seg", modalForm).onclick = (e) => {
    const btn = e.target.closest("[data-ta]");
    if (!btn) return;
    modalForm.dataset.ta = btn.dataset.ta;
    $$("#ta-seg button", modalForm).forEach((b) =>
      b.classList.toggle("active", b === btn)
    );
  };
  $("#btn-cancel", modalForm).onclick = () => modal.close();
}

function editCardDialog(card) {
  addCardDialog(card.deckId);
  modalForm.dataset.editing = card.id;
  modalForm.dataset.type = card.type;
  $("#type-seg button[data-type='basic']", modalForm).classList.toggle("active", card.type === "basic");
  $("#type-seg button[data-type='cloze']", modalForm).classList.toggle("active", card.type === "cloze");
  if (card.type === "cloze") {
    modalForm.elements.front.value = card.front;
  } else {
    modalForm.elements.front.value = card.front;
    modalForm.elements.back.value = card.back;
  }
  modalForm.dataset.ta =
    card.typeAnswer === undefined ? "default" : card.typeAnswer ? "on" : "off";
  $$("#ta-seg button", modalForm).forEach((b) =>
    b.classList.toggle("active", b.dataset.ta === modalForm.dataset.ta)
  );
  syncCardFields();
  $(".modal-inner h2", modalForm).textContent = "Edit card";
  $('button[type="submit"]', modalForm).textContent = "Save card";
}

function syncCardFields() {
  const cloze = modalForm.dataset.type === "cloze";
  $('[data-for="back"]', modalForm).hidden = cloze;
  $(".cloze-tip", modalForm).hidden = !cloze;
  $('[data-for="front"] label', modalForm).textContent = cloze
    ? "Text with cloze deletions"
    : "Front";
  $('[data-for="front"] textarea', modalForm).placeholder = cloze
    ? "The capital of France is {{Paris}}"
    : "Question…";
}

function submitCard() {
  const deckId = modalForm.dataset.deckId;
  const editing = modalForm.dataset.editing;
  const type = modalForm.dataset.type;
  const front = modalForm.elements.front.value.trim();
  const back = modalForm.elements.back.value.trim();
  const taValue =
    modalForm.dataset.ta === "on" ? true : modalForm.dataset.ta === "off" ? false : undefined;

  if (type === "cloze") {
    const parts = clozeParts(front);
    if (!fieldErr("front", !front || !parts.length)) return;
  } else {
    const okFront = fieldErr("front", !front);
    const okBack = fieldErr("back", !back);
    if (!okFront || !okBack) return;
  }

  if (editing) {
    const card = state.cards.find((c) => c.id === editing);
    if (card) {
      if (type === "cloze") {
        Object.assign(card, {
          type,
          front,
          back: clozeParts(front)[0],
          clozeIndex: 0,
          typeAnswer: taValue,
        });
      } else {
        Object.assign(card, { type, front, back, typeAnswer: taValue });
      }
    }
    toast("Card updated");
  } else if (type === "cloze") {
    const parts = clozeParts(front);
    parts.forEach((part, idx) => {
      state.cards.push({
        id: uid(),
        deckId,
        type: "cloze",
        front,
        back: part,
        clozeIndex: idx,
        typeAnswer: taValue,
        ease: 2.5,
        interval: 0,
        due: 0,
        reps: 0,
        lapses: 0,
      });
    });
    toast(`Added ${parts.length} cloze card${parts.length === 1 ? "" : "s"}`);
  } else {
    state.cards.push({
      id: uid(),
      deckId,
      type: "basic",
      front,
      back,
      clozeIndex: 0,
      typeAnswer: taValue,
      ease: 2.5,
      interval: 0,
      due: 0,
      reps: 0,
      lapses: 0,
    });
    toast("Card added");
  }

  save();
  modal.close();
  render();
}

function examDialog(exam = null) {
  openModal(`
    <div class="modal-inner">
      <h2>${exam ? "Edit exam" : "New exam"}</h2>
      <p class="subtitle" style="margin:-0.75rem 0 1rem;">
        New cards are paced day by day, and reviews are pulled in before the
        exam so everything is fresh.
      </p>
      <div class="field">
        <label for="f-subject">Subject</label>
        <input id="f-subject" name="subject" placeholder="e.g. History final" value="${
          exam ? esc(exam.subject) : ""
        }" autocomplete="off" />
        <div class="error">Please enter a subject.</div>
      </div>
      <div class="field">
        <label for="f-exam">Date</label>
        <input type="date" id="f-exam" name="exam" value="${exam ? exam.date : ""}" />
        <div class="error">Please pick a date.</div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" id="btn-cancel">Cancel</button>
        <button type="submit" class="btn btn-primary">${exam ? "Save" : "Create exam"}</button>
      </div>
    </div>`);
  modalForm.dataset.action = "exam";
  modalForm.dataset.editing = exam ? exam.id : "";
  $("#btn-cancel", modalForm).onclick = () => modal.close();
}

function submitExam() {
  const subject = modalForm.elements.subject.value.trim();
  const date = modalForm.elements.exam.value;
  const okSubject = fieldErr("subject", !subject);
  const okDate = fieldErr("exam", !date);
  if (!okSubject || !okDate) return;

  if (modalForm.dataset.editing) {
    const exam = getExam(modalForm.dataset.editing);
    if (exam) {
      exam.subject = subject;
      exam.date = date;
    }
    save();
    modal.close();
    render();
    toast("Exam updated");
  } else {
    const exam = { id: uid(), subject, date, deckIds: [], cardIds: [] };
    state.exams.push(exam);
    save();
    modal.close();
    setView({ name: "exam", examId: exam.id });
    render();
    toast("Exam created — now assign decks or cards");
  }
}

function deleteExamDialog(exam) {
  openModal(`
    <div class="modal-inner">
      <h2>Delete “${esc(exam.subject)}”?</h2>
      <p class="subtitle">Assigned decks and cards stay untouched. This cannot be undone.</p>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" id="btn-cancel">Cancel</button>
        <button type="button" class="btn btn-danger" id="btn-confirm">Delete exam</button>
      </div>
    </div>`);
  modalForm.dataset.action = "";
  $("#btn-cancel", modalForm).onclick = () => modal.close();
  $("#btn-confirm", modalForm).onclick = () => {
    state.exams = state.exams.filter((e) => e.id !== exam.id);
    save();
    modal.close();
    setView({ name: "home", examId: null });
    render();
    toast("Exam deleted");
  };
}

/* ---------- Toast ---------- */

let toastTimer = null;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}

/* ---------- Wire up static UI ---------- */

$("#btn-new-deck").onclick = newDeckDialog;
$$(".nav [data-nav]").forEach((btn) => {
  btn.onclick = () => {
    setView({ name: btn.dataset.nav, deckId: null });
    render();
  };
});
$$(".theme-switch button").forEach((btn) => {
  btn.onclick = () => setTheme(btn.dataset.themeOpt);
});
$("#btn-global-type").onclick = () => {
  state.typeAnswer = !state.typeAnswer;
  save();
  render();
  toast(state.typeAnswer ? "Type answers on by default" : "Type answers off by default");
};

/* ---------- Init ---------- */

setTheme(state.theme);
render();
