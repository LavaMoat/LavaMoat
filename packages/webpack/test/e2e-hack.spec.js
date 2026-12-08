const { default: test } = /** @type {typeof import('ava')} */ (require('ava'))
const { scaffold, runScriptWithSES } = require('./scaffold.js')
const webpackConfigDefault = require('./fixtures/main/webpack.config.js')

test.before(async (t) => {
  const webpackConfig = {
    ...webpackConfigDefault,
    entry: {
      hack1: './hack1.js',
      hack2: './hack2.js',
      hack3: './hack3.js',
    },
  }
  await t.notThrowsAsync(async () => {
    t.context.build = await scaffold(webpackConfig)
  }, 'Expected the build to succeed')
})

test('webpack/hack - dist shape', (t) => {
  t.snapshot(Object.keys(t.context.build.snapshot))
})

test('webpack/hack/loader - bundle runs without reaching the FLAG', (t) => {
  const FLAG = function () {
    t.fail('FLAG should not be reachable!')
  }

  t.throws(
    () => {
      runScriptWithSES(t.context.build.snapshot['/dist/hack1.js'], { FLAG })
    },
    { message: /FLAG is not a function/ }
  )
})

test('webpack/hack/loader - doublecheck in reported excluded files', (t) => {
  t.notRegex(t.context.build.stdout, /excluded modules.*hack.js/s) // `s` for multiline matching
})

test('webpack/hack/fetch - disallows fetch', (t) => {
  t.throws(
    () => {
      runScriptWithSES(t.context.build.snapshot['/dist/hack2.js'], {})
    },
    { message: /fetch is not a function/ }
  )
})

test('webpack/hack/fetch - cannot pollute prototypes', (t) => {
  t.throws(
    () => {
      runScriptWithSES(t.context.build.snapshot['/dist/hack3.js'], {})
    },
    { message: /Cannot add property polluted, object is not extensible/ }
  )
})

test('webpack/hack/mismatched-curlies', async (t) => {
  t.plan(1)
  try {
    t.context.build = await scaffold({
      ...webpackConfigDefault,
      entry: {
        hack4: './hack4.js',
      },
    })
  } catch (err) {
    t.assert(
      err.compilationErrors[0].message.startsWith('E_VALIDATION'),
      'Expected a validation error from wrapper check'
    )
  }
})

test('webpack/hack/dynamic-import - cannot import via eval', async (t) => {
  const build = await scaffold({
    ...webpackConfigDefault,
    entry: {
      hack5: './hack5.js',
    },
  })
  t.throws(
    () => {
      runScriptWithSES(build.snapshot['/dist/hack5.js'], {
        exfil: () => {
          t.fail('Direct import should not succeed')
        },
      })
    },
    { message: /SES_IMPORT_REJECTED/ }
  )
})

test('webpack/hack/dynamic-import - blocks direct imports', async (t) => {
  await t.throwsAsync(
    async () => {
      const build = await scaffold({
        ...webpackConfigDefault,
        entry: {
          hack6: './hack6.js',
        },
      })

      runScriptWithSES(build.snapshot['/dist/hack6.js'], {
        exfil: () => {
          t.fail('Direct import should not succeed')
        },
      })
    },
    {
      message: /__import__ is not a function/, // Upgrade to a less blunt evasive transform will cause this to throw SES_IMPORT_REJECTED at buildtime
    }
  )
})
