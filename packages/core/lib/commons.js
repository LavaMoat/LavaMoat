/**
 * Manually vendored subset of SES's src/commons.js, limited to the needs of
 * transforms.js and get-source-url.js. Keep these helpers in sync with SES when
 * updating the transforms. Inlined by scripts/bundle-ses-transforms.js.
 */
/* eslint no-unused-vars: off -- Declarations are consumed by the inlined SES sources. */
const { RegExp: FERAL_REG_EXP, SyntaxError } = globalThis
const {
  freeze,
  seal,
  defineProperties,
  defineProperty,
  getOwnPropertyDescriptors,
} = Object
const { apply, ownKeys } = Reflect
const uncurryThis = (fn) => (thisArg, ...args) => apply(fn, thisArg, args)
const regexpPrototype = FERAL_REG_EXP.prototype
const regexpExec = uncurryThis(regexpPrototype.exec)
const regexpReplace = uncurryThis(regexpPrototype[Symbol.replace])
const regexpSearch = uncurryThis(regexpPrototype[Symbol.search])
const stringSlice = uncurryThis(String.prototype.slice)
const stringSplit = uncurryThis(String.prototype.split)

const regexpDescriptors = getOwnPropertyDescriptors(regexpPrototype)
for (const key of ownKeys(regexpDescriptors)) {
  const desc = regexpDescriptors[key]
  desc.configurable = false
  if (desc.writable) desc.writable = false
}
defineProperty(regexpDescriptors, 'constructor', {
  value: undefined,
  enumerable: false,
  configurable: false,
  writable: false,
})
const sealRegexp = (regexp) =>
  seal(defineProperties(regexp, regexpDescriptors))
const freezeRegexp = (regexp) =>
  freeze(defineProperties(regexp, regexpDescriptors))
