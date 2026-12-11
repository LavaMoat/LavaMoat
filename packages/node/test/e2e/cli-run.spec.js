import '../../src/preamble.js'

import test from 'ava'
import { DEFAULT_POLICY_FILENAME } from '../../src/constants.js'
import { isPolicy, readPolicy } from '../../src/policy-util.js'
import { fixtureFinder } from '../test-util.js'
import { createCLIMacros } from './cli-macros.js'
import { makeTempdir, runCLI } from './cli-util.js'
import { ErrorCodes } from '../../src/error-code.js'

const fixture = fixtureFinder(import.meta.url)

const basic = fixture('basic')
const echo = fixture('basic', { entrypoint: 'echo.js' })
const bin = fixture('bin', { entrypoint: 'lard-o-matic' })
const deptree = fixture('deptree')
const devDeptree = fixture('deptree', {
  entrypoint: 'tool.js',
  policyPath: 'lavamoat/node/dev-policy.json',
})
const missingFromDisk = fixture('missing-from-disk')
const missingFromDescriptors = fixture('missing-from-descriptors')
const circularRootDep = fixture('circular-root-dep')
const webpackish = fixture('webpackish', { entrypoint: 'pantspack' })
const typescript = fixture('typescript', { entrypoint: 'index.ts' })
const tsNodeModules = {
  /** Imports a `.ts` file from a dependency under `node_modules` */
  importTs: fixture('typescript-node-modules', {
    entrypointFilename: 'import-ts.js',
  }),
  /** Imports a `.mts` file from a dependency under `node_modules` */
  importMts: fixture('typescript-node-modules', {
    entrypointFilename: 'import-mts.js',
  }),
  /**
   * Imports a `.ts` file from a symlinked package which is _not_ really under
   * `node_modules`
   */
  importSibling: fixture('typescript-node-modules', {
    entrypointFilename: 'import-sibling.js',
  }),
  /** Entry point is a `.ts` bin script of an untrusted root under `node_modules` */
  untrustedRoot: fixture('typescript-node-modules', {
    entrypoint: 'ts-bin',
    policyPath: 'lavamoat/node/policy-untrusted.json',
  }),
}

const { testCLI } = createCLIMacros(test)

test(
  '"run --help" prints help',
  testCLI,
  ['run', '--help'],
  async (t, { code, stdout }) => {
    t.plan(2)
    t.is(code, undefined)
    t.true(stdout.length > 0)
  }
)

test(
  'missing entrypoint',
  testCLI,
  ['run'],
  async (t, { code, stderr, stdout }) => {
    t.plan(3)
    t.is(code, 1)
    t.is(stdout, '')
    t.regex(stderr, /Not enough non-option arguments: got 0, need at least 1/)
  }
)

test(
  'basic',
  testCLI,
  ['run', basic.entrypoint, '--project-root', basic.dir],
  'hello world'
)

test(
  'extra positionals',
  testCLI,
  ['run', basic.entrypoint, '--project-root', basic.dir, 'howdy'],
  { code: 1, stderr: /unknown argument/i }
)

test(
  'extra non-option arguments (positionals)',
  testCLI,
  ['run', basic.entrypoint, '--project-root', basic.dir, '--', 'howdy'],
  'howdy world'
)

test(
  'extra non-option arguments are passed cleanly (positionals and options)',
  testCLI,
  [
    'run',
    echo.entrypoint,
    '--project-root',
    echo.dir,
    '--',
    'howdy',
    '--yelling',
  ],
  'howdy --yelling'
)

test(
  'untrusted entrypoint',
  testCLI,
  ['run', bin.entrypoint, '--bin', '--project-root', bin.dir],
  'scripty test'
)

test(
  'additionalLocations support',
  testCLI,
  [
    'run',
    webpackish.entrypoint,
    '--bin',
    '--project-root',
    webpackish.dir,
    '--',
    '--config',
    './pantspack.config.js',
  ],
  'webpackish-app-v1.2.3',
  { cwd: webpackish.dir }
)

test(
  'package missing from all package descriptors',
  testCLI,
  [
    'run',
    missingFromDescriptors.entrypoint,
    '--project-root',
    missingFromDescriptors.dir,
  ],
  { code: 1, stderr: /Cannot find package 'undeclared-dep'/ }
)

test(
  'package missing from disk',
  testCLI,
  ['run', missingFromDisk.entrypoint, '--project-root', missingFromDisk.dir],
  {
    code: 1,
    stderr: /Cannot find package 'incomplete-pkg' imported from/,
  }
)

test(
  'entry module is depended upon by a descendant',
  testCLI,
  ['run', circularRootDep.entrypoint, '--project-root', circularRootDep.dir],
  'child-pkg got: helper from root'
)

test(
  'typescript entry point',
  testCLI,
  ['run', typescript.entrypoint, '--project-root', typescript.dir],
  'hello world'
)

test(
  'typescript: .ts file in a dependency under node_modules is refused',
  testCLI,
  [
    'run',
    tsNodeModules.importTs.entrypoint,
    '--project-root',
    tsNodeModules.importTs.dir,
  ],
  async (t, { code, stderr, stdout }) => {
    t.plan(3)
    t.is(code, 1)
    t.is(stdout, '')
    t.regex(stderr, new RegExp(ErrorCodes.UnsupportedTypeStripping))
  }
)

test(
  'typescript: .mts file in a dependency under node_modules is refused',
  testCLI,
  [
    'run',
    tsNodeModules.importMts.entrypoint,
    '--project-root',
    tsNodeModules.importMts.dir,
  ],
  async (t, { code, stderr, stdout }) => {
    t.plan(3)
    t.is(code, 1)
    t.is(stdout, '')
    t.regex(stderr, new RegExp(ErrorCodes.UnsupportedTypeStripping))
  }
)

test(
  'typescript: untrusted root entry point under node_modules is refused',
  testCLI,
  [
    'run',
    tsNodeModules.untrustedRoot.entrypoint,
    '--bin',
    '--project-root',
    tsNodeModules.untrustedRoot.dir,
    '--policy',
    tsNodeModules.untrustedRoot.policyPath,
  ],
  async (t, { code, stderr, stdout }) => {
    t.plan(3)
    t.is(code, 1)
    t.is(stdout, '')
    t.regex(stderr, new RegExp(ErrorCodes.UnsupportedTypeStripping))
  },
  { cwd: tsNodeModules.untrustedRoot.dir }
)

test(
  'typescript: .ts file in a symlinked package outside of node_modules is parsed',
  testCLI,
  [
    'run',
    tsNodeModules.importSibling.entrypoint,
    '--project-root',
    tsNodeModules.importSibling.dir,
  ],
  'sibling ok'
)

test('dev deps are included by default', async (t) => {
  t.plan(2)

  const tempdir = await makeTempdir(t)
  try {
    const { code, stdout } = await runCLI(
      [
        'run',
        devDeptree.entrypoint,
        '--policy',
        devDeptree.policyPath,
        '--policy-override',
        devDeptree.policyOverridePath,
      ],
      t,
      { cwd: devDeptree.dir }
    )
    t.is(stdout.trim(), 'DEV-PKG LOADED')
    t.is(code, undefined)
  } finally {
    await tempdir[Symbol.asyncDispose]()
  }
})

test('overrides merged back into policy', async (t) => {
  t.plan(2)

  const tempdir = await makeTempdir(t)

  try {
    const policyPath = tempdir.join(
      `run-override-merge-${DEFAULT_POLICY_FILENAME}`
    )

    await runCLI(
      [
        deptree.entrypoint,
        '--policy',
        policyPath,
        '--policy-override',
        deptree.policyOverridePath,
        '--generate-recklessly',
        '--write',
      ],
      t,
      { cwd: deptree.dir }
    )

    const policy = await readPolicy(policyPath)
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
  } finally {
    await tempdir[Symbol.asyncDispose]()
  }
})
