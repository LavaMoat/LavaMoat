# @lavamoat/policy test fixtures

- The LavaMoat Policy fixtures in this directory _must_ begin with `policy-` and have a `.json` extension; the fixture-loading [`corpus()`](../load-fixture.ts) makes this assumption.

- Policy fixtures in this directory are numbered for the purposes of alphanumeric sort.

- Any _invalid_ Policy fixtures should have the extension `.invalid.json`.

- Files in subdirectories are expected to be JSON, but otherwise no naming convention applies.
