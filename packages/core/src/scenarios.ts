/**
 * Scenario loader and test harness for `@lavamoat/core/scenarios`.
 *
 * Yields {@link Scenario} objects from committed fixture directories under the
 * published `scenarios/` directory. Shared scenarios are platform-agnostic and
 * consumed by `@lavamoat/node` and other platform test suites.
 *
 * @remarks
 * ## Runner contract
 *
 * A platform runner ({@link PlatformRunScenario}) executes one scenario and
 * resolves with the entry's result. Fixtures are written against the following
 * contract, which every runner must uphold:
 *
 * - **Entry.** `scenario.entryPath` is an entry module (CommonJS) that calls
 *   `console.log(JSON.stringify(result))` exactly once. The runner captures
 *   stdout and returns it through {@link parseScenarioOutput}.
 * - **Setup.** If `scenario.setupPath` is set, it is a CommonJS script that
 *   assigns to `globalThis`. The runner must `require()` it _before_ calling
 *   `lockdown()`.
 * - **Policy.** `scenario.policy` is the policy to enforce; the runner must not
 *   read the fixture's policy file itself.
 * - **Scuttling.** If `scenario.scuttleGlobalThis` is set, the runner forwards it
 *   to the platform's scuttling option. Because scuttling removes globals the
 *   harness itself needs, the runner should expose the true global object to
 *   fixtures as `globalThis.getTrueGlobalThisForTestsOnly()` (fixtures use it
 *   when present).
 * - **Global aliases.** If `scenario.globalThisRefs` is set, it lists the names
 *   of the root compartment's `globalThis` aliases.
 * - **Lockdown.** Runners should use the options `reporting: 'none'`,
 *   `errorTaming: 'unsafe'`, `stackFiltering: 'verbose'`, `overrideTaming:
 *   'severe'` and `localeTaming: 'unsafe'`.
 * - **Failure.** A failing scenario rejects (or throws) with an `Error` whose
 *   message contains the failure; see {@link ScenarioExpect}.
 *
 * Output on `stderr` is not part of the contract, but a runner may choose to
 * treat unexpected `stderr` as a failure.
 * @example
 *
 * ```ts
 * import { loadScenarios, runAndTestScenario } from '@lavamoat/core/scenarios'
 *
 * for await (const scenario of loadScenarios()) {
 *   console.log(scenario.id, scenario.name, scenario.dir)
 * }
 * ```
 *
 * @packageDocumentation
 */

import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { LavaMoatPolicy } from '@lavamoat/types'
import type { LavaMoatScuttleOpts } from './scuttle.js'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Deep-equal check against {@link Scenario.expect.result}. */
export interface ExpectResult {
  result: unknown
}

/** Truthy check — the entry's stdout-parsed value must be truthy. */
export interface ExpectTruthy {
  truthy: true
}

/** Falsy check — the entry's stdout-parsed value must be falsy. */
export interface ExpectFalsy {
  falsy: true
}

/**
 * Expected error — the runner must throw and the message must match the regex
 * whose source is `error`.
 */
export interface ExpectError {
  error: string
}

/** Union of all expectation shapes stored in `scenario.json`. */
export type ScenarioExpect =
  ExpectResult | ExpectTruthy | ExpectFalsy | ExpectError

// ---------------------------------------------------------------------------
// Platform runner types
// ---------------------------------------------------------------------------

/**
 * Options passed to a {@link PlatformRunScenario} implementation.
 */
export interface PlatformRunScenarioOpts {
  /** The scenario to run. */
  scenario: Scenario
}

/**
 * Platform-supplied scenario runner function.
 *
 * Platforms such as `@lavamoat/node` supply their own implementation that runs
 * the scenario through the full platform execution pipeline.
 *
 * @example
 *
 * ```ts
 * import { loadScenarios, runAndTestScenario } from '@lavamoat/core/scenarios'
 *
 * const myRunner: PlatformRunScenario = async ({ scenario }) => {
 *   // ... execute scenario.entryPath with scenario.policy ...
 *   return JSON.parse(stdout)
 * }
 * ```
 *
 * @template [Result=unknown] Default is `unknown`
 */
export type PlatformRunScenario<Result = unknown> = (
  opts: PlatformRunScenarioOpts
) => Promise<Result>

/**
 * Minimal structural interface for the assertion context passed to
 * {@link runAndTestScenario}.
 *
 * AVA's `ExecutionContext` satisfies this interface. Using a structural type
 * keeps `@lavamoat/core` free of any runtime dependency on a specific test
 * framework.
 */
export interface ScenarioAssertionContext {
  /** Assert that `value` is truthy. */
  truthy(value: unknown, message?: string): void
  /** Assert that `value` is falsy. */
  falsy(value: unknown, message?: string): void
  /** Deep-equal assertion. */
  deepEqual<T>(actual: T, expected: T, message?: string): void
  /** Assert that `string` matches `regex`. */
  regex(string: string, regex: RegExp, message?: string): void
  /** Fail the test with a message. */
  fail(message?: string): void
}

/**
 * A test scenario loaded from a committed fixture directory.
 *
 * Consumed by both `packages/core` (via the reference runtime) and
 * `packages/node` (via the `@lavamoat/node` exec pipeline).
 */
export interface Scenario {
  /**
   * Stable identifier of the scenario: its fixture location relative to the
   * scenarios directory, as `<group>/<slug>`. Unlike {@link Scenario.name}, it
   * does not change when a scenario is reworded, so it is the right key for
   * per-platform skip/known-failure lists. Set by the loader; not present in
   * `scenario.json`.
   */
  id: string

  /** Human-readable scenario name, used as the test title. */
  name: string

  /**
   * Absolute path to the fixture directory. Set by {@link loadScenarios}; not
   * present in `scenario.json`.
   */
  dir: string

  /**
   * Absolute path to the entry module. Set by {@link loadScenarios} as
   * `path.join(dir, 'entry.js')`.
   */
  entryPath: string

  /**
   * Absolute path to an optional `setup.js` that runs before `lockdown()`. Set
   * by {@link loadScenarios} when `scenario.json.setupPath` is present.
   */
  setupPath?: string

  /**
   * LavaMoat policy for the fixture. Set by {@link loadScenarios} from the
   * fixture's `lavamoat/node/policy.json`; not present in `scenario.json`. A
   * fixture without a policy file gets an empty policy.
   */
  policy: LavaMoatPolicy

  /** Global scuttling options, forwarded to the Worker. */
  scuttleGlobalThis?: LavaMoatScuttleOpts

  /**
   * Custom `globalThis` alias names for the root compartment (rare). Defaults
   * to `['globalThis', 'global']`.
   */
  globalThisRefs?: string[]

  /** Expected outcome of the scenario run. */
  expect: ScenarioExpect
}

/** Raw `scenario.json` content before path resolution. */
interface ScenarioJson {
  $schema?: string
  name: string
  expect: ScenarioExpect
  setupPath?: string
  scuttleGlobalThis?: LavaMoatScuttleOpts
  globalThisRefs?: string[]
}

// ---------------------------------------------------------------------------
// File-system helpers
// ---------------------------------------------------------------------------

/**
 * Path of a fixture's policy file, relative to the fixture directory.
 *
 * This is the default policy location used by `@lavamoat/node`.
 */
const POLICY_PATH = join('lavamoat', 'node', 'policy.json')

/**
 * The `scenarios/` directory shipped with the package.
 *
 * At runtime this file lives in `dist/scenarios.js`, so the scenarios directory
 * is at `../scenarios/` relative to `__dirname`.
 */
const SCENARIOS_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'scenarios'
)

/**
 * Read a fixture's policy from its `lavamoat/node/policy.json`.
 *
 * A fixture without a policy file gets the default (empty) policy.
 */
function loadPolicy(fixtureDir: string): LavaMoatPolicy {
  try {
    return JSON.parse(
      readFileSync(join(fixtureDir, POLICY_PATH), 'utf8')
    ) as LavaMoatPolicy
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      return { resources: {} }
    }
    throw err
  }
}

/**
 * Derive a scenario's {@link Scenario.id} (`<group>/<slug>`) from its directory.
 */
function scenarioId(fixtureDir: string): string {
  return `${basename(dirname(fixtureDir))}/${basename(fixtureDir)}`
}

/**
 * Read a fixture directory and return a populated {@link Scenario} object.
 */
export function loadFixture(fixtureDir: string): Scenario {
  const { $schema: _$schema, ...json } = JSON.parse(
    readFileSync(join(fixtureDir, 'scenario.json'), 'utf8')
  ) as ScenarioJson
  return {
    ...json,
    id: scenarioId(fixtureDir),
    dir: fixtureDir,
    entryPath: join(fixtureDir, 'entry.js'),
    setupPath: json.setupPath ? join(fixtureDir, json.setupPath) : undefined,
    policy: loadPolicy(fixtureDir),
  }
}

/**
 * Yield all scenarios from a fixtures sub-tree.
 *
 * Directory layout: `<base>/<group>/<slug>/scenario.json`
 */
function* iterFixtures(base: string): Generator<Scenario> {
  if (!existsSync(base)) return
  for (const groupEnt of readdirSync(base, { withFileTypes: true }).sort(
    (a, b) => (a.name < b.name ? -1 : 1)
  )) {
    if (!groupEnt.isDirectory()) continue
    const groupDir = join(base, groupEnt.name)
    for (const slugEnt of readdirSync(groupDir, { withFileTypes: true }).sort(
      (a, b) => (a.name < b.name ? -1 : 1)
    )) {
      if (!slugEnt.isDirectory()) continue
      const fixtureDir = join(groupDir, slugEnt.name)
      if (!existsSync(join(fixtureDir, 'scenario.json'))) continue
      yield loadFixture(fixtureDir)
    }
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Load all shared {@link Scenario} objects from the published `scenarios/`
 * directory.
 *
 * Synchronous counterpart of {@link loadScenarios}, convenient for test
 * frameworks that need every test registered synchronously.
 *
 * @example
 *
 * ```ts
 * import { loadScenariosSync } from '@lavamoat/core/scenarios'
 *
 * for (const scenario of loadScenariosSync()) {
 *   test(scenario.name, async (t) => {
 *     await runAndTestScenario(t, scenario, myRunScenario)
 *   })
 * }
 * ```
 */
export function loadScenariosSync(): Scenario[] {
  return [...iterFixtures(SCENARIOS_DIR)]
}

/**
 * Async generator that yields all shared {@link Scenario} objects from the
 * published `scenarios/` directory.
 *
 * Shared scenarios are platform-agnostic and can be consumed by any LavaMoat
 * platform (e.g. `@lavamoat/node`, browserify, webpack).
 *
 * @example
 *
 * ```ts
 * import { loadScenarios } from '@lavamoat/core/scenarios'
 *
 * for await (const scenario of loadScenarios()) {
 *   test(scenario.name, async (t) => {
 *     await runAndTestScenario(t, scenario, myRunScenario)
 *   })
 * }
 * ```
 */
// eslint-disable-next-line @typescript-eslint/require-await
export async function* loadScenarios(): AsyncGenerator<Scenario> {
  yield* iterFixtures(SCENARIOS_DIR)
}

/**
 * Parse the stdout of a scenario entry into its result value.
 *
 * Implements the output half of the runner contract: the entry writes exactly
 * one JSON document to stdout (`console.log(JSON.stringify(result))`).
 *
 * @param stdout Everything the entry wrote to stdout
 * @returns The parsed result
 * @throws If `stdout` is not a single JSON document; the message includes the
 *   offending output to make runner bugs diagnosable
 */
export function parseScenarioOutput(stdout: string): unknown {
  try {
    return JSON.parse(stdout) as unknown
  } catch (err) {
    throw new Error(
      `Scenario output is not valid JSON: ${(err as Error).message}\n--- stdout ---\n${stdout}`,
      { cause: err }
    )
  }
}

/**
 * Assertions applied to the outcome of a scenario run.
 *
 * Supplying your own lets a platform adapt assertions to a different test
 * framework, or add platform-specific assertions, without touching
 * `scenario.json` (which cannot hold functions). Both members are optional when
 * passed to {@link runAndTestScenario}; omitted ones fall back to
 * {@link defaultScenarioChecks}.
 *
 * @template [Result=unknown] Default is `unknown`
 */
export interface ScenarioChecks<Result = unknown> {
  /**
   * Called when the runner resolved. Must assert that `result` satisfies
   * `scenario.expect` (including failing if an error was expected).
   */
  result: (
    t: ScenarioAssertionContext,
    scenario: Scenario,
    result: Result
  ) => void | Promise<void>
  /**
   * Called when the runner rejected. Must assert that `error` satisfies
   * `scenario.expect` (including failing if a result was expected).
   */
  error: (
    t: ScenarioAssertionContext,
    scenario: Scenario,
    error: unknown
  ) => void | Promise<void>
}

/**
 * Default check for a resolved run: compares `result` with `scenario.expect`.
 *
 * Fails if the scenario expected an error. Exported so custom
 * {@link ScenarioChecks} can delegate to it.
 *
 * @param t Test assertion context
 * @param scenario The scenario that ran
 * @param result What the runner resolved with
 */
export function checkScenarioResult(
  t: ScenarioAssertionContext,
  scenario: Scenario,
  result: unknown
): void {
  const expect_ = scenario.expect
  if ('error' in expect_) {
    t.fail(
      `Expected an error matching /${expect_.error}/ but scenario succeeded with: ${JSON.stringify(result)}`
    )
  } else if ('truthy' in expect_) {
    t.truthy(result, `${scenario.name} - result is truthy`)
  } else if ('falsy' in expect_) {
    t.falsy(result, `${scenario.name} - result is falsy`)
  } else {
    t.deepEqual(
      result,
      expect_.result,
      `${scenario.name} - result matches expected`
    )
  }
}

/**
 * Default check for a rejected run: compares the error with `scenario.expect`.
 *
 * Fails if the scenario did not expect an error. Exported so custom
 * {@link ScenarioChecks} can delegate to it.
 *
 * @param t Test assertion context
 * @param scenario The scenario that ran
 * @param error What the runner rejected with
 */
export function checkScenarioError(
  t: ScenarioAssertionContext,
  scenario: Scenario,
  error: unknown
): void {
  const message = error instanceof Error ? error.message : String(error)
  const expect_ = scenario.expect
  if ('error' in expect_) {
    t.truthy(error, `scenario "${scenario.name}" fails as expected`)
    t.regex(
      message,
      new RegExp(expect_.error),
      `error message matches expected pattern`
    )
  } else {
    t.fail(`Unexpected error in scenario "${scenario.name}": ${message}`)
  }
}

/**
 * The checks {@link runAndTestScenario} uses unless told otherwise.
 */
export const defaultScenarioChecks: ScenarioChecks = {
  result: checkScenarioResult,
  error: checkScenarioError,
}

/**
 * Run a scenario via `platformRunScenario` and assert the outcome against
 * `scenario.expect`.
 *
 * This helper is test-framework–agnostic: it accepts any `t` object that
 * satisfies {@link ScenarioAssertionContext} (AVA's `ExecutionContext` does).
 * Override how outcomes are asserted by passing `checks`.
 *
 * @example
 *
 * ```ts
 * import test from 'ava'
 * import { loadScenarios, runAndTestScenario } from '@lavamoat/core/scenarios'
 *
 * for await (const scenario of loadScenarios()) {
 *   test(scenario.name, async (t) => {
 *     await runAndTestScenario(t, scenario, myPlatformRunner)
 *   })
 * }
 * ```
 *
 * @example Adding a platform-specific assertion
 *
 * ```ts
 * await runAndTestScenario(t, scenario, myPlatformRunner, {
 *   result(t, scenario, result) {
 *     checkScenarioResult(t, scenario, result)
 *     t.truthy(somePlatformInvariant())
 *   },
 * })
 * ```
 *
 * @template [Result=unknown] Default is `unknown`
 * @param t - Test assertion context (e.g. AVA's `t`)
 * @param scenario - Scenario to run
 * @param platformRunScenario - Platform-specific runner
 * @param checks - Overrides for {@link defaultScenarioChecks}; omitted members
 *   use the default
 * @returns The result returned by the runner, or `undefined` if it rejected
 */
export async function runAndTestScenario<Result = unknown>(
  t: ScenarioAssertionContext,
  scenario: Scenario,
  platformRunScenario: PlatformRunScenario<Result>,
  checks: Partial<ScenarioChecks<Result>> = {}
): Promise<Result | undefined> {
  const { result: checkResult, error: checkError }: ScenarioChecks<Result> = {
    ...defaultScenarioChecks,
    ...checks,
  }

  let result: Result
  try {
    result = await platformRunScenario({ scenario })
  } catch (err) {
    await checkError(t, scenario, err)
    return undefined
  }
  await checkResult(t, scenario, result)
  return result
}
