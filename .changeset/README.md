# Changesets

Each file in this folder describes one change and how it bumps the version (`patch`, `minor` or `major`).
Add one with `pnpm changeset` in any pull request that changes the published package.

When changesets reach `main`, the release workflow opens a "Version Packages" pull request that bumps
the version and writes `CHANGELOG.md`. Merging that pull request publishes to npm.
See [Releasing](../README.md#releasing).
