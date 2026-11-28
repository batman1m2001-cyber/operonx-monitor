# Runs and Monitor by environment

Part E2 of operonx's `docs/RUN_ENVIRONMENT_PLAN.md`. Since operonx 1.51.0 a
process started with `OPERONX_ENVIRONMENT=production` (or `staging`, `dev`, …)
stamps that name on every run it records. The studio now lets you look at one
deployment at a time, even when several write to the same store.

## What you see

One more control, **Environment**, on Runs and on Monitor. It is always there
and always has the same rows:

| Row | Shows |
|---|---|
| Any environment | every run (as before) |
| `production`, `staging`, … | the runs that name it — the names come from the store, for the range on screen |
| No environment | runs that name none: older runs, or a process started without the variable |

The choice is kept per project and shared by the two screens: pick
`production` on Runs, and Monitor opens on `production`.

![Runs, any environment: each row says which deployment made it](runs-any.png)
![Runs, production only](runs-production.png)
![Monitor, production only](monitor-production.png)

At 800 px and on a phone the control wraps with the others:

![Monitor at 800 px](monitor-800.png)
![Runs on a phone](runs-phone.png)

## How it works

```mermaid
flowchart LR
  pick["Environment picker<br/>(localStorage environment:&lt;project&gt;)"] -->|"environment=production"| api
  subgraph api["studio routes"]
    runs["/runs · /runs/groups · /runs/origins"]
    mon["/monitor"]
  end
  api -->|"RunFilter(environment=…)"| store[("the project's run store")]
  store -->|"groups(by=environment)"| names["names the picker lists"]
```

- `environment=` on the routes above: absent is any, a name is that
  deployment, `-` is the runs that name none (`-` cannot be a name).
- The list of names rides on answers the screens already ask for
  (`/runs?with_origins=1` and `/monitor` carry `environments`), so the picker
  costs no extra round trip.
- The folder counts on the left of Runs, the job-run strip and every Monitor
  number (tiles, charts, ops, errors, the previous period) follow the choice.
- A row of the Runs list names its environment when the list mixes them.

## Not covered

- Score trends on Monitor are not filtered: a score does not carry its run's
  environment yet.
- The studio needs operonx ≥ 1.51.0 (`RunFilter(environment=)`).

## Changed

- `operonx_studio/app.py` — `_environment`, `_environments`, the `environment`
  parameter on five routes
- `operonx_studio/monitor.py` — `monitor(environment=)`
- `operonx_studio/static/studio.js` — `environmentPicker`, `environmentNow`
- `operonx_studio/static/runs.js`, `monitor.js` — the control and the query
- `tests/studio/test_runs.py` — one test over the list, the tree, groups and Monitor
