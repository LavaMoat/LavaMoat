import {
  lavaMoatPolicySchema,
  packagePolicySchema,
  resourcePolicySchema,
  resourcesSchema,
  ROOT,
} from '@lavamoat/policy/schema.js'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { z } from 'zod'
import {
  keysOfRecord,
  loadFixture,
  loadFixtureFragment,
} from './load-fixture.ts'

describe('schemas', () => {
  describe('custom errors', () => {
    describe('packagePolicySchema', () => {
      it('returns a custom error for invalid key', () => {
        const packages = loadFixtureFragment(
          'invalid/package-name-not-canonical.json',
          'resources',
          'foo',
          'packages'
        )
        const [resource = ''] = keysOfRecord(packages)
        const result = packagePolicySchema.safeParse(packages)
        assert.equal(result.success, false)
        assert.equal(
          z.flattenError(result.error).fieldErrors[resource]?.[0],
          `Package policy contains invalid key; must be a canonical name: one or more package names delimited by ">" (or string literal "${ROOT}")`
        )
      })

      it('returns an error for the wrong type', () => {
        const result = packagePolicySchema.safeParse('not a record')
        assert.equal(result.success, false)
        assert.equal(
          z.flattenError(result.error).formErrors[0],
          'Package policy must be a record of canonical names to boolean values'
        )
      })

      it('returns an error for a invalid value', () => {
        const result = packagePolicySchema.safeParse(
          loadFixtureFragment(
            'invalid/package-value-not-boolean.json',
            'resources',
            'foo',
            'packages'
          )
        )
        assert.equal(result.success, false)
        assert.equal(
          z.flattenError(result.error).fieldErrors['foo']?.[0],
          'Invalid package policy value; must be a boolean'
        )
      })
    })

    describe('resourcesSchema', () => {
      it('returns a custom error for invalid key', () => {
        const resources = loadFixtureFragment(
          'invalid/resource-name-not-canonical.json',
          'resources'
        )
        const [resource = ''] = keysOfRecord(resources)
        const result = resourcesSchema.safeParse(resources)
        assert.equal(result.success, false)
        assert.equal(
          z.flattenError(result.error).fieldErrors[resource]?.[0],
          `"resources" contains invalid key; must be a canonical name: one or more package names delimited by ">" (or string literal "${ROOT}")`
        )
      })

      it('returns an error for the wrong type', () => {
        const result = resourcesSchema.safeParse('not a record')
        assert.equal(result.success, false)
        assert.equal(
          z.flattenError(result.error).formErrors[0],
          '"resources" must be a record of canonical names to resource policy objects'
        )
      })
    })

    describe('resourcePolicySchema', () => {
      it('returns a custom error for unrecognized keys', () => {
        const result = resourcePolicySchema.safeParse(
          loadFixtureFragment(
            'invalid/resource-policy-unrecognized-keys.json',
            'resources',
            'foo'
          )
        )
        assert.equal(result.success, false)
        assert.equal(
          z.flattenError(result.error).formErrors[0],
          'Resource policy contains unrecognized keys: "bar", "baz"'
        )
      })
      it('returns a custom error for single unrecognized key', () => {
        const result = resourcePolicySchema.safeParse(
          loadFixtureFragment(
            'invalid/resource-policy-unrecognized-key.json',
            'resources',
            'foo'
          )
        )
        assert.equal(result.success, false)
        assert.equal(
          z.flattenError(result.error).formErrors[0],
          'Resource policy contains unrecognized key: "bar"'
        )
      })
    })

    describe('lavaMoatPolicySchema', () => {
      it('returns a custom error [snapshot]', (t) => {
        const result = lavaMoatPolicySchema.safeParse(
          loadFixture('invalid/multiple-errors.json')
        )
        assert.equal(result.success, false)
        t.assert.snapshot(z.prettifyError(result.error))
      })
    })
  })
})
