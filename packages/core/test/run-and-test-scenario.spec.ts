/**
 * Unit tests for the harness helpers exported from `@lavamoat/core/scenarios`:
 * `runAndTestScenario` (all four expectation shapes, the negative paths, and
 * overridable checks), `parseScenarioOutput`, and the loaders' `id`.
 */

import { sep } from 'node:path'
import test from 'ava'
import {
  type PlatformRunScenario,
  type Scenario,
  type ScenarioAssertionContext,
  checkScenarioError,
  checkScenarioResult,
  defaultScenarioChecks,
  loadScenarios,
  loadScenariosSync,
  parseScenarioOutput,
  runAndTestScenario,
} from '@lavamoat/core/scenarios'

// ---------------------------------------------------------------------------
// Minimal scenario factory
// ---------------------------------------------------------------------------

const BASE: Omit<Scenario, 'expect'> = {
  id: 'fake/test-scenario',
  name: 'test-scenario',
  dir: '/fake',
  entryPath: '/fake/entry.js',
  policy: { resources: {} },
}

function makeScenario(expect: Scenario['expect']): Scenario {
  return { ...BASE, expect }
}

// ---------------------------------------------------------------------------
// Runner helpers
// ---------------------------------------------------------------------------

function resolveWith<R>(value: R): PlatformRunScenario<R> {
  return () => Promise.resolve(value)
}

function rejectWith(msg: string): PlatformRunScenario {
  return () => Promise.reject(new Error(msg))
}

// ---------------------------------------------------------------------------
// Minimal assertion-context spy
// ---------------------------------------------------------------------------

interface Call {
  method: string
  args: unknown[]
}

function makeSpy(): { ctx: ScenarioAssertionContext; calls: Call[] } {
  const calls: Call[] = []
  const record =
    (method: string) =>
    (...args: unknown[]) => {
      calls.push({ method, args })
    }
  const ctx: ScenarioAssertionContext = {
    truthy: record('truthy'),
    falsy: record('falsy'),
    deepEqual: record('deepEqual'),
    regex: record('regex'),
    fail: record('fail'),
  }
  return { ctx, calls }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test('expect.result – passes on deep-equal result', async (t) => {
  const { ctx, calls } = makeSpy()
  const scenario = makeScenario({ result: 42 })
  await runAndTestScenario(ctx, scenario, resolveWith(42))
  t.is(calls.length, 1)
  t.is(calls[0]?.method, 'deepEqual')
})

test('expect.result – fails when runner rejects unexpectedly', async (t) => {
  const { ctx, calls } = makeSpy()
  const scenario = makeScenario({ result: 42 })
  await runAndTestScenario(ctx, scenario, rejectWith('boom'))
  t.is(calls.length, 1)
  t.is(calls[0]?.method, 'fail')
})

test('expect.truthy – passes when result is truthy', async (t) => {
  const { ctx, calls } = makeSpy()
  const scenario = makeScenario({ truthy: true })
  await runAndTestScenario(ctx, scenario, resolveWith('yes'))
  t.is(calls.length, 1)
  t.is(calls[0]?.method, 'truthy')
})

test('expect.truthy – fails when runner rejects unexpectedly', async (t) => {
  const { ctx, calls } = makeSpy()
  const scenario = makeScenario({ truthy: true })
  await runAndTestScenario(ctx, scenario, rejectWith('oops'))
  t.is(calls.length, 1)
  t.is(calls[0]?.method, 'fail')
})

test('expect.falsy – passes when result is falsy', async (t) => {
  const { ctx, calls } = makeSpy()
  const scenario = makeScenario({ falsy: true })
  await runAndTestScenario(ctx, scenario, resolveWith(null))
  t.is(calls.length, 1)
  t.is(calls[0]?.method, 'falsy')
})

test('expect.falsy – fails when runner rejects unexpectedly', async (t) => {
  const { ctx, calls } = makeSpy()
  const scenario = makeScenario({ falsy: true })
  await runAndTestScenario(ctx, scenario, rejectWith('oops'))
  t.is(calls.length, 1)
  t.is(calls[0]?.method, 'fail')
})

test('expect.error – passes when runner rejects with matching message', async (t) => {
  const { ctx, calls } = makeSpy()
  const scenario = makeScenario({ error: 'forbidden' })
  await runAndTestScenario(ctx, scenario, rejectWith('access forbidden'))
  t.is(calls.length, 2)
  t.is(calls[0]?.method, 'truthy')
  t.is(calls[1]?.method, 'regex')
})

test('expect.error – fails when runner succeeds instead of throwing', async (t) => {
  const { ctx, calls } = makeSpy()
  const scenario = makeScenario({ error: 'forbidden' })
  await runAndTestScenario(ctx, scenario, resolveWith('ok'))
  t.is(calls.length, 1)
  t.is(calls[0]?.method, 'fail')
})

// ---------------------------------------------------------------------------
// Overridable checks
// ---------------------------------------------------------------------------

test('checks.result – overrides the default for resolved runs', async (t) => {
  const { ctx, calls } = makeSpy()
  const scenario = makeScenario({ result: 42 })
  const seen: unknown[] = []
  const returned = await runAndTestScenario(ctx, scenario, resolveWith(7), {
    result: (_t, sc, result) => {
      seen.push(sc.id, result)
    },
  })
  t.deepEqual(seen, ['fake/test-scenario', 7])
  t.is(returned, 7)
  t.is(calls.length, 0, 'default result check was not run')
})

test('checks.error – overrides the default for rejected runs', async (t) => {
  const { ctx, calls } = makeSpy()
  const scenario = makeScenario({ result: 42 })
  const seen: unknown[] = []
  const returned = await runAndTestScenario(ctx, scenario, rejectWith('boom'), {
    error: (_t, _sc, err) => {
      seen.push((err as Error).message)
    },
  })
  t.deepEqual(seen, ['boom'])
  t.is(returned, undefined)
  t.is(calls.length, 0, 'default error check was not run')
})

test('checks – members that are not overridden keep their default', async (t) => {
  const { ctx, calls } = makeSpy()
  const scenario = makeScenario({ result: 42 })
  await runAndTestScenario(ctx, scenario, rejectWith('boom'), {
    result: () => {},
  })
  t.is(calls.length, 1)
  t.is(calls[0]?.method, 'fail', 'default error check still applies')
})

test('checks – can delegate to the exported default checks', async (t) => {
  const { ctx, calls } = makeSpy()
  const scenario = makeScenario({ truthy: true })
  await runAndTestScenario(ctx, scenario, resolveWith('yes'), {
    result: (t, sc, result) => {
      checkScenarioResult(t, sc, result)
      t.truthy('extra platform assertion')
    },
  })
  t.deepEqual(
    calls.map((c) => c.method),
    ['truthy', 'truthy']
  )
})

test('checks – async checks are awaited', async (t) => {
  const { ctx } = makeSpy()
  const scenario = makeScenario({ result: 1 })
  let finished = false
  await runAndTestScenario(ctx, scenario, resolveWith(1), {
    result: async () => {
      await Promise.resolve()
      finished = true
    },
  })
  t.true(finished)
})

test('checkScenarioError – tolerates non-Error rejections', (t) => {
  const { ctx, calls } = makeSpy()
  checkScenarioError(ctx, makeScenario({ error: 'bad' }), 'something bad')
  t.deepEqual(
    calls.map((c) => c.method),
    ['truthy', 'regex']
  )
})

test('defaultScenarioChecks – exposes the default check functions', (t) => {
  t.is(defaultScenarioChecks.result, checkScenarioResult)
  t.is(defaultScenarioChecks.error, checkScenarioError)
})

// ---------------------------------------------------------------------------
// parseScenarioOutput
// ---------------------------------------------------------------------------

test('parseScenarioOutput – parses a JSON document, ignoring the newline', (t) => {
  t.deepEqual(parseScenarioOutput('{"a":[1,2]}\n'), { a: [1, 2] })
  t.is(parseScenarioOutput('null'), null)
})

test('parseScenarioOutput – error includes the offending output', (t) => {
  const err = t.throws(() => parseScenarioOutput('not json'), {
    message: /not valid JSON/,
  })
  t.regex(err.message, /not json/)
})

// ---------------------------------------------------------------------------
// Loaders
// ---------------------------------------------------------------------------

test('loadScenariosSync – yields scenarios with <group>/<slug> ids', (t) => {
  const scenarios = loadScenariosSync()
  t.true(scenarios.length > 0)
  for (const scenario of scenarios) {
    t.regex(scenario.id, /^[^/]+\/[^/]+$/)
    t.is(scenario.dir.split(sep).slice(-2).join('/'), scenario.id)
  }
  t.is(
    new Set(scenarios.map((s) => s.id)).size,
    scenarios.length,
    'ids are unique'
  )
})

test('loadScenarios – agrees with loadScenariosSync', async (t) => {
  const asyncIds: string[] = []
  for await (const scenario of loadScenarios()) {
    asyncIds.push(scenario.id)
  }
  t.deepEqual(
    asyncIds,
    loadScenariosSync().map((s) => s.id)
  )
})
