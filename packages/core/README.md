# @lavamoat/core

> LavaMoat kernel-free core: policy generation, policy utilities, endowments, and scuttling.

This package is a TypeScript, ESM rewrite of `lavamoat-core` with the kernel, `parseForPolicy`, and other legacy cruft removed. It is a work in progress.

## Status

🚧 Under construction. Not yet published.

## Writing a platform runner

Each LavaMoat platform (Node.js, Browserify, Webpack, …) has an integration
test suite that runs the shared scenarios from `@lavamoat/core/scenarios`
through its own execution pipeline. Here is the minimal pattern:

```ts
import test from 'ava'
import {
  loadScenariosSync,
  parseScenarioOutput,
  runAndTestScenario,
  type PlatformRunScenario,
} from '@lavamoat/core/scenarios'

// Your platform-specific runner: receives a Scenario, executes it, and returns
// the parsed stdout (or throws on failure).
const myRunner: PlatformRunScenario = async ({ scenario }) => {
  // ... run scenario.entryPath under scenario.policy, capturing stdout ...
  return parseScenarioOutput(stdout)
}

for (const scenario of loadScenariosSync()) {
  test(scenario.name, async (t) => {
    await runAndTestScenario(t, scenario, myRunner)
  })
}
```

`loadScenarios()` is the async-generator equivalent of `loadScenariosSync()`.
Every `Scenario` has a stable `id` (`<group>/<slug>`, e.g.
`scuttle/host-env-global-object-is-scuttled-to-work`) that
survives renames of the human-readable `name`; use it to key per-platform
skip/known-failure lists.

### The runner contract

Fixtures assume the runner does the following:

- **Entry**: `scenario.entryPath` is a CommonJS module that calls
  `console.log(JSON.stringify(result))` once. Return that output through
  `parseScenarioOutput()`.
- **Setup**: if `scenario.setupPath` is set, `require()` it _before_ calling
  `lockdown()`. It is a CommonJS script that assigns to `globalThis`.
- **Policy**: enforce `scenario.policy`.
- **Scuttling**: forward `scenario.scuttleGlobalThis` (if set) to the platform's
  scuttling option, and expose the true global object to fixtures as
  `globalThis.getTrueGlobalThisForTestsOnly()` (fixtures use it when present).
- **Global aliases**: `scenario.globalThisRefs` (if set) names the root
  compartment's `globalThis` aliases.
- **Lockdown**: use `reporting: 'none'`, `errorTaming: 'unsafe'`,
  `stackFiltering: 'verbose'`, `overrideTaming: 'severe'` and
  `localeTaming: 'unsafe'`.
- **Failure**: reject with an `Error` whose message describes the failure.

### Customizing the assertions

`runAndTestScenario` handles all four expectation shapes (`result`, `truthy`,
`falsy`, `error`). The `t` parameter is typed as the minimal
`ScenarioAssertionContext` interface, so any assertion library providing
`truthy`/`falsy`/`deepEqual`/`regex`/`fail` works.

To change _how_ outcomes are asserted, pass `checks` as the fourth argument.
Anything you omit falls back to `defaultScenarioChecks`, and the defaults are
exported so you can build on them:

```ts
import {
  checkScenarioResult,
  runAndTestScenario,
} from '@lavamoat/core/scenarios'

await runAndTestScenario(t, scenario, myRunner, {
  result(t, scenario, result) {
    checkScenarioResult(t, scenario, result)
    t.truthy(somePlatformInvariant())
  },
})
```

Checks are passed to the runner rather than stored on the scenario because
`scenario.json` can only hold data.

## `@lavamoat/core/endowments-toolkit`

`src/endowments-toolkit.cts` is TypeScript, but its `.cts` extension makes `tsc`
emit CommonJS (`dist/endowments-toolkit.cjs`) while the rest of the package is
ESM. The webpack and browserify runtimes embed the compiled source inside a
function wrapper, where `import` and `export` syntax is a syntax error, so the
module must stay free of both (and of runtime `require()` calls; `import type`
is fine). A test checks the compiled output.

## License

MIT
