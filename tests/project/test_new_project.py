"""A new project is core's `operonx init` project.

The old `operonx-new` / `operonx-lint` names are core's commands, and the
extractor reads a project fresh from `operonx init`.
"""

from __future__ import annotations

import pytest
from operonx.cli.init import init_project

pytestmark = pytest.mark.unit


def test_the_studio_extracts_a_fresh_operonx_init_project(tmp_path):
    from operonx_studio_toolkit.extract import extract_project
    from operonx_studio_toolkit.manifest import Manifest

    root = tmp_path / "greeter"
    init_project(root, template="hello", parts=("http",), name="greeter")
    import sys

    sys.path.insert(0, str(root / "src"))
    try:
        ir = extract_project(Manifest.load(root))
    finally:
        sys.path.remove(str(root / "src"))
    (graph,) = ir["graphs"]
    assert graph["name"] == "greet_flow"
    assert [n["name"] for n in graph["nodes"]] == ["g"]


def test_the_old_command_names_are_core_commands(tmp_path, capsys):
    from operonx_studio_toolkit.cli import main as operonx_lint
    from operonx_studio_toolkit.cli import new_main as operonx_new

    assert operonx_new([str(tmp_path / "p"), "--template", "hello"]) == 0
    assert (tmp_path / "p" / "AGENTS.md").is_file()
    capsys.readouterr()
    assert operonx_lint([str(tmp_path / "p")]) == 0
    assert "clean" in capsys.readouterr().out
    assert operonx_lint(["--rules"]) == 0 and "C12" in capsys.readouterr().out
