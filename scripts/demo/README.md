# Demo fixture

`seed.mjs` builds the synthetic profile used by the README demo. It writes only
under `$DSH_HOME` and `/tmp/dsws-demo-projects`; never point it at a real
profile.

```sh
export DSH_HOME=/tmp/dsws-demo-home
export DSH_PROFILE=demo
rm -rf "$DSH_HOME"
dsh --profile demo --from-default-profile web --dump-config
dsh plugin --profile demo add "$PWD"
node scripts/demo/seed.mjs
dsh --profile demo --port 61234 --no-open
```

The renderer lives in `docs/demo-stage/`. Its output is committed as
`docs/demo.mp4`; the README plays it through jsDelivr so npm does not ship the
video.
