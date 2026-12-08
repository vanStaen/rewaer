# CLAUDE.md

Instructions for AI coding agents (Claude Code, Codex, Cursor, …) working in this repository.

## Git workflow (always follow, no need to be asked)

For every task that changes code or files:

1. Start from the latest `master`: `git fetch origin master` and create a new
   branch from `origin/master` (in cloud agent sessions, use the branch
   the session assigns, created from `origin/master`).
2. Commit the changes on that branch with clear commit messages.
3. Push the branch to `origin`.
4. Open a pull request against `master` when the work is done, without waiting
   to be asked, and share the PR link.
5. After any branch is merged into `master`, delete it (both the remote branch
   on `origin` and the local branch). The only exception is the `dev` branch,
   which must never be deleted.

Never commit or push directly to `master`.

## Before opening the PR

- `npm run lint` — lint and auto-format
- `npm run test` — run the Jest tests
