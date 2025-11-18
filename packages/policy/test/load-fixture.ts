/**
 * Helpers for loading on-disk policy fixtures from `test/fixture/`.
 *
 * Layout:
 *
 * - `fixture/policy-*.json` — a corpus of real-world-ish policies, discovered
 *   automatically via {@link corpus}.
 * - `fixture/valid/*.json` — small, hand-written policies that must validate.
 * - `fixture/invalid/*.json` — small, hand-written policies that must _not_
 *   validate; each is named for the defect it demonstrates.
 *
 * Every fixture is read and parsed at most once per process (test files run in
 * their own process under `node --test`, so the cache is per-file), then
 * deep-frozen so that one test cannot poison another by mutating a shared
 * object.
 *
 * @packageDocumentation
 */

import fs from 'node:fs'
import path from 'node:path'

const FIXTURE_DIR = path.join(import.meta.dirname, 'fixture')

const cache = new Map<string, unknown>()

/**
 * Type guard for a non-null object
 *
 * @param value Anything
 * @returns `true` if
 */
const isRecord = (value: unknown): value is Record<PropertyKey, unknown> =>
  typeof value === 'object' && value !== null

/**
 * Deeply freezes an object
 *
 * @param value Value to deep freeze
 * @returns
 */
const deepFreeze = <T>(value: T): Readonly<T> => {
  if ((isRecord(value) || Array.isArray(value)) && !Object.isFrozen(value)) {
    Object.freeze(value)
    Object.values(value).forEach(deepFreeze)
  }
  return value
}

/**
 * Loads (and caches) a JSON fixture.
 *
 * Fixture data is cached so it is unsafe to mutate; hence we use
 * {@link deepFreeze} on the returned value.
 *
 * @example
 *
 * ```ts
 * const policy = loadFixture('invalid/missing-resources.json')
 * ```
 *
 * @param name Path relative to `test/fixture/`, including the `.json` extension
 * @returns The parsed, deep-frozen JSON value
 */
export const loadFixture = (name: string): unknown => {
  const filepath = path.join(FIXTURE_DIR, name)
  if (!cache.has(filepath)) {
    cache.set(
      filepath,
      deepFreeze(JSON.parse(fs.readFileSync(filepath, 'utf8')) as unknown)
    )
  }
  return cache.get(filepath)
}

/**
 * Loads a fixture and drills into it, so a test can grab just the fragment of a
 * policy it cares about (e.g. the `packages` of a single resource).
 *
 * @example
 *
 * ```ts
 * const packages = loadFixtureFragment(
 *   'invalid/package-name-not-canonical.json',
 *   'resources',
 *   'foo',
 *   'packages'
 * )
 * ```
 *
 * @param name Path relative to `test/fixture/`
 * @param keys Property path to select
 * @returns The selected value
 * @throws {ReferenceError} If any step of the path does not exist
 */
export const loadFixtureFragment = (
  name: string,
  ...keys: string[]
): unknown => {
  let current = loadFixture(name)
  for (const key of keys) {
    if (!isRecord(current) || !Object.hasOwn(current, key)) {
      throw new ReferenceError(`Fixture ${name} has no path ${keys.join('.')}`)
    }
    current = current[key]
  }
  return current
}

/**
 * Returns the own enumerable keys of a fixture fragment; handy for asserting on
 * error paths without repeating a fixture's key literals in the test.
 *
 * @param value A fragment returned from {@link loadFixtureFragment}
 * @returns The keys, or an empty array if `value` is not an object
 */
export const keysOfRecord = (value: unknown): string[] =>
  isRecord(value) ? Object.keys(value) : []

/**
 * A corpus fixture and whether it is expected to be a valid policy.
 */
export interface CorpusEntry {
  /** Path relative to the cwd; suitable for test titles */
  title: string
  /** Parsed, deep-frozen policy */
  policy: unknown
  /** Whether the policy is expected to pass validation */
  valid: boolean
}

/**
 * All `fixture/policy-*.json` files, loaded (and cached) on first use.
 */
export const corpus = (): CorpusEntry[] =>
  fs
    .readdirSync(FIXTURE_DIR, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /^policy-.+\.json$/.test(entry.name))
    .map(({ name }) => ({
      title: path.relative(import.meta.dirname, path.join(FIXTURE_DIR, name)),
      policy: loadFixture(name),
      valid: !name.endsWith('.invalid.json'),
    }))
