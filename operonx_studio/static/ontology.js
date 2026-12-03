/* operonx studio — Ontology: a project's ontology, read against its data.
 *
 * An ontology built with operonx-ontology serves an admin app
 * (operonx-ontology/1) as one of the project's asgi services; the studio finds
 * it by asking (knowledge.py) and reads it through its own proxy. Four views:
 *
 *   - Map: the object types and the links between them; a type opens its
 *     properties, links, and the actions with the rules that allow them;
 *   - Query: one query, the SQL it compiled to and the rows;
 *   - Check: what the file says that the data does not hold to;
 *   - Record: every action call, run or refused, newest first.
 *
 * Nothing here writes: the file is the project's, and the assistant edits it
 * ("Build from documents" hands it the task).
 */

"use strict";

const OntologyView = (() => {
  const box = $("#ontology");
  const K = `ontology:${PID}`;
  const VIEWS = [["map", "Map"], ["query", "Query"], ["check", "Check"], ["record", "Record"]];
  const v = Object.assign({service: "", view: "map", object: "", query: ""}, recall(K, {}));
  let token = 0;
  let building = false;

  const save = () => store(K, v);
  const go = (patch) => { Object.assign(v, patch); save(); show(); };
  const onto = (path) => `/api/p/${PID}/onto/${encodeURIComponent(v.service)}/${path}`;
  const chip = (text, cls) => el("span", `chip ${cls || ""}`, text);
  const NS = "http://www.w3.org/2000/svg";
  const svg = (tag, attrs, text) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, val] of Object.entries(attrs || {})) n.setAttribute(k, val);
    if (text !== undefined) n.textContent = text;
    return n;
  };

  const BY_HAND = 'from operonx.app import Service, asgi\nfrom operonx_ontology.admin import ontology_admin_app\n\nService("ontology", asgi("/ontology", port=8022),\n        app=ontology_admin_app("shop.yaml", {"default": "shop.db"}))';

  async function show(opts) {
    const mine = ++token;
    box.setAttribute("aria-busy", "true");
    try { await render(mine, opts); }
    catch (err) { if (mine === token) box.replaceChildren(loadError(err, () => show())); }
    finally { if (mine === token) box.setAttribute("aria-busy", "false"); }
  }

  async function render(mine, opts) {
    if (opts && (opts.view || opts.object || opts.service)) Object.assign(v, opts);
    const services = (await api(`/api/p/${PID}/ontology`)).services || [];
    if (mine !== token) return;
    const head = el("div", "panehead kbhead");
    head.append(el("h2", null, "Ontology"));
    if (!services.length) {
      box.replaceChildren(head, paneNote("No ontology here",
        "An ontology names what the business talks about, how it connects and what may be done, bound to the data you have. Once a service serves one, its map, queries, checks and action record show here.",
        BY_HAND), buildForm(null));
      return;
    }
    if (!services.find(s => s.name === v.service)) v.service = (services.find(s => s.ontology && s.running) || services[0]).name;
    const svc = services.find(s => s.name === v.service);
    if (services.length > 1) {
      const pick = el("select", "xpselect");
      pick.setAttribute("aria-label", "Ontology");
      for (const s of services) { const o = el("option", null, `${s.name}${s.running ? "" : " (stopped)"}`); o.value = s.name; o.selected = s.name === v.service; pick.append(o); }
      pick.onchange = () => go({service: pick.value, object: ""});
      head.append(pick);
    }
    const refresh = Icons.button("refresh", undefined, "", "Refresh");
    refresh.onclick = () => show();
    if (!svc.running || !svc.ontology) {
      head.append(el("div", "spacer"), refresh);
      box.replaceChildren(head, !svc.running
        ? paneNote(`${svc.name} is not running`, "Start the service that serves this ontology to read it here.", null,
            {actions: [{label: "Open Services", icon: "server", run: () => switchTab("services")}]})
        : el("div", "errbox", `${svc.name}: ${svc.error || "it does not answer as an ontology"}`));
      return;
    }
    const spec = await api(onto("spec"));
    if (mine !== token) return;
    const count = (o) => Object.keys(o || {}).length;
    head.append(chip(spec.name, "kindchip"), el("span", "evsub mono", spec.file),
      el("span", "evsub", `${count(spec.objects)} types · ${count(spec.links)} links · ${count(spec.actions)} actions`));
    const modes = el("span", "tlmodes");
    for (const [key, label] of VIEWS) {
      const b = el("button", v.view === key ? "on" : "", label);
      b.type = "button";
      b.onclick = () => go({view: key});
      modes.append(b);
    }
    const build = Icons.button("spark", undefined, building ? "on" : "", "Build from documents: the assistant extends this file");
    build.onclick = () => { building = !building; show(); };
    head.append(el("div", "spacer"), modes, build, refresh);
    const main = el("div", "onmain");
    box.replaceChildren(head, main);
    if (building) main.append(buildForm(spec));
    if (!spec.ok) {
      main.append(el("div", "errbox", `${spec.file} does not load: the last good file is gone until these are fixed`),
        problemTable(spec.problems, true));
      return;
    }
    if (v.view === "query") return queryView(main, spec);
    if (v.view === "check") return checkView(main, mine);
    if (v.view === "record") return recordView(main, mine);
    mapView(main, spec);
  }

  /* ── build ────────────────────────────────────────────────────────── */

  // the one way in to an edit: the owner names the documents and the data,
  // the assistant reads them, writes the file and checks it (its guide page
  // ontology.md); what it writes shows here as it lands
  function buildForm(spec) {
    const card = el("form", "onbuild");
    const field = (label, hint) => {
      const row = el("label", "onfield");
      const input = el("input");
      input.type = "text"; input.placeholder = hint; input.spellcheck = false;
      row.append(el("span", null, label), input);
      card.append(row);
      return input;
    };
    card.append(el("h3", null, spec ? `Extend ${spec.file} from documents` : "Build one from documents"));
    const docs = field("Documents", "docs/policy.pdf, docs/data_dictionary.xlsx");
    const data = field("Data", spec ? "as bound in the file" : "shop.db — or leave empty: the assistant finds it");
    const go = Icons.button("spark", "Build with the assistant", "primary");
    go.type = "submit";
    card.append(go, el("span", "evsub", "It writes the file, runs the check and ends with what it could not decide."));
    card.onsubmit = (ev) => {
      ev.preventDefault();
      if (!window.oxAsk) return;
      const lines = [spec
        ? `Extend this project's ontology \`${spec.file}\` (service \`${v.service}\`) from documents; do not start over. Your guide page \`ontology.md\` has the steps.`
        : "Build this project's ontology from documents. Your guide page `ontology.md` has the steps."];
      lines.push(`Documents: ${docs.value.trim() || "none given: work from the data, and ask me for the rules"}`);
      if (data.value.trim()) lines.push(`Data: ${data.value.trim()}`);
      building = false;
      window.oxAsk(lines.join("\n"));
      if (spec) show();
    };
    return card;
  }

  /* ── map ──────────────────────────────────────────────────────────── */

  function mapView(main, spec) {
    const names = Object.keys(spec.objects);
    if (!names.includes(v.object)) v.object = names[0] || "";
    const grid = el("div", "ongrid");
    const card = el("div", "onmap");
    card.append(drawMap(spec, names));
    const side = el("div", "ondetail");
    grid.append(card, side);
    main.append(grid);
    if (v.object) detail(side, spec, v.object);
  }

  // the types on an ellipse, a link as a line between two of them: small
  // enough to read at a glance, and nothing moves (no layout to wait for)
  function drawMap(spec, names) {
    const W = 720, BW = 132, BH = 38, n = names.length;
    const H = Math.max(260, Math.min(520, 150 + n * 34));
    const at = {};
    names.forEach((name, i) => {
      const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
      at[name] = n === 1 ? [W / 2, H / 2] : [W / 2 + (W / 2 - BW / 2 - 12) * Math.cos(a), H / 2 + (H / 2 - BH / 2 - 14) * Math.sin(a)];
    });
    // where the line from a box's centre toward (x, y) leaves the box
    const edge = ([cx, cy], [x, y]) => {
      const dx = x - cx, dy = y - cy;
      if (!dx && !dy) return [cx, cy];
      const t = Math.min(dx ? (BW / 2 + 3) / Math.abs(dx) : Infinity, dy ? (BH / 2 + 3) / Math.abs(dy) : Infinity);
      return [cx + dx * t, cy + dy * t];
    };
    const root = svg("svg", {viewBox: `0 0 ${W} ${H}`, class: "onsvg", role: "img", "aria-label": "Object types and their links"});
    const defs = svg("defs");
    const mark = svg("marker", {id: "onarrow", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto"});
    mark.append(svg("path", {d: "M0 1 L10 5 L0 9z", class: "onarrowhead"}));
    // every line is cut where a label sits, so no line crosses a name
    const cut = svg("mask", {id: "oncut", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: W, height: H});
    cut.append(svg("rect", {x: 0, y: 0, width: W, height: H, fill: "#fff"}));
    defs.append(mark, cut);
    const lines = svg("g", {mask: "url(#oncut)"}), labels = svg("g");
    root.append(defs, lines, labels);
    const pairs = {};
    // a crowded map names only the links of the selected type
    const crowded = Object.keys(spec.links).length > 14;
    for (const [name, link] of Object.entries(spec.links)) {
      const a = at[link.from], b = at[link.to];
      if (!a || !b) continue;
      const pair = [link.from, link.to].sort().join("|");
      const nth = pairs[pair] = (pairs[pair] || 0) + 1;
      const on = link.from === v.object || link.to === v.object;
      const g = svg("g", {class: `onlink${on ? " on" : ""}`}), tag = g.cloneNode();
      let mid;
      if (link.from === link.to) {       // a type linked to itself: a loop above the box
        const [x, y] = a;
        g.append(svg("path", {d: `M${x - 24} ${y - BH / 2} C${x - 40} ${y - BH - 26}, ${x + 40} ${y - BH - 26}, ${x + 24} ${y - BH / 2 - 3}`, "marker-end": "url(#onarrow)"}));
        mid = [x, y - BH - 12];
      } else {
        const [x1, y1] = edge(a, b), [x2, y2] = edge(b, a);
        g.append(svg("line", {x1, y1, x2, y2, "marker-end": "url(#onarrow)"}));
        mid = [(x1 + x2) / 2, (y1 + y2) / 2 + (nth - 1) * 15];
      }
      lines.append(g);
      if (crowded && !on) continue;
      const text = name + (link.many ? " *" : ""), half = text.length * 3.2 + 6;
      cut.append(svg("rect", {x: mid[0] - half, y: mid[1] - 8, width: half * 2, height: 16, rx: 4, fill: "#000"}));
      const label = svg("text", {x: mid[0], y: mid[1] + 4, "text-anchor": "middle"}, text);
      label.append(svg("title", null, `${link.from}.${name} → ${link.to}${link.many ? " (many)" : ""}${link.inverse ? `, back as ${link.to}.${link.inverse}` : ""}`));
      tag.append(label);
      labels.append(tag);
    }
    for (const name of names) {
      const [x, y] = at[name];
      const g = svg("g", {class: `onnode${name === v.object ? " on" : ""}`, tabindex: 0, role: "button", "aria-label": name});
      g.append(svg("rect", {x: x - BW / 2, y: y - BH / 2, width: BW, height: BH, rx: 8}),
        svg("text", {x, y: y + 4, "text-anchor": "middle"}, name.length > 17 ? name.slice(0, 16) + "…" : name));
      g.onclick = () => go({object: name});
      g.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go({object: name}); } };
      root.append(g);
    }
    return root;
  }

  function section(title, count) {
    const h = el("div", "stitle", title);
    if (count !== undefined) h.append(el("span", "count", ` ${count}`));
    return h;
  }

  function detail(side, spec, name) {
    const o = spec.objects[name];
    const top = el("div", "onhead");
    const ask = Icons.button("right", "Query it", "small", "A first query of this type");
    ask.onclick = () => go({view: "query", query: JSON.stringify({object: name, select: Object.keys(o.properties).slice(0, 4), limit: 20}, null, 2)});
    top.append(el("h3", null, name), el("div", "spacer"), ask);
    side.append(top);
    if (o.description) side.append(el("div", "ondesc", o.description));
    const bind = o.bind || {};
    const from = bind.table ? `table ${bind.table}` : bind.sql ? "an sql query" : bind.python ? `python ${bind.python}` : "not bound";
    const where = el("div", "evsub", `key ${o.key} · ${from}${bind.source && bind.source !== "default" ? ` on ${bind.source}` : ""}`);
    if (bind.sql) where.title = bind.sql;
    side.append(where);

    const props = Object.entries(o.properties);
    side.append(section("Properties", props.length));
    const pt = el("div", "onrows");
    for (const [p, def] of props) {
      const row = el("div", "onrow");
      row.append(el("span", `mono onname${p === o.key ? " key" : ""}`, p),
        el("span", "evsub mono", def.enum ? def.enum.join(" | ") : def.type || ""));
      if (def.description) row.title = def.description;
      pt.append(row);
    }
    side.append(pt);

    const steps = [];
    for (const [l, link] of Object.entries(spec.links)) {
      if (link.from === name) steps.push([l, link.to, link.many]);
      if (link.to === name && link.inverse) steps.push([link.inverse, link.from, true]);
    }
    side.append(section("Links", steps.length));
    const lt = el("div", "onrows");
    for (const [step, to, many] of steps) {
      const row = el("div", "onrow");
      const b = el("button", "linkbtn", to + (many ? " *" : ""));
      b.type = "button";
      b.title = many ? `many ${to}` : `one ${to}`;
      b.onclick = () => go({object: to});
      row.append(el("span", "mono onname", step), b);
      lt.append(row);
    }
    side.append(lt);

    const acts = Object.entries(spec.actions).filter(([, a]) => a.on === name);
    side.append(section("Actions", acts.length));
    for (const [a, def] of acts) {
      const boxed = el("div", "onact");
      const line = el("div", "onrow");
      const params = Object.keys(def.params || {}).join(", ");
      line.append(el("span", "mono onname", `${a}(${params})`));
      if (def.approval && def.approval !== "never") line.append(chip("asks a person", "cwarn"));
      boxed.append(line);
      if (def.description) boxed.append(el("div", "evsub", def.description));
      for (const r of def.rules || []) {
        const rule = el("div", "onrule");
        rule.append(el("span", "mono", r.rule), el("span", "evsub", r.message || ""));
        boxed.append(rule);
      }
      side.append(boxed);
    }
  }

  /* ── query ────────────────────────────────────────────────────────── */

  function queryView(main, spec) {
    const first = Object.keys(spec.objects)[0];
    const text = el("textarea", "mono onquery");
    text.spellcheck = false;
    text.rows = 8;
    text.setAttribute("aria-label", "Query");
    text.value = v.query || JSON.stringify({object: first, select: ["count()"]}, null, 2);
    const run = Icons.button("right", "Run", "primary");
    const note = el("span", "evsub", "object, select, where, order_by, limit — a link is a step: customer.name, count(orders)");
    const bar = el("div", "kbbar");
    bar.append(run, note);
    const out = el("div", "onout");
    main.append(text, bar, out);
    run.onclick = async () => {
      let body;
      try { body = JSON.parse(text.value); }
      catch (x) { out.replaceChildren(el("div", "errbox", `Not JSON: ${x.message}`)); return; }
      v.query = text.value; save();
      run.disabled = true;
      try {
        const res = await fetch(onto("query"), {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify(body)});
        const got = await res.json();
        if (!res.ok) {
          const bad = el("div", "errbox", got.issues && got.issues.length ? got.issues.join("\n") : got.error || got.detail || `HTTP ${res.status}`);
          out.replaceChildren(bad);
        } else {
          const sql = el("pre", "onsql", got.sql || "(read in memory: no single SQL)");
          const rows = got.rows || [];
          const count = el("div", "evsub", `${rows.length} row${rows.length === 1 ? "" : "s"}${got.truncated ? ` — ${got.truncated}` : ""}`);
          out.replaceChildren(sql, count, table(got.columns || [], rows));
        }
      } catch (x) { out.replaceChildren(el("div", "errbox", x.message)); }
      run.disabled = false;
    };
    text.onkeydown = (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) run.click(); };
  }

  function table(columns, rows, cls) {
    const wrap = el("div", "onwrap");
    const t = el("table", `datatable ontable ${cls || ""}`);
    const hr = el("tr");
    for (const c of columns) hr.append(el("th", null, c));
    const head = el("thead"); head.append(hr);
    const body = el("tbody");
    for (const r of rows) {
      const tr = el("tr");
      for (const cell of r) {
        const td = el("td");
        if (cell instanceof Node) td.append(cell);
        else { td.textContent = cell === null || cell === undefined ? "" : typeof cell === "object" ? JSON.stringify(cell) : String(cell); td.title = td.textContent; }
        tr.append(td);
      }
      body.append(tr);
    }
    t.append(head, body);
    wrap.append(t);
    return wrap;
  }

  /* ── check, record ────────────────────────────────────────────────── */

  function problemTable(problems, lines) {
    return table(lines ? ["Where", "Line", "Problem"] : ["Where", "Problem"],
      (problems || []).map(p => lines ? [p.where || "", p.line || "", p.message] : [p.where || "", p.message]), "onproblems");
  }

  async function checkView(main, mine) {
    main.append(el("div", "evsub", "Reading the data…"));
    const {problems} = await api(onto("check"));
    if (mine !== token) return;
    if (!problems.length) {
      main.replaceChildren(el("div", "onok", "The data holds to the file: every key, enum and link checks out."));
      return;
    }
    main.replaceChildren(el("div", "evsub", `${problems.length} place${problems.length === 1 ? "" : "s"} where the data does not hold to the file`), problemTable(problems));
  }

  async function recordView(main, mine) {
    const got = await api(onto("record?limit=200"));
    if (mine !== token) return;
    if (!got.kept) {
      main.append(paneNote("No record is kept", "Every action call, run or refused, can be written to a file this tab reads.",
        'from operonx_ontology.admin import ontology_admin_app, record_to\n\no = onto.load("shop.yaml", sources=..., on_act=record_to("acts.jsonl"))\nontology_admin_app("shop.yaml", ..., record="acts.jsonl")'));
      return;
    }
    if (!got.records.length) { main.append(el("div", "evsub", "No action has been called yet.")); return; }
    const OUT = {done: "cok", refused: "cwarn", failed: "cbad"};
    main.append(table(["When", "Who", "Action", "Key", "Outcome", "What came of it"], got.records.map(r => [
      String(r.at || "").replace("T", " ").slice(0, 19), r.actor || "", r.action || "", r.key === undefined ? "" : r.key,
      chip(r.outcome || "", OUT[r.outcome] || ""),
      r.outcome === "refused" ? (r.reasons || []).join("; ") : r.outcome === "failed" ? r.error || "" : r.result === undefined ? "" : r.result,
    ]), "onrecord"));
  }

  registerPane("ontology", {el: box, show});
  return {show};
})();
