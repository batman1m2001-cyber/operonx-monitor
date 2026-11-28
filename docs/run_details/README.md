# Run details: sounds, numbers and words

What a step's Input / Output cards and the run's Conversation show, after the
callbot's old calls (imported from Langfuse) made the weak spots obvious.

| Before | After |
|---|---|
| A list of sounds (`raw_wav`) folded, last in the card | Players, open, first in the card |
| `speech_audio`, `embedding`: a dump of numbers | One folded line: `numbers · 1,024 values` |
| `<server.x.Coordinator object at 0x76…>` across three lines | A chip: `Coordinator object` |
| The name column 38% wide — one long name pushed every value right | The column fits the names (16 characters at most); a longer name wraps |
| A paragraph squeezed beside its name | Under its name, the card's width, a rule beside it |
| No Conversation for a call whose transcript is a list of pieces | The pieces are one line |
| A conversation line: words only | Words, and the sound of them under the bubble |
| A step's row previews its first two outputs, numbers included | Values someone can read come first |

```mermaid
flowchart LR
  R["rows of a run"] --> T["conversation(): who said what"]
  T --> A["_with_audio(): each line gets its sound"]
  A -->|"own step's sound"| L["line + players"]
  A -->|"user: the sound just before the step that heard it"| L
  A -->|"bot: the sounds made after its step, up to the next line"| L
```

Code: `static/io.js` (`numbers`, `mediaList`, the name column in `fieldList`,
prose rows), `static/runtree.js` (players under a line), `static/runpage.js`
(`execValues`), `review.py` (`_text` for a list, `_with_audio`).

No screenshot here: the calls it was checked on are real customers' calls.
