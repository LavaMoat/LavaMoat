/**
 * Worker thread module that runs a single scenario fixture on the real
 * filesystem through `@lavamoat/node`'s execution pipeline.
 *
 * Receives its configuration via `workerData`:
 *
 * ```ts
 * {
 *   entryPath: string              // absolute path to entry.js
 *   policy: LavaMoatPolicy         // merged LavaMoat policy
 *   setupPath?: string             // optional setup.js (run before lockdown)
 *   scuttleGlobalThis?: LavaMoatScuttleOpts
 *   globalThisRefs?: string[]      // unused by @lavamoat/node currently
 * }
 * ```
 *
 * @packageDocumentation
 */

// NOTE: setupPath is handled BEFORE preamble (which calls lockdown) so
// that any globalThis mutations in setup.js are visible in the host realm
// before SES hardens things. We use a CJS dynamic require for this because
// the setup files are CommonJS ('use strict').

import { createRequire } from 'node:module'
import { isMainThread, workerData } from 'node:worker_threads'

/**
 * @import {RunnerWorkerData} from '../types.js'
 */

if (isMainThread) {
  throw new Error('scenario-runner.js must not be run in the main thread')
}

const { entryPath, policy, setupPath, scuttleGlobalThis } =
  /** @type {RunnerWorkerData} */ (workerData)

// Run setup before lockdown so globalThis mutations take effect in the host
// realm before SES hardens it. The setup files are CJS, so we use createRequire.
if (setupPath) {
  createRequire(import.meta.url)(setupPath)
}

// Expose real globalThis for scuttle-related tests that need to verify the
// underlying realm object (mirrors the browserify test infrastructure).
globalThis.getTrueGlobalThisForTestsOnly = () => globalThis

// Load preamble now — this initialises SES and calls lockdown().
await import('../../src/preamble.js')

const { run } = await import('../../src/exec/run.js')
const { log: defaultLog } = await import('../../src/log.js')
const { Loggerr } = await import('loggerr')

// Use an EMERGENCY-level logger so that normal policy warnings don't
// leak onto stderr and trip the scenario harness's stderr check.
const log = new Loggerr({
  formatter: 'cli',
  streams: [
    process.stderr,
    process.stderr,
    process.stderr,
    process.stderr,
    process.stderr,
    process.stderr,
    process.stderr,
    process.stderr,
  ],
  level: Loggerr.EMERGENCY,
})

void run(entryPath, { policy, scuttleGlobalThis, log }).catch((err) => {
  defaultLog.error(err)
  process.exitCode = 1
})
