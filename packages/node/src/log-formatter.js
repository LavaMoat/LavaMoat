/**
 * Custom formatter for Loggerr which doesn't trim multiline messages.
 *
 * @packageDocumentation
 */

import { inspect } from 'node:util'
import chalk from 'chalk'
import { chevron, fatal, hazard, info, note } from './format.js'

export function createFormatter() {
  const opts = /** @type {const} */ ({
    colors: true,
    levels: {
      emergency: fatal,
      alert: fatal,
      critical: fatal,
      error: fatal,
      warning: hazard,
      notice: hazard,
      info: info,
      debug: note,
    },
    errorLevels: new Set(['error', 'critical', 'alert', 'emergency']),
  })

  /**
   * @param {Date} _date
   * @param {keyof typeof opts.levels} level
   * @param {Record<string, any>} data
   * @returns {string}
   */
  return (_date, level, data) => {
    const prefix = opts.levels[level]

    /** @type {string[]} */
    let lines = data.msg.split('\n')
    const firstLine = lines.shift()

    // display stack trace for errors levels
    if (opts.errorLevels.has(level) && 'err' in data && data.err?.stack) {
      // Remove multi-line message from stack
      const stack = /** @type {string} */ (
        data.err.stack.replace(data.msg, firstLine)
      )
      const stackLines = stack.split('\n')
      const firstStackLine = /** @type {string} */ (stackLines.shift())
      lines = [
        ...lines,
        '',
        chalk.red.bold('Exception:'),
        firstStackLine,
        ...stackLines.map((line) => chalk.dim(line)),
      ]
    }

    // dim and trim all but first line
    // lines = lines.map((s) => chalk.grey(s))
    const finallines = [`${prefix} ${firstLine}`, ...lines].join('\n')

    // format details
    const details = Object.keys(data).reduce((str, key) => {
      // dont display the message or error in details
      if (key !== 'msg' && key !== 'err' && data[key] !== undefined) {
        str += `\n  ${chevron} ${key}: ${inspect(data[key], { colors: true })}`
      }
      return str
    }, '')

    return `${finallines} ${details}\n`
  }
}
