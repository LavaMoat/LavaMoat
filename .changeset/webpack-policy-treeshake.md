---
'@lavamoat/webpack': minor
---

The policy embedded in the bundle no longer contains grants (`packages`) for packages that webpack treeshook out of the bundle. Added an experimental `policyTreeshake_experimental` option that trims `policy.json` to resources present in the bundle and lists treeshaken dependencies in `meta.treeshaken`.
