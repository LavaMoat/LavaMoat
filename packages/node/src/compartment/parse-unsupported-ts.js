/**
 * Provides {@link parseUnsupportedTs}, a "parser" which exists only to refuse
 * TypeScript files that Node.js would refuse.
 *
 * Node.js will not strip types from files under `node_modules` (see
 * `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`), because packages are expected
 * to publish plain JavaScript. `@lavamoat/node` mimics that behavior.
 *
 * The restriction is expressed _in the compartment map_ rather than in a
 * parser: `.ts` and `.mts` files map to {@link UNSUPPORTED_TS_LANGUAGE} by
 * default, and only packages _outside_ of `node_modules` get remapped to the
 * type-stripping language (via `@endo/compartment-mapper`'s
 * `workspaceLanguageForExtension` option). See `./options.js`.
 *
 * @packageDocumentation
 */

import { fileURLToPath } from 'node:url'
import { UnsupportedTypeStrippingError } from '../error.js'
import { hrPath } from '../format.js'

const { freeze } = Object

/**
 * @import {
 *   ParseFn,
 *   ParserImplementation
 * } from '@endo/compartment-mapper'
 */

/**
 * Name of the "language" assigned to TypeScript files which must not be parsed.
 */
export const UNSUPPORTED_TS_LANGUAGE = 'unsupported-ts'

/**
 * Options for {@link makeUnsupportedTsParser}
 *
 * @typedef MakeUnsupportedTsParserOptions
 * @property {(location: string) => void} [onRefuse] Called with the `file:` URL
 *   of each refused module, just before the error is thrown. Endo may defer the
 *   thrown error (and policy generation never executes the deferred
 *   placeholder), so this is the reliable way to learn about refusals.
 */

/**
 * Creates a parser which refuses to parse anything, always.
 *
 * @param {MakeUnsupportedTsParserOptions} [options]
 * @returns {ParserImplementation}
 */
export const makeUnsupportedTsParser = ({ onRefuse } = {}) => {
  /** @type {ParseFn} */
  const parseUnsupportedTs = (_bytes, _specifier, location) => {
    onRefuse?.(location)
    throw new UnsupportedTypeStrippingError(
      `Stripping types is currently unsupported for files under ${hrPath('node_modules')}, like ${hrPath(fileURLToPath(location))}`
    )
  }

  parseUnsupportedTs.isSyncParser = true

  return freeze({
    parse: parseUnsupportedTs,
    heuristicImports: false,
    synchronous: true,
  })
}

/**
 * Parser for TypeScript files under `node_modules`; it always throws.
 *
 * @type {ParserImplementation}
 */
export default makeUnsupportedTsParser()
