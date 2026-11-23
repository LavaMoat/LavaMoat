/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Types shared by `@lavamoat/core` modules.
 *
 * Not exposed through the package `exports` map, but the emitted declarations
 * of public modules (e.g. `endowments-toolkit`) import from here, so nothing in
 * this file may carry the TSDoc internal tag: `stripInternal` would empty the
 * emitted file and leave consumers with unresolved types.
 *
 * @packageDocumentation
 */

/**
 * Callback used by `wrapFunctionConstructor`.
 *
 * Given context object `context`, returns `true` if a function being wrapped
 * (not shown) should be called with a provided context (also not shown).
 *
 * @param context Usually a `globalThis`
 */
export type ContextTestFn = (context: object) => boolean

/**
 * A function _or_ a constructor.
 *
 * @privateRemarks
 * I'm not entirely sure why `Function` does not satisfy one of the first two
 * union members, but it has to be here.
 */
export type SomeFunction =
  | (new (...args: any[]) => any)
  | ((...args: any[]) => any)
  // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
  | Function

/**
 * The parameters of a {@link SomeFunction}.
 *
 * @template T Function or constructor
 */
export type SomeParameters<T extends SomeFunction> = T extends new (
  ...args: any[]
) => any
  ? ConstructorParameters<T>
  : T extends (...args: any[]) => any
    ? Parameters<T>
    : never
