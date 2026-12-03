# Build an ontology from documents

An ontology (operonx-ontology) is one YAML file: the things the business
talks about (object types), how they connect (links) and what may be done
to them (actions, each with its rules), bound to the project's data. The
owner reads it in Data → Ontology; you are the only one who edits it.

The format and the full method are the package's own guide. Read both
pages before you write a line:

- `.operonx/guide/ontology/01-ontology.md`: the format, bindings, queries.
- `.operonx/guide/ontology/02-build-from-documents.md`: the steps below, in full.

(Not there? They are in
`.venv/lib/python*/site-packages/operonx_ontology/guide/`.)

## The steps

Post them with `steps`, then:

1. **Read every document the owner named**, whole. Note each business
   term, each "X has/belongs to Y", each rule ("only a pending order can
   be cancelled") with the page it is on.
2. **Start from the data when there is a database**:
   `python -m operonx_ontology draft <db> -o <file.yaml>`. It guesses keys,
   enums and links and says so in comments. With an existing file, extend
   it; never start over.
3. **Write objects, then links, then rules.** Name things as the documents
   do, not as the columns do. Every object type and action gets a
   `description` from the documents. A rule the documents state becomes an
   action's `rule` with its `message`; never invent one.
4. **Check after every edit**: `ontology_check`. Fix what it lists, check
   again, until it says 0 problems. No running service? Use
   `python -m operonx_ontology check <file.yaml> <db>`.
5. **Show it**: `open_ontology` (the map; `object` selects one type).
6. **End with what you could not decide**: every guess still in the file
   (a key, an enum, a link the documents do not confirm), every term the
   documents use that the data does not hold, every rule that is unclear.
   A short list the owner can answer line by line.

## Limits

- The file is yours to write; `src/` is not. An action's `run:` function,
  or the service that serves the file, is code: end with one
  `claude-code` block for it.
- The ontology only reads the data. Never write to the database.
- Do not delete a guess to make the check pass: fix it or list it.
