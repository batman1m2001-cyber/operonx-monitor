"""What a project's own web lets people do, as the project declares it.

A project's web (a console, a workbench) has menus the studio knows
nothing about. The project lists them in the file the studio already
reads, ``operonx.toml``::

    [studio.access]
    app = "Callbot console"

    [studio.access.sections]
    calls     = {label = "Calls",     actions = ["read"]}
    customers = {label = "Customers", actions = ["read", "upload"]}

    [studio.access.roles]          # presets
    viewer   = ["calls.read"]
    operator = ["calls.read", "customers.*"]

A right is a key, ``<section>.<action>``. An admin gives a person a
preset and, where needed, single keys (:class:`~operonx_studio.users.UserStore`
keeps them, per person and project name); the web asks the studio who a
session is and which keys they hold, and refuses a route whose key they
lack.

Rules that keep it safe when the two sides drift:

* a key the project does not declare is dropped when read — a section
  removed from the web is a right nobody holds;
* a preset is expanded when read — a key added to ``operator`` reaches
  every operator, a key added to nothing reaches nobody;
* a studio admin holds every key.
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional

__all__ = ["declared", "all_keys", "expand", "held"]

MANIFEST = "operonx.toml"
_NAME = re.compile(r"^[a-z][a-z0-9_-]{0,31}$")


def declared(root: Path) -> Optional[Dict[str, Any]]:
    """The project's ``[studio.access]``: ``{"app", "url", "sections": [{"key",
    "label", "actions"}], "roles": {name: [keys]}, "problems": [...]}``;
    None when the project declares none. Whatever is malformed is left out
    and named in ``problems`` — a typo costs one section, not the screen."""
    try:
        import tomllib as toml
    except ModuleNotFoundError:  # pragma: no cover — 3.10
        import tomli as toml
    try:
        raw = toml.loads((Path(root) / MANIFEST).read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001 — no manifest, or one that does not parse
        return None
    table = (raw.get("studio") or {}).get("access") if isinstance(raw.get("studio"), dict) else None
    if not isinstance(table, dict):
        return None
    problems: List[str] = []
    sections: List[Dict[str, Any]] = []
    given = table.get("sections")
    for key, body in (given.items() if isinstance(given, dict) else []):
        actions = body.get("actions") if isinstance(body, dict) else None
        if not _NAME.match(str(key)) or not isinstance(actions, list) or not actions:
            problems.append(f"section {key}: needs a lowercase name and a list of actions")
            continue
        good = [a for a in dict.fromkeys(str(a) for a in actions) if _NAME.match(a)]
        if len(good) != len(actions):
            problems.append(f"section {key}: an action is a lowercase name, each once")
        sections.append({"key": str(key), "label": str(body.get("label") or key)[:40], "actions": good})
    url = str(table.get("url") or "").strip()   # where the web is deployed: the studio links to it
    if url and not re.match(r"^https?://[^\s\"'<>]+$", url):
        problems.append("url: needs an http:// or https:// address")
        url = ""
    out = {"app": str(table.get("app") or "")[:60], "url": url[:300], "sections": sections, "roles": {},
           "problems": problems}
    known = set(all_keys(out))
    roles = table.get("roles")
    for name, keys in (roles.items() if isinstance(roles, dict) else []):
        if not _NAME.match(str(name)) or not isinstance(keys, list):
            problems.append(f"role {name}: needs a lowercase name and a list of keys")
            continue
        unknown = [str(k) for k in keys if not _matches(str(k), known)]
        if unknown:
            problems.append(f"role {name}: no such key {', '.join(unknown)}")
        out["roles"][str(name)] = expand(out, [str(k) for k in keys])
    if not sections:
        problems.append("no sections are declared")
    return out


def all_keys(decl: Dict[str, Any]) -> List[str]:
    """Every key the project declares, in its own order."""
    return [f"{s['key']}.{a}" for s in decl["sections"] for a in s["actions"]]


def _matches(pattern: str, known: Iterable[str]) -> List[str]:
    if pattern == "*":
        return list(known)
    if pattern.endswith(".*"):
        return [k for k in known if k.startswith(pattern[:-1])]
    return [k for k in known if k == pattern]


def expand(decl: Dict[str, Any], keys: Iterable[str]) -> List[str]:
    """*keys* (``calls.read``, ``bots.*``, ``*``) as the declared keys they
    name, in the project's order; what names nothing is dropped."""
    known = all_keys(decl)
    got = {k for pattern in keys for k in _matches(str(pattern), known)}
    return [k for k in known if k in got]


def held(decl: Optional[Dict[str, Any]], user: Dict[str, Any], grant: Optional[Dict[str, Any]]) -> List[str]:
    """The keys *user* holds in a project declaring *decl*, given their
    stored *grant* (``{"preset", "keys"}`` or None). An admin holds all;
    a disabled person none."""
    if decl is None or user.get("disabled"):
        return []
    if user.get("role") == "admin":
        return all_keys(decl)
    if not grant:
        return []
    preset = decl["roles"].get(grant.get("preset") or "", [])
    return expand(decl, [*preset, *(grant.get("keys") or [])])
