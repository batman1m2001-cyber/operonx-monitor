# Desktop interface: handoff, 2026-12-08

For the agent that continues `docs/DESK_UI_PLAN.md`. Read this file first, then
the plan's sections 3 (decisions), 3a (palette) and the phase you work on. This
file says where the work stands, what to do next in order, and what must not be
done. Everything here was true at commit `d991578` of `operonx-studio-desk`.

## 1. The owner's rules (all still in force)

- The owner writes Vietnamese. **Answer in a few lines**, result first, at most
  one question. Long replies anger them. Short progress notes between tool calls.
- Keep working until the list in section 5 is done; do not stop to ask what the
  plan already decides.
- **Rust, carefully** (said 2026-12-08): no careless `unwrap` (handle the case
  or keep the invariant in the type), never hold a lock while doing slow work,
  blocking work goes in `spawn_blocking` or its own thread, no allocation per
  token or per row in hot loops.
- **Light.** The backend (Rust) reads, parses and cuts to the window on screen;
  the page draws what it is given. No parser library in the page, no wasm.
- **Palette.** Lavender `#a48ff7` is the only accent. No blue in the chrome.
  A new part takes its colour from the plan's table 3a. The operonx logo stays
  the png files, never redrawn.
- **Claude Code in the app is Claude Code** (plan, phase 4, the rule in bold):
  same settings, `CLAUDE.md`, skills, hooks, MCP servers and permission rules a
  person has in VS Code, on the project's folder. The studio only adds.
- Test Claude Code with **Sonnet**, never Fable (cost). Sonnet is the default.
- The machine runs hot: `cargo ... -j 4`, one build at a time, no parallel
  compiling agents, leave no process running.
- The owner's installed app (1.0.0, `%LOCALAPPDATA%\operonx studio\`) may be
  open: **never kill it**. Kill only the process you started, by its PID.
- Do not run anything on the owner's SSH servers without asking.
- Git, both repos: `git -c user.name="thanglq" -c user.email=<the owner's email> commit`,
  straight to `main`, push in a separate command. Trailer:
  `Co-Authored-By: <the model> <noreply@anthropic.com>`. (The operonx library
  repo has other rules; it is not touched by this work.)
- Do not release (no version bump, no tag) until the owner asks.

## 2. Where things are

| What | Where |
|---|---|
| The app | `C:\Users\Dell\Desktop\Work\operonx-studio-desk` (workspace: `backend`, `src-tauri`, `frontend/`) |
| The plan and this file | `C:\Users\Dell\Desktop\Work\operonx-studio\docs\` |
| Backend crate | package `operonx-studio-backend`, lib `studio_backend`, axum |
| Page | `frontend/*.js`, `*.css`, plain scripts in the order of `frontend/project.html`, served from disk and bundled on the fly; top-level names are shared between scripts |
| Test project | mr-finance, pid `53775a6f9d3e`, at `~/.operonx/workspaces/mr-finance-85909475` (the owner's real project: leave no file behind) |
| Toolchain | Rust stable 1.100 (the `irosashi` crate needs 1.94 or newer) |

Files that matter for what is left:

- `frontend/workbench.js`, `workbench.css`: the VS Code frame (title bar,
  activity bar, side bar, editor tabs, panel, right column, sashes). It moves
  existing elements into the frame and wraps the globals `syncChrome` and
  `switchTab`.
- `frontend/shell.js` lines 180 to 270: the right column's state
  (`panelState`, `applyPanels`, `showSide`, `hideSide`, `peekSide`, `unpeek`,
  `window.oxSide`). `frontend/project.html` lines 142 to 152: its markup
  (`#sidebar > #sidetabs, #inspector, #playground, #chatdock`).
- `frontend/panel.js`: the bottom panel (`showTab`, `window.OxPanel`).
- `frontend/claudecode.js`, `assistant.js`: the Claude Code panel.
- `backend/src/assistant.rs` (`mode_args`, `asks`), `assistant_relay.rs`
  (`common_args`, `run_turn`, `permit`), `assistant_api.rs` (routes),
  `backend/assistant/knowledge.md` (the prompt the studio appends).
- `backend/src/tokens.rs` and `frontend/tokens.js`: the editor's colours.
- `backend/src/views.rs` and `frontend/viewers.js`: sheets, markdown, images,
  PDF, long files by window, notebooks.

## 3. How to run and check

Build and test (from `operonx-studio-desk`):

```
cargo build -p operonx-studio-backend -j 4
cargo test  -p operonx-studio-backend -j 4        # 198 lib tests + golden, all pass
```

Run a dev backend against the working tree (absolute paths, Windows):

```
target/debug/operonx-studio-backend.exe --port 8765 --frontend C:/Users/Dell/Desktop/Work/operonx-studio-desk/frontend
```

Then `http://127.0.0.1:8765/p/53775a6f9d3e/code` in a browser. In a plain
browser `POST /api/desk/command` answers 501 (two console errors): expected,
the page adds `body.wb-noframe`.

Screenshots and measurements: Playwright through `uv run --with playwright
python script.py`, with `pw.chromium.launch(channel="msedge")`. The page's API
for a script: `OxCode.open(path)`, `OxCode.editor`, `monaco`,
`oxSide.show('assistant')`. Start the backend with `subprocess.Popen`, kill it
with `taskkill /PID <pid> /T /F` in a `finally`. Look at every screenshot
before saying a thing works.

The real app (Tauri) beside the owner's installed one: set
`OPERONX_STUDIO_SECOND=1`, a separate `WEBVIEW2_USER_DATA_FOLDER`, and
`WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port=9342`, then
`connect_over_cdp`.

Traps met so far:

- The Bash tool collapses `\\n` to `\n` inside heredocs: write scripts with the
  Write tool, not with `cat <<EOF`.
- Python on this machine prints cp1252: no `→` in `print`.
- `backend/tests/golden.rs` compares `frontend/factory2d.js`, `factory.css`
  and `studio.css` (recoloured) with files in `backend/tests/golden/`. A change
  to one of those three sources must be carried into its golden file, or the
  test fails.
- `workbench.js` holds codicon characters as real PUA characters, not `\uXXXX`
  escapes: a text replace on an escape does not match.
- Axum's JSON body limit is 2 MB; `/view/tokens` raises it to 32 MB because a
  document's whole text is posted once.

## 4. What is done

Phases 1 to 6 of the plan are done except the items in section 5. Phase 7:

- Sheets and CSV as a grid by window, markdown preview, images, PDF, any file
  read-only by window, notebooks: done (`views.rs`).
- **Colours from Rust: done, wasm removed** (commit `3b7beda`, hardened in
  `d991578`). How it works:
  - `tokens.rs` runs VS Code's grammars with `irosashi` (257 grammars built
    in, GitHub Dark from `backend/assets/github-dark.json`). One document per
    open model, each behind its own lock; per line it keeps the incoming and
    outgoing state, so a line whose text and incoming state are unchanged is
    not read again. After answering, a thread reads the rest of the file in
    steps of 400 lines.
  - `GET /api/p/{pid}/view/token-types` gives the legend (every colour of the
    theme times every font style). `POST /api/p/{pid}/view/tokens` takes
    `{key, name, from, to}` plus `text` (first time) or
    `edit: {first, tail, was, lines}` (the lines between the first `first` and
    the last `tail` lines replaced); answers `{from, lines: [[start, length,
    type, ...] per line], total, lang}`, `resend: true` when it wants the
    text, `lang: null` when there is no grammar. `{key, forget: true}` drops it.
  - `tokens.js` registers a `DocumentRangeSemanticTokensProvider` for every
    language, asks for the viewport plus 300 lines each side, and calls
    Monaco's `_tokenizeViewportNow` right after an edit or a jump (Monaco
    alone waits 100 ms). Monaco's own tokenizer stays underneath, so typed
    text has a colour at once and the backend's covers it.
  - Measured on a release build, 50,000 lines of Python (2.5 MB): typing to
    the backend's colour 17 to 42 ms; the end of the file right after opening
    0.8 s once; later jumps 120 to 170 ms.
- **Claude Code as in an editor** (commit `d991578`): the ban on writing
  `src/` removed; `--strict-mcp-config` only when
  `OPERONX_STUDIO_CHAT_STRICT_MCP=on`; the page's `auto` mode is the reach
  `accept` (`--permission-mode acceptEdits` plus the permission prompt, so
  commands are still asked); only Read, Grep, Glob, LS, Task and `mcp__studio`
  are allowed ahead; `knowledge.md` rewritten so it no longer tells Claude to
  only draft. **Unit tests pass; not yet tried with a real turn** (task 1).

## 5. What is left, in this order

### Task 1: try Claude Code for real (Sonnet), fix what differs

One turn in mode `auto` on mr-finance, in a fresh conversation with the model
set to Sonnet: ask it to create `src/_cc_probe.py`, run `mkdir src/_cc_dir`,
and name its connected MCP servers. Expect: the file is written with no
question (edits are accepted), a card asks for `mkdir` (`.cc-ask.st-waiting`,
buttons `.cc-yes` / `.cc-no`), the answer names servers beyond `studio` if the
owner has any. Delete both probes afterwards and check `git status` of the
project is clean. A second turn in mode `ask`: an edit must show the diff card.

Known differences from VS Code still there, to weigh and fix or report:

- Every turn runs `--resume <previous> --fork-session`
  (`assistant_relay.rs`, the comment at the top explains why: undo per turn).
  So Claude's own session list fills with forks. Decide with the owner only if
  it shows up as a problem.
- The app keeps its own conversation list (`assistant_store.rs`); sessions
  started in VS Code do not appear in it, nor the reverse.
- When the studio has its own sign-in folder, `CLAUDE_CONFIG_DIR` points
  there and the person's `~/.claude` settings and skills do not load; with the
  machine's sign-in (the owner's case) they do. Check `spawn_env` in
  `assistant.rs` before changing anything.
- No "bypass permissions" mode in the page (modes are ask, auto, plan).

### Task 2: the layout the owner approved ("làm theo đề xuất cả 2 đi")

Follow VS Code:

1. **Right column: Claude Code only.** Header as the extension's: the
   session's title, New, History. No "Details" tab, no tab strip.
2. **Details: a collapsible section at the bottom of the left side bar**
   (like OUTLINE), in every side view. It opens when a node is selected on a
   canvas (Flow, Runs) and closes when nothing is selected.
3. **Play (input and running a flow): a tab of the bottom panel**, beside
   Terminal and Problems.

How to do it with the least risk, all in `workbench.js` (it loads after
`shell.js` and the functions below are globals, called by name at call time):

- Move `#inspector` into a new section of `#wb-side` (header "DETAILS",
  chevron, remembered height) and `#playground` into the panel as a tab
  (`panel.js` needs a small way to add a tab whose body is an existing
  element; `showTab` is the switch).
- Replace `applyPanels`, `showSide`, `hideSide`, `peekSide`, `unpeek` and
  `window.oxSide` under `body.wb`: the right column is on when
  `panelWanted()`; `showSide("inspect")` and `peekSide("inspect")` open the
  Details section instead of touching the right column; `state.playOn &&
  playable()` shows the panel's Play tab. Keep dispatching the `oxdock` event
  `applyPanels` sends (the chat listens to it), and keep `#btn-play`,
  `body.play-on` and `applyPanels.playing` behaving as now.
- Callers to keep working: `inspector.js:35`, `runvalues.js:25`,
  `runpage.js:282`, `factory.js:72`, `assistant.js:3619,3643`,
  `shell.js:103,861`.
- Screenshot Flow with a node selected, Runs with a node selected, Play
  running, the code screen, each with the right column open and closed.

### Task 3: the rest of phases 4 to 7

- A Claude Code session as an editor tab; lines added and removed in its header.
- JSON and JSONL: a folding tree for large files, rows by window, in
  `views.rs` + `viewers.js`.
- The notebook view and the markdown preview's code blocks coloured by
  `tokens.rs` (they use Monaco's `colorize` or nothing now).
- Budgets on a release build (plan, phase 7, last item): a 10 MB file and a
  100,000-row sheet show the first screen in under 200 ms.
- Panel: an Output tab (the app writes no log to show yet). Keys: Ctrl+3.
- The Picture's canvas-drawn sublabels are still small.
- Try the app on Ubuntu (title bar dragging and resizing without decorations).

### Task 4: phase 8, one lavender palette (new, the owner 2026-12-08)

The plan has the checklist. Start with a page of samples for the owner (code
in five languages, every part's states) and change nothing in the app before
they have seen it. The code theme lives in the backend
(`backend/assets/`), so one file change recolours the editor; `tokens.rs`
builds the legend from the theme's `tokenColors`, and `code.js` `defineTheme`
holds the editor's own colours and the fallback rules. The `studio-theme`
skill describes the app's theme presets (lavender, golden, platinum, blue).

### Task 5: keep the plan true

After each task, update "Status" in `docs/DESK_UI_PLAN.md` (it still says
colours come from the page's wasm and that phase 7 uses `syntect`: both are
out of date) and tick the phase's boxes. Commit and push the docs repo too.

## 6. Decisions not to reopen

Plan D1 to D10 stand, except D2 (GitHub Dark) which phase 8 replaces. No LSP
(D5). Monaco stays the editor. The backend colours the code; Monaco's
tokenizer is only the placeholder underneath. `syntect` is out (it cannot read
VS Code's grammars).
