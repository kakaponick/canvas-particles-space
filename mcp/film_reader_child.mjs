// The process films are read in (film_reader.mjs): it calls the export of the bundle beside it that a message names
// and sends back what that gives, or the message of what it throws.
import process from 'node:process'
import * as reading from './reading.mjs'

process.on('message', ({ id, call, args }) => {
  try {
    process.send({ id, value: reading[call](...args) ?? null })
  } catch (error) {
    process.send({ id, error: error instanceof Error ? error.message : String(error) })
  }
})
