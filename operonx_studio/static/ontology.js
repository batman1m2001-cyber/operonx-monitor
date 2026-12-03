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
  const v = Object.assign({service: "", view: "map", object: "", query: "", zone: ""}, recall(K, {}));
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
    if (Object.keys(spec.zones || {}).length > 1) return zoneView(main, spec, names);
    if (!names.includes(v.object)) v.object = names[0] || "";
    const grid = el("div", "ongrid");
    const card = el("div", "onmap");
    card.append(drawMap(spec, names));
    const side = el("div", "ondetail");
    grid.append(card, side);
    main.append(grid);
    if (v.object) detail(side, spec, v.object);
  }

  /* ── zones: one level at a time ───────────────────────────────────── */

  // The zones as a tree. A zone that holds types beside its own zones, and the
  // types outside every zone, get a leaf of their own, so types only sit in leaves.
  function zoneTree(spec) {
    const Z = spec.zones || {}, of = spec.zone_of || {};
    const root = {path: "", name: "All zones", kids: [], types: [], depth: 0};
    const at = {"": root}, leafOf = {};
    const paths = Object.keys(Z).sort((a, b) => a.split(".").length - b.split(".").length || a.localeCompare(b));
    for (const p of paths) {
      const up = at[Z[p].parent || ""] || root;
      const z = at[p] = {path: p, name: up.path ? p.slice(up.path.length + 1) : p, desc: Z[p].description || "",
        owner: Z[p].owner || "", kids: [], types: [], up, depth: up.depth + 1};
      up.kids.push(z);
    }
    for (const t of Object.keys(spec.objects)) (at[of[t]] || root).types.push(t);
    for (const z of Object.values(at)) {
      if (!z.kids.length || !z.types.length) continue;
      const own = {path: `${z.path}~`, name: z.path ? "own types" : "no zone", desc: "", owner: z.owner,
        kids: [], types: z.types, up: z, depth: z.depth + 1, own: true};
      z.kids.push(own); at[own.path] = own; z.types = [];
    }
    const count = (z) => (z.n = z.types.length + z.kids.reduce((s, k) => s + count(k), 0));
    count(root);
    for (const z of Object.values(at)) for (const t of z.types) leafOf[t] = z;
    pack(root);
    (function place(z, x, y) { z.x = x; z.y = y; for (const k of z.kids) place(k, x + k.lx, y + k.ly); })(root, 0, 0);
    return {root, at, leafOf};
  }

  // Circles packed without a library: the biggest first, each next one at the
  // spot nearest the middle where it touches one or two placed circles and
  // overlaps none. Siblings keep a gap, wider at the top, for lines and tags.
  function pack(z) {
    if (!z.kids.length) { z.r = 12 + 8 * Math.sqrt(z.n || 1); return; }
    z.kids.forEach(pack);
    const big = Math.max(...z.kids.map((c) => c.r));      // a small zone beside big ones stays big enough to see
    for (const c of z.kids) c.r = Math.max(c.r, big * 0.3);
    const gap = z.depth ? 10 : 26, done = [];
    for (const c of [...z.kids].sort((a, b) => b.r - a.r)) {
      const e = c.r + gap, tries = done.length ? [] : [[0, 0]];
      done.forEach((a, i) => {
        const ra = a.r + gap + e;
        for (let s = 0; s < 12; s++) tries.push([a.lx + ra * Math.cos(s * Math.PI / 6), a.ly + ra * Math.sin(s * Math.PI / 6)]);
        for (const b of done.slice(i + 1)) {          // touching a and b both
          const rb = b.r + gap + e, dx = b.lx - a.lx, dy = b.ly - a.ly, d = Math.hypot(dx, dy);
          if (!d || d > ra + rb || d < Math.abs(ra - rb)) continue;
          const m = (ra * ra - rb * rb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, ra * ra - m * m));
          const mx = a.lx + dx * m / d, my = a.ly + dy * m / d;
          tries.push([mx - dy * h / d, my + dx * h / d], [mx + dy * h / d, my - dx * h / d]);
        }
      });
      let best = null;
      for (const [x, y] of tries) {
        if (done.some((o) => Math.hypot(o.lx - x, o.ly - y) < o.r + gap + e - 1e-6)) continue;
        const far = Math.hypot(x, y * 1.3);          // a little wider than tall, as the card is
        if (!best || far < best[2]) best = [x, y, far];
      }
      c.lx = best[0]; c.ly = best[1]; done.push(c);
    }
    const x0 = Math.min(...done.map((c) => c.lx - c.r)), x1 = Math.max(...done.map((c) => c.lx + c.r));
    const y0 = Math.min(...done.map((c) => c.ly - c.r)), y1 = Math.max(...done.map((c) => c.ly + c.r));
    for (const c of done) { c.lx -= (x0 + x1) / 2; c.ly -= (y0 + y1) / 2; }
    z.r = Math.max(...done.map((c) => Math.hypot(c.lx, c.ly) + c.r)) + gap * 1.6;
  }

  const snake = (s) => s.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();
  const sameName = (name, link) => name === snake(link.to) || name === `${snake(link.from)}_${snake(link.to)}`;
  let zcache = null;

  function zoneView(main, spec, names) {
    if (!zcache || zcache.spec !== spec) zcache = {spec, ...zoneTree(spec)};
    const {root, at, leafOf} = zcache;
    if (v.object && !spec.objects[v.object]) v.object = "";
    if (v.object) v.zone = leafOf[v.object].path;
    let z = at[v.zone] || root;
    while (!z.types.length && z.kids.length === 1) z = z.kids[0];   // one zone inside another: go straight on
    v.zone = z.path;
    const enter = (to, object) => go({zone: to.path, object: object || ""});

    const bar = el("div", "onzbar");
    const trail = el("nav", "onzcrumbs");
    trail.setAttribute("aria-label", "Zone path");
    const chain = [];
    for (let s = z; s; s = s.up) chain.unshift(s);
    chain.forEach((s, i) => {
      if (i) trail.append(el("span", "onzsep", "›"));
      const last = i === chain.length - 1 && !v.object;
      const b = el(last ? "span" : "button", last ? "here" : "linkbtn", s.name);
      if (!last) { b.type = "button"; b.onclick = () => enter(s); }
      trail.append(b);
    });
    if (v.object) trail.append(el("span", "onzsep", "›"), el("span", "here", v.object));
    bar.append(trail, findBox(spec, at, leafOf, enter));

    const grid = el("div", "ongrid");
    const card = el("div", "onmap");
    const side = el("div", "ondetail");
    grid.append(card, side);
    main.append(bar, grid);
    if (z.kids.length) {
      card.append(zoneMap(spec, z, leafOf, enter, card.clientWidth ? Math.max(280, card.clientWidth - 16) : 720));
      zoneSide(side, spec, z, at, leafOf, enter);
    } else {
      const out = (t) => outside(spec, z, t, leafOf);
      zcache.last = z;
      card.append(drawMap(spec, z.types, {out, away: () => z.up && enter(z.up), open: (t) => enter(leafOf[t], t)}));
      if (v.object) detail(side, spec, v.object, {z, leafOf, enter});
      else zoneSide(side, spec, z, at, leafOf, enter);
    }
  }

  // a type's links that leave its zone: [other type, its zone, out or in, link name]
  function outside(spec, z, t, leafOf) {
    const got = [];
    for (const [name, l] of Object.entries(spec.links)) {
      if (l.from === t && leafOf[l.to] !== z) got.push([l.to, leafOf[l.to].path, "out", name]);
      else if (l.to === t && leafOf[l.from] !== z) got.push([l.from, leafOf[l.from].path, "in", name]);
    }
    return got;
  }

  function findBox(spec, at, leafOf, enter) {
    const wrap = el("div", "onzfind");
    const input = el("input");
    input.type = "search"; input.placeholder = "Find a type or a zone"; input.spellcheck = false;
    input.setAttribute("aria-label", "Find a type or a zone");
    const hits = el("div", "onzhits");
    hits.hidden = true;
    wrap.append(input, hits);
    let first = null;
    input.oninput = () => {
      const q = input.value.trim().toLowerCase();
      hits.replaceChildren(); first = null;
      hits.hidden = !q;
      if (!q) return;
      const rows = [];
      for (const z of Object.values(at)) if (z.path && !z.own && z.path.toLowerCase().includes(q)) rows.push([z.path, "zone", () => enter(z)]);
      for (const t of Object.keys(spec.objects)) if (t.toLowerCase().includes(q)) rows.push([t, leafOf[t].path || "no zone", () => enter(leafOf[t], t)]);
      const rank = ([name]) => { const n = name.toLowerCase(); return n === q ? 0 : n.startsWith(q) ? 1 : 2; };
      rows.sort((a, b) => rank(a) - rank(b));      // stable: zones before types within a rank
      for (const [name, where, run] of rows.slice(0, 12)) {
        const b = el("button", "onzrow");
        b.type = "button";
        b.append(el("span", null, name), el("span", "evsub", where));
        b.onclick = run;
        hits.append(b);
        first = first || run;
      }
      if (!rows.length) hits.append(el("div", "evsub onzmore", "Nothing found"));
      else if (rows.length > 12) hits.append(el("div", "evsub onzmore", `and ${rows.length - 12} more`));
    };
    input.onkeydown = (e) => {
      if (e.key === "Enter" && first) first();
      if (e.key === "Escape") { input.value = ""; input.oninput(); }
    };
    input.onblur = () => setTimeout(() => { hits.hidden = true; }, 150);
    input.onfocus = () => input.value && input.oninput();
    return wrap;
  }

  // One zone's zones as circles: what is inside them shows faintly, a line
  // between two of them stands for every link between them, pointing at one
  // lights its lines. Click a circle to go in, the empty space to go out;
  // drag to move. It is drawn when something changes, and moves only while
  // going in or out.
  function zoneMap(spec, z, leafOf, enter, W) {
    const H = Math.round(Math.max(380, Math.min(620, W * 0.72)));
    const kids = z.kids, all = z.up ? [z] : kids;    // a zone fits its own circle; the top fits what is in it
    const bx0 = Math.min(...all.map((c) => c.x - c.r)), bx1 = Math.max(...all.map((c) => c.x + c.r));
    const by0 = Math.min(...all.map((c) => c.y - c.r)), by1 = Math.max(...all.map((c) => c.y + c.r));
    const k = Math.min((W - 24) / (bx1 - bx0), (H - 56) / (by1 - by0));
    const goal = {x: (bx0 + bx1) / 2, y: (by0 + by1) / 2 + 10 / k, k};
    let view = Object.assign({}, goal);
    const from = zcache.last;            // the level drawn before: go in or out of it
    if (from && from !== z) {
      if (from.up === z) view = {x: from.x, y: from.y, k: Math.min(W, H) / (from.r * 2.2)};
      else if (z.up === from || z.up === from.up) view = {x: z.x, y: z.y, k: Math.min(W, H) / (z.r * 9)};
    }
    zcache.last = z;

    const root = svg("svg", {viewBox: `0 0 ${W} ${H}`, class: "onsvg onzones", role: "img", "aria-label": `Zones in ${z.path || "the ontology"}`});
    const back = svg("rect", {x: 0, y: 0, width: W, height: H, class: "onzbg"});
    const gZones = svg("g"), gLines = svg("g"), gTags = svg("g");
    root.append(back, gZones, gLines, gTags);
    const scene = [];
    const P = (x, y) => [(x - view.x) * view.k + W / 2, (y - view.y) * view.k + H / 2];
    const circle = (n, cls) => {
      const c = svg("circle", {class: cls});
      gZones.append(c);
      scene.push(() => { const [x, y] = P(n.x, n.y); c.setAttribute("cx", x); c.setAttribute("cy", y); c.setAttribute("r", n.r * view.k); });
      return c;
    };
    if (z.up) circle(z, `onzc d${Math.min(z.depth, 3)} here`);
    // the gap between two pointings decides a click from a drag
    let moved = false;
    for (const c of kids) {
      c.el = circle(c, `onzc d${Math.min(c.depth, 3)} kid`);
      c.el.onclick = () => !moved && enter(c);
      c.el.onmouseenter = () => hot(c);
      c.el.onmouseleave = () => hot(null);
      for (const g of c.kids) circle(g, `onzc d${Math.min(g.depth, 3)} inner`);
      if (!c.kids.length) c.types.slice(0, 40).forEach((t, i, all) => {   // a leaf seen from outside: its types as blanks
        const m = svg("rect", {class: "onzmini", rx: 2});
        gZones.append(m);
        const a = i * 2.39996, d = Math.sqrt((i + 0.5) / all.length) * 0.62;
        scene.push(() => {
          const [x, y] = P(c.x + Math.cos(a) * d * c.r, c.y + Math.sin(a) * d * c.r), w = Math.min(18, c.r * view.k * 0.22);
          m.setAttribute("x", x - w / 2); m.setAttribute("y", y - w * 0.18); m.setAttribute("width", w); m.setAttribute("height", w * 0.36);
        });
      });
    }
    // one line for each pair of zones here, as thick as its links are many
    const kidOf = (leaf) => { let n = leaf; while (n && n.up !== z) n = n.up; return n; };
    const pairs = new Map();
    for (const l of Object.values(spec.links)) {
      const a = kidOf(leafOf[l.from]), b = kidOf(leafOf[l.to]);
      if (!a || !b || a === b) continue;
      const key = a.path < b.path ? `${a.path}|${b.path}` : `${b.path}|${a.path}`;
      if (!pairs.has(key)) pairs.set(key, {a: a.path < b.path ? a : b, b: a.path < b.path ? b : a, n: 0});
      pairs.get(key).n++;
    }
    const aggs = [...pairs.values()].map((p) => {
      const line = svg("line", {class: "onzagg", "stroke-width": (1 + Math.log2(p.n) * 0.6).toFixed(2)});
      line.append(svg("title", null, `${p.a.path} ↔ ${p.b.path}: ${p.n} link${p.n === 1 ? "" : "s"}`));
      const tag = pillTag("onzcount", String(p.n));
      gLines.append(line); gTags.append(tag);
      scene.push(() => {
        const A = P(p.a.x, p.a.y), B = P(p.b.x, p.b.y), d = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
        const u = [(B[0] - A[0]) / d, (B[1] - A[1]) / d], ra = p.a.r * view.k, rb = p.b.r * view.k;
        const s = [A[0] + u[0] * ra, A[1] + u[1] * ra], e = [B[0] - u[0] * rb, B[1] - u[1] * rb];
        line.setAttribute("x1", s[0]); line.setAttribute("y1", s[1]); line.setAttribute("x2", e[0]); line.setAttribute("y2", e[1]);
        tag.setAttribute("transform", `translate(${(s[0] + e[0]) / 2},${(s[1] + e[1]) / 2})`);
      });
      return {...p, line, tag};
    });
    // each zone's name and size on its rim; two tags that would meet step apart
    const rims = kids.map((c) => {
      const tag = pillTag("onzrim", c.name, ` · ${c.n}`);
      tag.setAttribute("tabindex", 0); tag.setAttribute("role", "button"); tag.setAttribute("aria-label", `${c.path}, ${c.n} types`);
      tag.onclick = () => !moved && enter(c);
      tag.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); enter(c); } };
      tag.onmouseenter = () => hot(c);
      tag.onmouseleave = () => hot(null);
      gTags.append(tag);
      c.rim = tag;
      return {c, tag, w: tag.w};
    });
    scene.push(() => {
      const spots = rims.map((r) => { const [x, y] = P(r.c.x, r.c.y - r.c.r); return {r, x, y: Math.max(14, y)}; }).sort((a, b) => a.y - b.y);
      spots.forEach((s, i) => {
        for (const o of spots.slice(0, i)) if (Math.abs(o.x - s.x) < (o.r.w + s.r.w) / 2 + 4 && Math.abs(o.y - s.y) < 24) s.y = o.y + 24;
        s.r.tag.setAttribute("transform", `translate(${s.x},${s.y})`);
      });
    });
    function hot(n) {
      const near = new Set(n ? [n] : []);
      for (const a of aggs) {
        const on = !!n && (a.a === n || a.b === n);
        if (on) near.add(a.a).add(a.b);
        a.line.classList.toggle("hot", on); a.line.classList.toggle("dim", !!n && !on); a.tag.classList.toggle("show", on);
      }
      for (const c of kids) { c.el.classList.toggle("dim", !!n && !near.has(c)); c.rim.classList.toggle("dim", !!n && !near.has(c)); }
    }
    const draw = () => scene.forEach((f) => f());
    // going in or out: the view moves from where it was to where it goes
    const t0 = performance.now(), start = Object.assign({}, view);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches || (start.x === goal.x && start.k === goal.k);
    (function step(now) {
      const u = still ? 1 : Math.min(1, (now - t0) / 380), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      view.x = start.x + (goal.x - start.x) * e; view.y = start.y + (goal.y - start.y) * e;
      view.k = Math.exp(Math.log(start.k) + (Math.log(goal.k) - Math.log(start.k)) * e);
      draw();
      if (u < 1) requestAnimationFrame(step);
    })(t0);
    // drag to move; a drag is not a click; no wheel zoom
    let grab = null;
    root.onpointerdown = (e) => { grab = [e.clientX, e.clientY, view.x, view.y]; moved = false; };
    root.onpointermove = (e) => {
      if (!grab || !e.buttons) return;
      const s = W / (root.getBoundingClientRect().width || W), dx = (e.clientX - grab[0]) * s, dy = (e.clientY - grab[1]) * s;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      if (!moved) { moved = true; root.setPointerCapture(e.pointerId); root.classList.add("drag"); }
      view.x = Math.max(bx0, Math.min(bx1, grab[2] - dx / view.k));
      view.y = Math.max(by0, Math.min(by1, grab[3] - dy / view.k));
      draw();
    };
    root.onpointerup = () => { grab = null; root.classList.remove("drag"); setTimeout(() => { moved = false; }, 0); };
    back.onclick = () => !moved && z.up && enter(z.up);
    return root;
  }

  // a rounded tag: text, then a quieter part
  function pillTag(cls, text, mute) {
    const g = svg("g", {class: cls}), w = (text.length + (mute ? mute.length : 0)) * 6.4 + 18;
    const t = svg("text", {y: 4}, text);
    if (mute) t.append(svg("tspan", null, mute));
    g.append(svg("rect", {x: -w / 2, y: -10, width: w, height: 20, rx: 10}), t);
    g.w = w;
    return g;
  }

  function zoneSide(side, spec, z, at, leafOf, enter) {
    const leaves = (n) => n.kids.length ? n.kids.reduce((s, k) => s + leaves(k), 0) : 1;
    const top = el("div", "onhead");
    top.append(el("h3", null, z.path ? z.name : spec.name));
    side.append(top);
    if (z.desc) side.append(el("div", "ondesc", z.desc));
    const facts = [z.owner && `owner ${z.owner}`, z.kids.length ? `${z.n} types in ${leaves(z)} groups` : `${z.n} types`];
    side.append(el("div", "evsub", facts.filter(Boolean).join(" · ")));
    const list = (rows, max) => {
      const box = el("div", "onrows");
      for (const [name, note, run] of rows.slice(0, max)) {
        const row = el("div", "onrow");
        const b = el("button", "linkbtn", name);
        b.type = "button"; b.onclick = run;
        row.append(b, el("span", "evsub", note));
        box.append(row);
      }
      if (rows.length > max) box.append(el("div", "evsub onzmore", `and ${rows.length - max} more`));
      return box;
    };
    if (z.kids.length) {
      side.append(section("Inside", z.kids.length),
        list([...z.kids].sort((a, b) => b.n - a.n).map((c) => [c.name, `${c.n} types`, () => enter(c)]), 12));
    } else {
      side.append(section("Types", z.types.length),
        list(z.types.map((t) => [t, `${Object.keys(spec.objects[t].properties).length} properties`, () => enter(z, t)]), 40));
    }
    if (!z.path) return;
    // the links that leave this zone, folded by the zone they reach
    const inside = (t) => { for (let n = leafOf[t]; n; n = n.up) if (n === z) return true; return false; };
    const away = new Map();
    for (const [name, l] of Object.entries(spec.links)) {
      const a = inside(l.from), b = inside(l.to);
      if (a === b) continue;
      const other = leafOf[a ? l.to : l.from], key = other.path || "no zone";
      if (!away.has(key)) away.set(key, {other, rows: []});
      away.get(key).rows.push([`${l.from} → ${l.to}`, sameName(name, l) ? "" : name, () => enter(leafOf[a ? l.from : l.to], a ? l.from : l.to)]);
    }
    side.append(section("Links to other zones", away.size));
    for (const [key, {other, rows}] of [...away].sort((a, b) => b[1].rows.length - a[1].rows.length).slice(0, 10)) {
      const fold = el("details", "onzaway");
      const sum = el("summary", "onrow");
      const what = el("span", "mono onname", key);
      what.title = key;
      sum.append(what, el("span", "evsub", `${rows.length} link${rows.length === 1 ? "" : "s"}`));
      const open = el("button", "linkbtn onzopen", `Open ${key}`);
      open.type = "button"; open.onclick = () => enter(other);
      fold.append(sum, list(rows, 8), open);
      side.append(fold);
    }
    if (away.size > 10) side.append(el("div", "evsub onzmore", `and ${away.size - 10} more zones`));
  }

  // Many types: linked ones pull together, every one pushes the others away,
  // and no two boxes may overlap. Worked out once per drawing, from the same
  // start every time, so the map does not move and looks the same on a reload.
  function spread(names, links, at, wide, W, H, BH) {
    const P = names.map((n) => at[n].slice()), ix = Object.fromEntries(names.map((n, i) => [n, i]));
    const L = links.map((l) => [ix[l.from], ix[l.to]]).filter(([a, b]) => a !== undefined && b !== undefined && a !== b);
    for (let step = 0; step < 300; step++) {
      const heat = 1 - step / 300, F = P.map(([x, y]) => [(W / 2 - x) * 0.004, (H / 2 - y) * 0.008]);
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const dx = P[i][0] - P[j][0], dy = P[i][1] - P[j][1], d2 = Math.max(dx * dx + dy * dy, 60), k = 14000 / d2;
        F[i][0] += dx * k / Math.sqrt(d2); F[i][1] += dy * k / Math.sqrt(d2);
        F[j][0] -= dx * k / Math.sqrt(d2); F[j][1] -= dy * k / Math.sqrt(d2);
      }
      for (const [a, b] of L) {
        const dx = P[b][0] - P[a][0], dy = P[b][1] - P[a][1], d = Math.hypot(dx, dy) || 1, k = (d - 190) * 0.02 / d;
        F[a][0] += dx * k; F[a][1] += dy * k; F[b][0] -= dx * k; F[b][1] -= dy * k;
      }
      P.forEach((p, i) => { p[0] += F[i][0] * 6 * heat; p[1] += F[i][1] * 6 * heat; });
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {   // two boxes never overlap
        const ox = (wide[names[i]] + wide[names[j]]) / 2 + 10 - Math.abs(P[i][0] - P[j][0]);
        const oy = BH + 12 - Math.abs(P[i][1] - P[j][1]);
        if (ox <= 0 || oy <= 0) continue;
        const k = ox < oy ? 0 : 1, half = (k ? oy : ox) / 2, s = P[i][k] < P[j][k] || (P[i][k] === P[j][k] && i < j) ? -1 : 1;
        P[i][k] += s * half; P[j][k] -= s * half;
      }
      P.forEach((p, i) => {
        p[0] = Math.max(wide[names[i]] / 2 + 6, Math.min(W - wide[names[i]] / 2 - 6, p[0]));
        p[1] = Math.max(BH / 2 + 8, Math.min(H - BH / 2 - 8, p[1]));
      });
    }
    names.forEach((n, i) => { at[n] = P[i]; });
  }

  // A few types sit on an ellipse. Many are spread by their links, in
  // smaller boxes, and choosing one dims everything it is not linked to.
  // In a zone (z): types are name tags, the empty space leads out, and the
  // type pointed at or chosen shows its neighbours in other zones, dashed,
  // in a band above and below.
  function drawMap(spec, names, z) {
    const n = names.length, dense = n > 10 || !!z;
    const W = 720, BH = dense ? 26 : 38, BAND = z ? 44 : 0, FOOT = z ? 16 : 0;
    const H = dense ? Math.min(680, 300 + n * 11) : Math.max(260, Math.min(520, 150 + n * 34));
    const at = {}, wide = {};
    names.forEach((name, i) => {
      const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
      wide[name] = z ? Math.min(176, name.length * 6.6 + 24) : dense ? Math.min(132, name.length * 6.6 + 20) : 132;
      at[name] = n === 1 ? [W / 2, H / 2] : [W / 2 + (W / 2 - 78) * Math.cos(a), H / 2 + (H / 2 - BH / 2 - 14) * Math.sin(a)];
    });
    if (dense) spread(names, Object.values(spec.links), at, wide, W, H, BH);
    // where the line from a box's centre toward (x, y) leaves the box
    const edge = (from, to) => {
      const [cx, cy] = at[from], [x, y] = at[to];
      const dx = x - cx, dy = y - cy;
      if (!dx && !dy) return [cx, cy];
      const t = Math.min(dx ? (wide[from] / 2 + 3) / Math.abs(dx) : Infinity, dy ? (BH / 2 + 3) / Math.abs(dy) : Infinity);
      return [cx + dx * t, cy + dy * t];
    };
    const near = new Set([v.object]);
    for (const l of Object.values(spec.links)) {
      if (l.from === v.object) near.add(l.to);
      if (l.to === v.object) near.add(l.from);
    }
    const focus = dense && names.includes(v.object);
    const root = svg("svg", {viewBox: `0 ${-BAND} ${W} ${H + 2 * BAND + FOOT}`, class: `onsvg${dense ? " dense" : ""}${focus ? " focus" : ""}${z ? " zoned" : ""}`, role: "img", "aria-label": "Object types and their links"});
    const defs = svg("defs");
    const mark = svg("marker", {id: "onarrow", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse"});
    mark.append(svg("path", {d: "M0 1 L10 5 L0 9z", class: "onarrowhead"}));
    // every line is cut where a label sits, so no line crosses a name
    const cut = svg("mask", {id: "oncut", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: W, height: H});
    cut.append(svg("rect", {x: 0, y: 0, width: W, height: H, fill: "#fff"}));
    defs.append(mark, cut);
    const lines = svg("g", {mask: "url(#oncut)"}), labels = svg("g");
    if (z) {
      const back = svg("rect", {x: 0, y: -BAND, width: W, height: H + 2 * BAND + FOOT, class: "onzbg"});
      back.onclick = z.away;
      root.append(back);
    }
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
      let mid, room = Infinity;
      if (link.from === link.to) {       // a type linked to itself: a loop above the box
        const [x, y] = a;
        g.append(svg("path", {d: `M${x - 24} ${y - BH / 2} C${x - 40} ${y - BH - 26}, ${x + 40} ${y - BH - 26}, ${x + 24} ${y - BH / 2 - 3}`, "marker-end": "url(#onarrow)"}));
        mid = [x, y - BH - 12];
      } else {
        const [x1, y1] = edge(link.from, link.to), [x2, y2] = edge(link.to, link.from);
        g.append(svg("line", {x1, y1, x2, y2, "marker-end": "url(#onarrow)"}));
        mid = [(x1 + x2) / 2, (y1 + y2) / 2 + (nth - 1) * 15];
        room = Math.hypot(x2 - x1, y2 - y1);
      }
      lines.append(g);
      if (z && sameName(name, link)) continue;   // named after where it goes: the line says it
      const text = name + (link.many ? " *" : ""), half = text.length * 3.2 + 6;
      // no room on the edge for the name: the type's details list it
      if (crowded && (!on || (dense && room < half * 2 + 16))) continue;
      cut.append(svg("rect", {x: mid[0] - half, y: mid[1] - 8, width: half * 2, height: 16, rx: 4, fill: "#000"}));
      const label = svg("text", {x: mid[0], y: mid[1] + 4, "text-anchor": "middle"}, text);
      label.append(svg("title", null, `${link.from}.${name} → ${link.to}${link.many ? " (many)" : ""}${link.inverse ? `, back as ${link.to}.${link.inverse}` : ""}`));
      tag.append(label);
      labels.append(tag);
    }
    for (const name of names) {
      const [x, y] = at[name];
      const g = svg("g", {class: `onnode${name === v.object ? " on" : near.has(name) ? " near" : ""}`, tabindex: 0, role: "button", "aria-label": name});
      const cap = z ? 24 : 17;
      g.append(svg("rect", {x: x - wide[name] / 2, y: y - BH / 2, width: wide[name], height: BH, rx: z ? BH / 2 : dense ? 6 : 8}),
        svg("text", {x, y: y + 4, "text-anchor": "middle"}, name.length > cap ? name.slice(0, cap - 1) + "…" : name));
      if (name.length > cap) g.append(svg("title", null, name));
      g.onclick = () => go({object: name});
      g.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go({object: name}); } };
      if (z) { g.onmouseenter = () => away(name); g.onmouseleave = () => away(v.object); }
      root.append(g);
    }
    const far = svg("g");
    root.append(far);
    // the neighbours in other zones: three a band, the nearer band first
    function away(t) {
      far.replaceChildren();
      if (!z || !at[t]) return;
      const got = z.out(t), [x, y] = at[t], up = y < H / 2, slot = W / 3;
      got.slice(0, 6).forEach(([o, zone, dir, link], i) => {
        const top = (i < 3) === up, by = top ? -BAND / 2 : H + BAND / 2;
        const order = [0, 1, 2].sort((a, b) => Math.abs((a + 0.5) * slot - x) - Math.abs((b + 0.5) * slot - x));
        const bx = (order[i % 3] + 0.5) * slot;
        let text = `${o} · ${zone || "no zone"}`;
        if (text.length > 34) text = text.slice(0, 33) + "…";
        const tag = pillTag("onzout", text);
        tag.setAttribute("transform", `translate(${bx},${by})`);
        tag.append(svg("title", null, `${dir === "out" ? `${t}.${link} → ${o}` : `${o}.${link} → ${t}`} (${zone || "no zone"})`));
        tag.onclick = () => z.open(o);
        const dy = top ? -1 : 1, x1 = x, y1 = y + dy * (BH / 2 + 2), x2 = bx, y2 = by - dy * 11;
        far.append(svg("line", {x1, y1, x2, y2, class: "onzfar", [dir === "out" ? "marker-end" : "marker-start"]: "url(#onarrow)"}), tag);
      });
      if (got.length > 6) {
        const more = svg("text", {x: W - 4, y: H + BAND + 11, "text-anchor": "end", class: "onzmoretext"}, `+${got.length - 6} more in the panel`);
        far.append(more);
      }
    }
    away(v.object);
    return root;
  }

  function section(title, count) {
    const h = el("div", "stitle", title);
    if (count !== undefined) h.append(el("span", "count", ` ${count}`));
    return h;
  }

  // zoned: {z, leafOf, enter} — the type's zone, and its links in and out
  // named with the other end's zone
  function detail(side, spec, name, zoned) {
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
    if (zoned) {
      const {z, leafOf, enter} = zoned, path = el("div", "evsub onzpath");
      for (let n = z, first = true; n && n.path; n = n.up, first = false) {
        const b = el("button", "linkbtn", n.name);
        b.type = "button"; b.onclick = ((to) => () => enter(to))(n);
        path.prepend(b, ...(first ? [] : [el("span", "onzsep", "›")]));
      }
      if (z.owner) path.append(el("span", "onzowner", `owner ${z.owner}`));
      side.append(path);
    }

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

    if (zoned) { zoneLinks(side, spec, name, zoned); return actions(side, spec, name); }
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
    actions(side, spec, name);
  }

  function zoneLinks(side, spec, name, {z, leafOf, enter}) {
    const to = [], from = [];
    for (const [l, link] of Object.entries(spec.links)) {
      if (link.from === name) to.push([l, link, link.to]);
      if (link.to === name) from.push([l, link, link.from]);
    }
    for (const [title, rows, arrow] of [["Links to", to, "→"], ["Linked from", from, "←"]]) {
      side.append(section(title, rows.length));
      const lt = el("div", "onrows");
      for (const [l, link, other] of rows.slice(0, 40)) {
        const row = el("div", "onrow onzlink"), there = leafOf[other];
        const b = el("button", "linkbtn", `${arrow} ${other}${link.many && arrow === "→" ? " *" : ""}`);
        b.type = "button";
        b.title = `${link.from}.${l} → ${link.to}${link.many ? " (many)" : ""}`;
        b.onclick = () => enter(there, other);
        const named = sameName(l, link) ? "" : `as ${l}`;
        row.append(b, el("span", `evsub mono${there === z ? "" : " onzelse"}`, there === z ? named : `${named}${named ? " · " : ""}${there.path || "no zone"}`));
        lt.append(row);
      }
      if (rows.length > 40) lt.append(el("div", "evsub onzmore", `and ${rows.length - 40} more`));
      side.append(lt);
    }
  }

  function actions(side, spec, name) {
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
