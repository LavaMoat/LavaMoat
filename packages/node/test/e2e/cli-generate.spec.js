import '../../src/preamble.js'
// eslint-disable-next-line ava/use-test
import anyTest from 'ava'
import { DEFAULT_POLICY_FILENAME } from '../../src/constants.js'
import { isPolicy, readPolicy } from '../../src/policy-util.js'
import { keysOr } from '../../src/util.js'
import { fixtureFinder } from '../test-util.js'
import { createCLIMacros } from './cli-macros.js'
import { makeTempdir, runCLI } from './cli-util.js'

/**
 * @import {TestFn} from 'ava'
 * @import {Tempdir} from './cli-util.js'
 */

const fixture = fixtureFinder(import.meta.url)

const bin = fixture('bin', { entrypoint: 'lard-o-matic' })
const basic = fixture('basic')
const deptree = fixture('deptree')
const dev = fixture('dev')
const tsImportedAcrossPackages = fixture('typescript-node-modules', {
  entrypointFilename: 'import-ts.js',
})
const tsImportedWithinPackage = fixture('typescript-node-modules', {
  entrypointFilename: 'import-ts-same-package.js',
})
const tsMtsImportedAcrossPackages = fixture('typescript-node-modules', {
  entrypointFilename: 'import-mts.js',
})
const tsSibling = fixture('typescript-node-modules', {
  entrypointFilename: 'import-sibling.js',
})
const webpackish = fixture('webpackish', {
  entrypoint: 'pantspack',
  policyOverridePath: './lavamoat/node/policy-override.json',
})

/**
 * @typedef E2EGenerateTestContext
 * @property {Tempdir} tempdir
 */

const test = /** @type {TestFn<E2EGenerateTestContext>} */ (anyTest)

const { testCLI } = createCLIMacros(test)

test.beforeEach('create tempdir', async (t) => {
  t.context.tempdir = await makeTempdir(t)
})

test.afterEach('cleanup tempdir', async (t) => {
  await t.context.tempdir[Symbol.asyncDispose]()
})

test(
  '"generate --help" prints help',
  testCLI,
  ['generate', '--help'],
  async (t, { code, stdout }) => {
    t.plan(2)
    t.is(code, undefined)
    t.true(stdout.length > 0)
  }
)

test('basic policy generation', async (t) => {
  t.plan(2)

  const policyPath = t.context.tempdir.join(`basic-${DEFAULT_POLICY_FILENAME}`)

  const { code } = await runCLI(
    ['generate', basic.entrypoint, '--policy', policyPath],
    t,
    { cwd: basic.dir }
  )
  t.is(code, undefined)
  t.snapshot(await readPolicy(policyPath))
})

/**
 * TypeScript under `node_modules` is refused, as in Node.js. Whether Endo
 * defers the underlying parse error depends on which package imports the file
 * (cross-package imports are deferred), so both shapes are covered.
 */
for (const [title, ts, file] of /** @type {const} */ ([
  ['imported by another package', tsImportedAcrossPackages, 'lib.ts'],
  ['imported from within its own package', tsImportedWithinPackage, 'lib.ts'],
  [
    '(.mts) imported by another package',
    tsMtsImportedAcrossPackages,
    'lib.mts',
  ],
])) {
  test(`typescript under node_modules ${title} fails generation`, async (t) => {
    t.plan(4)

    const policyPath = t.context.tempdir.join(
      `ts-refused-${DEFAULT_POLICY_FILENAME}`
    )
    const { code, stderr } = await runCLI(
      [
        'generate',
        ts.entrypoint,
        '--project-root',
        ts.dir,
        '--policy',
        policyPath,
      ],
      t,
      { cwd: ts.dir }
    )
    t.is(code, 1)
    t.regex(stderr, /Stripping types is currently unsupported/)
    t.regex(
      stderr,
      new RegExp(`node_modules/ts-dep/${file.replace('.', '\\.')}`)
    )
    await t.throwsAsync(readPolicy(policyPath), undefined, 'no policy written')
  })
}

test('typescript in a package outside of node_modules generates a policy', async (t) => {
  t.plan(2)

  const policyPath = t.context.tempdir.join(
    `ts-sibling-${DEFAULT_POLICY_FILENAME}`
  )
  const { code } = await runCLI(
    [
      'generate',
      tsSibling.entrypoint,
      '--project-root',
      tsSibling.dir,
      '--policy',
      policyPath,
    ],
    t,
    { cwd: tsSibling.dir }
  )
  t.is(code, undefined)
  t.true(isPolicy(await readPolicy(policyPath)))
})

test('additionalLocations support', async (t) => {
  const policyPath = t.context.tempdir.join(
    `additional-locations-${DEFAULT_POLICY_FILENAME}`
  )

  const { code } = await runCLI(
    [
      'generate',
      '--bin',
      webpackish.entrypoint,
      '--policy',
      policyPath,
      '--policy-override',
      webpackish.policyOverridePath,
    ],
    t,
    {
      cwd: webpackish.dir,
    }
  )
  t.is(code, undefined)
  t.snapshot(await readPolicy(policyPath))
})

test('extensionless bin script handling', async (t) => {
  t.plan(2)

  const policyPath = t.context.tempdir.join(
    `extensionless-${DEFAULT_POLICY_FILENAME}`
  )
  const { code } = await runCLI(
    ['generate', '--bin', '--policy', policyPath, bin.entrypoint],
    t,
    {
      cwd: bin.dir,
    }
  )
  t.is(code, undefined)
  t.snapshot(await readPolicy(policyPath))
})

test('canonical names are used in policy', async (t) => {
  t.plan(2)

  const policyPath = t.context.tempdir.join(
    `canonical-${DEFAULT_POLICY_FILENAME}`
  )

  await runCLI(['generate', deptree.entrypoint, '--policy', policyPath], t, {
    cwd: deptree.dir,
  })

  const policy = await readPolicy(policyPath)

  t.true(
    keysOr(policy.resources).includes('another-pkg>shared-pkg'),
    `policy.resources should include "another-pkg>shared-pkg": ${JSON.stringify(policy.resources)}`
  )
  t.snapshot(policy)
})

test('--quiet is quiet', async (t) => {
  const policyPath = t.context.tempdir.join(`quiet-${DEFAULT_POLICY_FILENAME}`)

  const { code, stdout, stderr } = await runCLI(
    ['generate', basic.entrypoint, '--policy', policyPath, '--quiet'],
    t,
    {
      cwd: basic.dir,
    }
  )
  t.deepEqual(
    { code, stdout, stderr },
    { code: undefined, stdout: '', stderr: '' }
  )
})

test('overrides merged back into policy', async (t) => {
  const policyPath = t.context.tempdir.join(
    `override-merge-${DEFAULT_POLICY_FILENAME}`
  )

  await runCLI(
    [
      'generate',
      deptree.entrypoint,
      '--policy',
      policyPath,
      '--policy-override',
      deptree.policyOverridePath,
    ],
    t,
    { cwd: deptree.dir }
  )

  const policy = await readPolicy(policyPath)

  t.like(policy, {
    resources: {
      'another-pkg': {
        globals: {
          'console.error': true,
          'console.log': true,
        },
      },
    },
  })
})

test('--no-write outputs to STDOUT (and does not write)', async (t) => {
  t.plan(3)

  const policyPath = t.context.tempdir.join(
    `override-merge-no-write-${DEFAULT_POLICY_FILENAME}`
  )

  const { stdout } = await runCLI(
    [
      'generate',
      deptree.entrypoint,
      '--policy',
      policyPath,
      '--policy-override',
      deptree.policyOverridePath,
      '--no-write',
    ],
    t,
    { cwd: deptree.dir }
  )

  // policy path will be unused
  await t.throwsAsync(readPolicy(policyPath), {
    message: /LavaMoat policy file not found at .+/,
  })

  const policy = JSON.parse(stdout)
  // but the policy is written to stdout
  t.true(isPolicy(policy))

  t.like(policy, {
    resources: {
      'another-pkg': {
        globals: {
          'console.error': true,
          'console.log': true,
        },
      },
    },
  })
})

test('dev deps are included by default', async (t) => {
  t.plan(2)

  const policyPath = t.context.tempdir.join(`dev-${DEFAULT_POLICY_FILENAME}`)

  const { code } = await runCLI(
    [
      'generate',
      dev.entrypoint,
      '--policy',
      policyPath,
      '--policy-override',
      dev.policyOverridePath,
    ],
    t,
    { cwd: dev.dir }
  )
  t.is(code, undefined)
  const policy = await readPolicy(policyPath)
  t.snapshot(policy)
})
