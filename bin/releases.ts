import 'reflect-metadata'
import { Ignitor } from '@adonisjs/core'
import { parseArgs } from 'node:util'

const { values } = parseArgs({
  options: { apply: { type: 'boolean' }, refresh: { type: 'boolean' } },
})
const root = new URL('../', import.meta.url)
const app = new Ignitor(root, {
  importer: (path) => import(path.startsWith('.') ? new URL(path, root).href : path),
}).createApp('console')
app.booting(async () => {
  await import('#start/env')
})
try {
  await app.init()
  await app.boot()
  await app.start(async () => {
    const { check } = await import('#services/release_check')
    if (await check(!!values.apply, !!values.refresh, console.log)) process.exitCode = 1
  })
} finally {
  await app.terminate()
}
