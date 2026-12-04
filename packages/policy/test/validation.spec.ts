import {
  assertLavaMoatPolicy,
  createLavaMoatPolicyJSONSchema,
  isLavaMoatPolicy,
  validateLavaMoatPolicy,
} from '@lavamoat/policy/validation.js'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { corpus, loadFixture } from './load-fixture.ts'

const validPolicy = loadFixture('valid/full.json')
const validPolicyNoRoot = loadFixture('valid/no-root.json')
const invalidPolicy = loadFixture('invalid/missing-resources.json')
const invalidCanonicalNamePolicy = loadFixture(
  'invalid/resource-name-not-canonical.json'
)
const invalidPackageCanonicalNamePolicy = loadFixture(
  'invalid/package-name-not-canonical.json'
)
const invalidGlobalWriteDotPolicy = loadFixture(
  'invalid/global-write-with-dot.json'
)
const invalidEmptyResourceNamePolicy = loadFixture(
  'invalid/resource-name-empty.json'
)
const invalidEmptyIncludeNamePolicy = loadFixture(
  'invalid/include-name-empty.json'
)
const invalidEmptyIncludeLocationPolicy = loadFixture(
  'invalid/include-location-empty.json'
)
const invalidEmptyIncludeModulePolicy = loadFixture(
  'invalid/include-modules-empty-string.json'
)

describe('isLavaMoatPolicy()', () => {
  it('returns true for valid policy', () => {
    assert.equal(isLavaMoatPolicy(validPolicy), true)
  })

  it('returns true for valid policy with no root property', () => {
    assert.equal(isLavaMoatPolicy(validPolicyNoRoot), true)
  })

  it('returns false for invalid policy', () => {
    assert.equal(isLavaMoatPolicy(invalidPolicy), false)
  })

  it('returns false for invalid canonical name in resources', () => {
    assert.equal(isLavaMoatPolicy(invalidCanonicalNamePolicy), false)
  })

  it('returns false for invalid canonical name in packages', () => {
    assert.equal(isLavaMoatPolicy(invalidPackageCanonicalNamePolicy), false)
  })

  it('returns false for global property with dot and value write', () => {
    assert.equal(isLavaMoatPolicy(invalidGlobalWriteDotPolicy), false)
  })

  it('returns false when a resource name is empty', () => {
    assert.equal(isLavaMoatPolicy(invalidEmptyResourceNamePolicy), false)
  })

  it('returns false when an include.name is empty', () => {
    assert.equal(isLavaMoatPolicy(invalidEmptyIncludeNamePolicy), false)
  })

  it('returns false when an include.location is empty', () => {
    assert.equal(isLavaMoatPolicy(invalidEmptyIncludeLocationPolicy), false)
  })

  it('returns false when an include.modules contains an empty string', () => {
    assert.equal(isLavaMoatPolicy(invalidEmptyIncludeModulePolicy), false)
  })

  for (const { title, policy, valid } of corpus()) {
    it(`returns ${valid} for ${title}`, () => {
      assert.equal(isLavaMoatPolicy(policy), valid)
    })
  }
})

describe('validateLavaMoatPolicy()', () => {
  describe('when provided a policy with extra properties', () => {
    it('returns an error', () => {
      const policyWithExtra = Object.assign({}, validPolicy, {
        extraneous: 'should be rejected',
      })
      const result = validateLavaMoatPolicy(policyWithExtra)
      assert.equal(result.success, false)
    })
  })

  it('validates global property with dot and value write', () => {
    const result = validateLavaMoatPolicy(invalidGlobalWriteDotPolicy)
    assert.equal(result.success, false)
    assert.equal(
      result.message,
      '✖ Writable properties of globals are currently unsupported\n  → at resources.foo.globals["foo.bar"]'
    )
  })

  for (const { title, policy, valid } of corpus()) {
    it(`validates policy ${title} as ${valid ? 'valid' : 'invalid'}`, () => {
      assert.equal(validateLavaMoatPolicy(policy).success, valid)
    })
  }

  describe('accepts a custom formatter', () => {
    it('formats errors with the custom formatter', () => {
      const result = validateLavaMoatPolicy(invalidPolicy, (error) =>
        error.issues.map(() => `goats, chickens, and sheep`).join('\n')
      )
      assert.equal(result.success, false)
      assert.equal(result.message, 'goats, chickens, and sheep')
    })

    it('defaults to the default formatter', () => {
      const result = validateLavaMoatPolicy(invalidPolicy)
      assert.equal(result.success, false)
      assert.equal(
        result.message,
        '✖ "resources" must be a record of canonical names to resource policy objects\n  → at resources'
      )
    })
  })
})

describe('assertLavaMoatPolicy()', () => {
  describe('when provided a valid policy', () => {
    it('does not throw', () => {
      assert.doesNotThrow(() => assertLavaMoatPolicy(validPolicy))
    })

    it('does not throw for valid policy with no root property', () => {
      assert.doesNotThrow(() => assertLavaMoatPolicy(validPolicyNoRoot))
    })

    describe('when provided an invalid policy', () => {
      it('throws', () => {
        assert.throws(() => assertLavaMoatPolicy(invalidPolicy))
      })

      it('throws when provided an invalid canonical name in resources', () => {
        assert.throws(() => assertLavaMoatPolicy(invalidCanonicalNamePolicy))
      })

      it('throws when provided an invalid canonical name in packages', () => {
        assert.throws(() =>
          assertLavaMoatPolicy(invalidPackageCanonicalNamePolicy)
        )
      })

      it('throws when provided a global property with dot and value write', () => {
        assert.throws(() => assertLavaMoatPolicy(invalidGlobalWriteDotPolicy))
      })
    })

    for (const { title, policy, valid } of corpus()) {
      it(`asserts policy ${title} is ${valid ? 'valid' : 'invalid'}`, () => {
        if (valid) {
          assert.doesNotThrow(() => assertLavaMoatPolicy(policy))
        } else {
          assert.throws(() => assertLavaMoatPolicy(policy))
        }
      })
    }
  })
})

describe('createLavaMoatPolicyJSONSchema()', () => {
  it('returns a valid JSON schema [snapshot]', (t) => {
    const schema = createLavaMoatPolicyJSONSchema()
    t.assert.snapshot(schema)
  })
})
