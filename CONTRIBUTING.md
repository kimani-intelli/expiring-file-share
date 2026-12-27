# Contributing

`main` always works and is what gets deployed. All other work happens on a branch.

1. Open an issue that says what "done" means.
2. Branch from `main`: `feat/`, `fix/`, `docs/` or `chore/`, then a short name, such as `feat/share-links`.
3. Commit in small steps using [Conventional Commits](https://www.conventionalcommits.org), such as `feat: reject expired links`.
4. Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`.
5. Open a pull request that links the issue. Merge once CI passes.
