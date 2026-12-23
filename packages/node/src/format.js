/**
 * Formatting utilities
 *
 * @packageDocumentation
 */

import chalk from 'chalk'
import nodePath from 'node:path'
import { stripVTControlCharacters as stripAnsi } from 'node:util'
import { toKeypath, toPath } from './util.js'

export { stripAnsi }

/**
 * @import {ZodError} from '@lavamoat/policy'
 * @import {ChalkFunction} from 'chalk'
 */

/**
 * Colorizes a string based on a delimiter.
 *
 * Strings containing escapes will have those escapes stripped first
 *
 * @param {string} value
 * @param {{
 *   delimiter?: string
 *   color?: ChalkFunction
 *   delimiterColor?: ChalkFunction
 * }} [options]
 * @returns {string} Colorized string
 */

export const colorSplit = (
  value,
  {
    delimiter = '>',
    color = chalk.whiteBright,
    delimiterColor = chalk.gray,
  } = {}
) =>
  stripAnsi(value)
    .split(delimiter)
    .map((part) => color(part))
    .join(delimiterColor(delimiter))

/**
 * Returns `true` if the path _begins_ with a `.` or `..` segment (e.g.,
 * `./foo`, `../foo`, or `./../foo`), meaning it is already unambiguously
 * relative and needs no `./` prefix.
 *
 * A segment merely _starting_ with dots (e.g., `..foo`) does not count.
 *
 * @param {string} filepath Path to test
 * @param {Pick<typeof nodePath, 'sep'>} [pathModule] Path implementation
 *   (defaults to the current platform's); a Windows implementation also accepts
 *   `/` as a separator
 * @returns {boolean}
 */
export const isExplicitlyRelative = (filepath, pathModule = nodePath) => {
  const sep = pathModule.sep.replace('\\', '\\\\')
  const EXPLICIT_RELATIVE = new RegExp(`^\\.{1,2}(?:${sep}|/|$)`)
  return EXPLICIT_RELATIVE.test(filepath)
}

/**
 * Given a filepath, displays it as relative or absolute depending on which is
 * fewer characters. Ergo, the "human-readable" path.
 *
 * If relative to the current directory, it will be prefixed with `./`.
 *
 * Path delimiters are platform-aware.
 *
 * @param {string | URL} filepath Path to display
 * @param {boolean} [colorOnly] If true, only color the path; don't optimize for
 *   length
 * @returns {string} Human-readable path
 */
export const hrPath = (filepath, colorOnly) => {
  filepath = toPath(filepath)
  if (!colorOnly) {
    if (nodePath.isAbsolute(filepath)) {
      const relativePath = nodePath.relative(process.cwd(), filepath)
      if (relativePath.length < filepath.length) {
        filepath = isExplicitlyRelative(relativePath)
          ? relativePath
          : `.${nodePath.sep}${relativePath}`
      }
    } else {
      const absolutePath = nodePath.resolve(filepath)
      if (absolutePath.length < filepath.length) {
        filepath = absolutePath
      } else {
        filepath = isExplicitlyRelative(filepath)
          ? filepath
          : `.${nodePath.sep}${filepath}`
      }
    }
  }
  return colorSplit(
    colorSplit(filepath, {
      delimiter: nodePath.sep,
      color: chalk.greenBright,
      delimiterColor: chalk.green,
    }),
    { delimiter: ':', color: chalk.greenBright, delimiterColor: chalk.green }
  )
}

/**
 * For display of package names or canonical names.
 *
 * @param {string} name
 * @returns {string}
 */
export const hrLabel = (name, dim = false) =>
  colorSplit(name, {
    delimiter: '>',
    color: dim ? chalk.magentaBright.dim : chalk.magentaBright,
    delimiterColor: dim ? chalk.magenta.dim : chalk.magenta,
  })

/**
 * Formats "code"; use when referring to code or configuration
 *
 * @param {string} value
 * @returns {string}
 */
export const hrCode = chalk.cyan.bold

/**
 * Formats a success symbol.
 *
 * @returns {string}
 */

export const success = chalk.greenBright.bold('✓')

/**
 * Formats an "action" message.
 *
 * @returns {string}
 */
export const action = chalk.bold

/**
 * Formats a string for emphasis.
 */
export const emphasis = chalk.italic

/**
 * Formats a string for deemphasis.
 */
export const deemphasis = chalk.dim

/**
 * Array of spinner characters.
 */
export const spinnerChars = ['◰', '◳', '◲', '◱']

/**
 * Formats a spinner.
 *
 * @returns {string}
 */
export const spinner = chalk.magentaBright.bold

/**
 * Formats a hazard symbol.
 *
 * @returns {string}
 */
export const hazard = chalk.yellowBright.bold('⚠')

/**
 * Formats an error symbol.
 *
 * @returns {string}
 */
export const fatal = chalk.redBright.bold('✖')

/**
 * Formats an info symbol.
 *
 * @returns {string}
 */
export const info = chalk.blueBright.bold('ℹ')

/**
 * Formats a chevron symbol.
 *
 * @returns {string}
 */
export const chevron = chalk.blackBright('›')

/**
 * Formats a debug symbol.
 *
 * @returns {string}
 */
export const note = chalk.grey.bold('■')

/**
 * Clears the current line.
 *
 * @returns {void}
 */
export const clearLine = () => {
  process.stderr.write('\r\x1b[2K')
}

/**
 * Formats a duration in seconds as a human-readable string.
 *
 * @param {number} duration Duration in ms
 * @returns {string} Human-readable duration in seconds
 */
export const seconds = (duration) => `${hrCode(`~${duration.toFixed(2)}`)}`

/**
 * Prettifies a Zod error.
 *
 * Used by {@link assertLavaMoatPolicy}
 *
 * @param {ZodError} error Zod error to prettify
 * @returns {string} Prettified error message
 */
export const prettifyZodError = ({ issues: errorIssues }) => {
  const issues = errorIssues.toSorted(
    (a, b) => (a.path ?? []).length - (b.path ?? []).length
  )

  return issues
    .reduce((acc, { message, path }) => {
      acc = [...acc, `  ${chevron} ${message}`]
      return path.length
        ? [...acc, `    ${chevron} at ${hrCode(toKeypath(path.map(String)))}`]
        : acc
    }, /** @type {string[]} */ ([]))
    .join('\n')
}
