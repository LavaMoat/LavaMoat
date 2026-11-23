// @ts-check
/**
 * Test utilities for `@lavamoat/core`.
 *
 * @module
 */

'use strict'

const path = require('node:path')
const { runInContext, createContext } = require('node:vm')
const { Worker } = require('node:worker_threads')
const { once } = require('node:events')

// Use the published harness helpers so there is a single implementation.
const {
  runAndTestScenario,
  parseScenarioOutput,
} = require('../dist/scenarios.js')

/**
 * @import {LavaMoatPolicy} from '@lavamoat/types'
 * @import {ExecutionContext} from 'ava'
 * @import {
 *   PlatformRunScenario,
 *   RunnerWorkerData,
 *   Scenario,
 *   ScenarioExpect
 * } from './scenario'
 */

const WORKER_PATH = path.join(__dirname, 'scenario-runtime', 'worker.cjs')

/**
 * Run a scenario fixture in an isolated Worker thread.
 *
 * Implements the {@link PlatformRunScenario} contract for the core package's own
 * test suite.
 *
 * @template [Result=unknown] Default is `unknown`
 * @type {PlatformRunScenario<Result>}
 */
async function runScenario({ scenario }) {
  const sc = /** @type {Scenario} */ (scenario)

  /** @type {RunnerWorkerData} */
  const workerData = {
    entryPath: sc.entryPath,
    policy: sc.policy,
    setupPath: sc.setupPath,
    scuttleGlobalThis: sc.scuttleGlobalThis,
    globalThisRefs: sc.globalThisRefs,
  }

  const worker = new Worker(WORKER_PATH, {
    stdout: true,
    stderr: true,
    workerData,
  })

  /** @type {string} */
  let stdout = ''
  /** @type {string} */
  let stderr = ''

  worker.stdout.on('data', (chunk) => {
    stdout += chunk
  })
  worker.stderr.on('data', (chunk) => {
    stderr += chunk
  })

  const [exitCode] = await once(worker, 'exit')

  if (exitCode !== 0) {
    const msg = stderr.trim()
    throw new Error(msg || `Worker exited with code ${exitCode}`)
  }

  return /** @type {Result} */ (parseScenarioOutput(stdout))
}

/**
 * Create a fresh `globalThis` from a new vm context.
 *
 * Used by `scuttle.spec.ts` which tests the `scuttle` function directly.
 *
 * @returns {Record<string, unknown>}
 */
function getFreshGlobalThis() {
  const vmContext = createContext()
  const vmGlobalThis = runInContext('globalThis', vmContext)
  /** @type {Record<string, unknown>} */
  const newGlobal = {}
  Object.defineProperties(
    newGlobal,
    Object.getOwnPropertyDescriptors(vmGlobalThis)
  )
  return newGlobal
}

module.exports = {
  runScenario,
  runAndTestScenario,
  getFreshGlobalThis,
}
