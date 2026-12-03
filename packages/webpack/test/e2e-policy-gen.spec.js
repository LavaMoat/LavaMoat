const { default: test } = /** @type {typeof import('ava')} */ (require('ava'))
const { scaffold, runScriptWithSES } = require('./scaffold.js')
const { makeConfig } = require('./fixtures/main/webpack.config.js')
const path = require('node:path')
const { mkdtempSync, readFileSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const LavaMoatPlugin = require('../src/plugin.js')
const { generatePolicy } = require('../src/buildtime/policyGenerator.js')

test.before(async (t) => {
  const webpackConfig = makeConfig({
    generatePolicy: true,
    emitPolicySnapshot: true,
  })
  await t.notThrowsAsync(async () => {
    t.context.build = await scaffold(webpackConfig)
  }, 'Expected the build to succeed')
  t.context.bundle = t.context.build.snapshot['/dist/app.js']
})

test('webpack/policy-gen - policy shape', (t) => {
  t.snapshot(t.context.build.snapshot['/dist/policy-snapshot.json'])
})

test('webpack/policy-gen - re-export note order is independent of connection order', (t) => {
  const root = mkdtempSync(path.join(tmpdir(), 'lavamoat-policy-order-'))
  t.teardown(() => rmSync(root, { recursive: true, force: true }))
  const canonicalNameMap = Object.assign(new Map(), { rootDir: root })
  const makeModule = (name) => {
    const context = path.join(root, 'node_modules', name)
    canonicalNameMap.set(context, name)
    return {
      context,
      userRequest: path.join(context, 'index.js'),
      originalSource: () => ({ source: () => 'module.exports = console.log' }),
    }
  }
  const consumer = makeModule('consumer')
  const barrel = makeModule('barrel')
  const first = makeModule('first')
  const second = makeModule('second')

  const emit = (name, targets) => {
    const location = path.join(root, name)
    generatePolicy({
      location,
      canonicalNameMap,
      isBuiltin: () => false,
      overwritePolicyWithOverride: false,
      modulesToInspect: [
        {
          module: consumer,
          connections: targets.map((module) => ({
            module,
            resolvedModule: barrel,
            conditional: true,
          })),
        },
      ],
    })
    return readFileSync(path.join(location, 'policy.json'), 'utf8')
  }

  const forward = emit('forward', [first, second])
  t.is(JSON.parse(forward).resources.consumer.meta['webpack-optimization'].length, 2)
  t.is(forward, emit('backward', [second, first]))
})

test('webpack/policy-gen - policy meta is not included in the bundle', (t) => {
  t.notRegex(t.context.bundle, /meta:|"meta":/u)
})

test('webpack/policy-gen - bundle runs without throwing', (t) => {
  t.notThrows(() => {
    runScriptWithSES(t.context.bundle)
  })
})

test('webpack/policy-gen - handles excludes', async (t) => {
  const webpackConfig = makeConfig({
    generatePolicy: true,
    policyLocation: path.resolve(__dirname, 'fixtures/main/policy-excludes'),
  })
  webpackConfig.entry = path.resolve(__dirname, 'fixtures/main/excludes.js')
  try {
    await scaffold(webpackConfig)
  } catch (e) {
    t.is(typeof e.compilationErrors, 'object')
    t.truthy(
      e.compilationErrors.some(
        (err) =>
          err.message.includes('Failed to inspect') &&
          err.message.includes('exclude loader')
      )
    )
    t.truthy(
      e.compilationErrors.some((err) =>
        err.message.includes('Module parse failed')
      )
    )
  }

  webpackConfig.module.rules.push({
    test: /invalid\.js$/,
    use: [LavaMoatPlugin.exclude],
  })

  try {
    await scaffold(webpackConfig)
  } catch (e) {
    t.is(typeof e.compilationErrors, 'object')
    t.falsy(
      e.compilationErrors.some((err) =>
        err.message.includes('Failed to inspect')
      )
    )
    t.truthy(
      e.compilationErrors.some((err) =>
        err.message.includes('Module parse failed')
      )
    )
  }
  t.pass()
})

test('webpack/policy-gen - generatePolicyOnly skips emitting assets', async (t) => {
  const webpackConfig = makeConfig({
    generatePolicyOnly: true,
  })
  const build = await scaffold(webpackConfig)
  t.deepEqual(Object.keys(build.snapshot), [], 'no files were emitted')
})
