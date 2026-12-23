import test from 'ava'
import path from 'node:path'
import { hrPath, isExplicitlyRelative, stripAnsi } from '../../src/format.js'

test('hrPath - returns relative path if shorter than absolute path', (t) => {
  t.plan(2)
  const absPath = path.resolve('test/path')
  const relativePath = path.relative(process.cwd(), absPath)
  const hrRelativePath = hrPath(relativePath)
  const strippedHrRelativePath = stripAnsi(hrRelativePath)
  t.true(
    strippedHrRelativePath.startsWith(`.${path.sep}`),
    'Relative paths returned by hrPath should start with a dot and path separator'
  )
  const normalizedStrippedHrRelativePath = path.normalize(
    strippedHrRelativePath
  )
  t.is(
    normalizedStrippedHrRelativePath,
    relativePath,
    'Human-readable relative path should match the original relative path'
  )
})

test('hrPath - returns absolute path if shorter than relative path', (t) => {
  let relativePath = 'test/path'
  const cwd = process.cwd()
  while (relativePath.length < cwd.length) {
    relativePath = path.join('..', relativePath)
  }
  const absPath = path.resolve(cwd, relativePath)
  t.is(
    stripAnsi(hrPath(relativePath)),
    absPath,
    `${absPath} should be a shorter string than ${relativePath}`
  )
})

for (const input of [
  `.${path.sep}foo${path.sep}bar`,
  `.${path.sep}..${path.sep}foo${path.sep}bar`,
  `.${path.sep}.${path.sep}..${path.sep}foo${path.sep}bar`,
  `..${path.sep}foo${path.sep}bar`,
  `..${path.sep}..${path.sep}foo${path.sep}bar`,
]) {
  test(`hrPath - does not double-prefix explicitly relative path ${input}`, (t) => {
    t.is(stripAnsi(hrPath(input)), input)
  })
}

test('hrPath - prefixes a relative path whose first segment merely starts with dots', (t) => {
  const input = `..foo${path.sep}bar`
  t.is(stripAnsi(hrPath(input)), `.${path.sep}${input}`)
})

test('isExplicitlyRelative - POSIX', (t) => {
  const relativePaths = ['.', '..', './foo', '../foo', './../foo', '././../foo']
  const nonRelativePaths = [
    'foo',
    'foo/../bar',
    '..foo',
    '.foo/bar',
    '/foo',
    '..\\foo',
    '.\\foo',
  ]
  t.plan(relativePaths.length + nonRelativePaths.length)
  const posix = path.posix
  for (const yes of relativePaths) {
    t.true(
      isExplicitlyRelative(yes, posix),
      `${yes} should be explicitly relative`
    )
  }
  for (const no of nonRelativePaths) {
    t.false(
      isExplicitlyRelative(no, posix),
      `${no} should not be explicitly relative`
    )
  }
})

test('isExplicitlyRelative - Windows', (t) => {
  const relativePaths = [
    '.',
    '..',
    '.\\foo',
    '..\\foo',
    '.\\..\\foo',
    '.\\.\\..\\foo',
    // Windows accepts forward slashes too
    './foo',
    '../foo',
    '.\\../foo',
  ]
  const nonRelativePaths = [
    'foo',
    'foo\\..\\bar',
    '..foo',
    '.foo\\bar',
    'C:\\foo',
    '\\\\server\\share',
  ]
  t.plan(relativePaths.length + nonRelativePaths.length)
  const win32 = path.win32
  for (const yes of relativePaths) {
    t.true(
      isExplicitlyRelative(yes, win32),
      `"${yes}" should be explicitly relative`
    )
  }
  for (const no of nonRelativePaths) {
    t.false(
      isExplicitlyRelative(no, win32),
      `"${no}" should not be explicitly relative`
    )
  }
})
