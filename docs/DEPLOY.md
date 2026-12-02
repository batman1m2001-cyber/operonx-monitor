# Running the studio for a team

This page explains how to run one studio on a shared machine so the whole team uses it.
The example is the callbot project (educa-reminder-agent), with its calls in ClickHouse.

## 1. Install

```sh
git clone https://github.com/batman1m2001-cyber/operonx-studio
operonx-studio/install.sh          # run it again after a `git pull` to upgrade
```

The script installs a uv tool if uv is present; otherwise it runs `pip install`.
On a machine without bash, use `pip install ./operonx-studio`.
The studio installs nothing into the projects it opens.

## 2. Start it

```sh
OPERONX_STUDIO_RETENTION=off \
operonx-studio /home/<you>/educa-reminder-agent --host 0.0.0.0 --port 8766 --no-open
```

- `--host 0.0.0.0` lets other machines reach the studio, including the callbot console's container (see step 6).
  The default is `127.0.0.1`, which only this machine can reach.
- The path argument opens that project. Every project opened stays on the home page,
  and you can add more from the home page.
- The studio keeps its state (accounts, sessions, caches) in `~/.operonx`.
  Set `OPERONX_STUDIO_STATE_DIR` to keep it somewhere else.
- **Keep `OPERONX_STUDIO_RETENTION=off` on any studio that reads the production trace database.**
  Once a day the studio deletes runs older than each kind's limit:
  - service runs: 30 days
  - playground runs: 7 days
  - ad-hoc runs: 30 days
  - jobs and evaluations: kept forever

  Callbot's staging and production calls live in the same ClickHouse database, so
  that sweep would delete real call history. The alternative is for the project owner to add
  `[studio.retention] service = "forever"` to the project's `operonx.toml`.

### First sign-in

The first start creates the account `root` with the password `123`, and asks for a new
password on first sign-in. Change it right away. Use `root` only for administration
and don't share it.

Forgotten password, run on the studio machine:

```sh
operonx-studio --reset-password root
```

## 3. How callbot's calls appear

There is nothing to set in the studio. It follows the project's own files:

1. `operonx.toml` → `[tracing] sinks = ["trace_clickhouse:default"]`
2. `resources.yaml` → the `trace_clickhouse` entry
3. the project's `.env` → `CH_TRACES_HOST`, `CH_TRACES_PORT`, `CH_TRACES_USER`, `CH_TRACES_PASSWORD`, `CH_TRACES_DATABASE`

To see the calls, the studio machine needs the project's `.env` and network access
to the ClickHouse server. Open the project, then **Runs**. The environment picker
switches between staging and production.

The studio keeps a copy of each project's secrets under
`<state dir>/secrets/<project id>/`, outside the project folder, so a `git pull`
never touches them.

## 4. Accounts

Each person gets their own account. Admins add people in **Team → People → Add**:

- a username, and a temporary password that is shown once (the person changes it at first sign-in);
- optionally, their Google address, which lets them sign in to the studio with Google.
- a role:
  - `admin`: manages people and settings
  - `editor`: changes projects
  - `viewer`: reads only

### Sign in with Google (optional)

1. In Google Cloud Console, create an OAuth client of type **"TVs and Limited Input devices"**.
2. Put its keys in the environment, or in the `.env` of the studio checkout:
   ```sh
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   ```
3. Restart the studio. The sign-in page now shows a Google button.

Only an address that an admin has put on an account can sign in. Any other Google
account is refused.

## 5. Prompt store (Postgres)

Projects whose prompts are kept in Postgres set the store in
**Settings → Prompts**. Paste `postgresql://user:password@host:5432/database` there.
The studio checks the address and writes it in two places:

- `PROMPT_STORE_DSN` in the project's `.env`
- `[prompts] store = "${PROMPT_STORE_DSN}"` in `operonx.toml`

**Push** copies every published prompt version to the store.

## 6. The callbot console

The console (callbot `web/`, deployed by its own CI job) has no accounts of its own.
It asks the studio, so:

- people sign in to the console with their **studio username and password**.
  Google sign-in does not work in the console.
- what each person may do there is set in **Team → Access**. Pick the project, then
  give each person a role from its `[studio.access.roles]`:
  - `viewer`: reads calls and bots
  - `operator`: also customers
  - `editor`: also edits and sends bot changes
- the console has to reach the studio over the network. With the studio on
  `--host 0.0.0.0 --port 8766`, the console's `CONSOLE_STUDIO` is
  `http://<studio machine>:8766`.

The callbot repo's `docs/CONSOLE_DEPLOY.md` has the console's side.

## 7. Keep it running

A systemd unit (`/etc/systemd/system/operonx-studio.service`):

```ini
[Unit]
Description=operonx studio
After=network-online.target

[Service]
User=<you>
Environment=OPERONX_STUDIO_RETENTION=off
ExecStart=/home/<you>/.local/bin/operonx-studio /home/<you>/educa-reminder-agent --host 0.0.0.0 --port 8766 --no-open
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

```sh
sudo systemctl daemon-reload && sudo systemctl enable --now operonx-studio
journalctl -u operonx-studio -f        # its log
```

Without systemd:

```sh
nohup env OPERONX_STUDIO_RETENTION=off operonx-studio <project> --host 0.0.0.0 --port 8766 --no-open > studio.log 2>&1 &
```

## Settings

| Variable | Default | What it does |
|---|---|---|
| `OPERONX_STUDIO_STATE_DIR` | `~/.operonx` | where accounts, sessions and caches live |
| `OPERONX_STUDIO_RETENTION` | on | `off` stops the daily deletion of old runs |
| `OPERONX_STUDIO_AUTH` | on | `off` turns sign-in off (only for a studio nobody else can reach) |
| `OPERONX_STUDIO_USER` / `OPERONX_STUDIO_PASS` | `root` / `123` | the first account, made on first start |
| `OPERONX_STUDIO_URL` | — | the studio's address, used for links in alert webhooks |
| `OPERONX_STUDIO_ALERTS` | on | `off` stops alerts |
| `OPERONX_STUDIO_REDIS` | — | Redis nodes for a shared cache (optional) |
| `OPERONX_STUDIO_CLAUDE_HOME` | — | the Claude Code home the studio's assistant uses |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | — | turns on sign-in with Google |

Command line: `operonx-studio [project] [--host 127.0.0.1] [--port 8765] [--no-open] [--reset-password NAME]`.
