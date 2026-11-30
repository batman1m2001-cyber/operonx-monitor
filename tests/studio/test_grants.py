"""What a project's own web lets people do (operonx_studio/grants.py): the
project declares its sections in operonx.toml, an admin gives people keys,
and the web signs people in through the studio with a session of its own."""

from __future__ import annotations

from pathlib import Path

import pytest

pytest.importorskip("fastapi")

from operonx_studio import grants
from operonx_studio.access import ACCESS

pytestmark = pytest.mark.unit

MANIFEST = '''[project]
name = "shop"

[studio.access]
app = "Shop console"

[studio.access.sections]
calls     = {label = "Calls",     actions = ["read"]}
bots      = {label = "Bots",      actions = ["read", "edit"]}
customers = {label = "Customers", actions = ["read", "upload"]}

[studio.access.roles]
viewer   = ["calls.read", "bots.read"]
operator = ["calls.read", "customers.*", "gone.read"]
'''


def _project(tmp_path: Path, text: str = MANIFEST, folder: str = "shop") -> Path:
    root = tmp_path / folder
    root.mkdir()
    (root / "operonx.toml").write_text(text, encoding="utf-8")
    return root


def test_a_project_declares_sections_actions_and_presets(tmp_path):
    decl = grants.declared(_project(tmp_path))
    assert decl["app"] == "Shop console"
    assert grants.all_keys(decl) == ["calls.read", "bots.read", "bots.edit", "customers.read", "customers.upload"]
    assert decl["roles"]["operator"] == ["calls.read", "customers.read", "customers.upload"]
    assert decl["problems"] == ["role operator: no such key gone.read"]
    assert grants.expand(decl, ["bots.*", "nope.read"]) == ["bots.read", "bots.edit"]
    assert grants.expand(decl, ["*"]) == grants.all_keys(decl)
    (tmp_path / "plain").mkdir()
    (tmp_path / "plain" / "operonx.toml").write_text('[project]\nname = "plain"\n', encoding="utf-8")
    assert grants.declared(tmp_path / "plain") is None


def test_a_malformed_section_costs_that_section_only(tmp_path):
    decl = grants.declared(_project(tmp_path, '[studio.access.sections]\ncalls = {actions = ["read"]}\n'
                                              'Bad = {actions = ["read"]}\nempty = {actions = []}\n'))
    assert grants.all_keys(decl) == ["calls.read"] and len(decl["problems"]) == 2


def test_the_web_says_where_it_is_deployed(tmp_path):
    # the studio links to the web; the web runs apart from the product (one instance)
    assert grants.declared(_project(tmp_path))["url"] == ""
    head = '[studio.access]\napp = "Shop console"\nurl = "%s"\n[studio.access.sections]\ncalls = {actions = ["read"]}\n'
    assert grants.declared(_project(tmp_path, head % "https://console.shop.example", "a"))["url"] == \
        "https://console.shop.example"
    bad = grants.declared(_project(tmp_path, head % "javascript:alert(1)", "b"))
    assert bad["url"] == "" and bad["problems"] == ["url: needs an http:// or https:// address"]


def test_who_holds_what(tmp_path):
    decl = grants.declared(_project(tmp_path))
    lan = {"role": "app", "disabled": False}
    assert grants.held(decl, lan, None) == []
    assert grants.held(decl, lan, {"preset": "viewer", "keys": ["customers.upload", "gone.read"]}) == [
        "calls.read", "bots.read", "customers.upload"]
    assert grants.held(decl, {"role": "admin", "disabled": False}, None) == grants.all_keys(decl)
    assert grants.held(decl, {"role": "admin", "disabled": True}, None) == []
    assert grants.held(decl, lan, {"preset": "retired", "keys": []}) == []       # a preset the project dropped


@pytest.fixture()
def shop(team, tmp_path):
    team.use(team.admin_token)
    pid = team.client.post("/api/open", json={"path": str(_project(tmp_path))}).json()["id"]
    res = team.client.post("/api/admin/users", json={"username": "lan", "name": "Lan", "role": "app"})
    assert res.status_code == 200, res.text
    return {"team": team, "pid": pid, "lan": res.json()["user"]["id"], "temp": res.json()["password"],
            "root": tmp_path / "shop"}


def _app_login(team, username, password, project="shop"):
    team.use(None)
    return team.client.post("/api/app/login", json={"project": project, "username": username, "password": password})


def _as(team, token, method="get", path="/api/app/session", **kw):
    team.use(None)
    return getattr(team.client, method)(path, params={"project": "shop"},
                                        headers={"Authorization": f"Bearer {token}"}, **kw)


def test_an_admin_gives_a_person_a_preset_and_single_keys(shop):
    team, pid, lan = shop["team"], shop["pid"], shop["lan"]
    assert team.client.get("/api/admin/access").json()["projects"] == [
        {"pid": pid, "name": "shop", "app": "Shop console", "people": 0}]
    got = team.client.get(f"/api/p/{pid}/access").json()
    assert [s["key"] for s in got["declared"]["sections"]] == ["calls", "bots", "customers"]
    rows = {p["username"]: p for p in got["people"]}
    assert rows["lan"]["held"] == [] and len(rows["root"]["held"]) == 5          # an admin holds every key
    res = team.client.put(f"/api/p/{pid}/access/{lan}", json={"preset": "viewer", "keys": ["customers.upload",
                                                                                           "calls.read", "x.y"]})
    assert res.status_code == 200, res.text
    person = res.json()["person"]
    # a key the preset already gives is not stored twice; an unknown key is dropped
    assert person["preset"] == "viewer" and person["keys"] == ["customers.upload"]
    assert person["held"] == ["calls.read", "bots.read", "customers.upload"]
    assert team.client.put(f"/api/p/{pid}/access/{lan}", json={"preset": "boss"}).status_code == 400
    assert team.client.put(f"/api/p/{pid}/access/nobody", json={"preset": "viewer"}).status_code == 404
    # neither a preset nor a key: no grant
    assert team.client.put(f"/api/p/{pid}/access/{lan}", json={}).json()["person"]["held"] == []
    assert team.client.get("/api/admin/access").json()["projects"][0]["people"] == 0


def test_the_web_signs_someone_in_with_a_session_of_its_own(shop):
    team, pid, lan = shop["team"], shop["pid"], shop["lan"]
    # no key in this project: not signed in, and told why
    res = _app_login(team, "lan", shop["temp"])
    assert res.status_code == 403 and "no access to Shop console" in res.json()["error"]
    team.use(team.admin_token)
    team.client.put(f"/api/p/{pid}/access/{lan}", json={"preset": "operator"})
    assert _app_login(team, "lan", "wrong-pass").status_code == 401
    assert _app_login(team, "lan", shop["temp"], project="nope").status_code == 404
    res = _app_login(team, "lan", shop["temp"])
    assert res.status_code == 200, res.text
    got = res.json()
    token = got.pop("token")
    assert got == {"user": {"id": lan, "username": "lan", "name": "Lan"}, "must_change": True, "project": "shop",
                   "app": "Shop console", "keys": ["calls.read", "customers.read", "customers.upload"]}
    # the temporary password is changed from the web
    assert _as(team, token, "post", "/api/app/password", json={"new": "short"}).status_code == 400
    assert _as(team, token, "post", "/api/app/password", json={"new": "lan-pass-12"}).status_code == 200
    assert _as(team, token).json()["must_change"] is False
    # the web's token opens nothing in the studio, as a cookie or otherwise
    team.use(token)
    assert team.client.get("/api/me").status_code == 401
    assert team.client.get("/api/projects").status_code == 401
    # and the studio's own sign-in refuses an app account
    team.use(None)
    res = team.client.post("/api/login", json={"username": "lan", "password": "lan-pass-12"})
    assert res.status_code == 403 and "not to the studio" in res.json()["error"]
    # a studio session is no app session, and a token is good for its own project only
    assert _as(team, team.admin_token).status_code == 401
    team.use(None)
    assert team.client.get("/api/app/session", params={"project": "other"},
                           headers={"Authorization": f"Bearer {token}"}).status_code == 401


def test_a_change_in_the_studio_reaches_the_web_session(shop, monkeypatch):
    from operonx_studio import users as users_mod

    monkeypatch.setattr(users_mod, "CACHE_TTL", 0.0)
    team, pid, lan = shop["team"], shop["pid"], shop["lan"]
    team.use(team.admin_token)
    team.client.put(f"/api/p/{pid}/access/{lan}", json={"preset": "operator"})
    token = _app_login(team, "lan", shop["temp"]).json()["token"]
    team.use(team.admin_token)
    team.client.put(f"/api/p/{pid}/access/{lan}", json={"preset": "viewer"})
    assert _as(team, token).json()["keys"] == ["calls.read", "bots.read"]
    # the project adds a section: nobody holds it until an admin gives it
    root = shop["root"]
    (root / "operonx.toml").write_text(MANIFEST.replace(
        '[studio.access.roles]', 'reports = {label = "Reports", actions = ["read"]}\n\n[studio.access.roles]'),
        encoding="utf-8")
    assert _as(team, token).json()["keys"] == ["calls.read", "bots.read"]
    # the project drops a section: the key is gone with it
    (root / "operonx.toml").write_text(MANIFEST.replace('bots      = {label = "Bots",      actions = ["read", "edit"]}\n', ""),
                                       encoding="utf-8")
    assert _as(team, token).json()["keys"] == ["calls.read"]
    # disabled: the session signs nobody in
    team.use(team.admin_token)
    assert team.client.patch(f"/api/admin/users/{lan}", json={"disabled": True}).status_code == 200
    assert _as(team, token).status_code == 401
    assert _app_login(team, "lan", shop["temp"]).status_code in (401, 403)


def test_signing_out_of_the_web_ends_its_session(shop):
    team, pid, lan = shop["team"], shop["pid"], shop["lan"]
    team.client.put(f"/api/p/{pid}/access/{lan}", json={"preset": "viewer"})
    token = _app_login(team, "lan", shop["temp"]).json()["token"]
    assert _as(team, token, "post", "/api/app/logout").json() == {"ok": True}
    assert _as(team, token).status_code == 401


def test_an_app_account_reaches_nothing_in_the_studio():
    from operonx_studio.access import allows

    levels = set(ACCESS.values())
    assert [lv for lv in sorted(levels) if allows("app", lv)] == ["open"]
