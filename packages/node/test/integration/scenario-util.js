/**
 * Scenario runner factory for `@lavamoat/node` integration tests.
 *
 * Creates a {@link PlatformRunScenario} that:
 *
 * 1. Spawns a Worker thread (`./scenario-runner.js`) with the scenario's on-disk
 *    paths and policy passed as `workerData`.
 * 2. Collects stdout / stderr from the Worker.
 * 3. Returns the JSON-parsed stdout on success, or throws on failure.
 *
 * @packageDocumentation
 */

import { parseScenarioOutput } from '@lavamoat/core/scenarios'
import { once } from 'node:events'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import util from 'node:util'
import { Worker } from 'node:worker_threads'
import { log as fallbackLog } from '../../src/log.js'

/**
 * @import {PlatformRunScenario} from '@lavamoat/core/scenarios'
 * @import {LavaMoatNodeScenario} from '../types.js'
 */

export const FAILING_SCENARIO_TAG = '[incompatible platform]'

/**
 * Absolute path to the Worker module.
 */
const RUNNER_MODULE_PATH = (
  process.env.WALLABY_PROJECT_DIR
    ? pathToFileURL(
        path.join(
          process.env.WALLABY_PROJECT_DIR,
          'packages',
          'node',
          'test',
          'integration',
          'scenario-runner.js'
        )
      )
    : new URL('./scenario-runner.js', import.meta.url)
).pathname

/**
 * Collect the full output from a readable stream.
 *
 * @param {NodeJS.ReadableStream} stream
 * @returns {Promise<string>}
 */
function collectStream(stream) {
  /** @type {Buffer[]} */
  const chunks = []
  return new Promise((resolve, reject) => {
    stream
      .on('data', (chunk) => chunks.push(Buffer.from(chunk)))
      .on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
      .on('error', reject)
  })
}

/**
 * Dump debugging information when a scenario worker unexpectedly fails.
 *
 * @param {unknown} err
 * @param {object} options
 * @param {(...args: any[]) => void} [options.log]
 */
function dumpError(err, { log = fallbackLog.error.bind(fallbackLog) } = {}) {
  log()
  log(util.inspect(err, { depth: null }))
  log()
}

/**
 * Returns a {@link PlatformRunScenario} that runs a scenario through
 * `@lavamoat/node`'s execution pipeline in a Worker thread.
 *
 * @template [Result=unknown] Default is `unknown`
 * @param {(...args: any[]) => void} [log] Logger used for diagnostics on
 *   failure
 * @returns {PlatformRunScenario<Result>}
 */
export function createScenarioRunner(log = fallbackLog.error.bind(console)) {
  /**
   * @param {{ scenario: LavaMoatNodeScenario }} opts
   * @returns {Promise<Result>}
   */
  return async ({ scenario }) => {
    /** @type {string} */
    let stdout
    /** @type {string} */
    let stderr
    /** @type {ReturnType<typeof Promise.all<[string, string]>> | undefined} */
    let outputPromise

    try {
      const worker = new Worker(RUNNER_MODULE_PATH, {
        stdout: true,
        stderr: true,
        workerData: {
          entryPath: scenario.entryPath,
          policy: scenario.policy,
          setupPath: scenario.setupPath,
          scuttleGlobalThis: scenario.scuttleGlobalThis,
          globalThisRefs: scenario.globalThisRefs,
        },
      })

      outputPromise = Promise.all([
        collectStream(worker.stdout),
        collectStream(worker.stderr),
      ])

      const [code] = await once(worker, 'exit')

      if (code !== 0) {
        try {
          ;[stdout, stderr] = await outputPromise
        } catch {
          stdout = ''
          stderr = ''
        }
        let msg = `Worker exited with code ${code} trying to run scenario "${scenario.name ?? '(unknown)'}"`
        if (stderr) msg += '\nSTDERR:\n' + stderr
        if (stdout) msg += '\n\nSTDOUT:\n' + stdout
        throw new Error(msg)
      }

      ;[stdout, stderr] = await outputPromise
    } catch (err) {
      if (!scenario.expectedLavaMoatNodeFailure) {
        dumpError(err, { log })
      }
      throw err
    } finally {
      outputPromise?.catch(() => {})
    }

    // Nothing should write to stderr during a passing scenario (except a debugger).
    if (stderr && stderr.trim() !== 'Debugger attached.') {
      throw new Error(`Unexpected output on stderr:\n${stderr}`)
    }

    return /** @type {Result} */ (parseScenarioOutput(stdout))
  }
}
