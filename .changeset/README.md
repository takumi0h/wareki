# Changesets

Each file in this folder describes one change and how it bumps the version (`patch`, `minor` or `major`).
Add one with `pnpm changeset` in any pull request that changes the published package.

When changesets reach `main`, the release workflow opens a "chore: release" pull request that bumps
the version and writes `CHANGELOG.md`. Merging that pull request stages the version on npm,
where a maintainer approves it.
See [Releasing](../README.md#releasing).
