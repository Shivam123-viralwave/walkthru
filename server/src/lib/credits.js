import { pool } from './db.js'
export async function charge(userId, amount, reason) {
  if (!amount) return
  const c = await pool.connect()
  try {
    await c.query('BEGIN')
    const { rows } = await c.query('SELECT credits FROM users WHERE id = $1 FOR UPDATE', [userId])
    if (amount > 0 && rows[0].credits < amount) {
      throw Object.assign(new Error(`This needs ${amount} credits and you have ${rows[0].credits}. Choose a plan or buy credits to continue.`), { status: 402 })
    }
    await c.query('UPDATE users SET credits = credits - $1 WHERE id = $2', [amount, userId])
    await c.query('INSERT INTO credit_tx (user_id, amount, reason) VALUES ($1,$2,$3)', [userId, -amount, reason])
    await c.query('COMMIT')
  } catch (e) { await c.query('ROLLBACK'); throw e } finally { c.release() }
}
export async function refund(userId, amount, reason) {
  if (!amount) return
  await pool.query('UPDATE users SET credits = credits + $1 WHERE id = $2', [amount, userId])
  await pool.query('INSERT INTO credit_tx (user_id, amount, reason) VALUES ($1,$2,$3)', [userId, amount, reason])
}
