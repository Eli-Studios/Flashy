# RemFlash

A RemNote-inspired spaced-repetition flashcard app. Pure vanilla HTML, CSS, and JavaScript — no frameworks, no dependencies, no build step.

## Run it

Open `index.html` in any modern browser, or serve the folder:

```bash
npx serve .        # or: python3 -m http.server
```

Everything (library, cards, exams, scheduling, theme) is stored in your browser's `localStorage`. Old flat-deck data is migrated automatically.

## Features

- **Three themes** — Dark modern, Light modern, and Paper (creamy paper look with pencil-like colors), switchable in the sidebar.
- **Wiki-style library** — no rigid decks: organize cards like a wiki with **folders and pages**.
  - Folders can contain pages *and* subfolders, nested as deep as you like.
  - The sidebar shows the whole tree with collapsible folders, due-count badges, and 📅 markers on anything with an exam; the “Library” title opens a full **Library page** where new folders and pages are created.
  - **Colored folders & bulk expand/collapse** — folder icons get a RemNote-style color from a curated palette, cycled per sibling group and seeded per branch so neighbors never clash, and the sidebar, the Library page, and every folder page have **Expand all** / **Collapse all** buttons.
  - **3D folder & page icons** — folders render as layered SVGs (rounded tab peeking out behind a soft gradient front flap) that scale crisply at any size; pages use a matching theme-aware sheet icon with folded corner and text lines everywhere (sidebar, trees, tiles, headings, and the New page button).
  - **Folder pages are tree views** — opening a folder shows its contents as an expandable/collapsible tree (with drag & drop reordering and nesting) instead of a tile grid; pages still open the familiar card list.
  - **Drag & drop** — rearrange by dragging pages or folders in the sidebar tree or on the Library page: drop them on the **middle of a folder** to nest inside it, on a row’s **top or bottom edge** (or anywhere on a page row) to **reorder** above/below that row, and on empty space to move back to the top level (folders can’t be moved into themselves).
  - Every folder and page opens with a breadcrumb trail (`Home / Folder / Sub / Page`) for one-click navigation.
  - Studying a folder reviews **all** cards in every page inside it; studying a page reviews just that page. Due counts always reflect the whole subtree.
- **Import from RemNote** — the **⬆️ Import** button (Home page or Library page) accepts RemNote exports: paste text or load a `.rem`/`.md`/`.txt`/`.csv` file. `.rem` files (RemNote's native "RemNote (Complete)" export, a zip of JSON) are unpacked in the browser and converted from RemNote's rich-text model — `text`/`backText` card pairs, rich-text cloze deletions, list-answer powerups, and `[[rem references]]` resolved to their names. It also understands RemNote's text syntax — `Q >> A`, `Q == A`, `Q → A`, multi-line fronts ending in `>>` (indented bullets become the answer), `{{cloze}}` deletions with `{({hints})}`, `>>1.` list answers, `>>A)` multiple choice (bolded option = correct), `::` concept cards, and skips disabled cards — plus plain indented Q&A, line pairs, and CSV/TSV. A live preview shows what will be created, you pick an existing page or a new one, and duplicates are skipped automatically. Unreadable `.rem` archives show a clear, persistent error inside the import dialog instead of just a flash toast.
- **Structure-aware `.rem` import** — when a `.rem` export contains RemNote's raw JSON (rems with `key`/`value`, `parent`/`children`), Flashy rebuilds your real hierarchy instead of dumping flat cards: documents and folders become Flashy folders (RemNote items tagged `/folder` or with the `o_f` folder flag stay folders even when empty), leaf documents become pages, and cards attach to their page. When the archive also contains **`cards.json`** (part of every RemNote "Complete" export), Flashy uses it as the **authoritative card list**: it imports exactly the cards RemNote generated — including explicit front (`f`) and back (`b`) directions and cloze ids — so the imported total matches RemNote's own accounting. Cards that can't become text flashcards are counted and reported in the preview instead of being silently dropped: image occlusions (drawn rectangles over pictures), cards whose answer is only an image, and cards inside deleted (trash) folders. Content created inside portals (type-6 rems) is spliced back into the surrounding page so nothing is lost. Without `cards.json`, card types are detected from the export itself: `text`/`key` + `backText`/`value` pairs, rich-text cloze deletions (`cId`, plus a normal card when the same bullet also has an answer), multi-line/set cards (indented children as the answer), List Answer powerups (numbered items), Multiple Choice (bold option = correct), concept/descriptor pairs (`Lehrjahr` → `26/27`), and `::`-separated fronts. Plain notes without an answer are not turned into cards, powerup/tag definitions are skipped, and **Type in Answer**-tagged cards keep their type-in-answer setting. Doc-level cards that don't belong to a page get an inner page named after their folder. The import preview shows the folder/page tree with per-page card counts and imports the whole structure in one click — no target page needed. In heuristic mode (no `cards.json`), RemNote counts every concept card twice (front→back and back→front), so the dialog offers a **"Concept cards in both directions"** option (on by default, remembered across imports) that imports the reversed card for each concept/descriptor pair; uncheck it to import one card per concept pair only.
- **Two card types**
  - *Basic* — front / back.
  - *Cloze* — wrap text in `{{double braces}}`; one card is generated per cloze, e.g. `The capital of France is {{Paris}}`.
- **Spaced repetition** — an SM-2 inspired scheduler with Again / Hard / Good / Easy grades. The next interval is previewed on each button. Already-learned cards only come back when they are actually due.
- **Study again** — once every card on a page (or in a folder) is studied (nothing due, nothing new), the Study button turns into “🔁 Study again”, letting you deliberately re-review on demand — per page, per folder, or the whole library from Home.
- **Type answer mode (opt-in, three levels)** — decide where you type the answer before it is revealed:
  - *Global* — the “⌨ Type answers” toggle in the sidebar sets the app-wide default.
  - *Page* — the “⌨ Type answers” button on a page cycles Default (follow global) → On → Off.
  - *Card* — the “Type answer” segment in the add/edit card dialog overrides per card (marked with a ⌨ flag in the card list).
  - Precedence: **card > page > global**. Answers are compared case-insensitively, ignoring punctuation and extra spaces, with instant correct/incorrect feedback.
- **Keyboard-first review** — `Space`/`Enter` flips, `1–4` grade, `Esc` exits. Press `A` on a page view to add a card.
- **Back arrows** — every page you land on (folders, pages, exams, exam detail, Stats, review) has a `←` button that returns to the last visited page; finishing or exiting a review also returns to where the session was started.
- **Exam scheduler** — create exams from the Home page header (“📅 New exam”, leftmost button) or from the dedicated **Exams page** in the sidebar, with a subject and date. Assign whole pages or individual cards to each exam from its detail page (nested pages are listed with their full path, e.g. `School / Biology`). The Exams page lists all exams sorted by date with countdowns and progress; each exam shows a countdown, learned/total progress, and a daily pace target. Exam sessions study just the exam’s cards, “Study all” serves new cards from the nearest exam first, and reviews are automatically pulled in before the exam so nothing slips past it.
- **Statistics page (📊 in the sidebar)** — a RemNote-inspired overview of your memory:
  - **Memory** — a stacked bar splitting all cards into New / Short-term memory / Long-term memory (a card goes long-term once its review interval passes 21 days), plus an average memory-strength gauge per card (0–100%, based on the interval).
  - **Remembering** — retention rate (share of reviews not graded “Again”) for all time and the last 30 days, total review count, and the full Again / Hard / Good / Easy grade distribution.
  - **Activity** — reviews per day over the last 14 days as a bar chart.
  - **Forecast** — upcoming review workload for the next 7 days, including overdue cards in “Today”.
  - Overview row with due now, new cards, 30-day retention, and study streak. Every graded review is logged (capped at 2,000 entries) so statistics survive reloads.

## Files

| File         | Purpose                                            |
| ------------ | -------------------------------------------------- |
| `index.html` | App shell: sidebar, main area, `<dialog>` modal    |
| `styles.css` | All styling; themes via CSS custom properties      |
| `app.js`     | State, SM-2 scheduling, tree model, rendering      |
