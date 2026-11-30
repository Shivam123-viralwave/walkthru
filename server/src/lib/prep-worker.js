// Child process for render step 1 (see prepInChild in render.js).
import { prepareStills } from './render.js'

process.once('message', async (o) => {
  let msg
  try { msg = { ok: true, result: await prepareStills(o) } } catch (e) { msg = { ok: false, error: e.message } }
  process.send(msg, () => process.exit(0))
})
