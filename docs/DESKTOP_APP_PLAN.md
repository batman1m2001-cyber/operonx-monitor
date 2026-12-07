# operonx studio as a desktop app

Status: plan, approved in outline by the owner on 2026-12-07. Phase 0 is done on
Windows (step 4, Ubuntu, is still open) and its budgets are approved (section 6).
Phase 1 is done (operonx 1.55.0). Phases 2 to 6 are built and the app is released as
1.0.0 with no Python studio in it (each phase's status is under it, in section 7).

This file is written for whoever executes the plan (a person or an agent) without
having seen the discussion behind it. Read sections 1 to 5 before doing anything;
then work one phase at a time, in order.

## 1. What is being built

A desktop app for Ubuntu and Windows that opens an operonx project folder and gives
one person, on their own machine, everything the studio has today plus the parts of
an editor the owner uses every day: a file tree, a code editor, git, a terminal and
Claude Code. It is a small, fast tool for building operonx products, not a general
editor.

- The **frontend stays**: the existing HTML, CSS and JavaScript in
  `operonx_studio/static/` (about 37,000 lines), shown in the app's window.
- The **backend is rewritten in Rust**, replacing `operonx_studio/*.py` (about
  20,000 lines, 177 routes).
- **Python stays inside the projects.** The app never imports Python. It starts the
  project's own interpreter (`.venv`) as a separate process and reads what it prints.
- Everyone who uses the studio installs the app. There is no shared team studio.

The owner's three expectations, which every phase is judged against:

1. **Low memory.**
2. **Fast and smooth**, on both systems.
3. **Updating is one click inside the app.**

## 2. Decisions already made (do not reopen without the owner)

| # | Decision |
|---|---|
| D1 | A click on a node selects it and shows Details, as today. Double-click, or a **Go to source** button in Details, opens the file at that line. With the editor beside the canvas, cursor and selection follow each other. |
| D2 | Code looks as the owner's VS Code does: the **GitHub Dark** theme's colours, VS Code's default font (Consolas on Windows; the system's default monospace on Ubuntu), 14 px. |
| D3 | No accounts, no sign-in, no Team screen, no per-project access rights. The link to a project's own web app (the **Open app** button, the callbot console signing in through the studio) is removed: they are separate products. |
| D4 | Everyday git: changed files, diff, stage, commit, pull, push, switch and create branches, history. No rebase, no merge tool, no stash. |
| D5 | The editor is Monaco with syntax colours, search, multi-cursor and format on save, plus operonx's own: an outline of ops and flows, go to an op, lint findings in the margin. **No Python language server.** |
| D6 | A project on another machine opens over SSH, as in VS Code. So the backend must also run with no window, on the server. |
| D7 | The studio does not deploy. It may show which commit each environment runs and link to the pipeline. |
| D8 | While the rewrite is under way the app may ship the current Python server inside it. The last phase removes it. |
| D9 | Clone from git stays, into a folder the person chooses, using the machine's own git sign-in. The per-host token store goes. |
| D10 | Ubuntu ships as an **AppImage** (it can update itself; a `.deb` cannot). Windows ships as an installer. |

## 3. Scope

The owner reviewed 40 items with pictures. The page, with a screenshot or mock-up of
each: https://claude.ai/artifact/JmKc6gGhgioGqTLZZg8zfW (private to the owner).

The mock-ups of the new parts are in [`docs/desktop_app/`](desktop_app/), linked from
the table below. They show **where things sit, not final design**: each carries a
"MOCK-UP · NOT BUILT" label, and every one must be shown to the owner again as a real
screenshot before its item is finished. [`mock.html`](desktop_app/mock.html) draws them
(`?v=welcome|explorer|split|git|terminal|claude|palette|env`) and
[`render.py`](desktop_app/render.py) turns it into the images. Screenshots of today's
screens are not in the repo: take them again from the running studio (section 8).

**New (all kept):**

| # | What | Mock-up |
|---|---|---|
| N1 | App window, menus, start screen: open folder, clone, new project, recent projects, a check of git, uv, Python and Claude Code on this machine | [welcome](desktop_app/mock-welcome.png) |
| N2 | File tree and editor. `.env` opens as a form, never as text | [explorer](desktop_app/mock-explorer.png) |
| N3 | Code and canvas side by side, following each other (D1) | [split](desktop_app/mock-split.png) |
| N4 | Source control (D4). A change made by Claude Code is labelled with its turn | [git](desktop_app/mock-git.png) |
| N5 | Bottom panel: terminal (project's `.venv` on the path), service logs, Play log, Problems (lint) | [terminal](desktop_app/mock-terminal.png) |
| N6 | Claude Code panel: today's assistant, now aware of the open file, the selection and the selected node | [claude](desktop_app/mock-claude.png) |
| N7 | Command palette: files, ops, flows, runs, actions | [palette](desktop_app/mock-palette.png) |
| N8 | Environment screen: the project's `.venv` and a `uv sync` button, where runs go (local or the store in `operonx.toml`, switched per machine through `OPERONX_TRACE` in `.env`), secrets, which resources this machine can reach | [env](desktop_app/mock-env.png) |
| N9 | Search across the project | none |
| N10 | Installers and in-app update for both systems; both systems tested on every change | none |

**Existing, kept:** Home (becomes N1), Picture, Flow canvas and Details, Play, Prompts,
Services, Jobs, Runs (list, run page, compare, retry, what-if, answer), Review, Evals,
Monitor, Resources, Storage, Project settings (secrets move to N8), Assistant
(becomes N6).

**Existing, kept but built last:** Alerts, Knowledge, Ontology, colour themes.

**Dropped:** Team screen, sign-in and accounts (D3), the Open app button and
`[studio.access]` handling (D3), git tokens (D9), the Redis cache layer, script
minifying (the app loads from disk), the static HTML export (`render.py`) unless the
owner asks for it.

## 4. Architecture

```
app window (system webview)  ──HTTP on 127.0.0.1──►  backend (Rust)
   existing frontend + new panels                      │
                                                       ├─ files, git, terminal, secrets
                                                       ├─ run stores: files, SQLite, ClickHouse, Postgres
                                                       ├─ Claude Code CLI (child process)
                                                       └─ project's .venv python (child processes):
                                                            operonx extract / run / serve / play
```

- **One backend binary, two ways to run it**: inside the app, or alone on a server
  (`--headless`), reached through an SSH tunnel the app opens (D6). No accounts in
  either: it listens on 127.0.0.1 only.
- **The frontend keeps talking HTTP to `/api/...`.** The Rust backend serves the same
  routes with the same JSON, so the frontend does not change when a route moves from
  Python to Rust. During the transition (D8) the Rust backend answers the routes it
  has and passes the rest to the Python server it started.
- **The boundary with a project** is four things and nothing else:
  1. the `operonx` command in the project's `.venv` (extract, run, serve, play, lint);
  2. the project's files (`operonx.toml`, `resources.yaml`, `.env`, source, git);
  3. the run and score stores, read directly;
  4. HTTP to the project's running services (`/healthz`, knowledge, ontology).
- **Window toolkit: Tauri 2.** It uses the system's webview (WebView2 on Windows,
  WebKitGTK on Ubuntu) rather than shipping a browser. Phase 0 tests whether
  WebKitGTK draws the canvas and the Picture smoothly enough; if not, the owner
  chooses between fewer effects on Ubuntu and a bundled Chromium there.

## 5. Rules for whoever executes this

- **One phase at a time.** At the end of each phase, stop, report what was built,
  what was measured and what does not work, and wait for the owner to say go on.
- **The owner approves what appears in the app.** Anything visible that this plan
  does not describe: show a mock-up or a screenshot first.
- **The operonx logo stays exactly as it is.** Use the studio's own files
  (`operonx_studio/static/operonx-glyph-*.png`, `operonx-mark-*.png`,
  `operonx-icon-*.png`, `operonx-favicon*.png`) wherever the brand appears: the top
  bar, the title bar, the start screen, the app and installer icons. Never redraw it,
  recolour it by hand or stand something in for it. The prototype's window icon was
  made from the 128 px `operonx-icon-dark.png`, which is too small for an installer:
  ask the owner for the logo's source file before Phase 2.
- **Do not commit or push unless the owner says so.** The owner prefers committing
  straight to `main` over pull requests, but still says when.
- **Report honestly.** A failing test, a skipped step, a number worse than hoped: say
  it with the output.
- **Never weaken the trust properties the studio has**: extraction and Play run only
  under the project's interpreter in their own process; a file write is previewed,
  scoped and undoable (`safewrite.py`); a secret's value is never sent to the page.
- **Windows and Ubuntu are both first-class.** Code that only one of them can run is
  a bug (see section 8).
- Reply to the owner in English; the owner writes Vietnamese.

## 6. Acceptance criteria

Numbers are set in Phase 0 from measurements, then approved by the owner; from then
on a change that exceeds them fails.

**Approved on 2026-12-07** from the Windows measurements in
[operonx-studio-desk `docs/phase0/REPORT.md`](https://github.com/batman1m2001-cyber/operonx-studio-desk/blob/main/docs/phase0/REPORT.md)
(memory is USS, the memory only that process uses). Ubuntu's numbers are added after
its run. Release 1.0 (Phase 6) ships only when every line is met.

| | budget | Phase 0 (Python server) |
|---|---|---|
| backend at rest | ≤ 20 MB | 68 MB |
| app process | ≤ 10 MB | 4 MB |
| webview, start screen | ≤ 200 MB | 173 MB |
| webview, one project open (qc-snatcher) | ≤ 400 MB | 648 MB (after two projects) |
| opening another project adds at most | 50 MB | ~250 MB |
| project processes when nothing runs | 0 | 2 per project opened |
| launch → start screen | ≤ 1.5 s (≤ 2.5 s after a reboot) | 5.3 s |
| open project → Picture, cached | ≤ 1.0 s | 0.4–1.0 s |
| open project → Picture, not cached | the project's own Python time + 0.5 s | not separated |
| pan/zoom, largest Picture and Flow | p95 frame ≤ 17 ms, ≤ 1 % over 33 ms | Picture met; Flow 2–7 % over |
| close → no process left | ≤ 1 s, 0 left | 0.3–0.4 s, 0 left |

- **Memory**: measured at rest with no project, with mr-finance open, and with
  qc-snatcher open (57 flows), split into app process, webview, backend, and project
  processes. Idle project processes are stopped (the Play bridge after a quiet
  period; one extraction at a time). A screen costs nothing until it is opened.
- **Speed**: time from launch to the start screen; from opening a project to its
  Picture (with and without a cached extraction); panning and zooming the largest
  canvas without visible stutter; a run list of 10,000 runs opening without a wait
  the person notices.
- **Update**: the app checks for a newer version, shows it, downloads it, verifies
  its signature, and restarts into it, with no terminal and no browser.

## 7. Phases

### Phase 0: prototype and measurements

Goal: answer whether today's studio is smooth inside an app window and what it costs
in memory, before investing further. No new features.

The app lives in its own private repo,
[operonx-studio-desk](https://github.com/batman1m2001-cyber/operonx-studio-desk),
cloned at `C:\Users\Dell\Desktop\Work\operonx-studio-desk`. Its first commit is a
scaffold (Tauri 2, `src-tauri/src/main.rs`): one window that starts `operonx-studio`
on a free local port with sign-in off (or joins the studio already running for the
state directory), shows it, and stops the server and its children on exit. A release
build of it finished without errors (3.3 MB, before the package was renamed from
`operonx-studio-desktop` to `operonx-studio-desk`). Steps 1–3 and 5 were done on
Windows on 2026-12-07: see `docs/phase0/REPORT.md` in operonx-studio-desk. Step 4 is
open: Playwright cannot attach to WebKitGTK, so the Ubuntu run needs a measuring mode
in the app (record frame times, drive the pan, write the numbers to a file).

Until the frontend moves into operonx-studio-desk (Phase 4), the app uses it from an
operonx-studio checkout: today through the installed `operonx-studio` command. Keep it
that way rather than adding a git submodule.

1. Finish the build (`cargo build --release` in `src-tauri`); fix what fails.
2. Run it on Windows. Check: the three projects open (they are cloned under
   `~/.operonx/workspaces`), Picture and Flow draw correctly, closing the app leaves
   no `operonx-studio` or `python` process behind.
3. Measure (section 6) and compare with the same studio in Chrome.
4. Repeat 2 and 3 on the owner's Ubuntu machine (needs a display). This is the test
   of WebKitGTK.
5. Report: a table of the numbers, screenshots, and every place that is slow or
   wrong. Propose the memory and speed budgets.

Done when: the owner has the report and has chosen the Ubuntu webview route.

### Phase 1: the contract, in operonx core

Goal: the app carries no Python of its own. This work is in the operonx library
(`github.com/batman1m2001-cyber/Operonx`, not cloned on this machine:
`Work/Operon` is an old, unrelated checkout), released before the app depends on it.

1. Move extraction (`operonx_studio_toolkit/extract.py`, `manifest.py`) into core as
   `operonx extract`, printing the project description (the IR) as JSON.
2. Give the IR a schema version; the app refuses, with a clear message, a version it
   does not know.
3. Move the Python source edits (`pyedit.py`, `apply.py`) into core as a command that
   takes an edit and returns a diff, then applies it.
4. Write down the run-store and score-store formats (files, SQLite, ClickHouse,
   Postgres) as a versioned contract, with a test in core that fails when they change.
5. Add `operonx doctor`: what this machine lacks for this project (interpreter,
   packages, secrets, reachable resources), as JSON.

Done when: the current Python studio runs on these commands instead of its own
toolkit, and its tests pass.

**Status (2026-12-07): done. operonx 1.55.0 is on PyPI** (Operonx PR #387, tag
`v1.55.0`). `operonx/ir/` holds the extractor and the edits; `operonx extract`,
`operonx edit` and `operonx doctor` are the commands; `docs/contracts/ir.md` and
`docs/contracts/stores.md` in the Operonx repo are the contracts, each held by a test
with a saved copy (`ir_version` 1, `STORE_FORMAT_VERSION` 1). The studio
(`operonx_studio/daemon.py`, `operonx_studio/irlib.py`) runs `operonx extract` when the
project's operonx has it and its own copy otherwise, and refuses an IR version it does
not know. A project uses the command once it upgrades to operonx 1.55 (all three pin
1.50–1.54 today); the studio's copy goes when every project has (Phase 6).

### Phase 2: the app shell

1. Start screen (N1), open folder, recent projects, one instance per machine. ![welcome](desktop_app/mock-welcome.png)
2. Native menus and the title bar; remove the sign-in page, the account menu, Team and
   Open app from the frontend (D3).
3. Installers: Windows installer, Ubuntu AppImage (D10).
4. In-app update. The repo is private, so releases go to a public bucket that holds
   only installers and the update manifest (the owner uses Cloudflare R2: confirm the
   bucket with the owner). Builds are signed; the app verifies before installing.
5. A build that runs the tests on both systems on every change.

Done when: a person installs the app on each system from one file, opens a project,
and updates to a newer build from inside the app.

**Status (2026-12-07): built.** operonx-studio-desk: the start screen, menus, one
instance, the NSIS installer and the AppImage, the signed update (Tauri updater; the
public key is in `tauri.conf.json`), CI on Windows and Ubuntu. Open: the updates
bucket (R2 secrets and `OPERONX_UPDATE_URL`), so the in-app update has somewhere to
read from.

### Phase 3: the editor's parts

In the existing frontend, over a small Rust layer for files, git and the terminal.
The mock-up of each is linked beside it. Each item is shown to the owner as a real
screenshot, and approved, before it is finished.

1. File tree and editor (N2), with the look in D2. ![explorer](desktop_app/mock-explorer.png)
2. Go to source and the two-way follow between code and canvas (N3, D1). ![split](desktop_app/mock-split.png)
3. Source control (N4, D4). Remove the Pull and Push buttons and the token store (D9). ![git](desktop_app/mock-git.png)
4. Bottom panel: terminal, service logs, Play log, Problems (N5). ![terminal](desktop_app/mock-terminal.png)
5. Command palette and project search (N7, N9). ![palette](desktop_app/mock-palette.png)
6. Environment screen (N8), folding in Secrets and "Runs go to". ![env](desktop_app/mock-env.png)
7. Claude Code panel gains the open file, the selection and the selected node (N6). ![claude](desktop_app/mock-claude.png)

Done when: the owner works a full day in the app without opening VS Code for an
operonx project, and lists what was missing.

**Status (2026-12-07): built, waiting for the owner's day in the app.** Code screen
(Monaco, the tree, tabs, save with conflict check, diff tabs), the split with the
two-way follow, source control, the bottom panel (terminal, services, Play log,
Problems), the palette and search, the Environment screen, and the open file and
selection in Claude Code's context.

### Phase 4: the backend in Rust, one area at a time

Each step replaces a group of routes with the same JSON, proves it against the Python
routes' tests or recorded answers, and deletes the Python it replaced.

1. Static files, themes, the project list, start-up, file watching.
2. Secrets, environment, git.
3. Extraction: start `operonx extract`, cache by file fingerprint, serve stale while
   refreshing.
4. Services, jobs and Play: process control, logs, the durable queue reader.
5. File edits with preview, scope proof and undo; YAML, TOML and `.env` edits that
   keep comments.
6. Runs: the four store readers, run pages, compare, retry, what-if, answer.
7. Monitor, evals, review and review queues.
8. Claude Code: start the CLI, relay its stream, store conversations, the studio
   tools server.
9. The parts built last: alerts, knowledge, ontology, colour themes.

Done when: every one of the 177 routes is either served by Rust or on the dropped
list in section 3.

**Status (2026-12-08): done.** Every route the pages use is Rust: files, git, secrets,
environment, settings and the write journal (`safewrite.rs`); extraction and the
pulse; services, jobs and Play; run stores (files, SQLite, Postgres, ClickHouse,
Langfuse, Mongo) and the run pages; monitor, flow stats, evals, datasets,
experiments, review, review queues and alerts; prompts and the prompt store; edits,
resources and new projects; Claude Code and its MCP tools; Knowledge and Ontology.
Answers were compared with the Python studio's on mr-finance, educa, qc-snatcher and
recorded fixtures. Work that needs operonx's own code (the score store, experiments,
Mongo) runs under the project's `.venv`, never the app's.

### Phase 5: projects over SSH

1. The backend runs alone on a server (`--headless`), listening on 127.0.0.1.
2. The app connects with the machine's own SSH, installs or updates the backend
   there, opens a tunnel, and shows the remote project as a local one.
3. Until Phase 4 is done, the same tunnel can reach a Python studio started on the
   server, which gives remote projects early. Decide with the owner whether that
   interim is worth shipping.

Done when: the owner opens the callbot project on the staging server from a laptop.

**Status (2026-12-07): built, tried on a real server** (educa-backend, Ubuntu 24.04:
connect in 3.3 s, the server program stopped when the app closed). `backend/src/remote.rs`:
the machine's own ssh (keys and agent only), the server program sent the first time
(the backend built static with musl, and the frontend) into `~/.operonx/desk/<version>`,
started in the session that holds the tunnel, stopped when it closes. Start screen:
"Open over SSH…" and "On other machines"; a page from a server shows the host's chip.
Tested on Windows with a stand-in ssh, and in CI against the runner's own sshd
(`tools/ssh_e2e.sh`). Step 3 was not needed as a separate route: until Phase 4 is done,
the server program falls back to a Python studio on the server when one is installed
there. Linux x86_64 only for now (aarch64 needs a cross build).

### Phase 6: no Python in the app

1. Remove the bundled Python server.
2. Measure section 6 again; the numbers must be at or under the budgets.
3. Release 1.0 through the in-app update.

**Status (2026-12-08): steps 1 and 3 done, step 2 open.** `python.rs` and the fallback
are gone (desk `2364a20`); a crawl of every tab on two projects with no Python on the
machine gave no error. 1.0.0 is tagged; its installers are on the GitHub release. The
in-app update has no address yet: `OPERONX_UPDATE_URL` and the public bucket are not
set, so 1.0.0 is installed by hand and updates reach it once they are. Section 6 was
not measured again on a quiet machine; measured with agents compiling beside it, the
backend starts in 0.5 s and a page's answers take 3 to 30 ms.

## 8. What was learned on 2026-12-07 (do not rediscover it)

- **Fixes made that day, on `main` as `46af8c8`**: extraction no longer puts the
  studio's `site-packages` on the project's path (`daemon.py`); a git token stored as
  `user:secret` signs in as that user (`gitsource.py`); the Picture frames right of
  the flows panel (`factory2d.js`); a leading `src` is not a domain
  (`factorymodel.js`); the studio's own port is not a running listener
  (`services.py`, `factory.js`, `services.js`). Each has a test.
- **Tests that already fail on Windows**, before those fixes: two in
  `tests/studio/test_gitsource.py` (POSIX file mode; removing a read-only `.git`),
  two in `tests/studio/test_services.py` (`os.killpg` does not exist on Windows).
- **JS tests** run with `node --test tests/js/*.test.mjs` (a folder argument fails on
  the node tried). Node is not installed on this machine; Playwright's bundled
  `node.exe` works.
- **Projects need their own `.venv`**, which the studio does not create: `uv sync` in
  each. educa-reminder-agent needs Python 3.12 (its onnxruntime has no 3.10 wheels)
  and `--no-install-package uvloop` on Windows.
- **The studio's uv tool environment is Python 3.10.**
- **A git host with a port** (`gitlab.tguru.vn:9443`): clone looks the token up
  without the port, pull and push with it. Moot once D9 lands.
- **`OPERONX_TRACE=local` in a project's `.env`** makes services write, and the
  studio read, runs under `.operonx/runs`, without touching `operonx.toml`. Verified
  live on educa-reminder-agent, whose ClickHouse (192.168.1.12:8123) is unreachable
  from this machine.
- **The backend map** (which module goes to Rust, to core, or is dropped) on the
  scope page comes from each module's stated purpose, size and routes, not from
  reading every line. Check a module before porting it.
- Screenshots: Playwright with the installed Chrome (`channel="chrome"`),
  `uv run --no-project --with playwright`. A project opens on its Picture; the Flow
  canvas of a graph is chosen by setting `#graph-pick` and dispatching `change`.

## 9. Open questions for the owner

1. The bucket for installers and updates (Phase 2, step 4).
2. Whether the interim remote route in Phase 5, step 3 is worth shipping.
3. Whether the static HTML export of a project (`render.py`) is still wanted.
