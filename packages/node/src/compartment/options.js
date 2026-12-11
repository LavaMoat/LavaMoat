/**
 * Provides {@link DEFAULT_ENDO_OPTIONS}
 *
 * @packageDocumentation
 */

import { defaultParserForLanguage } from '@endo/compartment-mapper/import-parsers.js'
import { NATIVE_PARSER_FILE_EXT, NATIVE_PARSER_NAME } from '../constants.js'
import parseNative from './parse-native.js'
import parseUnsupportedTs, {
  UNSUPPORTED_TS_LANGUAGE,
} from './parse-unsupported-ts.js'
import { MTS_LANGUAGE, CJS_LANGUAGE } from '@endo/parser-pipeline'

/**
 * @import {
 *   CaptureLiteOptions,
 *   MapNodeModulesOptions
 * } from '@endo/compartment-mapper'
 * @import {ExecuteOptions} from '../types.js'
 */

const { freeze } = Object

/**
 * Common options for `@endo/compartment-mapper` functions
 *
 * @satisfies {CaptureLiteOptions | ExecuteOptions}
 */
export const DEFAULT_ENDO_OPTIONS = freeze(
  /** @type {const} */ ({
    globals: globalThis,
    parserForLanguage: {
      ...defaultParserForLanguage,
      [NATIVE_PARSER_NAME]: parseNative,
      [UNSUPPORTED_TS_LANGUAGE]: parseUnsupportedTs,
    },
    languageForExtension: {
      [NATIVE_PARSER_FILE_EXT]: NATIVE_PARSER_NAME,
      /**
       * This makes extensionless files default to CommonJS.
       */
      '': CJS_LANGUAGE,
      /**
       * TypeScript is refused unless a package is _outside_ of `node_modules`;
       * see {@link WORKSPACE_LANGUAGE_FOR_EXTENSION}.
       *
       * Note that an unmapped extension falls back to a language of the same
       * name, and `mts` is a real language (it strips types), so `mts` must be
       * mapped explicitly or it would be parsed everywhere.
       */
      ts: UNSUPPORTED_TS_LANGUAGE,
      mts: UNSUPPORTED_TS_LANGUAGE,
    },
  })
)

/**
 * Extension-to-language mappings which only apply to packages that do _not_
 * live under `node_modules`.
 *
 * This is how we mimic Node.js, which refuses to strip types from TypeScript
 * files under `node_modules`. Passed to `mapNodeModules()` as
 * `workspaceLanguageForExtension`; it overrides the entries in
 * {@link DEFAULT_ENDO_OPTIONS}.
 *
 * Only ESM is supported; CommonJS TypeScript (`.cts`) is not.
 *
 * @satisfies {MapNodeModulesOptions['workspaceLanguageForExtension']}
 */
export const WORKSPACE_LANGUAGE_FOR_EXTENSION = freeze(
  /** @type {const} */ ({
    ts: MTS_LANGUAGE,
    mts: MTS_LANGUAGE,
  })
)
