/**
 * Utility functions for working with LavaMoat policies.
 *
 * @packageDocumentation
 */

import { z } from 'zod'
import { lavaMoatPolicySchema } from './policy-schema.js'
import type { LavaMoatPolicy } from './types.js'

/**
 * Asserts that `allegedPolicy` is a valid LavaMoat policy.
 *
 * @privateRemarks
 * This function _must_ be defined using a function declaration due to
 * TypeScript's quirks around `asserts`-style type guards.
 * @param allegedPolicy Alleged LavaMoat policy to validate
 * @throws {z.ZodError} If `allegedPolicy` is not a valid LavaMoat policy.
 * @see {@link isLavaMoatPolicy} for a type guard
 * @see {@link validateLavaMoatPolicy} for a validation function that returns an
 *   error message if invalid
 * @see {@link https://zod.dev/error-formatting}
 */
export function assertLavaMoatPolicy(
  allegedPolicy: unknown
): asserts allegedPolicy is LavaMoatPolicy {
  lavaMoatPolicySchema.parse(allegedPolicy)
}

/**
 * Type guard for a {@link LavaMoatPolicy LavaMoat policy}
 *
 * @param allegedPolicy Alleged LavaMoat policy to validate
 * @returns `true` if `allegedPolicy` is a valid LavaMoat policy, `false`
 *   otherwise
 * @see {@link validateLavaMoatPolicy} for a validation function that returns
 *   an error message if invalid
 * @see {@link assertLavaMoatPolicy} for an assertion
 */
export const isLavaMoatPolicy = (
  allegedPolicy: unknown
): allegedPolicy is LavaMoatPolicy =>
  lavaMoatPolicySchema.safeParse(allegedPolicy).success

/**
 * Validate an alleged LavaMoat policy, returning a safe-parsing result.
 *
 * The result differs from {@link z.safeParse()} in that the error message is
 * formatted using the provided formatter (or {@link z.prettifyError} if not
 * provided).
 *
 * @remarks
 * Does not return the original `ZodError`!
 * @param allegedPolicy Alleged LavaMoat policy to validate
 * @returns Parsing result
 * @see {@link isLavaMoatPolicy} for a type guard
 * @see {@link assertLavaMoatPolicy} for an assertion
 */
export const validateLavaMoatPolicy =
  lavaMoatPolicySchema.safeParse.bind(lavaMoatPolicySchema)

/**
 * Formatter for {@link validateLavaMoatPolicy} errors
 */
export type ValidateLavaMoatPolicyFormatter = <T>(
  error: z.ZodError<T>
) => string

/**
 * Re-exported for {@link ValidateLavaMoatPolicyFormatter}
 */
export type { ZodError } from 'zod'

/**
 * Converts {@link lavaMoatPolicySchema} to a JSON Schema (version 2020-12)
 *
 * @returns JSON Schema _object_ (not a _string_!)
 */
export const createLavaMoatPolicyJSONSchema = () =>
  z.toJSONSchema(lavaMoatPolicySchema)
