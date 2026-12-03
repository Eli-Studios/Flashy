# RemFlash

A RemNote-inspired spaced-repetition flashcard app. Pure vanilla HTML, CSS, and JavaScript — no frameworks, no dependencies, no build step.

## Run it

Open `index.html` in any modern browser, or serve the folder:

```bash
npx serve .        # or: python3 -m http.server
```

Everything (decks, cards, scheduling, theme) is stored in your browser's `localStorage`.

## Features

- **Three themes** — Dark modern, Light modern, and Paper (creamy paper look with pencil-like colors), switchable in the sidebar.
- **Decks** — group your cards; due counts are shown in the sidebar and on Home.
- **Two card types**
  - *Basic* — front / back.
  - *Cloze* — wrap text in `{{double braces}}`; one card is generated per cloze, e.g. `The capital of France is {{Paris}}`.
- **Spaced repetition** — an SM-2 inspired scheduler with Again / Hard / Good / Easy grades. The next interval is previewed on each button. Already-learned cards only come back when they are actually due.
- **Study again** — once every card in a deck is studied (nothing due, nothing new), the Study button turns into “🔁 Study again”, letting you deliberately re-review the whole deck or all decks on demand.
- **Type answer mode (opt-in, three levels)** — decide where you type the answer before it is revealed:
  - *Global* — the “⌨ Type answers” toggle in the sidebar sets the app-wide default.
  - *Deck* — the “⌨ Type answers” button in a deck cycles Default (follow global) → On → Off.
  - *Card* — the “Type answer” segment in the add/edit card dialog overrides per card (marked with a ⌨ flag in the card list).
  - Precedence: **card > deck > global**. Answers are compared case-insensitively, ignoring punctuation and extra spaces, with instant correct/incorrect feedback.
- **Keyboard-first review** — `Space`/`Enter` flips, `1–4` grade, `Esc` exits. Press `A` on a deck view to add a card.
- **Back arrows** — every page you land on (decks, exams, exam detail, review) has a `←` button that returns to the last visited page; finishing or exiting a review also returns to where the session was started.
- **Exam scheduler** — create exams from the Home page header (“📅 New exam”, leftmost button) or from the dedicated **Exams page** in the sidebar, with a subject and date. Assign whole decks or individual cards to each exam from its detail page. The Exams page lists all exams sorted by date with countdowns and progress; each exam shows a countdown, learned/total progress, and a daily pace target. Exam sessions study just the exam’s cards, “Study all” serves new cards from the nearest exam first, and reviews are automatically pulled in before the exam so nothing slips past it.
- **Stats** — due now, new cards, total cards, and a study streak.

## Files

| File         | Purpose                                            |
| ------------ | -------------------------------------------------- |
| `index.html` | App shell: sidebar, main area, `<dialog>` modal    |
| `styles.css` | All styling; themes via CSS custom properties      |
| `app.js`     | State, SM-2 scheduling, rendering, review flow     |
