import assert from 'node:assert/strict'
import {readdirSync, readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import worker from '../src/worker.mjs'

const origin = 'https://edux.us'
const week = 7 * 86400000
const blank = [false, false, false, false]
const receipt = i => i.toString(16).padStart(32, '0')
const submission = ({roomId, courseId}, i, misses = blank) => ({roomId, courseId, receipt:receipt(i), misses})

function setup(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const directory = new URL('../migrations/', import.meta.url)
  for (const file of readdirSync(directory).filter(f => f.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(file, directory), 'utf8'))
  }
  const env = {DB:{
    prepare(sql) {
      const statement = db.prepare(sql)
      const bind = (...args) => ({
        bind,
        first:async () => statement.get(...args) ?? null,
        all:async () => ({results:statement.all(...args)}),
        run:async () => statement.run(...args),
        execute:() => statement.all(...args)
      })
      return bind()
    },
    async batch(statements) {
      db.exec('BEGIN')
      try {
        const rows = statements.map(statement => ({results:statement.execute()}))
        db.exec('COMMIT')
        return rows
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    }
  }}
  async function api(endpoint, value, expected = 200, options = {}) {
    const request = new Request(origin + '/api/' + endpoint, {
      method:options.method ?? 'POST',
      headers:{Origin:origin, 'Content-Type':'application/json', ...options.headers},
      body:JSON.stringify(value)
    })
    const response = await worker.fetch(request, env, {})
    const payload = await response.json()
    assert.equal(response.status, expected, endpoint + ' ' + JSON.stringify(payload))
    assert.equal(response.headers.get('cache-control'), 'no-store')
    return payload
  }
  function counts(course) {
    const rows = db.prepare('SELECT event,sum(n) n FROM counts WHERE course=? GROUP BY event').all(course)
    return Object.fromEntries(rows.map(({event,n}) => [event,n]))
  }
  return {api, db, env, counts}
}

test('public room metadata excludes the secret and stats, and only a valid owner sees totals', async t => {
  const {api, db} = setup(t)
  const start = Date.now()
  const room = await api('rooms', {courseId:61})
  const {owner, roomId, expires, courseId} = room
  assert.match(roomId,/^[0-9a-f]{32}$/)
  assert.match(owner,/^[0-9a-f]{64}$/)
  assert.equal(courseId,61)
  assert(Date.parse(expires) >= start + week && Date.parse(expires) <= Date.now() + week)
  assert.deepEqual(await api('room',{roomId}),{roomId,courseId,expires})
  assert.deepEqual(await api('room',{roomId,owner}),{
    roomId,courseId,expires,stats:{total:0,first:0,misses:[0,0,0,0]}
  })
  const stranger = await api('rooms',{courseId})
  assert.notEqual(stranger.owner,owner)
  await api('room',{roomId,owner:stranger.owner},403)
  await api('room',{roomId,owner:''},403)
  const saved = db.prepare('SELECT * FROM rooms WHERE id=?').get(roomId)
  assert(!JSON.stringify(saved).includes(owner))
  assert.match(saved.owner_hash,/^[0-9a-f]{64}$/)
  await api('room',{roomId,owner:saved.owner_hash},403)
})

test('concurrent duplicate receipts count once, cannot change scores and are unlinkable across rooms',async t=>{
  const {api,db,counts} = setup(t)
  const room = await api('rooms',{courseId:2})
  const other = await api('rooms',{courseId:2})
  const payload = submission(room,171,[false,true,false,true])
  const calls = await Promise.all(Array.from({length:12},()=>api('complete',payload)))
  for (const result of calls) assert.deepEqual(result,{received:true})
  await api('complete',{...payload,receipt:payload.receipt.toUpperCase(),misses:blank})
  await api('complete',submission(other,171))
  const rows = db.prepare('SELECT * FROM room_receipts').all()
  assert.equal(rows.length,2)
  assert.deepEqual(Object.keys(rows[0]).sort(),['receipt_hash','room_id'])
  assert.notEqual(rows[0].receipt_hash,rows[1].receipt_hash)
  assert(!JSON.stringify(rows).includes(payload.receipt))
  assert.deepEqual((await api('room',room)).stats,{total:1,first:0,misses:[0,1,0,1]})
  assert.deepEqual((await api('room',other)).stats,{total:1,first:1,misses:[0,0,0,0]})
  assert.deepEqual(counts(2),{room_create:2,room_complete:2})
})

test('each room activates once, and activity dates differ from backfilled creation cohorts',async t=>{
  const {api,db,counts} = setup(t)
  const room = await api('rooms',{courseId:61})
  const repeat = await api('rooms',{courseId:62,source:room.roomId,owner:room.owner})
  const referral = await api('rooms',{courseId:62,source:room.roomId})
  await api('rooms',{courseId:62,source:room.roomId,owner:repeat.owner},403)
  assert.deepEqual(counts(62),{room_create:2,room_repeat:1,room_referral:1})
  // Simulate rooms that were created on the previous UTC day.
  db.exec(`UPDATE rooms SET created=strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 day');
           UPDATE counts SET day=date('now','-1 day');`)
  for (const r of [room,repeat,referral]) {
    await api('complete',submission(r,1))
    await api('complete',submission(r,2,[true,false,false,true]))
    assert.equal((await api('room',r)).stats.total,2)
    const before = counts(r.courseId).room_active ?? 0
    await Promise.all([api('complete',submission(r,3)),api('complete',submission(r,3)),
      api('complete',submission(r,4,[true,true,true,true]))])
    assert.equal(counts(r.courseId).room_active,before+1)
    assert.deepEqual((await api('room',r)).stats,{total:4,first:2,misses:[2,1,1,2]})
  }
  assert.deepEqual(counts(61),{room_create:1,room_complete:4,room_active:1,room_cohort_active:1})
  assert.deepEqual(counts(62),{
    room_create:2,room_complete:8,room_active:2,room_cohort_active:2,room_repeat:1,room_referral:1,
    room_repeat_active:1,room_referral_active:1,room_cohort_repeat_active:1,room_cohort_referral_active:1
  })
  assert.equal(db.prepare("SELECT sum(n) n FROM counts WHERE day=date('now','-1 day') AND event LIKE 'room_cohort_%'").get().n,5)
  assert.equal(db.prepare("SELECT sum(n) n FROM counts WHERE day=CURRENT_DATE AND event='room_active'").get().n,3)
})

test('only well-formed, course-matching requests reach the classroom ledger',async t=>{
  const {api,db,counts} = setup(t)
  const room = await api('rooms',{courseId:21})
  for (const courseId of [null,0,'1',101,1.3]) await api('rooms',{courseId},400)
  for (const source of ['',null,42,{},'not-a-room']) await api('rooms',{source,courseId:21},400)
  await api('rooms',{courseId:21,owner:room.owner},400)
  const unknown = 'd'.repeat(32)
  await api('rooms',{courseId:21,source:unknown},404)
  await api('room',{roomId:unknown},404)
  await api('complete',{...submission(room,1),roomId:unknown},404)
  for (const field of [{courseId:22},{roomId:1},{receipt:null},{receipt:'a'.repeat(31)},{receipt:'z'.repeat(32)},
    {receipt:123},{misses:[]},{misses:[1,true,true,true]},{misses:[true,true,true,true,true]},{misses:null}]) {
    await api('complete',{...submission(room,1),...field},400)
  }
  assert.equal(db.prepare('SELECT count(*) n FROM room_receipts').get().n,0)
  assert.deepEqual(counts(21),{room_create:1})
})

test('room access ends immediately at expiry, daily cleanup deletes receipts but keeps aggregate activity', async t=>{
  const {api,db,env,counts} = setup(t)
  const expired = await api('rooms',{courseId:71})
  const live = await api('rooms',{courseId:72})
  await api('complete',submission(expired,1))
  await api('complete',submission(live,1))
  db.prepare('UPDATE rooms SET expires=? WHERE id=?').run(new Date().toISOString(),expired.roomId)
  await api('room',expired,404)
  await api('complete',submission(expired,2),404)
  await api('rooms',{courseId:71,source:expired.roomId,owner:expired.owner},404)
  for (let i=0;i<2;i++) await worker.scheduled({scheduledTime:Date.now()},env)
  assert.deepEqual(db.prepare('SELECT id FROM rooms').all().map(r=>r.id),[live.roomId])
  assert.deepEqual(db.prepare('SELECT room_id FROM room_receipts').all().map(r=>r.room_id),[live.roomId])
  assert.deepEqual(counts(71),{room_create:1,room_complete:1})
  assert.equal((await api('room',live)).stats.total,1)
})

test('a failed receipt insert rolls back the score and activation events', async t=>{
  const {api,db,counts} = setup(t)
  const room = await api('rooms',{courseId:21})
  await api('complete',submission(room,1))
  await api('complete',submission(room,2))
  db.exec("CREATE TRIGGER simulate_failure BEFORE INSERT ON room_receipts BEGIN SELECT RAISE(ABORT,'test'); END;")
  t.mock.method(console,'error',()=>{})
  await api('complete',submission(room,3),503)
  assert.deepEqual(counts(21),{room_create:1,room_complete:2})
  assert.equal((await api('room',room)).stats.total,2)
})

test('same-origin JSON rules apply, with separate limits for shared-IP participation and room creation',async t=>{
  const {env,api} = setup(t)
  for(const endpoint of ['rooms','room','complete']){
    await api(endpoint,undefined,405,{method:'GET'})
    await api(endpoint,{},403,{headers:{Origin:'https://other.example'}})
    await api(endpoint,{},415,{headers:{'Content-Type':'text/plain'}})
    await api(endpoint,{extra:'界'.repeat(1400)},413)
  }
  const room = await api('rooms',{courseId:71})
  const calls=[]
  env.LIMIT={limit:async()=>({success:false})}
  env.ROOM_LIMIT={limit:async({key})=>{calls.push(key);return {success:true}}}
  await api('rooms',{courseId:71},429)
  await api('room',{roomId:room.roomId})
  await api('complete',submission(room,1))
  assert.deepEqual(calls,['/api/room|local','/api/complete|local'])
  env.ROOM_LIMIT={limit:async()=>({success:false})}
  await api('room',room,429)
  await api('complete',submission(room,2),429)
})
