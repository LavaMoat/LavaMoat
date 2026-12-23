/** @typedef {import('webpack').sources.Source} Source */

require('ses')

const {
  sources: { ConcatSource },
} = require('webpack')
const {
  needsTransform,
  applyReplaceTransforms,
  SES_TRANSFORMS,
} = require('./sourceTransforms')
const diag = require('./diagnostics')
const fs = require('node:fs')
const q = JSON.stringify

// Use Function from SES to validate the wrapped source code instead of just the native Function
const compartmentFunction = new Compartment().globalThis.Function

/**
 * Flags enabling runtime features based on webpack's runtime requirements.
 * Using this decouples the concept of runtime requirements from wrapper.
 *
 * @typedef {object} RuntimeFlags
 * @property {boolean} [thisAsExports]
 */
/**
 * @typedef {object} WrappingInput
 * @property {Source} source
 * @property {string} id
 * @property {string[] | Set<string>} runtimeKit
 * @property {string} evalKitFunctionName
 * @property {boolean} [runChecks]
 * @property {RuntimeFlags} [runtimeFlags]
 */

const {
  NAME_globalThis,
  NAME_scopeTerminator,
  NAME_runtimeHandler,
} = require('../ENUM.json')

/**
 * @param {WrappingInput} params
 * @returns {{
 *   wrappedSource: Source
 *   sourceChanged: boolean
 * }}
 */
exports.wrapper = function wrapper({
  source,
  id,
  runtimeKit,
  evalKitFunctionName,
  runChecks = true,
  runtimeFlags = {},
}) {
  const runtimeKitArray = Array.from(runtimeKit)

  const sourceString = source.source().toString()

  let transformedSource = source
  let sourceChanged = false
  if (needsTransform(sourceString)) {
    transformedSource = applyReplaceTransforms(
      source,
      sourceString,
      SES_TRANSFORMS
    )
    sourceChanged = true
  }

  // This adds support for mapping `this` to `exports` or `module.exports` if webpack detected it's necessary
  let optionalBinding = ''

  if (runtimeFlags.thisAsExports) {
    if (runtimeKitArray.includes('exports')) {
      optionalBinding = '.bind(exports)'
    } else if (runtimeKitArray.includes('module')) {
      optionalBinding = '.bind(module.exports)'
    }
  }

  // TODO: Consider: We could save some bytes by merging scopeTerminator and runtimeHandler, but then runtime calls would go through a proxy, which is slower. Merging runtimeKit with globalThis would also be problematic.

  // return NO-OP if runtime didn't produce a scope terminator

  // Here we triple backflip using `with` statements to create a restricted scope chain to construct an isolated strict fn that wraps the module source.
  // In similar manner to: https://github.com/endojs/endo/blob/master/packages/ses/src/make-evaluate.js#L92-L107

  const before = `(function(){
     if (!this.${NAME_scopeTerminator}) return ()=>{};
     with (this.${NAME_scopeTerminator}) {
      with (this.${NAME_runtimeHandler}) {
      with (this.${NAME_globalThis}) {
        return function() { 'use strict';
`

  const after = `
        };
      }
    }
    }
}).call(${evalKitFunctionName}(${q(id)}, { ${runtimeKitArray.join(
    ','
  )}}))${optionalBinding}()`
  if (runChecks) {
    validateSource(
      sourceChanged ? transformedSource.source().toString() : sourceString
    )
  }
  return {
    wrappedSource: new ConcatSource(before, transformedSource, after),
    sourceChanged,
  }
}

/**
 * Validates the source by creating a Function from it
 *
 * @param {string} source
 */
function validateSource(source) {
  const validityFlag = 'E_VALIDATION' + Math.random().toFixed(10)
  // If wrapping results with invalid JS, webpack may not report that at later stages
  // or we might get an error complaining about with in strict mode even if the issue is mismatching curlies
  try {
    // This used to be
    // Function(`{throw "${validityFlag}"};;` + source)()
    // but function constructor should suffice to report parsing errors
    compartmentFunction(source)
  } catch (e) {
    diag.run(2, () => {
      fs.writeFileSync(
        validityFlag + '.js',
        source +
          `
/*
${e}
*/
        `
      )
    })
    throw Error(validityFlag + ': wrapped module is not valid JS\n' + e)
  }
}
