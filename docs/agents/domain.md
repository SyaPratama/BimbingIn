# Domain docs

This repository uses a single-context layout.

## Before exploring

Read `GLOSSARY.md` at the repository root when it exists. Read ADRs under `docs/adr/` when they exist and touch the area being changed. If these files do not exist, proceed without treating their absence as a problem.

## Layout

- `GLOSSARY.md`: shared domain vocabulary.
- `docs/adr/`: architecture decision records.

When a domain term is defined in the glossary, use that term in issue titles, refactor proposals, and tests. If new work resolves a domain term or architectural decision, use the domain-modeling workflow to update the glossary or add an ADR.
