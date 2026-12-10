<div align="center">

<img src="docs/logo.svg" width="88" alt="Flashy logo">

# Flashy

**Flashcards that live in your browser — fast, private, and yours.**

Spaced repetition, exams, statistics, and a wiki-style library.
No accounts, no cloud, no tracking: your cards never leave your device.

![vanilla JS](https://img.shields.io/badge/vanilla-JavaScript-e9c46a)
![no dependencies](https://img.shields.io/badge/dependencies-0-3faf6e)
![no build step](https://img.shields.io/badge/build%20step-none-8b7cf6)
![offline](https://img.shields.io/badge/works-offline-3a9bd5)
![themes](https://img.shields.io/badge/themes-3-d64541)

</div>

---

## A quick look

**Dark modern**

<img src="docs/screenshots/dark.svg" width="100%" alt="Flashy home screen in the dark theme">

**Light modern**

<img src="docs/screenshots/light.svg" width="100%" alt="Flashy home screen in the light theme">

**Paper**

<img src="docs/screenshots/paper.svg" width="100%" alt="Flashy home screen in the paper theme">

One app, three moods — switch anytime from the sidebar.

## Why Flashy?

- **It remembers so you don't have to.** Cards you struggle with come back
  sooner; cards you know come back later. Every session is tuned to your memory.
- **Your data stays yours.** Everything is stored right in your browser —
  no sign-up, no server, no telemetry. Study on a plane, in a bunker, offline.
- **Zero setup.** One folder of plain HTML/CSS/JS files. Open the index.html and start studying.
- **It grows with you.** Organize knowledge like a personal wiki: folders,
  pages, and drag-and-drop — not a pile of loose decks.
- **It plays nice with RemNote.** Bring your existing `.rem` exports over and
  Flashy rebuilds your entire hierarchy.

## Getting started

**Option 1 — just open it**

1. Download the repository (green *Code* button → *Download ZIP*).
2. Unzip it anywhere.
3. Open `index.html` in your browser. That's it — start adding cards.

> ⚠️ **On Android?** Opening `index.html` straight from a device folder (via a
> file manager) hands Chrome a blocked `content://` context: saving is
> disabled, and versioned asset URLs fail there — Flashy falls back to the
> plain files automatically and tells you about the limits in a banner. For
> the full experience (styles, saving, everything) use **Option 2**
> (GitHub Pages) or a small local web-server app instead. See
> [Phones & tablets](#phones--tablets) below.

**Option 2 — GitHub Pages**

Enable Pages for the repository (*Settings → Pages → deploy from branch*),
and your flashcard app gets its own URL you can bookmark on any device.

**Option 3 — clone it**

```bash
git clone https://github.com/Eli-Studios/Flashy.git
```

## Studying

Press **Study** on any page or folder and Flashy runs you through everything
that's due — the counter only moves for cards you've truly finished, and a
card graded *Again* comes back later without inflating it. Reveal the answer
and four large grade buttons appear in the middle of the page — Flashy
already **pre-selects the one you'll most likely need**, so you just hit
**Enter** to confirm, or press **←/→** (or click) to pick another.
The suggestion follows how you're actually doing:

- Typed the answer and got it wrong? → **Again** is pre-selected
- Failed this card earlier in the session, or it keeps slipping? → **Hard**
- A mature card you haven't stumbled on in weeks? → **Easy**
- Everything else → **Good**

| Grade | What happens |
|-------|--------------|
| **Again** | The card comes back in this session, and sooner overall |
| **Hard** | A short interval — you'll see it again soon |
| **Good** | The interval grows — you're making progress |
| **Easy** | A long break — you clearly know this one |

**A smarter order than your library.** Flashy never runs you through your
pages top to bottom. Reviews come before new cards, everything is shuffled,
and cards from the same page are actively spread apart — interleaving
different topics is what makes knowledge stick and keeps your brain from
guessing "what comes next". Even a card you failed comes back a few slots
later at a slightly unpredictable position, so you recall it instead of
remembering where it sat.

**Delete without fear.** Removed a card, a page, or a whole folder by
mistake? Flashy quietly keeps each card's learning history (its schedule,
progress, and due date) in a local archive. Re-import or re-type the same
card later — even weeks afterwards — and it picks up exactly where it left
off: finished cards are still finished, due cards are still due. Nothing is
sent anywhere; the archive lives in your browser and remembers up to 5000
cards.

Over time the intervals stretch from days to months, so a few minutes a day
is all it takes to keep thousands of cards alive.

**Fix cards on the fly** — spot a mistake mid-review? Hit *Edit card* under
the flashcard, correct it, and keep going: the fix lands in the card, in the
page it belongs to, and in the rest of your session instantly. On the session
summary, **Enter** presses *Done*.

**Type-in answers** — want to be quizzed properly instead of just flipping
cards? Turn on *type answers* globally, per deck, or for a single card, and
you'll have to write the answer out. For multi-answer cards you get one input
field per expected answer, judged individually. Muscle memory included.
Every **Study** and **Study again** button tells you how many cards are
waiting, so you always know what clicking it means.

**Smart answer check** — exact strings are a bad way to judge knowledge, so
Flashy has an optional intelligent checker (the *Smart check* pill on Home,
next to *Type answers* — both pills are colored when on and quietly grayed
out when off). It
understands that `the processor`, `a Processor` and `processor` are the same
answer, forgives small typos (even inside single words of a long answer),
ignores filler words and word order, and matches number words with digits.
It also reads the back of the card the way you wrote it: a parenthesized
hint like `Paris (France)` may be left out, `input/output` accepts either
word, and every line of a multiline back is an answer of its own. And it
runs **100% offline** — a small
deterministic pipeline in plain JavaScript, no cloud, no AI model, no network.
When it isn't sure, it never guesses: it asks *"Count it as correct?"* and
you decide with **Shift+1** (correct) or **Shift+2** (wrong) — the card is
graded right away, the regular grade buttons stay out of your way.

**Multiline answers** — an answer can span several lines (a numbered list, a
set of facts, or a "which one is right?" with one marked answer). Flashy
shows them as a tidy list on the answer side and quizzes each item on its
own. Long cards stay comfortable too: the view **auto-scrolls** so the
next answer field — and later the *Again / Hard / Good / Easy* buttons —
are always in sight, and fields you've already answered quietly
collapse out of the way (click one to correct it).

**"Study again"** — once every card in a deck has been studied, the button
changes to *Study again*, so you're never stuck wondering what's left.

## Exams

Big test coming? Go to **Exams**, give it a date and a subject, and assign
your decks. Flashy keeps a countdown on your home screen so you always know
how long you have — and which decks to prioritize.

## Focus timer (Pomodoro)

Studying works best in short, focused sprints with real breaks in between —
breaks are when your brain consolidates what you just reviewed. Flashy has a
focus timer built right in:

- The **focus timer lives in the sidebar footer** — hit *Start focus* and the
  sidebar expands to show the stopwatch. Click anywhere outside and it shrinks
  to just the running clock (header and controls fold away); click the clock
  to bring them back (the cogwheel opens its settings)
- A round is 25 minutes of studying, then a 5-minute break — after four
  rounds you've earned a long 15-minute break (all adjustable)
- The timer counts **how many cards you finish per round**, so you can see
  what each sprint actually did for your memory
- A gentle sound and a notification let you know when a round ends
- **The clock survives a closed tab** — close Flashy mid-round and the timer
  pauses; reopen it and the countdown continues exactly where it stopped,
  shrunk to just the running clock until you click it
- **New exam** (on Home and on the Exams page), *Edit* and *Delete* all open
  their dialogs again — scheduling an exam paces your new cards day by day
- The **Stats** page tracks your focus rounds, minutes, and cards per day

## Statistics

The **Stats** page shows how your memory is actually doing: how much you've
studied, how well you retain, and how your long-term memory is growing.
Watch the due pile shrink as your intervals stretch. A search field lets you
dig through every card — with its page, memory stage and strength — and your
query stays until you clear it.

## Your personal wiki

Flashy replaces the classic "deck list" with something better:

- **Folders and pages** — nest knowledge the way you think about it
- **Search that follows you.** Every search lives behind a magnifying glass:
  Home, the Library, Stats and the exam card picker. Type a few letters and
  the tree/grid narrows to the matches — nested pages surface with their
  folder path, collapsed folders open automatically so nothing hides from
  you, and each query is remembered across visits until you clear it
- **A block editor that feels like Anytype or RemNote.** Pages are living
  documents made of blocks — press **Enter** to split, **Backspace** to merge,
  type `# `, `- `, `1. `, `> ` or `[] ` for instant headings, lists, quotes
  and to-dos, or press **/** for the full block menu — it now offers **every
  toolbar command** (bold, italic, links, media, embeds, undo, redo) plus all
  blocks (headings, lists, to-dos, quotes, code, dividers, flashcards,
  clozes). Grab a block's handle to drag it anywhere, tick to-do checkboxes
  right in the page, and everything auto-saves as you type
- **Room to think.** Pages give you a big, calm writing surface — a tall,
  wide document view that feels like a real sheet of paper instead of a
  cramped form, so long notes stay a joy to edit
- **A toolbar that appears when you need it.** The formatting toolbar stays
  invisible while you write and slides in the moment you **select text** —
  select something to format it, click away and it's gone again. Floating
  below the page, it stays put while you scroll a long document and only
  exists while you're actually in a page. Full **undo / redo** included
  (Ctrl+Z / Ctrl+Shift+Z, or the arrow buttons in the toolbar)
- **Everything has a shortcut.** Every editor command is one sensible keystroke
  away — hover any toolbar button to see its combo:

  | Action | Shortcut |
  | --- | --- |
  | Bold / Italic / Link | Ctrl+B / Ctrl+I / Ctrl+K |
  | Heading 1 / 2 / 3 | Ctrl+Alt+1 / 2 / 3 |
  | Numbered list / Bullet list / To-do | Ctrl+Shift+7 / 8 / 9 |
  | Quote | Ctrl+Shift+Q |
  | Cloze deletion | Ctrl+Alt+C |
  | Flashcard | Ctrl+Alt+F |
  | Code block | Ctrl+Alt+J |
  | Divider | Ctrl+Alt+- |
  | Undo / Redo | Ctrl+Z / Ctrl+Shift+Z |
  | Indent / Outdent | Tab / Shift+Tab |
  | Save a dialog (edit card, rename, …) | Ctrl+Enter |
  | Block menu | type `/` |

  These follow the conventions you already know from Google Docs and Notion,
  and none of them collide with a browser shortcut.
- **A preview that studies with you.** Switch to *Preview* and the editor
  steps aside: below the floating toolbar you see only the flashcards, each
  one a real study card — question first, click it to flip to the answer,
  exactly like in a learning session
- **A collapsible cards view while you write.** Below the floating toolbar
  lives the *Flashcards from this page* section — collapsed by default, one
  click to expand, and it shows every derived card the way you'll meet it in
  review
- **Markdown, HTML, CSS & JavaScript — auto-detected.** Plain text is
  Markdown; a raw HTML block is rendered live in a sandboxed frame, so
  `<style>` and `<script>` inside it actually run (safely isolated from the
  app)
- **Media right inside your pages and cards.** Add images, audio, video and
  PDFs four ways: the **/** menu (*Image or file*), the toolbar's image
  button, **paste**, or **drag & drop** onto the page. They render inline —
  pictures as pictures, audio and video as players, PDFs as scrollable
  documents — and you can drop the same references onto a flashcard's front
  or back, so a card can show a diagram, play a pronunciation, or open a
  whole chapter. Media lives in your browser's own storage (IndexedDB, up to
  50 MB per file) and is **included in every backup**. Missing files (say, on
  a device you never synced to) show a polite placeholder instead of breaking
- **Embeds from the services you already use.** Put a link on its own line —
  a YouTube or Vimeo video, a SoundCloud track, a Spotify playlist, or a
  direct link to an image/audio/video file — and it becomes a real embedded
  player on the page and on the card. Only well-known providers may embed
  themselves; random links stay plain text, and nothing ever loads from an
  unknown domain. Every image, video and embed can be **resized** — click it
  and drag the corner handle; your size is remembered
- **Nothing is stuck.** Click any media element to select it, then press
  **Delete** (or right-click it and choose *Delete*) to remove it; the same
  right-click menu deletes whole blocks
- **Cards grow out of your notes.** A line like `Question >> Answer` is a
  flashcard, `` `spans like this` `` become cloze deletions, and indented
  answers turn into multi-answer cards. Edit the document and your cards
  follow — scheduling is preserved for every card you keep. A card **indented
  under another card** stays its own card, and while studying it you'll see
  the higher-level questions above it as quiet context chips — an answer
  never appears out of thin air

#### How to write a multiline flashcard (30 seconds)

Multiline cards are for questions with several answers — vocabulary lists,
steps of a process, names of all the bones in the hand:

1. Write a line like `Name the planets? >> Mercury`.
2. Put the cursor at the **end of that line** and press **Enter** — the
   editor automatically starts an indented answer list below the question
   (a toast confirms it the first time).
3. Type the next answer (`Venus`), press **Enter** again, type `Earth`, and
   so on — one answer per line, as many as you like.
4. Press **Enter** on an empty answer line (or **Backspace** on one) to end
   the list and continue writing normal text.

That's it: every indented line under the question is one expected answer.
While studying, you type (or reveal) them one at a time — each answer gets
its own input field in *Type answers* mode, and Enter jumps to the next one.

Handy details:

- You can also just write it by hand — any indented line under a
  `Question >> Answer` line becomes an extra answer.
- **Tab / Shift+Tab** indents or outdents the current line or selection, so
  you can turn existing lines into answers afterwards.
- Indenting a whole `Question >> Answer` line (Tab) makes it a **sub-card**
  nested under the card above — great for related follow-up questions.
- **Drag & drop** — grab a page in the sidebar or Library and drop it into a
  folder, above or below a sibling to reorder, or onto empty space to move it up
- **Expand / collapse all** with one click
- **Colorful folders** — folder icons pick tasteful colors automatically, so
  big libraries stay scannable
- **One crisp icon family** — every button and heading uses a matching
  line-icon set instead of emoji, so the interface feels calm and coherent

## Phones & tablets

Flashy is built for small screens too — phones, tablets, and e-ink tablets:

- **Drawer navigation**: the sidebar slides in from the left (hamburger button
  in the top bar) and closes again when you pick a page, so the whole screen
  stays yours while studying.
- **Touch drag & drop**: long-press a page or folder in the tree, then drag it
  into a folder or between rows — same moves as on desktop, no mouse needed.
- **Comfortable touch targets**: buttons, tree rows, and grade buttons size up
  on touch devices.
- **Adaptive layout**: grade buttons, dialogs, the editor toolbar, and the
  home grid all reflow for narrow screens; safe-area insets keep things clear
  of notches and gesture bars.
- **Calm motion**: animations are disabled when your system asks for reduced
  motion — handy for e-ink displays.
- **Blocked-storage warning**: if the browser can't save (see the Android note
  above), a dismissible banner appears instead of the app silently losing
  your work.

The best mobile experience is the GitHub Pages URL — open it once in Chrome
and use *⋮ → Add to Home screen* to get an app-like icon.

## Coming from RemNote?

Export your RemNote data (**Everything → Export → Rem → `.rem`**) and drop the
file into Flashy's **Import** dialog. Flashy reads RemNote's raw export format
and rebuilds your real structure — folders stay folders, pages become pages,
and the imported card count matches what RemNote itself reports. Image
occlusions and trashed items are detected and reported instead of silently
vanishing. Flashy also reads each item's **creation date** and places your
imported folders and pages **oldest first**, so the outline you built over the
years appears in the order you actually created it.

You can also import plain text (`Q >> A`, cloze `` `deletions` ``, multiple
choice, lists), CSV, and more — with a live preview before anything is saved.
Multiline answers come along too: write `Front >>` and put the answer items on
the following lines, and they import as one multi-answer card.

## Backups

Everything in Flashy lives on your device, so keep a backup. The slim **rail
at the top of the sidebar's edge** floats there unobtrusively and is always
visible — and if you need more room for your library, just **drag the
sidebar's edge** to resize it (double-click the edge to reset):

- **Floppy button** — saves a backup *immediately*: one dated file
  (`flashy-backup-2024-05-01-1423.json`) written straight into your Flashy
  folder, no dialogs
- **Restore button** — pick any earlier backup file and confirm; everything
  is replaced with the state from that day
- **Cogwheel** — backup settings: choose your backup folder, and set up
  **auto-backup** with any interval from 5 seconds up to months (seconds,
  minutes, hours, days, weeks, months). You can set the interval before or
  after ticking the auto-backup box — it is always editable.

A backup is the complete application state, not just cards:

- All folders, pages, and cards (including scheduling and type-in-answer flags)
- Your exams and exam assignments
- Statistics and your study log
- Focus-timer (Pomodoro) history and settings
- All settings, including the current theme
- Your **media library** — every image, audio file, video and PDF you embedded
  travels inside the backup file

Browsers without folder access automatically download the file instead — save
it wherever you keep your Flashy files. Your backup file is plain JSON,
readable by anyone (or any script) that wants to peek inside.

With auto-backup enabled, a fresh backup quietly lands in your Flashy folder
at your interval while Flashy is open — so you can never lose more than a few
minutes of work.

## Sync devices

Study on your laptop, review on your tablet — Flashy syncs **directly between
devices, peer to peer**. Your library never touches a server: the data travels
straight from one device to the other over the same Wi-Fi or the internet
(WebRTC), and it is **end-to-end encrypted** the whole way.

> Media files currently stay on the device that stores them — sync transfers
> your pages and cards (with their media references), so on a freshly synced
> device embedded files show a placeholder until you back up & restore there.

### One code, that's it

Open the **sync button on the rail at the sidebar's edge** on both devices:

1. On the first device tap **Show my code** — a short code like
   `K7F2-M3XA-9QTD` appears and is **copied automatically**
2. On the other device tap **I have a code** and type it in — the connection
   starts **by itself** the moment the code is complete
3. Watch the two devices find each other, verify the code and **merge both
   libraries automatically**. Nothing to confirm, nothing to paste back

That's the whole flow. If anything goes wrong you get a plain-language
explanation (unreachable helper, code already in use, a typo in the code …)
instead of a silent failure. And a **manual mode** with the classic
exchange-code ritual is still one click away for networks that block
everything.

**What "verified" means** — during the handshake both devices check that they
used the *same* sync code by decrypting a greeting from each other. A wrong
or mistyped code is caught by the encryption itself and nothing is changed;
you'll see a clear "the codes don't match" message. No codes to compare by eye.

**What gets merged** — both libraries are combined, nothing is deleted: pages
and cards are united, cards you studied on either device keep their full
history, and when two copies of a card diverge the one you studied more wins.
The dialog also offers **advanced** actions (merge again, replace one side's
library) and a **Disconnect** button.

**How it stays secure** — no account, no server, no cloud:

- Every payload is encrypted with **AES-256-GCM**; the key is derived from
  your **full sync code** with **PBKDF2 (200,000 rounds)**. The code never
  leaves your devices in full
- The connection helper only helps the devices *find* each other — it relays
  opaque WebRTC signalling and learns **neither your data nor your key** (the
  meeting room is derived from only the first 8 characters of the code)
- The WebRTC channel itself is DTLS-encrypted on top of that — two
  independent layers of protection
- Nothing about the connection is stored; closing the dialog tears the
  channel down completely
- Settings like your theme and timer stay per-device on purpose

*A note on networks:* syncing always works inside the same Wi-Fi/LAN. Over
the internet it works between most home networks; a few very strict
corporate/carrier firewalls block direct peer-to-peer connections — if that
happens, sync on the same network instead, use a mobile hotspot, or fall
back to the manual mode.

## Privacy

Flashy has no backend. There is no account, no analytics, and no cloud. All
your cards, settings, and progress live in your browser's local storage on
your device — and the only network traffic Flashy ever makes is the
**optional device-to-device sync** you start yourself, encrypted end-to-end.
Clear your browser data and it's gone — so take a **Backup** before doing a
deep clean.

## Contributing

Ideas, bug reports, and pull requests are welcome! Open an issue describing
what you'd like to see, or fork the repo and surprise everyone.

Built with plain HTML, CSS, and JavaScript — no frameworks, no dependencies,
no build step. If you can write a web page, you can hack on Flashy.
