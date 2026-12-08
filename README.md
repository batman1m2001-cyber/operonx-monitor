# operonx-monitor

Project tooling for [operonx](https://github.com/batman1m2001-cyber/Operonx), and the studio's design documents.

The studio itself is the desktop app, written in Rust, in its own repository
(`operonx-studio` on GitHub; this repository was called that until
2026-12-08). The Python studio that used to live here (the
`operonx_studio` package and the `operonx-studio` command) has been removed;
its last version is 0.3.0 in this repository's history.

## What is here

- `operonx_studio_toolkit/`: what runs inside a project's own Python. It reads
  the project's manifest, extracts its flows as the picture the studio draws,
  and makes typed edits to source. The desktop app carries a copy of it.
- `docs/`: the studio's plans and design notes. The desktop app's interface
  plan (`docs/DESK_UI_PLAN.md`) is in the app's repository, `operonx-studio`.

## Commands

```sh
operonx-monitor/install.sh    # or: pip install ./operonx-monitor
operonx-extract PATH          # a project's flows, as JSON
operonx-lint PATH             # old name of `operonx lint`
operonx-new PATH              # old name of `operonx init`
```

## Tests

```sh
uv run --no-sources --all-extras pytest -q
```
