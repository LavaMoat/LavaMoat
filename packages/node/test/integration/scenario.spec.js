/**
 * Integration tests: runs all shared `@lavamoat/core` scenarios through the
 * `@lavamoat/node` execution pipeline.
 *
 * Scenarios that are known to be incompatible with `@lavamoat/node` (e.g.
 * because they rely on a kernel-based execution model that the Endo pipeline
 * does not replicate) are listed in {@link PLATFORM_INCOMPATIBLE_SCENARIOS} and
 * registered as `test.failing`.
 *
 * @packageDocumentation
 */

import '../../src/preamble.js'

import { loadScenarios, runAndTestScenario } from '@lavamoat/core/scenarios'
import test from 'ava'
import { createScenarioRunner, FAILING_SCENARIO_TAG } from './scenario-util.js'

/**
 * @import {ExecutionContext} from 'ava'
 * @import {LavaMoatNodeScenario} from '../types.js'
 */

/**
 * Macro that runs one scenario and asserts its expected outcome.
 */
const testScenario = test.macro(
  /**
   * @param {ExecutionContext} t
   * @param {LavaMoatNodeScenario} scenario
   */
  async (t, scenario) => {
    await runAndTestScenario(t, scenario, createScenarioRunner(t.log.bind(t)))
  }
)

/**
 * Scenarios that are known to be incompatible with the `@lavamoat/node`
 * execution pipeline.
 *
 * Key: the scenario's stable `id` (`<group>/<slug>`). Value: short
 * human-readable reason (informational, not enforced at runtime).
 *
 * @type {Map<string, string>}
 */
const PLATFORM_INCOMPATIBLE_SCENARIOS = new Map([
  /**
   * Endo's `import-hook.js` calls `resolveLocation()` which accesses
   * `globalThis.URL` to build module specifiers. When scuttling enables
   * scuttling of `URL`, this access throws before the entry module runs. The
   * reference runtime in `@lavamoat/core` does not use `globalThis.URL` during
   * module resolution, so it passes; `@lavamoat/node` does not.
   *
   * @see https://github.com/LavaMoat/LavaMoat/issues/2127
   */
  [
    'scuttle/host-env-global-object-is-scuttled-to-work',
    'Endo import-hook needs globalThis.URL; scuttling removes it',
  ],
])

for await (const scenario of loadScenarios()) {
  /** @type {LavaMoatNodeScenario} */
  const nodeScenario = { ...scenario }

  if (PLATFORM_INCOMPATIBLE_SCENARIOS.has(nodeScenario.id)) {
    nodeScenario.expectedLavaMoatNodeFailure = true
    test.failing(
      `${nodeScenario.name} ${FAILING_SCENARIO_TAG}`,
      testScenario,
      nodeScenario
    )
    continue
  }

  test(nodeScenario.name ?? '(unknown scenario)', testScenario, nodeScenario)
}
