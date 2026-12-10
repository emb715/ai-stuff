# Environments: local and remote preview

## Local

- Start the app with the repo's own command. Record the command, the commit SHA (`git rev-parse HEAD`), whether the tree is dirty (`git status --porcelain`), and the lockfile hash.
- A dirty tree is a weak target: record the diff hash, or commit and probe the commit.
- Prefer a production build (`build` + `start`/`preview`) over a dev server when the spec has performance or bundling NFRs. Dev servers skip minification and add overlays.
- Seed data with the repo's seed script and record which one. Use test accounts, never real ones.
- Stop only the processes you started.

## Remote preview

- Name the deployment precisely: deployment id or URL with its hash, plus the SHA it was built from. Most hosts expose the SHA on the deployment record. Confirm it equals the branch head; if the branch moved, wait for the new preview or probe the old SHA on purpose and say so.
- Protected previews: use the host's bypass mechanism (a header or query token) or a test login. Record the mechanism's name in the manifest, never its value.
- Previews often share a staging database, sandbox payment keys, and feature flags that differ from production. Each of those is a parity row.
- Server logs: pull them from the host for the run window and cut them to the requests the story made.
- A preview redeployed during the run voids every capture taken before it. Check the deployment id at P0 and at P9.

## Parity table

| Dimension | This environment | Production | Could change a verdict? |
|---|---|---|---|
| Build | dev / prod build | prod build | yes for perf NFRs |
| Data | seeded fixtures | real data | yes for volume criteria |
| Auth | test account | SSO / real roles | yes for permission criteria |
| Third parties | sandbox keys | live | yes for payment, email |
| Flags | all on | staged rollout | yes |
| Infra | single region, cold | multi-region, warm | yes for latency |

Every `yes` row is carried to the verdict as a candidate condition.
