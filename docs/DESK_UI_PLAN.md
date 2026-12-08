# The desktop app's interface: a VS Code frame

Status: plan, waiting for the owner's approval (2026-12-08). Nothing here is built.

This file is written for whoever executes the plan (a person or an agent) without
the conversation that produced it. The code is in `operonx-studio-desk`
(`frontend/`, `src-tauri/`, `backend/`). The app it changes is 1.0.0, described in
`DESKTOP_APP_PLAN.md`.

## 1. Why

The owner's review of 1.0.0, in their words: the interface is a web app with a code
screen bolted on, and it should be an editor. Four complaints:

1. The window's title bar and menu are Windows' white ones over a dark app.
2. Clicking "Code" jumps to another screen. An editor always has its explorer and
   its content area; the Picture, flows and runs are views inside that frame, and
   every divider drags.
3. The code screen only resembles VS Code: wrong fonts, wrong measures, and syntax
   colours that are often wrong.
4. The assistant is the web studio's chat. It must be Claude Code as the VS Code
   extension presents it, because the owner will write code in this app.

## 2. The target

Two mock-ups, approved as the direction on 2026-12-08:

- `desk-ui/frame-code.png`: the main frame (explorer, code, terminal, Claude Code).
- `desk-ui/frame-split.png`: the Picture as an editor tab, split beside the code.
- `desk-ui/highlight.png`: the syntax colours, compared with the owner's VS Code.

Their sources are `desk-ui/mock-shell.html` and `desk-ui/mock-editor.html` (static
pages, not app code; they need Monaco, `vscode-textmate`, `vscode-oniguruma`, the
grammar and the theme beside them to run).

```
┌ title bar: logo · menus · back/forward · search · layout toggles · window buttons ┐
├──┬─────────────┬───────────────────────────────┬─────────────────────┤
│  │ SIDE BAR    │ EDITOR GROUPS (tabs, splits)  │ CLAUDE CODE          │
│A │ one view of │ files, the Picture, a flow,   │ (secondary side bar) │
│C │ the active  │ a run, an eval, Monitor       │                      │
│T │ activity    ├───────────────────────────────┤                      │
│  │             │ PANEL: Terminal · Problems…   │                      │
├──┴─────────────┴───────────────────────────────┴─────────────────────┤
│ status bar                                                            │
└───────────────────────────────────────────────────────────────────────┘
```

## 3. Decisions (do not reopen without the owner)

| # | Decision |
|---|---|
| U1 | The frame is VS Code's: activity bar, side bar, editor groups, panel, secondary side bar, status bar. Its measures are VS Code's (section 5). |
| U2 | The look stays operonx: the violet graphite surfaces and the glass (`studio-dark.css` tokens). Only the frame's structure and measures are VS Code's. |
| U3 | Code is coloured by VS Code's own TextMate grammars with the GitHub Dark theme file (plan D2 stands). The editor's background is operonx's surface, not the theme's `#24292e`. |
| U4 | No LSP (plan D5 stands). So no semantic colours: names such as `os` and parameters stay the default colour, where VS Code with Pylance colours them. |
| U5 | The Picture, a flow's canvas, a run, an eval and Monitor are editor tabs. None of them is a screen. |
| U6 | The assistant becomes Claude Code: the extension's behaviour, on the `claude` CLI the backend already runs. The extension's code is proprietary and is not copied; its layout and behaviour are the reference. |
| U7 | The logo is the png files, unchanged. |

Open, for the owner (section 8): the floating "Ask the assistant" button, the
light theme, and what the old studio chat's extras become.

## 4. Rules for whoever executes this

- One phase at a time, in order. Each ends with the app running, a screenshot of
  every state its checklist names, and the owner's yes before the next begins.
- The frontend is plain JS and CSS served from disk: no bundler, no framework.
  New code follows that.
- A phase that moves a screen keeps its behaviour: every route it called is still
  called, every action it had is still reachable. List what moved where in the
  commit.
- Sizes and open tabs are remembered per project (localStorage, as `code.js` does).
- Keyboard first: every action added has VS Code's shortcut when VS Code has one.
- Windows and Ubuntu both. A phase is not done on one of them alone.
- Budgets from `DESKTOP_APP_PLAN.md` section 6 still hold; measure after phases 2 and 5.

## 5. Measures (VS Code's, to copy exactly)

| Part | Value |
|---|---|
| Title bar | 35 px high (30 on Windows when not custom; ours is custom: 35) |
| Activity bar | 48 px wide, icons 24 px, active item: 2 px bar on the left |
| Side bar | 170 px minimum, 300 px default; header 35 px, 11 px uppercase |
| Tree row | 22 px high, 8 px indent per level, 16 px icon, Segoe UI 13 px |
| Tabs | 35 px high, 13 px text, file icon, close button, 1 px top line on the active one |
| Breadcrumbs | 22 px high |
| Editor | Consolas 14 px, line height 19 px, minimap on |
| Panel | header 35 px, 11 px uppercase tabs |
| Status bar | 22 px high, 12 px text |
| Sash | 4 px hit area, highlighted on hover after 300 ms |
| Interface font | Segoe UI on Windows, system-ui (Ubuntu) on Linux; monospace only for code and terminal |
| Icons | Codicons (the font VS Code ships; MIT and CC BY 4.0) |

## 6. Phases

### Status, 2026-12-08 (operonx-studio-desk main, not yet released)

- Phase 1, title bar: done. The window has no system frame; menus, window
  buttons and dragging are the page's (`POST /api/desk/command`). Checked in the
  real app on Windows; not yet on Ubuntu.
- Phase 2, the frame: done (`frontend/workbench.js`, `workbench.css`). Not done:
  a second editor group beyond "canvas beside the code".
- Phase 3, explorer and editor: done. Colours computed by the backend (see
  phase 7), Consolas 14/19, minimap, codicon chevrons, file marks. Search and
  Source Control are the code screen's own views, moved into the side bar.
- Phase 4, Claude Code: the core is done: permission modes (ask, auto, plan),
  the CLI's permission prompts answered in the page (diff, Accept / Accept all /
  Reject, Allow / Deny), `@` files, the conversation as a plain timeline.
  Not done: a session as an editor tab, lines added/removed in the header,
  "Fix with Claude Code", "Add to Chat", removing the old code paths.
- Phase 5, views as tabs: every screen opens as a tab and none replaces the
  frame; Flows is a side bar view. Not done: Runs/Monitor/Data side views with
  their own lists (they are link lists now), the Picture's legibility.
- Phase 6, panel and keys: the panel is under every screen; Ctrl+B, Ctrl+J,
  Ctrl+Alt+B, Ctrl+\, Ctrl+W, F1, Ctrl+Shift+E/F/G, Ctrl+P, Ctrl+Shift+P work.
  Not done: Output and Runs tabs in the panel, Ctrl+Tab, Ctrl+1/2/3, Ctrl+K chords.
- Phase 7: most of it. Done, all parsed in Rust (`views.rs`): sheets
  (.xlsx/.xls/.ods) and CSV/TSV as a grid by window; markdown preview; images
  and PDF; a file of any size read-only by window (a 25 MB, 400,000-line log
  scrolls to its end); notebooks to read. Measured in a debug build: a
  100,000-row CSV's first window 233 ms, later windows 4 to 20 ms. Not done:
  the JSON tree; budgets on a release build.
- Colours from Rust: measured 2026-12-08 on a 50,000-line Python file (2 MB),
  same grammar (MagicPython) and theme. In the page (vscode-textmate + onig
  wasm, headless Edge): first paint 112 ms, one edit 31 ms, the whole file
  3.4 s (about 15,000 lines/s), done in slices on the page's thread. Native
  Rust (`irosashi` 0.4.0, a port that states byte-identical output to
  vscode-textmate; needs Rust 1.94, built here with 1.93 and
  `--ignore-rust-version`): the whole file 1.18 s (about 42,000 lines/s), same
  colours on the lines compared. `syntect` is out: it does not read VS Code's
  grammars. **Done 2026-12-08** (`tokens.rs`, `tokens.js`): the editor takes
  the backend's colours as semantic tokens for the lines on screen; Monaco's
  own tokenizer is the placeholder underneath; the page's wasm is removed.
  Release build, 50,000 lines: typing to the right colour 17 to 42 ms.
- Layout, 2026-12-08: Claude Code alone in the secondary side bar; Details
  (what is picked on a canvas) a section at the foot of the side bar; Play a
  tab of the bottom panel. Claude Code runs as in VS Code (no ban on `src/`,
  the person's MCP servers, commands asked), tried with Sonnet in ask and
  auto modes.
- Since the first status: Sonnet is the default model; "Fix with Claude Code",
  "Add to Chat" (Alt+K), the newest runs in the side bar, Ctrl+Tab, larger
  Picture labels and visible edges are done; plan mode, accept, reject and
  deny were each tried for real with Sonnet.
- Since then (2026-12-08, release build where measured): the JSON tree with
  search (`key: value`, `jsontree.rs`; 27 MB: first screen 257 ms, a search 18
  to 57 ms); phase 7's budgets met (100k-row xlsx 64 ms, CSV 114 ms, 10 MB
  log 32 ms, page heap under 1 MB more); the panel's Output tab (`output.rs`,
  also written to `logs/studio.log`); Claude Code as an editor tab ("Open in a
  new tab": one conversation, in the tab or in the side bar) with its lines
  added and removed in the tab and the header; Ctrl+3 goes to Claude Code (two
  editor groups only); done steps quieter; the Picture's small words about
  11 px on screen.
- Phase 8, begun 2026-12-08. The owner looked at three proposals and 29 of the
  world's themes (their own files, coloured by the app's engine;
  `backend/examples/theme_samples.rs`) and chose Tokyo Night: the code theme
  is `backend/assets/ox-night.json`, Tokyo Night (MIT) with its keywords on
  the app's lavender, three too-dark colours lifted, every readable colour
  mixed 6% towards the surface, and its comments as published (the owner:
  raised to AA they read as variables). This replaces D2 and 3a's "Code" row;
  function names are Tokyo Night's blue, in code only. The editor's
  placeholder rules, selection and cursor, the terminal's 16 colours and the
  JSON tree follow it. The frame: no GitHub colour left in `desk.css`; the
  neutrals lean violet. Not done: the other themes (golden, platinum, blue),
  the canvas, the Picture, charts, one scale for type, radius and spacing.
- Later on 2026-12-08. Repositories renamed on GitHub: the app is now
  `operonx-studio` (was `operonx-studio-desk`), this repository is
  `operonx-monitor`; the local folders keep their old names for now. The
  Python studio (`operonx_studio`) is removed from this repository; the
  toolkit and the docs stay.
- Phase 8, more: the command palette carries Remote-SSH and the everyday
  commands; the canvas and the screens have no blue left; the code's keywords
  follow the studio's theme (golden, platinum, blue) while the rest of the
  code's colours stay; font sizes and radii of the frame sit on one scale.
  Not done: charts seen with real data, one spacing scale.
- Projects over SSH, hardened and tried on a real server (24 cores, load
  unchanged): the install is whole or absent (a cut upload, two machines at
  once), a program that does not start is sent again by itself, the server
  program runs with 2 threads at nice 10 and removes older versions nobody
  runs, the app beats every 20 s and the program ends by its own watchdog
  when the beats stop. Every step is a line in Output. CI keeps the Linux
  server program for a week, to try a change on a server before a release.
- The state folder (`~/.operonx`): `housekeeping.rs` is the one table of what
  the studio writes there and each name's limit, swept a minute after start
  and daily; a test fails when code writes a name with no rule. The picture
  cache is one file a project, written over.
- Handoff, end of 2026-12-08 (the owner moves the session to Opus). Read
  this first. App repository: `Work/operonx-studio-desk` locally, named
  `operonx-studio` on GitHub, main at `0765a15`. This repository:
  `Work/operonx-studio` locally, `operonx-monitor` on GitHub.
  What is left, in the order to take it:
  0. **CI: green since run 48062228185.** The red run
     was a test that failed by the time of day, not the new code: the
     insights fixture's runs are dated 2026-12-01, the default retention takes
     a playground run after 7 days, and the sweep behind the first read
     sometimes deleted one before the monitor counted it (6 for 7). Fixed in
     the fixture (`route_tests.rs`: its project keeps runs forever). That run
     was still going when the session was handed over. When green, its
     `remote-linux-x86_64` artifact is the server program for item 1. A CI run
     takes about 12 minutes.
  1. **SSH: checked on Linux, 2026-12-08 21:00 (`educa-backend`), works.**
     With the session's own `sshd` frozen (`kill -STOP`), the server program
     ended at 90 s, its `--heartbeat`: state `Z`, no file open, port and
     memory free. It stays a zombie only until its parent can reap it (the
     frozen `sshd`); `kill -CONT` and it was gone. An earlier "still running"
     was the check's mistake: `kill -0` counts a zombie. Left on the server:
     nothing (`~/.operonx/desk`, `/tmp/ox-hello`, the recents line and the
     picture cache of the test removed; the owner's own `~/.operonx` kept).
  2. **CI.** The Linux server program is built after the whole app; a job of
     its own would give the artifact sooner. A push cancels the run before
     it, so push once and wait. This machine has no `node`: the frontend
     tests run in CI only.
  3. **Phase 9: done.** The audit (`docs/RUST_AUDIT.md` in the app's
     repository, 33 findings) is fixed but for two: the store's writer task
     (a flush measured at 0.7-0.9 ms, not worth a thread) and macOS children
     ending with a crashed parent (needs the Python side). App commits:
     `1e37bfd` (panics unwind and are logged, limits on every wait and body),
     `eedcbb0` (246 `.lock().unwrap()` to `locked()`, no blocking kill on a
     worker, cancel-safe extraction, the remote connect off the sessions
     lock), `aabdf51` (speed, measured with the `perf_*` benches under
     `--profile perf`: a 4,000-delta answer 157 -> 11 ms, the IR 168 -> 0.17
     ms, jobs 502 -> 27 ms, a file poll 322 -> 3 ms; `changes_since` one
     `git diff` and no longer empty on tracked files), `abd3d12` (the
     conversations searched through FTS5: 394 -> 6 ms over 60,000 messages;
     accents ignored, "đ" as d, words found by their start), `f902ba0` (the
     three children outside the Windows job put in it; a test kills a parent
     as a crash does and sees the child end; a test fails any `spawn()` not
     contained). The app itself is not in the job: the updater's installer
     must outlive it. No startup sweep of leftovers: a pid can be reused, so
     it could kill the wrong process (the owner's call). Not measured: the
     app against VS Code (start, memory, typing, terminal); the owner may ask.
  4. **Phase 10.** Research done: `docs/CLAUDE_CODE_FEATURES.md` in the app's
     repository (the official docs, 25 sections, and section 26, what a real
     2.1.336 run sends). The owner's words: not only the agent map; manual
     `/compact`, auto-compact, the limits left per window always in view, and
     Claude Code's own `/` commands typed as in the CLI; make it convenient.
     Done since: the mock, approved by the owner
     (`docs/desk-ui/phase10/assistant-mock.png`), and phase 10 rewritten
     around it with its sixteen parts and the order of work. Built since,
     each part tried for real with Sonnet: all sixteen (see the phase's
     list). App main at `439fccf`. Phase 10 is done.
  5. **Phase 8, the rest.** Charts seen with real data: done (a scratch
     project's runs; the Monitor's bars were GitHub blue and its grid cool
     grey, because `Theme.token` read `<html>` and the desk's palette is on
     `<body>`; fixed in `e647cdf`). The Picture could not be seen headless (no
     WebGL). One spacing scale: measured, not applied, the owner decides.
     `studio.css` has 43 spacing values in 2,179 places; the scale proposed is
     2, 4, 6, 8, 12, 16, 24, 32 (and 1 for hairlines). Off it today: 10 px
     (285 uses), 14 px (109), 3, 5, 7 and 9 px (about 200), 18 and 20 px
     (51). Moving those changes almost every screen by a pixel or two, so it
     needs a page of samples first, as this phase's rule says.
  6. **Housekeeping.** Done: this repository's names say operonx-monitor
     (`install.sh` takes out an install under the old name first); ruff is
     clean. Left, for the owner: the local folders' rename (later); whether
     this plan and `docs/desk-ui/` move to the app's repository (10 tracked
     files; the untracked `phase8/` and `phase10/` shots are test pictures,
     about 9 MB, better left out of git); `operonx studio` in the operonx
     library still looks for an `operonx-studio` command (the Python studio,
     gone) and tells people to clone `operonx-studio` and run `install.sh`,
     which is now the app's repository: it should open the desktop app or say
     how to get it. That is a library change: a PR and a release.
  7. Several Claude Code sessions at once; Ubuntu not tried; not released (no
     version or tag until the owner asks).

### 3a. The palette (decided 2026-12-08)

| Part | Colour |
|---|---|
| Window | `#0f0d16`, with the two violet glows |
| Panes (side bars, panel) | `rgba(24,21,33,.72)` glass, line `rgba(255,255,255,.07)` |
| Editor and tabs | `#14121c`; the active tab has a 1 px lavender top line |
| Text | `#e6e9ee`, secondary `#b4bdc8`, faint `#8f99a6` |
| Accent (the only one) | lavender `#a48ff7`: selection, focus, running, links, file chips, the send button |
| States only | green `#7ee2a8`, red `#ff8e8e`, amber `#ffb86b` |
| Code | `ox-night`: Tokyo Night, lavender keywords, dimmed 6% (phase 8) |

No blue in the chrome. A new part takes its colour from this table.

### Phase 1: the title bar

- [ ] The window has no system decorations (`decorations(false)` in
      `src-tauri/src/main.rs`); the page draws the bar.
- [ ] The bar: logo, the menus (File, Edit, Selection, View, Go, Run, Terminal,
      Help) as HTML menus that call what the native menu's items call today
      (`on_menu`), back and forward, the search box in the middle (opens Ctrl+P),
      the three layout toggles, minimise, maximise, close.
- [ ] Dragging the bar moves the window; double-click maximises; the window
      resizes from its edges; Windows' snap layouts work on the maximise button.
- [ ] Alt opens the menus; their shortcuts are shown and work.
- [ ] The start screen has the same bar (without the project's parts).
- [ ] The native menu is removed on Windows and Linux.

Done when: no white pixel remains around the app on Windows 11 and Ubuntu, and
every item the native menu had works from the new one.

### Phase 2: the frame

- [ ] A layout module (`frontend/workbench.js`) owns the six parts and their
      sashes: sizes drag, double-click resets, a part hides at its minimum.
- [ ] The activity bar switches the side bar's view and never the editor area.
      Top group: Explorer, Search, Source Control. Below a separator: Flows, Runs,
      Monitor, Data. Bottom: account, Settings.
- [ ] Clicking the active activity hides the side bar (Ctrl+B does too).
- [ ] Editor groups: tabs, drag to reorder, split right and down (Ctrl+\),
      drag a tab to another group, close (Ctrl+W), preview tabs (single click
      opens in italics, double click keeps).
- [ ] The panel (Ctrl+J) and the secondary side bar (Ctrl+Alt+B) open and close.
- [ ] The status bar: branch, sync, problems on the left; runs' store, operonx
      version, cursor, indentation, encoding, line ending, Python on the right.
      Each is a button that does what VS Code's does where there is one.
- [ ] The old top bar, rail, hub tabs and `#btn-right` are gone
      (`project.html`, `shell.js`).
- [ ] Layout, open tabs and the active one are restored on reopening the project.

Done when: with a file open, every other part can be opened, sized and closed
without the file leaving the screen.

### Phase 3: the explorer and the editor

- [ ] Explorer tree at section 5's measures: file-type icons, git letters (M, U,
      D) and colours on the right, indent guides, inline rename, new file and
      folder, drag to move, the context menu VS Code has for the actions the
      backend supports.
- [ ] Sections under the tree: Outline (operonx's: the file's flows and ops),
      Timeline (the file's commits).
- [ ] Search view: the existing search, as VS Code lays it out (results by file,
      match highlighted, replace).
- [ ] Source Control view: the existing git, as VS Code lays it out (changes,
      staged, message box, commit button, the file's diff opens as a tab).
- [ ] Highlighting by TextMate: `vscode-textmate` and `vscode-oniguruma` (MIT)
      in `frontend/vendor/`, grammars copied from VS Code's built-in extensions
      (MIT) for Python, TOML, YAML, JSON, Markdown, shell, JS/TS, HTML, CSS,
      Dockerfile, SQL, Rust; the GitHub Dark theme file (MIT) for token colours.
      Two things the mock taught: the theme's colours go to Monaco as
      `encodedTokensColors` without the map's first (empty) entry, and the theme
      needs a default rule with a foreground or Monaco throws.
- [ ] Editor options as section 5; breadcrumbs with icons; minimap; sticky
      scroll; the diff editor for git and for Claude's changes.
- [ ] `highlight.png` is reproduced in the app: same file, same lines, same
      colours, checked side by side with the owner's VS Code.

Done when: the owner cannot tell a screenshot of the code area from VS Code's
except by the background colour and the names section 3 U4 excludes.

### Phase 4: Claude Code

The backend already runs `claude -p --input-format stream-json --output-format
stream-json` per turn, with sessions, resume, the MCP tools and undo
(`assistant*.rs`). This phase changes what the page shows and adds what the
extension has that the studio's chat lacks.

- [ ] The secondary side bar holds Claude Code. A session can also open as an
      editor tab ("Open in New Tab") and several can be open at once.
- [ ] Header: the session's title, its lines added and removed, new session,
      history (past sessions, searchable, resumed on click), the menu.
- [ ] The conversation as the extension shows it: the person's message in a box,
      each tool call as one line (tool, target, result) that opens for detail,
      thinking folded, text as markdown, code blocks with copy.
- [ ] Edits are proposed, not written: a diff in the conversation and the same
      diff as an editor tab, with accept and reject (per change and for all).
      Needs the CLI's permission prompts answered by the page: a permission tool
      over the existing MCP server (`--permission-prompt-tool`), in place of
      today's fixed `--permission-mode acceptEdits`.
- [ ] Permission modes in the input box: ask before edits, accept edits, plan.
      Shift+Tab cycles them.
- [ ] The input: `@` mentions files (and the editor's selection, with Alt+K),
      `/` lists the CLI's slash commands, images paste, the model is chosen
      there, Enter sends, Esc stops the turn.
- [ ] The editor's selection and open file are in the context (already sent as
      plan N6) and shown as a chip that can be removed.
- [ ] "Fix with Claude Code" on a problem; "Add to Chat" on a selection.
- [ ] The floating "Ask the assistant" button and the old panel
      (`assistant.js`, `panel.js`'s part) are removed once the above is in.

Done when: the owner does a real change in a project (ask, review the diff,
accept, run it) without leaving the app or missing something the extension has.

**Rule (the owner, 2026-12-08): it is Claude Code, on this project.** What
runs in the panel is the same Claude Code a person has in VS Code, started in
the project's folder: the same settings, `CLAUDE.md`, skills, commands, hooks,
MCP servers, permission rules and sessions, and nothing of it switched off or
narrowed by the studio. What the studio adds for operonx (its tools, its
knowledge) comes after, and only as additions.

### Phase 5: the studio's views as tabs

- [ ] Side bar views: Flows (flows, services, jobs: today's flow rail), Runs
      (the runs list with its filters), Monitor (its charts' index and alerts),
      Data (knowledge bases, the ontology).
- [ ] Editor tabs: the Picture, a flow's canvas, a run, a comparison, an eval,
      a dataset, Monitor, a prompt, Settings pages (resources, storage,
      environment). Each has an icon and a title, and restores on reopen.
- [ ] From code to picture and back: "Open canvas beside" becomes a split;
      a click on an op reveals its line in the other group, and the reverse
      (this exists in `code.js`; it moves to the workbench).
- [ ] The inspector (a node's details) is a view in the secondary side bar or
      the panel, chosen with the owner when this phase starts.
- [ ] The Picture is legible at the default zoom: labels at least 12 px and at
      full contrast, edges visible without hovering. (The owner's first remark on
      1.0.0; `frame-split.png` shows today's faint one.)

Done when: every screen 1.0.0 had is reachable as a tab or a view, and none
replaces the frame.

### Phase 6: the panel and the keys

- [ ] Terminal in the panel: several, named, split, the shell chosen, kill;
      Ctrl+` toggles, Ctrl+Shift+` makes a new one.
- [ ] Problems: lint's findings, by file, a click goes to the line; the count is
      the status bar's.
- [ ] Output: the studio's own log and a service's or job's log, chosen from a list.
- [ ] Runs: the newest runs as they happen (the pulse's `newest`), a click opens
      the run as a tab.
- [ ] Shortcuts as VS Code: Ctrl+P, Ctrl+Shift+P, Ctrl+Shift+E/F/G, Ctrl+B,
      Ctrl+J, Ctrl+\, Ctrl+1/2/3, Ctrl+Tab, Ctrl+W, Ctrl+K Ctrl+W, Ctrl+G,
      Ctrl+Shift+O, F1. The command palette lists every command with its key.

Done when: the owner works a day in it with VS Code's habits and reports no key
that did something else.


### Phase 7: every kind of file, light (the owner, 2026-12-08)

Asked for while phase 4 was under way: more kinds of file will need colours or
a view of their own, and the work is to be done in Rust so that showing a file
stays as light as possible (VS Code is heavy; this app must not be).

- [ ] Rule: a file is read, parsed and cut to what is on screen by the backend
      (Rust); the page only draws rows it is given. No parser library in the page.
- [x] Colours from Rust: the TextMate grammars run in the backend (`irosashi`,
      VS Code's grammars and GitHub Dark), tokens sent per visible range and
      kept per line; the page's wasm tokenizer is removed (measured first).
- [ ] More grammars: TOML, Jinja, `.env`, CSV, log, diff, Makefile, Dockerfile,
      C/C++, Java, PHP, Ruby, Lua, Kotlin, Swift (those VS Code ships).
- [ ] Markdown: a rendered view beside the source (`pulldown-cmark`), code
      blocks coloured by the same grammars, the two scrolling together.
- [ ] Excel and CSV: a grid (`calamine` for .xlsx/.xls/.ods), sheets as tabs,
      rows sent by window so a large sheet opens at once; read-only first.
- [ ] JSON and JSONL: a folding tree for large files, rows by window.
- [ ] Images, SVG and PDF: a viewer (size, zoom); notebooks (.ipynb) read-only.
- [ ] Large and binary files: a file over a few MB opens by window, never whole;
      a binary file says what it is instead of showing noise.
- [ ] Budgets, measured: a 10 MB file or a 100,000-row sheet shows its first
      screen in under 200 ms; opening a file adds no more than a few MB to the
      page's memory.

### Phase 8: one palette, lavender, for the whole app (the owner, 2026-12-08)

The code is coloured with GitHub Dark (blue strings, blue constants) inside a
lavender frame: two palettes side by side. This phase designs the colours of
every part as one system, code included, and replaces decision D2.

- [ ] A code theme of the studio's own, built on the lavender accent: the
      roles (keyword, string, constant, function, type, comment, tag, key)
      each get a colour chosen for the window's surface `#14121c`, contrast
      checked (WCAG AA for text), none of them the chrome's blue. The backend
      holds the theme (`backend/assets`), so the editor, the markdown preview,
      the notebook view and Claude Code's diffs all take it from one place.
- [ ] The same roles for the other themes the studio has (golden, platinum,
      blue: the `studio-theme` skill): the code theme follows the theme chosen.
- [ ] A pass over every surface with the palette table (3a): title bar, side
      bars, tabs, panel, status bar, menus, the canvas (ops, edges, doors), the
      Picture, runs and monitor (charts, status marks), grids, Claude Code's
      timeline, dialogs, the home screen. Every colour is a variable; a hex
      value in a rule is a defect.
- [ ] States the same everywhere: hover, focus, selected, running, failed,
      disabled; one focus ring; one radius and one spacing scale.
- [ ] Type: the code font and the interface font, their sizes and weights, as
      a short scale used by every part.
- [ ] Shown to the owner as a page of samples (code in five languages, every
      part's states) before any of it replaces what is there.

### Phase 9: a review of the Rust code (the owner, 2026-12-08)

An audit of the whole Rust codebase (`backend`, `src-tauri`) as a senior Rust
engineer would do it, for reliability, safety at run time, speed and upkeep.
First the audit and its report, with evidence; no code changes until the
owner has read it.

Look first for:

1. Failures at run time: needless `unwrap()`, `expect()`, `panic!()`,
   unchecked indexing, integer overflow, stack overflow (deep recursion).
   Known: about 194 `.lock().unwrap()` in the older files (assistant*,
   services and others); the newer files use `locked()`, which recovers a
   poisoned lock.
2. Async and threads: blocking work inside async tasks, heavy CPU work on
   Tokio's workers, tasks spawned without bound, no backpressure, deadlocks,
   contended locks, locks held across `.await`.
3. Speed: needless clones, too many allocations, the wrong data structures,
   avoidable serialising and parsing, memory that only grows.
4. Errors: errors swallowed, error types too generic, wrong retries, no
   timeout or cancellation.
5. Shape: too many `Arc<Mutex<T>>`, abstractions with no use, modules tied
   too tightly, logic written twice, owners not clear.
6. Readiness for real use: leaked resources, too little logging, unsafe
   assumptions about concurrency, how each part fails.

Rules for the review:

- Real bugs and risks that matter, not theory; no remarks on formatting,
  naming or taste.
- No new abstraction or complexity without a clear gain; working code is not
  rewritten for style.
- Follow the important paths and read the callers and callees before
  reporting anything.

Each finding gives: its severity (Critical, High, Medium, Low), the exact file
and line, why it is a problem and how it would show, and the fix advised. The
report opens with a summary of the most important findings, in order.

- [x] The audit, as a report for the owner.
- [x] The fixes the owner picks from it, each measured where it touches speed.

### Phase 10: Claude Code's panel, designed for what Claude Code does (the owner, 2026-12-08)

The panel was drawn for a chat: a question, an answer, a list of steps.
Claude Code does more than that, and the panel hides or flattens most of it.
VS Code's own panel is not the model to copy: the owner finds several of its
choices poor. This phase rebuilds the panel around Claude Code's features.
The owner's words: not only the agent map; `/compact` and auto-compact; the
limits left per window; Claude Code's own `/` commands typed as in the CLI;
"make it convenient and optimal".

**The design to build is the mock the owner approved on 2026-12-08.** Open it
before writing any of this phase, and again when a part is done, and compare:

![The panel in three states](desk-ui/phase10/assistant-mock.png)

- The page itself: `docs/desk-ui/phase10/assistant-mock.html` (static; its
  CSS holds the measures and colours to copy).
- One state each: [A, a turn running](desk-ui/phase10/assistant-mock-a.png),
  [B, Claude asks](desk-ui/phase10/assistant-mock-b.png),
  [C, commands and usage](desk-ui/phase10/assistant-mock-c.png).
- What Claude Code sends, field by field: `docs/CLAUDE_CODE_FEATURES.md` in the
  app's repository (section 26 is a real run of 2.1.336; trust it over the
  docs where they differ).

The parts, each with where its data comes from. "Today" was read from
`assistant_relay.rs` and `assistant.js` on 2026-12-08.

| # | Part (state in the mock) | Data from Claude Code | Today |
|---|---|---|---|
| 1 | Limits strip under the header, always there: 5-hour, week, the model's week, context (A, B, C) | `rate_limit_event.rate_limit_info.unifiedWindows`; context from `result.usage` | Hidden in a card behind the ring; a nudge from 80% |
| 2 | Sessions as tabs with a state dot and lines added/removed (A) | The app's own sessions; one CLI process each | One session at a time |
| 3 | To-do checklist that stays in view while the turn runs (A) | `TodoWrite` input, or `tool_use_result.newTodos` (`content`, `status`, `activeForm`) | One step, "Planned" |
| 4 | Agent map: the main thread and each sub-agent as a lane with its type, what it does now, tokens, time, background mark; open a lane to read its steps (A) | `system/task_started`, `task_progress`, `task_updated`, `task_notification`; inner messages by `parent_tool_use_id` with `--forward-subagent-text`; the tool is named `Agent` | One step, "Delegated" (only `Task` is labelled); inner steps dropped in `translate` |
| 5 | Running behind: background commands and monitors with Output and Stop (A) | `Bash` with `run_in_background`, `Monitor`, `task_started` with `is_backgrounded` | Steps only |
| 6 | A line while the API is retried (A) | `system/api_retry` (`attempt`, `max_retries`, `retry_delay_ms`) | Nothing: the panel looks stuck |
| 7 | The plan as a card: Approve, Approve and auto-accept edits, Keep planning (B) | `ExitPlanMode` through the permission prompt | Text in the timeline |
| 8 | Claude's questions as buttons, with "Other…" (B) | `AskUserQuestion` (`questions`, `options`, `multiSelect`) through the permission prompt | Not drawn as choices |
| 9 | Permission prompts with a diff (B) | The permission prompt tool | Done: keep |
| 10 | Rewind to before a message: files and conversation (B) | File checkpointing; see section 10 of the inventory | Not there |
| 11 | Compaction: a line when it happens, by whom (B); Compact now, Compact with instructions, auto-compact Off / Auto / at N tokens (C) | `system/compact_boundary` (`trigger`, `pre_tokens`, `post_tokens`); `/compact [instructions]` as the prompt; `--autocompact` | The line for an automatic one; "Save & start fresh" only |
| 12 | The `/` menu in groups: Claude Code's commands, skills and project commands, the studio's own; typed and filtered as in the CLI (C) | `system/init`: `slash_commands`, `skills`, `plugins`; a command is sent as the prompt (`/context`, `/compact`, `/usage`, `/cost` tried and working in `-p`) | Three commands of the app's own |
| 13 | Plan limits card: every window with percent and reset time (C) | As part 1; `/usage` gives the model family's week too | The card exists; fewer windows |
| 14 | Context by category (C) | `/context` (a markdown table in an `assistant` message with `local_command_source`) | The ring: one number |
| 15 | MCP servers with state and Sign in (C) | `system/init.mcp_servers` (`status`: `connected`, `needs-auth`, `pending`) | Not shown |
| 16 | The composer's foot: mode, model, effort; Stop while running; a message typed while running is queued or steers (A, B, C) | `permissionMode`; the interrupt capabilities in `init.capabilities` | Mode, model, effort and queue exist: restyle |

Rules for this phase:

- Rust does the work: the relay parses, keeps each list by window and sends
  the page only what it draws. A sub-agent's steps are fetched when its lane
  is opened, not streamed to a closed lane.
- Nothing is guessed: a part whose event the CLI did not send is not drawn.
- Every part is tried for real with Sonnet (never Fable), in ask, auto and
  plan modes where they differ.
- The colours and sizes are the app's variables; the mock's hex values are
  the same palette written out.

Order of work, one part done and shown before the next:

- [x] The research: `docs/CLAUDE_CODE_FEATURES.md` (app's repository).
- [x] The mock, seen and approved by the owner (2026-12-08).
- [x] The relay: pass on `task_*`, `rate_limit_event`, `api_retry`,
      `compact_boundary`, `init`'s lists and to-dos as typed events; label
      `Agent`; keep sub-agents' inner steps, bounded. Tests from the captured
      run.
- [x] Parts 1, 6 and 13: the limits strip, the retry line, the limits card.
- [x] Parts 3, 4 and 5: to-dos, the agent map, running behind.
- [x] Parts 7 and 8: the plan card and questions.
- [x] Parts 11, 12, 14 and 15: compaction, the `/` menu, context, MCP.
- [x] Part 2: several sessions as tabs.
- [x] Part 10: rewind.
- [x] The old code paths these replace are removed.
- [x] Part 16: the composer's foot as the mock: mode, model and effort
      chips under the box; attach, @, / and Send or Stop; Follow and
      Expand in the box's corner; narrow panels drop the effort, then @ and /.

Found while building, and decided:

- Auto-compact is Auto or at N tokens (at least 100k), with no Off: the
  CLI's `/autocompact` takes `auto|<tokens>` and refuses off. The mock's
  Off is not built.
- Each Edit, MultiEdit and Write shows its own diff under its step, as
  Claude Code does (the CLI's `structuredPatch`, cut in Rust to 240 lines);
  a failed step is red, a done one green.
- The `/` menu's words come from the CLI's `initialize` answer (every
  command with its description and argument), kept ten minutes a folder.
- Rewind uses the CLI's `rewind_files` with file checkpoints on
  (`CLAUDE_CODE_ENABLE_SDK_FILE_CHECKPOINTING`) and the message id from
  `--replay-user-messages`; checkpoints carry across the per-turn forks.
  Files changed by Bash or sub-agents are not put back (the CLI's limit).

## 7. Risks

- **A custom title bar on Linux.** Window dragging and resizing without
  decorations differs between desktops (GNOME on Wayland especially). Phase 1
  tries it on a real Ubuntu before phase 2 starts; the fallback is the system's
  bar on Linux only, dark.
- **Permission prompts.** Phase 4's accept and reject depends on the CLI's
  permission-prompt tool behaving in stream-json mode as documented. Check it
  first, in an hour's spike, before designing the diff flow around it.
- **Size of the change.** `studio.css` (6,352 lines), `shell.js` and
  `assistant.js` (3,763 lines) are built around screens. Phase 2 will delete and
  move a large part of them; it is done on a branch and merged whole.
- **Grammar weight.** Oniguruma's wasm is about 470 KB and each grammar 20 to
  200 KB; they are loaded when a language is first opened, not at start.
- **Glass and speed.** Blur over many panes costs GPU time (seen on Flow zoom in
  1.0.0). Panes are opaque over the editor and the canvas; blur stays on the
  title bar, menus and floating parts.

## 8. Open questions for the owner

1. The old chat had things the extension does not: the studio's own tools shown
   as cards (open a run, point at an op), starters, "what a turn changed" with
   undo. Keep them inside Claude Code's panel, or drop them?
2. A light theme: keep (GitHub Light for code), or dark only for now?
3. The inspector: secondary side bar beside Claude Code, or the panel?
