"""The Data hub — a project's knowledge bases and ontologies, found by asking, read through the studio.

A knowledge base built with operonx-kb serves an admin app as one of the
project's ``asgi`` services (``Service("kb_admin", asgi("/kb", ...),
app=kb_admin_app(...))``). The studio never imports operonx-kb, as it never
imports a project: it asks every running ``asgi`` service for
``GET <path>/.well-known/operonx-kb``, and one that answers
``{"api": "operonx-kb/1", ...}`` is a knowledge base. The contract is
versioned, so the two repos release apart; a service speaking another version
is listed with the reason it cannot be read.

An ontology (operonx-ontology) is found the same way, under its own contract
(:data:`ONTOLOGY`); its proxy only reads, a query included.

The Knowledge tab's requests go through one proxy route per method, under the
studio's own access table: looking (GET) is a viewer's, querying (POST) an
editor's — a query runs the project's code and spends its answer model's money.
The proxy reaches only a service the project declares, at the host and port its
IR says, and only one that answered as a knowledge base: it is not a way to
reach anything else on the machine.
"""

from __future__ import annotations

import asyncio
import json
import re
import threading
from dataclasses import dataclass
import urllib.error
import urllib.request
from typing import Any, Callable, Dict, List, Optional, Set, Tuple

from fastapi import Request
from fastapi.responses import JSONResponse, Response

from .services import probe_port

__all__ = ["KB", "KB_API", "ONTOLOGY", "ONTOLOGY_API", "WELL_KNOWN", "Contract", "kb_service", "register"]

#: The admin contract this studio speaks (operonx-kb ``operonx_kb.admin.API``).
KB_API = "operonx-kb/1"
WELL_KNOWN = "/.well-known/operonx-kb"
#: The ontology admin contract (operonx-ontology ``operonx_ontology.admin.API``).
ONTOLOGY_API = "operonx-ontology/1"


@dataclass(frozen=True)
class Contract:
    """One kind of admin service the studio finds by asking and reads through a proxy."""

    api: str            # the version this studio speaks, "<family>/<n>"
    well_known: str     # where a service says what it is
    flag: str           # the key a listed service carries when it answers the contract
    what: str           # "a knowledge base", for messages
    listing: str        # /api/p/{pid}/<listing>
    proxy: str          # /api/p/{pid}/<proxy>/{service}/...
    says: Tuple[Tuple[str, Any], ...] = ()   # what the answer adds to the listing: (key, cast)

    @property
    def family(self) -> str:
        return self.api.split("/")[0]


KB = Contract(KB_API, WELL_KNOWN, "kb", "a knowledge base", "knowledge", "kb",
              (("collections", lambda v: list(v or [])), ("answer", bool), ("rerank", bool)))
#: An ontology is only read, a query included: it runs no model and writes nothing.
ONTOLOGY = Contract(ONTOLOGY_API, "/.well-known/operonx-ontology", "ontology", "an ontology", "ontology", "onto",
                    (("ontology_name", str), ("file", str), ("ok", bool)))

#: How long the proxy waits: a query runs searches and an answer model.
PROXY_TIMEOUT = 180.0
PROBE_TIMEOUT = 1.5
#: A proxied path: segments of letters, digits and ``_ . - :``, never ``..``.
_PATH = re.compile(r"(?:[A-Za-z0-9_.:-]+/)*[A-Za-z0-9_.:-]+")


def _target(host: str) -> str:
    return "127.0.0.1" if host in ("", "0.0.0.0", "::") else host


def _base(service: Dict[str, Any]) -> str:
    return f"http://{_target(str(service.get('host') or ''))}:{int(service['port'])}" + \
        str(service.get("path") or "/").rstrip("/")


def kb_service(service: Dict[str, Any], probe: Callable[[str, int], bool] = probe_port,
               contract: Contract = KB) -> Dict[str, Any]:
    """What one ``asgi`` service of the IR is: running or not, and when it runs, one
    that answers ``contract`` (its ``flag`` is true) or not, with what it said."""
    flag = contract.flag
    out: Dict[str, Any] = {"name": service.get("name"), "path": service.get("path") or "/",
                           "key": f"{service.get('host') or '0.0.0.0'}:{service.get('port')}",
                           "running": bool(service.get("port")) and probe(str(service.get("host") or ""), int(service["port"])),
                           flag: False}
    if not out["running"]:
        return out
    try:
        with urllib.request.urlopen(_base(service) + contract.well_known, timeout=PROBE_TIMEOUT) as res:
            said = json.loads(res.read(200_000).decode("utf-8"))
    except (urllib.error.URLError, OSError, ValueError):
        return out          # a 404, a non-JSON page: some other app
    api = said.get("api") if isinstance(said, dict) else None
    if api == contract.api:
        out.update({flag: True, "api": api})
        # the service's own name stays the service's; what the answer calls "name" is listed beside it
        out.update({key: cast(said.get(key.removeprefix("ontology_"))) for key, cast in contract.says})
    elif isinstance(api, str) and api.startswith(contract.family + "/"):
        out.update(api=api, error=f"it speaks {api}; this studio reads {contract.api} — upgrade the one that is older")
    return out


def register(app: Any, *, watcher_of: Callable[[str], Any]) -> None:
    """The Data hub's routes: Knowledge and Ontology. ``watcher_of(pid)`` is the project's watcher (its IR)."""
    _routes(app, watcher_of, KB, post="{path:path}")
    _routes(app, watcher_of, ONTOLOGY, post="query")


def _routes(app: Any, watcher_of: Callable[[str], Any], c: Contract, *, post: str) -> None:
    """One contract's listing and its proxy: every GET, and the POSTs under ``post``."""
    seen: Dict[str, Set[str]] = {}       # pid -> services that answered as a knowledge base
    lock = threading.Lock()

    def _asgi(watcher: Any) -> List[Dict[str, Any]]:
        services = (watcher.refresh_swr().ir or {}).get("services") or []
        return [s for s in services if s.get("kind") == "asgi" and s.get("port")]

    def _found(pid: str, svc: Dict[str, Any]) -> Dict[str, Any]:
        got = kb_service(svc, contract=c)
        with lock:
            if got[c.flag]:
                seen.setdefault(pid, set()).add(str(svc.get("name")))
            got["seen"] = str(svc.get("name")) in seen.get(pid, set())
        return got

    def listing(pid: str) -> JSONResponse:
        """Every ``asgi`` service that answers the contract now, or did since the
        studio started (stopped since: ``running`` false)."""
        watcher = watcher_of(pid)
        if watcher is None:
            return JSONResponse({"error": "unknown project"}, status_code=404)
        found = [_found(pid, s) for s in _asgi(watcher)]
        return JSONResponse({"api": c.api, "services": [s for s in found if s[c.flag] or s["seen"] or s.get("error")]})

    def _service(pid: str, name: str) -> Tuple[Optional[Dict[str, Any]], Optional[JSONResponse]]:
        watcher = watcher_of(pid)
        if watcher is None:
            return None, JSONResponse({"error": "unknown project"}, status_code=404)
        svc = next((s for s in _asgi(watcher) if s.get("name") == name), None)
        if svc is None:
            return None, JSONResponse({"error": f"{pid} declares no asgi service {name!r}"}, status_code=404)
        if not probe_port(str(svc.get("host") or ""), int(svc["port"])):
            return None, JSONResponse({"error": f"{name} is not running — start it in Services", "not_running": True},
                                      status_code=503)
        with lock:
            known = name in seen.get(pid, set())
        if not known and not _found(pid, svc)[c.flag]:
            return None, JSONResponse({"error": f"{name} does not answer {c.well_known} as {c.api}: "
                                                f"it is not {c.what}"}, status_code=404)
        return svc, None

    def _forward(pid: str, name: str, path: str, request: Request, body: Optional[bytes]) -> Response:
        if not _PATH.fullmatch(path) or ".." in path.split("/"):
            return JSONResponse({"error": f"not a path of {c.what}: {path!r}"}, status_code=400)
        svc, refused = _service(pid, name)
        if refused is not None:
            return refused
        url = f"{_base(svc)}/{path}" + (f"?{request.url.query}" if request.url.query else "")
        req = urllib.request.Request(url, data=body, method=request.method,
                                     headers={"content-type": "application/json"} if body is not None else {})
        try:
            with urllib.request.urlopen(req, timeout=PROXY_TIMEOUT) as res:
                status, data, headers = res.status, res.read(), res.headers
        except urllib.error.HTTPError as exc:   # the knowledge base's own refusal: passed on as it said it
            status, data, headers = exc.code, exc.read(), exc.headers
        except (urllib.error.URLError, OSError) as exc:
            return JSONResponse({"error": f"{name} did not answer: {getattr(exc, 'reason', exc)}"}, status_code=502)
        keep = {k: headers[k] for k in ("cache-control",) if headers.get(k)}
        return Response(data, status_code=status, media_type=headers.get("content-type") or "application/json",
                        headers=keep)

    def read(pid: str, service: str, path: str, request: Request) -> Response:
        """A GET to the service: lists, documents, pages, a spec, a check."""
        return _forward(pid, service, path, request, None)

    async def write(pid: str, service: str, request: Request, path: str = post) -> Response:
        """A POST to the service: a query, an eval case."""
        body = await request.body()
        return await asyncio.to_thread(_forward, pid, service, path, request, body or b"{}")

    app.get(f"/api/p/{{pid}}/{c.listing}")(listing)
    app.get(f"/api/p/{{pid}}/{c.proxy}/{{service}}/{{path:path}}")(read)
    app.post(f"/api/p/{{pid}}/{c.proxy}/{{service}}/{post}")(write)
