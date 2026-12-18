const { default: test } = /** @type {typeof import('ava')} */ (require('ava'))
const path = require('node:path')
const { scaffold, runScriptWithSES } = require('./scaffold.js')
const { makeConfig } = require('./fixtures/main/webpack.config.js')

// webpack tree shakes CommonJS: module.exports object literals, exports
// destructured from a require() binding, unused method requires, and unused
// side-effect-free require() calls and reexports. LavaMoat must not keep
// references to the removed modules (which would fail when looked up at runtime)

// see fixtures/main/node_modules/cjs-shake-package/README.md for a diagram of what should be treeshaken

test.before(async (t) => {
  const webpackConfigDefault = makeConfig({
    generatePolicy: true,
    emitPolicySnapshot: true,
    policyLocation: path.resolve(__dirname, 'fixtures/main/policy-shake'),
  })
  const webpackConfig = {
    ...webpackConfigDefault,
    entry: {
      app: './cjs-treeshake.js',
    },
  }
  await t.notThrowsAsync(async () => {
    t.context.build = await scaffold(webpackConfig)
  }, 'Expected the build to succeed')
  t.context.bundle = t.context.build.snapshot['/dist/app.js']

  // Build from a handwritten policy that also grants everything to the modules
  // that get treeshaken, to see what of it makes it into the bundle
  await t.notThrowsAsync(async () => {
    t.context.policyBuild = await scaffold({
      ...makeConfig({
        policyLocation: path.resolve(
          __dirname,
          'fixtures/main/policy-shake-full'
        ),
      }),
      entry: { app: './cjs-treeshake.js' },
    })
  }, 'Expected the build with a full policy to succeed')
  t.context.policyBundle = t.context.policyBuild.snapshot['/dist/app.js']
})

test('webpack/cjs-treeshake - used code is kept', (t) => {
  t.regex(t.context.bundle, /cjs-shake-used-ok/)
})

test('webpack/cjs-treeshake - module reached by an active require is kept', (t) => {
  t.regex(t.context.bundle, /CJS_SHAKE_KEPT_SHARED/)
})

test('webpack/cjs-treeshake - unused code is removed', (t) => {
  const leftovers = t.context.bundle.match(/CJS_SHAKE_UNUSED_\w+/g)
  t.deepEqual(leftovers, null, 'Expected treeshaken items to be excluded')
})

test('webpack/cjs-treeshake - policy.json lists the treeshaken module', (t) => {
  const policy = require('./fixtures/main/policy-shake-full/policy.json')
  t.truthy(policy.resources['cjs-shake-package>cjs-shake-unused-method'])
  t.deepEqual(
    policy.resources['cjs-shake-package>cjs-shake-unused-method'].globals,
    { 'cjsShakeUnusedGlobal.value': true }
  )
})

// KNOWN GAP: the whole policy file is embedded in the bundle as is, so names and
// grants of treeshaken modules still leak into it. Remove `.failing` once the
// policy is trimmed to the modules that are in the bundle.
test.failing(
  'webpack/cjs-treeshake - names and grants of treeshaken modules are not in the bundle',
  (t) => {
    const bundle = t.context.policyBundle
    // sanity check: the policy is embedded and the kept module's grants are there
    t.regex(bundle, /cjsShakeKeptGlobal/)
    t.regex(bundle, /cjs-shake-package>cjs-shake-shared/)
    for (const leaked of [
      'cjs-shake-unused-method',
      'cjsShakeUnusedGlobal',
      'cjs-shake-pure',
      'cjs-shake-reexported',
    ]) {
      t.false(
        bundle.includes(leaked),
        `Expected ${leaked} to be absent from the bundle`
      )
    }
  }
)

test('webpack/cjs-treeshake - bundle runs without throwing', (t) => {
  const logs = []
  t.notThrows(() => {
    runScriptWithSES(t.context.bundle, {
      console: { log: (...args) => logs.push(args.join(' ')) },
      cjsShakeKeptGlobal: { value: '-global-ok' },
    })
  })
  t.assert(logs.includes('cjs-shake-used-ok CJS_SHAKE_KEPT_SHARED-global-ok'))
})
