#!/usr/bin/env sh
# Install (or upgrade, after a `git pull`) the project tooling from this
# checkout: `operonx-extract` (and `operonx-lint`, `operonx-new`: old names of
# core's `operonx lint` and `operonx init`), in an environment of their own.
# The studio itself is the desktop app (the operonx-studio repository), not this.
#
#   git clone https://github.com/batman1m2001-cyber/operonx-monitor
#   operonx-monitor/install.sh
#
# With uv it is a uv tool; without, a plain pip install into the current
# Python. operonx itself comes from PyPI (pyproject's local ../Operon
# override is for working on both at once, so it is ignored here).
set -e
cd "$(dirname "$0")"
# the package was named operonx-studio until 2026-12-08: an install under that
# name holds the same commands, so it goes first
if command -v uv >/dev/null 2>&1; then
  uv tool uninstall operonx-studio >/dev/null 2>&1 || true
  uv tool install --no-sources --reinstall .
else
  python3 -m pip uninstall -y operonx-studio >/dev/null 2>&1 || true
  python3 -m pip install --upgrade .
fi
echo
echo "installed: \`operonx-extract\`, \`operonx-lint\`, \`operonx-new\`"
