#!/usr/bin/env bash
set -euo pipefail

# Resolve repository root so callers may invoke this script from any directory.
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"

if ! git -C "$REPO_ROOT" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "[ERROR] Active directory is not a Git work tree: $REPO_ROOT" >&2
  exit 1
fi

if [[ -n "$(git -C "$REPO_ROOT" status --porcelain)" ]]; then
  echo "[RULE VIOLATION] Active worktree contains uncommitted changes." >&2
  echo "Commit or stash these changes before starting another atomic change:" >&2
  echo >&2
  git -C "$REPO_ROOT" status --short >&2
  exit 1
fi

echo "Working tree clean. Safe to start another atomic change."
