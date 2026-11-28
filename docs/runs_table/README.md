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
