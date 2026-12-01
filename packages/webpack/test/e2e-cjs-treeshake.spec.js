const { default: test } = /** @type {typeof import('ava')} */ (require('ava'))
const path = require('node:path')
const { readFileSync } = require('node:fs')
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

  // Generate a policy with the experimental treeshaking of policy.json
  await t.notThrowsAsync(async () => {
    await scaffold({
      ...makeConfig({
        generatePolicy: true,
        generatePolicyIncludeOverrides: true,
        policyTreeshake_experimental: true,
        policyLocation: path.resolve(
          __dirname,
          'fixtures/main/policy-shake-trimmed'
        ),
      }),
      entry: { app: './cjs-treeshake.js' },
    })
  }, 'Expected the build with policyTreeshake_experimental to succeed')

  // The same without trimming, for comparison
  await t.notThrowsAsync(async () => {
    await scaffold({
      ...makeConfig({
        generatePolicy: true,
        generatePolicyIncludeOverrides: true,
        policyLocation: path.resolve(
          __dirname,
          'fixtures/main/policy-shake-untrimmed'
        ),
      }),
      entry: { app: './cjs-treeshake.js' },
    })
  }, 'Expected the build without policyTreeshake_experimental to succeed')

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

const TREESHAKEN_NAMES = [
  'cjs-shake-unused-method',
  'cjsShakeUnusedGlobal',
  'cjs-shake-pure',
  'cjs-shake-reexported',
]

test('webpack/cjs-treeshake - the kept module and its grants are in the bundle policy', (t) => {
  const bundle = t.context.policyBundle
  t.regex(bundle, /cjsShakeKeptGlobal/)
  t.regex(bundle, /cjs-shake-package>cjs-shake-shared/)
})

for (const potentialLeftover of TREESHAKEN_NAMES) {
  test(`webpack/cjs-treeshake - ${potentialLeftover} is not in the bundle`, (t) => {
    t.false(
      t.context.policyBundle.includes(potentialLeftover),
      `Expected ${potentialLeftover} to be absent from the bundle`
    )
  })
}

test('webpack/cjs-treeshake - policyTreeshake_experimental trims resources and annotates packages in policy.json', (t) => {
  const readPolicy = (/** @type {string} */ variant) =>
    readFileSync(
      path.resolve(
        __dirname,
        `fixtures/main/policy-shake-${variant}/policy.json`
      ),
      'utf8'
    )
  // The same policy-override.json is applied in both. The snapshots document
  // the difference the option makes.
  t.snapshot(readPolicy('untrimmed'), 'without policyTreeshake_experimental')
  t.snapshot(readPolicy('trimmed'), 'with policyTreeshake_experimental')
  const policy = JSON.parse(readPolicy('trimmed'))
  // treeshaking is applied before overrides, so what the override added stays
  t.deepEqual(
    policy.resources['cjs-shake-package>cjs-shake-unused-method'],
    { globals: { 'cjsShakeUnusedGlobal.value': true } },
    'Expected the resource added by override to be kept'
  )
  t.deepEqual(
    policy.resources['cjs-shake-package>cjs-shake-shared'].packages,
    { 'cjs-shake-package>cjs-shake-unused-method': true },
    'Expected the package grant added by override to be kept'
  )
  // ...and the grant from override is listed as treeshaken, because it is
  t.deepEqual(
    policy.resources['cjs-shake-package>cjs-shake-shared'].meta,
    { treeshaken: ['cjs-shake-package>cjs-shake-unused-method'] },
    'Expected package grants from overrides to be listed as treeshaken'
  )
  // packages still reflect the dependency graph
  const pkg = policy.resources['cjs-shake-package']
  t.deepEqual(Object.keys(pkg.packages).sort(), [
    'cjs-shake-package>cjs-shake-helper',
    'cjs-shake-package>cjs-shake-pure',
    'cjs-shake-package>cjs-shake-reexported',
    'cjs-shake-package>cjs-shake-shared',
    'cjs-shake-package>cjs-shake-unused-method',
  ])
  // and the treeshaken ones are marked
  t.deepEqual(pkg.meta.treeshaken, [
    'cjs-shake-package>cjs-shake-pure',
    'cjs-shake-package>cjs-shake-reexported',
    'cjs-shake-package>cjs-shake-unused-method',
  ])
})

test('webpack/cjs-treeshake - bundle runs without throwing', (t) => {
  const logs = []
  t.notThrows(() => {
    runScriptWithSES(t.context.bundle, {
      console: { log: (...args) => logs.push(args.join(' ')) },
      cjsShakeKeptGlobal: { value: '-global-ok' },
    })
  })
  t.deepEqual(logs, ['cjs-shake-used-ok CJS_SHAKE_KEPT_SHARED-global-ok'])
})
