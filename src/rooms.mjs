const sevenDays = 7 * 86400000
const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('')
const random = size => hex(crypto.getRandomValues(new Uint8Array(size)))
const isHex = (value, length) => typeof value === 'string' && value.length === length && /^[a-f0-9]+$/i.test(value)

async function digest(text) {
  const bytes = new TextEncoder().encode(text)
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)))
}

async function create(db, {courseId, source, owner}, {validId, fail, reply}) {
  if (!validId(courseId) || (source === undefined && owner !== undefined)) return fail('input')
  const now = Date.now()
  const created = new Date(now).toISOString()
  const expires = new Date(now + sevenDays).toISOString()
  let origin = 'direct'
  if (source !== undefined) {
    if (!isHex(source, 32)) return fail('input')
    if (owner !== undefined && !isHex(owner, 64)) return fail('owner', 403)
    const hash = owner === undefined ? null : await digest(owner)
    const parent = await db.prepare('SELECT owner_hash = ? AS verified FROM rooms WHERE id=? AND expires>?')
      .bind(hash, source, created).first()
    if (!parent) return fail('missing', 404)
    if (owner !== undefined && !parent.verified) return fail('owner', 403)
    origin = parent.verified ? 'repeat' : 'referral'
  }
  const roomId = random(16)
  const token = random(32)
  await db.prepare('INSERT INTO rooms(id,course,owner_hash,origin,created,expires) VALUES(?,?,?,?,?,?)')
    .bind(roomId, courseId, await digest(token), origin, created, expires).run()
  return reply({roomId, owner:token, courseId, expires})
}

async function read(db, {roomId, owner}, {fail, reply}) {
  if (owner !== undefined && !isHex(owner, 64)) return fail('owner', 403)
  const hash = owner === undefined ? null : await digest(owner)
  const room = await db.prepare(`SELECT course,expires,owner_hash = ? AS verified,
    total,first_pass,miss0,miss1,miss2,miss3 FROM rooms WHERE id=? AND expires>?`)
    .bind(hash, roomId, new Date().toISOString()).first()
  if (!room) return fail('missing', 404)
  const result = {roomId, courseId:room.course, expires:room.expires}
  if (owner !== undefined) {
    if (!room.verified) return fail('owner', 403)
    result.stats = {total:room.total, first:room.first_pass, misses:[room.miss0, room.miss1, room.miss2, room.miss3]}
  }
  return reply(result)
}

async function complete(db, {roomId, courseId, receipt, misses}, {validId, fail, reply}) {
  if (!validId(courseId) || !isHex(receipt, 32) || !Array.isArray(misses) ||
      misses.length !== 4 || !misses.every(value => typeof value === 'boolean')) return fail('input')
  const hash = await digest(roomId + ':' + receipt.toLowerCase())
  const room = await db.prepare('SELECT course FROM rooms WHERE id=? AND expires>?')
    .bind(roomId, new Date().toISOString()).first()
  if (!room) return fail('missing', 404)
  if (room.course !== courseId) return fail('input')

  // D1 batches are atomic. Check the receipt inside the write transaction so
  // two concurrent retries cannot both increment the room or its analytics.
  await db.batch([
    db.prepare(`UPDATE rooms SET total=total+1, first_pass=first_pass+?,
      miss0=miss0+?, miss1=miss1+?, miss2=miss2+?, miss3=miss3+?
      WHERE id=? AND NOT EXISTS (SELECT 1 FROM room_receipts WHERE room_id=? AND receipt_hash=?)`)
      .bind(Number(!misses.some(Boolean)), ...misses.map(Number), roomId, roomId, hash),
    db.prepare('INSERT INTO room_receipts(room_id,receipt_hash) VALUES(?,?) ON CONFLICT(room_id,receipt_hash) DO NOTHING')
      .bind(roomId, hash)
  ])
  return reply({received:true})
}

export const roomPaths = ['/api/rooms', '/api/room', '/api/complete']

export function roomRequest(path, db, payload, helpers) {
  if (path === '/api/rooms') return create(db, payload, helpers)
  if (!isHex(payload.roomId, 32)) return helpers.fail('input')
  if (path === '/api/room') return read(db, payload, helpers)
  return complete(db, payload, helpers)
}
