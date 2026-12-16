# Issue tracker: GitHub

Issues and specs for this repo live as GitHub issues in `SyaPratama/BimbingIn`. Use the `gh` CLI for all operations.

## Conventions

- Create: `gh issue create --title "..." --body "..."`.
- Read: `gh issue view <number> --json number,title,body,labels,comments`.
- List: `gh issue list --state open --json number,title,body,labels,comments` with appropriate filters.
- Comment: `gh issue comment <number> --body "..."`.
- Apply/remove labels: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`.
- Close: comment the explanation, then run `gh issue close <number>`.

## Triage and dependencies

Use GitHub's native sub-issues and issue dependencies when supported. Otherwise record `Part of #<parent>` or `Blocked by: #<number>` in the issue body. Confirm the repository target with `gh repo view --json nameWithOwner` before the first issue write.

## Pull requests as a triage surface

PRs as a request surface: no. External PRs are not triaged as feature requests.
