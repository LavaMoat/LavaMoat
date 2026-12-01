const { default: test } = /** @type {typeof import('ava')} */ (require('ava'))
const { scaffold, runScriptWithSES } = require('./scaffold.js')
const { makeConfig } = require('./fixtures/main/webpack.config.js')

/**
 * Extracts the policy embedded in the runtime of a bundle built with
 * readableResourceIds. The bundle holds it as an object literal assigned to
 * `.policy=`
 *
 * @param {string} bundle
 * @returns {import('@lavamoat/types').LavaMoatPolicy}
 */
const extractEmbeddedPolicy = (bundle) => {
  const start = bundle.indexOf('.policy={') + '.policy='.length
  let depth = 0
  for (let i = start; i < bundle.length; i++) {
    if (bundle[i] === '{') depth++
    if (bundle[i] === '}' && --depth === 0) {
      return new Function(`return ${bundle.slice(start, i + 1)}`)()
    }
  }
  throw new Error('embedded policy not found')
}

test.before(async (t) => {
  // uses the committed policy of the main fixture. In it, uses-reexport-package
  // imports reexport-package, which is `sideEffects: false` and only reexports
  // es6-module-package. Webpack collapses that into a direct import.
  const webpackConfig = makeConfig({ readableResourceIds: true })
  await t.notThrowsAsync(async () => {
    t.context.build = await scaffold(webpackConfig)
  }, 'Expected the build to succeed')
  t.context.bundle = t.context.build.snapshot['/dist/app.js']
  t.context.policy = extractEmbeddedPolicy(t.context.bundle)
})

test('webpack/policy-trim - sideEffects reexport collapse is reflected in the embedded policy', (t) => {
  const { resources } = t.context.policy
  // the package is granted access to what the reexport collapsed into
  t.deepEqual(
    resources['uses-reexport-package'].packages?.['es6-module-package'],
    true,
    'Expected the grant to the reexported package to be kept'
  )
  // and the reexported package itself is in the bundle and in the policy
  t.truthy(resources['es6-module-package'])
})

test('webpack/policy-trim - bundle with collapsed reexport runs', (t) => {
  t.notThrows(() => {
    runScriptWithSES(t.context.bundle, { console })
  })
})
