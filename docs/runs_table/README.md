# Runs: a trace table

The owner's note on the Runs list: "ugly — look at how Langfuse and Arize lay
theirs out". Both show a dense table: one line per trace, one fact per column,
long text cut with an ellipsis. Ours stacked three lines in the first column
(id, source, error) and wrapped a call_id over five, so a 900 px screen showed
four calls.

| | Before | After |
|---|---|---|
| Rows on a 1280×900 screen | 4 (callbot) – 9 | 17 |
| Row height | 60–150 px, by content | 38 px, always |
| Columns | Run · Input → output · Started · Took · Cost | Started · Name · Run · Input · Output · Took · Cost |

![before](before-1280.png)
![after, 1280 px](after-1280.png)
![after, 1600 px](after-1600.png)

## What changed

- **One line per run.** `table-layout: fixed`; every cell is one line with an ellipsis and the full text on hover.
- **Started first**, as an absolute time (`Nov 28, 18:27:46`); "3 h ago" is the hover.
- **Name** is its own column — the service, job or eval — with the environment as a chip when the list mixes deployments.
- **Run**: a job item's key first, then the id. A long id keeps both ends (`202611262036…68322434`): a call_id's time and its number.
- **Input and Output** are two columns. A failed run shows its error, in red, where its output would be.
- **On a laptop (761–1500 px) the folder list is a dropdown** beside the title — the one a phone already used — so the table takes the full width. From 1501 px the list is back on the left.
- **Narrower screens drop columns, never wrap**: ≤1100 px keeps Started · Run · Output · Took; ≤900 px drops Output; a phone shows Started · Run · Took.

![800 px](after-800.png) ![phone](after-400.png)

Changed: `operonx_studio/static/runs.js` (`row`, the header), `studio.css` (the block at the end).

## Colour where it says something (trial)

The table read flat: every cell the same grey. Two colours, one job each (the Name was tried in lavender and went back to the text colour: beside the chips it read weak, and it was white on failed rows);
time, id and the two texts stay neutral, and red stays the colour of a failure.

| Colour | On | Says |
|---|---|---|
| lavender / blue chip | `production` / `staging` (other environments stay grey) | which deployment, at a glance |
| amber | Took | over twice the median of the listed runs of the same name (8 or more of them) — the hover gives the ratio |

![colour](colour-1280.png)
![a slow run](colour-slow-1280.png)
