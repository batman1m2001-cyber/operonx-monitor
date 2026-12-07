"""The project code the studio runs in its own process: the manifest view and the
typed Python edits (they read source text and import nothing from a project).

operonx 1.55 and later carry them as ``operonx.ir`` (with ``operonx extract`` and
``operonx edit``); on an older operonx the studio's own copy,
``operonx_studio_toolkit``, is used. Both are the same code, so a route never knows
which it got. The copy goes when the studio requires operonx 1.55.
"""

from __future__ import annotations

try:
    from operonx.ir import apply, manifest, pyedit

    SOURCE = "operonx"
except ImportError:  # an operonx before 1.55
    from operonx_studio_toolkit import apply, manifest, pyedit  # type: ignore[no-redef]

    SOURCE = "operonx-studio"

__all__ = ["SOURCE", "apply", "manifest", "pyedit"]
