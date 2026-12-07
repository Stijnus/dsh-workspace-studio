# Releasing

Releases start by pushing a `v*` tag; `.github/workflows/release.yml` tests the
commit and publishes it to npm with a provenance attestation. The workflow does
not create the GitHub release or update the market index — finish the checklist
below after npm confirms the version.

## Trusted publishing (one-time setup)

0.3.0 was the bootstrap release: the package did not exist yet, so it was
published manually with `npm publish` after the account's 2FA check. It carries
no provenance attestation. Configure trusted publishing for `dsh-workspace-studio`
before the 0.3.1 tag so subsequent releases carry provenance.

npm trusted publishing is configured per package. The previous
`dsh-move-to-workspace` package had its provider configured; the renamed
`dsh-workspace-studio` package needs the same one-time setup before its first
tag:

- Provider: GitHub Actions
- Repository: `Stijnus/dsh-workspace-studio`
- Workflow filename: `release.yml`
- Allowed actions: `npm publish` and `npm stage publish`
- Environment: none

The workflow authenticates with OIDC, so no npm token is stored in GitHub.
Because it runs `npm publish --provenance`, every version published this way
carries a SLSA provenance attestation (`https://slsa.dev/provenance/v1`).
Verify a release with `npm view dsh-workspace-studio@<version>
dist.attestations` or, after installing it, `npm audit signatures`; the
registry serves the same attestations at
`https://registry.npmjs.org/-/npm/v1/attestations/dsh-workspace-studio@<version>`.

If the configuration is missing, add it from a terminal with an authenticated
npm login:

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
#   move the [Unreleased] entries in CHANGELOG.md under the new version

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
Discover tab can show it. It currently describes the previous package until
`dsh-workspace-studio` is published; after npm confirms the new version, set
`plugins[0].name` to `dsh-workspace-studio`, update the title/description/
repository fields, and set `plugins[0].versions` to one entry:

```json
{ "version": "<version>", "publishTimestamp": <unix seconds>, "source": { "type": "npm", "registry": "https://registry.npmjs.org/" }, "engines": { "dsh": ">=0.2.2-rc.5 <0.3.0-0" } }
```

```bash
npm view dsh-workspace-studio time --json   # exact publish time
```

Commit that index update separately so the index never announces a version npm
does not have.

## Retiring the old package

After the new package is published and verified, add a final
`dsh-move-to-workspace` release whose README points at
`dsh-workspace-studio`, then deprecate it:

```bash
npm deprecate dsh-move-to-workspace@'*' \
  "Renamed to dsh-workspace-studio. Install that package; this one is no longer updated."
```

Keep the old package installable; do not unpublish it.
