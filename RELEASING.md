# Releasing

Releases start by pushing a `v*` tag. Two workflows run on that tag:

- `.github/workflows/release.yml` checks the tag against `package.json`, runs
  the tests and publishes to npm with a provenance attestation.
- `.github/workflows/github-release.yml` creates the GitHub Release when one
  does not exist yet.

Neither workflow updates `market-index.json`; do that after npm confirms the
version.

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

Optionally protect `main` with the `test` workflow as a required check.

## Cut a release

```bash
# 1. Version and changelog
npm version patch --no-git-tag-version   # or minor / major
#   move the `## Unreleased` entries in CHANGELOG.md under the new version

# 2. Ship it
release_version="$(node -p "require('./package.json').version")"
git add -A
git commit -m "${release_version}: <summary>"
git tag -a "v${release_version}" -m "${release_version}"
git push origin main
git push origin "v${release_version}"
```

The tag push checks that the tag matches `package.json`, runs `npm test`, and
publishes with provenance. A version already present in the registry is skipped,
so re-running a tag is safe.

## Market index

`market-index.json` is a format-1 DSH market index that lists this package so a
Discover tab can show it. It names `dsh-workspace-studio` and carries one version
entry for the latest published release. After npm confirms a new version,
replace `plugins[0].versions` with a single entry:

```json
{ "version": "<version>", "publishTimestamp": <unix seconds>, "source": { "type": "npm", "registry": "https://registry.npmjs.org/" }, "engines": { "dsh": ">=0.2.2-rc.5 <0.3.0-0" } }
```

Use the exact publish time:

```bash
npm view dsh-workspace-studio time --json
curl -s https://registry.npmjs.org/dsh-workspace-studio | jq -r '.time["<version>"]'
```

Commit that index update separately so the index never announces a version npm
does not have.

## Retired: dsh-move-to-workspace

`dsh-move-to-workspace` is deprecated in favour of this package. npm serves it
with:

> Renamed to dsh-workspace-studio. Install that package for workspace sections,
> the AI organizer and conversation moves; this package is no longer updated.

It remains installable; do not unpublish it. No further releases are cut for it
from this repository.
