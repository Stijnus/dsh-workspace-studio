# Releasing

> **Shared release pipeline (current).** `.github/workflows/release.yml` is a
> thin caller of the reusable workflow in
> [`Stijnus/dsh-plugin-workflows`](https://github.com/Stijnus/dsh-plugin-workflows).
> A `v*` tag validates the tag, installs, typechecks/builds/tests, publishes to
> npm with provenance, creates the GitHub Release with the exact npm tarball and
> SHA-256, and purges jsDelivr. **The suite index update is automatic**; this
> repository's own `market-index.json` stays a manual PR because `main` is
> protected against bot pushes (the caller sets `sync_own_index: false`).
> `workflow_dispatch` is a dry run; set `sync_index=true` to refresh the suite
> index for an already published version. Trusted-publishing setup and the
> release steps below remain valid unless they mention a separate
> `github-release.yml`.

Releases start by pushing a `v*` tag. The shared release workflow checks the
tag against `package.json`, runs the tests and optional checks, publishes to
npm with a provenance attestation, creates the GitHub Release with the verified
npm tarball and checksum, and records the publish time.

Because `main` is protected against bot pushes, the caller sets
`sync_own_index: false`. The shared workflow updates the suite index
`Stijnus/dsh-composer-predictions/market-index.json` automatically, while this
repository's own `market-index.json` remains a manual PR (see "Market index").

## Trusted publishing

npm trusted publishing is configured for `dsh-workspace-studio`:

- Provider: GitHub Actions
- Repository: `Stijnus/dsh-workspace-studio`
- Workflow filename: `release.yml`
- Allowed actions: `npm publish` and `npm stage publish`
- Environment: none

The workflow authenticates with OIDC, so no npm token is stored in GitHub. It
publishes with `npm publish --provenance`, so every tagged release carries a
SLSA provenance attestation (`https://slsa.dev/provenance/v1`). 0.3.0 was the
manual bootstrap release and has no attestation; 0.3.1 and later do (verified
through 0.3.3).

Verify a release with either of:

```sh
npm view dsh-workspace-studio@<version> dist.attestations
curl -s "https://registry.npmjs.org/-/npm/v1/attestations/dsh-workspace-studio@<version>" \
  | jq '.attestations[].predicateType'
```

Expect `https://slsa.dev/provenance/v1` naming this repository and
`release.yml`. A 404 means the version did not come from the workflow — report
it as suspect, not verified.

If the configuration is ever missing, restore it from a terminal with an
authenticated npm login:

```sh
npm trust github dsh-workspace-studio \
  --repo Stijnus/dsh-workspace-studio \
  --file release.yml \
  --allow-publish
```

## Branch and tag protection

`main` is protected: every change goes through a pull request, the `test`
workflow and the `CodeQL` check must pass, and the branch must be up to date
before merging. Force pushes and deletion are blocked, and the rule applies to
administrators too.

Release tags matching `refs/tags/v*` and pre-release tags matching
`refs/tags/v*-*` (for example `v0.4.0-beta.1` or `v0.4.0-rc.1`) are protected by
repository rulesets: they cannot be deleted or force-pushed. Creating a new tag
still starts the release workflows.

Release branches matching `refs/heads/release/*` are protected by a branch
ruleset: they cannot be deleted or force-pushed, while normal fast-forward
pushes still work.

Hotfix branches matching `refs/heads/hotfix/*` are protected by a branch
ruleset in the same way: they cannot be deleted or force-pushed, while normal
fast-forward pushes still work.

Support branches matching `refs/heads/support/*` are protected by a branch
ruleset in the same way: they cannot be deleted or force-pushed, while normal
fast-forward pushes still work.

Feature branches matching `refs/heads/feature/*` are protected against
force-pushes. Deletion remains allowed, so the repository's delete-on-merge
setting removes merged feature branches automatically.

Develop branches matching `refs/heads/develop/*` are protected against
force-pushes; deletion remains allowed, matching feature branches.

## Cut a release

```bash
# 1. Version and changelog on a short-lived branch
git switch -c "release/<version>"
npm version patch --no-git-tag-version   # or minor / major
#   move the `## Unreleased` entries in CHANGELOG.md under the new version
git add package.json CHANGELOG.md
git commit -m "<version>: <summary>"
git push -u origin "release/<version>"
gh pr create --fill --base main

# 2. Wait for the required `test` check, then merge
gh pr checks --watch
gh pr merge --squash --delete-branch
git switch main
git pull --ff-only

# 3. Tag the merged commit; the tag is what publishes
release_version="$(node -p "require('./package.json').version")"
git tag -a "v${release_version}" -m "${release_version}"
git push origin "v${release_version}"
```

The tag push checks that the tag matches `package.json`, runs `npm test`, and
publishes with provenance. A version already present in the registry is skipped,
so re-running a tag is safe.

## Market index

**Automated suite index + manual own index.** The shared release workflow
updates the suite index in `Stijnus/dsh-composer-predictions` automatically
after npm confirms the version. This repository's own index still needs the
manual PR below because `main` is protected against the bot push (the caller
sets `sync_own_index: false`).

`market-index.json` is a format-1 DSH market index that lists this package so a
Discover tab can show it. It names `dsh-workspace-studio` and carries one version
entry for the latest published release. After npm confirms a new version,
replace `plugins[0].versions` with a single entry:

```json
{ "version": "<version>", "publishTimestamp": <unix seconds>, "source": { "type": "npm", "registry": "https://registry.npmjs.org/" }, "engines": { "dsh": ">=0.4.0-rc.1 <0.5.0-0" } }
```

Use the exact publish time:

```bash
npm view dsh-workspace-studio time --json
curl -s https://registry.npmjs.org/dsh-workspace-studio | jq -r '.time["<version>"]'
```

Update the index on a short-lived branch and merge it through a pull request
(`main` is protected), so the index never announces a version npm does not have:

```bash
git switch -c "market/<version>"
# edit market-index.json
git add market-index.json
git commit -m "market: record the <version> publish time"
git push -u origin "market/<version>"
gh pr create --fill --base main
gh pr checks --watch
gh pr merge --squash --delete-branch
git switch main
git pull --ff-only
```

## Retired: dsh-move-to-workspace

`dsh-move-to-workspace` is deprecated in favour of this package. npm serves it
with:

> Renamed to dsh-workspace-studio. Install that package for workspace sections,
> the AI organizer and conversation moves; this package is no longer updated.

It remains installable; do not unpublish it. No further releases are cut for it
from this repository.
