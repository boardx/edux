import assert from 'node:assert/strict'
import {createHash, randomUUID} from 'node:crypto'
import {readFileSync, readdirSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import outlines from '../dist/pilot-private.json' with {type:'json'}
import worker from '../src/worker.mjs'

const origin = 'https://pilot.test'
const day = 86400
const epoch = Date.parse('2027-01-01T12:00:00Z') / 1000
const [{id:course, revision, tests}, other] = outlines
const application = {institution:'Example University', email:'Tutor@example.test', consent:true}
const assessment = {
  course, revision, consent:true, faculty:true, scores:[10,8,9,9,9], decision:'approve',
  note:'The evidence and assessment align with the stated outcomes.'
}
const quiz = offset => tests.slice(offset, offset+2).map(({stem,options}) => ({stem,options}))
const answers = offset => tests.slice(offset, offset+2).map(q => q.correct)
const wrong = offset => answers(offset).map(n => (n+1)%3)
const start = {action:'start', consent:true, adult:true, answers:wrong(0)}
const progress = {action:'progress', step:2, mask:1, seconds:10, filed:false}
const rate = {action:'rate', rating:6, issue:'pace'}
const post = {action:'post', answers:answers(2)}
const digest = code => createHash('sha256').update(code).digest('hex')

// Run the actual Worker and migrations entirely in process. Only the private
// faculty verification step is seeded directly, with synthetic identities.
function setup(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const migrations = new URL('../migrations/', import.meta.url)
  for (const name of readdirSync(migrations).filter(n => n.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(name, migrations), 'utf8'))
  }
  const DB = {
    prepare(sql) {
      const stmt = db.prepare(sql)
      const bind = (...values) => ({
        bind,
        async first() { return stmt.get(...values) ?? null },
        async all() { return {results:stmt.all(...values)} },
        async run() { return stmt.run(...values) }
      })
      return bind()
    },
    async batch(statements) {
      db.exec('BEGIN')
      try {
        const results = []
        for (const stmt of statements) results.push(await stmt.run())
        db.exec('COMMIT')
        return results
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    }
  }
  const env = {DB}
  let now = epoch
  t.mock.method(Date, 'now', () => now*1000)
  const advance = seconds => { now += seconds }
  const daily = () => worker.scheduled({scheduledTime:now*1000}, env)
  function verify({expires=now+90*day, revoked=0}={}) {
    const code = randomUUID().replaceAll('-', '')
    db.prepare('INSERT INTO pilot_faculty(reviewer,access_digest,verified,expires,method,revoked) VALUES (?,?,?,?,?,?)')
      .run(randomUUID(),digest(code),now,expires,'synthetic',revoked)
    return code
  }
  async function api(endpoint, input, status=200, error, headers={}) {
    const req = new Request(origin+'/api/pilot/'+endpoint, {
      method:input===undefined?'GET':'POST',
      headers:{Origin:origin, 'Content-Type':'application/json', ...headers},
      body:JSON.stringify(input)
    })
    const res = await worker.fetch(req, env, {})
    const body = await res.json()
    assert.equal(res.headers.get('cache-control'), 'no-store')
    assert.equal(res.status, status, [endpoint,input?.action,body.error,res.status,'expected',status].join(' '))
    if (error) assert.deepEqual(body,{error})
    return body
  }
  const review = (code, changes={}, ...expected) => api('review',{...assessment,code,...changes},...expected)
  const panel = code => api('panel',{course,revision,code})
  const invite = (code, changes={}, ...expected) =>
    api('invite',{course,revision,code,count:1,role:'student',...changes},...expected)
  const learn = (code, data, ...expected) => api('learn',{course,revision,code,...data},...expected)
  async function opened(count=1) {
    const teacher = verify()
    await review(teacher)
    const {codes} = await invite(teacher,{count})
    return {teacher,codes}
  }
  return {db,env,advance,daily,verify,api,review,panel,invite,learn,opened}
}

test('public outlines contain no quizzes and a faculty application never grants review rights', async t => {
  const {db,api,review,verify} = setup(t)
  const {courses} = await api('outlines')
  assert.equal(courses.length,20)
  assert.deepEqual(courses, outlines.map(({tests,...outline}) => ({...outline,status:'pending'})))
  for (const changes of [{consent:false},{email:'bad'},{institution:' '}]) {
    await api('apply',{...application,...changes},400,'invalid')
  }
  for (const email of [application.email,application.email.toLowerCase()]) {
    assert.deepEqual(await api('apply',{...application,email,faculty:true}),{received:true})
  }
  const applicants = db.prepare('SELECT id,email FROM pilot_applications').all()
  assert.equal(applicants.length,1)
  assert.equal(applicants[0].email,application.email.toLowerCase())
  assert.equal(db.prepare('SELECT count(*) n FROM pilot_faculty').get().n,0)
  for (const code of [undefined,'x','0'.repeat(32),applicants[0].id,verify({expires:epoch}),verify({revoked:1})]) {
    await review(code,{},403,'code')
  }
  assert.equal(db.prepare('SELECT count(*) n FROM pilot_reviews').get().n,0)
})

test('pilot POST routes enforce origin, JSON, size and separate application and participant quotas', async t => {
  const {env,api} = setup(t)
  for (const endpoint of ['apply','review','invite','panel','learn']) {
    await api(endpoint,undefined,405,'method')
    await api(endpoint,{},403,'origin',{Origin:'https://other.test'})
    await api(endpoint,{},415,'json',{'Content-Type':'text/plain'})
    await api(endpoint,{note:'界'.repeat(1400)},413,'size')
  }
  env.LIMIT = {limit:async () => ({success:false})}
  await api('apply',application,429,'rate')
  await api('review',assessment,403,'code')
  env.ROOM_LIMIT = {limit:async () => ({success:false})}
  for (const endpoint of ['review','invite','panel','learn']) await api(endpoint,{},429,'rate')
})

test('only a complete review of this revision counts, and 8.8 cannot be rounded up or overwritten', async t => {
  const {db,api,verify,review,invite,panel} = setup(t)
  const teacher = verify()
  await invite(teacher,{},403,'locked')
  await review(teacher,{revision:'old'},409,'stale')
  for (const changes of [
    {consent:false},{faculty:false},{note:'too short'},{decision:'yes'},
    {scores:[9,9,9,9]},{scores:[9,9,9,9,11]},{scores:[9,9,9,9,9.5]},{scores:[9,9,9,9,'9']}
  ]) await review(teacher,changes,400,'invalid')
  const scores = [8,9,9,9,9]
  assert.deepEqual(await review(teacher,{scores}),{score:8.8,status:'revise'})
  await review(teacher.toUpperCase(),{},409,'duplicate')
  assert.deepEqual((await panel(teacher)).review,{scores,note:assessment.note,decision:'approve'})
  await invite(teacher,{},403,'locked')
  const high = verify()
  assert.deepEqual(await review(high,{scores:[10,10,10,10,10]}),{score:10,status:'revise'})
  await invite(high,{},403,'locked')
  assert.equal((await api('outlines')).courses[0].status,'revise')
  assert.equal(db.prepare('SELECT count(*) n FROM pilot_invites').get().n,0)
})

test('9 opens this revision only, and each reviewer must personally review it to issue codes', async t => {
  const {db,api,verify,review,invite,panel,learn} = setup(t)
  const teacher = verify(), peer = verify()
  assert.deepEqual(await review(teacher),{score:9,status:'approved'})
  const {codes:[old]} = await invite(teacher)
  // Simulate publication of a new revision by moving these two rows into the past.
  db.exec("UPDATE pilot_reviews SET revision='previous'; UPDATE pilot_invites SET revision='previous'")
  assert.equal((await panel(teacher)).status,'pending')
  await invite(teacher,{},403,'locked')
  await learn(old,{action:'inspect'},409,'stale')
  assert.equal((await review(teacher)).status,'approved')
  assert.deepEqual((await api('outlines')).courses.filter(c => c.status==='approved').map(c=>c.id),[course])
  await invite(teacher,{course:other.id,revision:other.revision},403,'locked')
  await invite(teacher,{revision:'previous'},409,'stale')
  assert.equal((await panel(peer)).review,null)
  await invite(peer,{},403,'locked')
  for (const changes of [{count:0},{count:31},{count:1.5},{role:'reviewer'}]) {
    await invite(teacher,changes,400,'invalid')
  }
  const {codes} = await invite(teacher,{count:30})
  assert.equal(new Set(codes).size,30)
  const stored = db.prepare('SELECT id,expires FROM pilot_invites WHERE revision=?').all(revision)
  assert.deepEqual(stored.map(r=>r.id).sort(),codes.map(digest).sort())
  assert(stored.every(r=>r.expires===epoch+30*day))
  const {codes:[observer]} = await invite(teacher,{role:'faculty'})
  assert.equal((await learn(observer,{...start,role:'student'})).role,'faculty')
  for (const code of [observer,codes[0]]) {
    await review(code,{},403,'code')
    await invite(code,{},403,'code')
    await api('panel',{course,revision,code},403,'code')
  }
  await learn(teacher,{action:'inspect'},403,'code')
  await learn(codes[0],{action:'inspect',course:other.id},403,'code')
})

test('a second faculty decision to revise freezes admission and progress but preserves feedback and withdrawal', async t => {
  const {db,opened,verify,review,invite,panel,learn,daily} = setup(t)
  const {teacher,codes:[active,unused]} = await opened(2)
  await learn(active,start)
  const veto = await review(verify(),{decision:'revise',scores:[10,10,10,10,10]})
  assert.deepEqual(veto,{score:10,status:'revise'})
  await invite(teacher,{},403,'locked')
  await learn(unused,{action:'inspect'},403,'locked')
  await learn(unused,start,403,'locked')
  await learn(unused,rate,403,'locked')
  await learn(active,progress,403,'locked')
  assert.equal((await learn(active,rate)).state.rating,6)
  assert.deepEqual((await panel(teacher)).report,{student:null,faculty:null})
  await daily()
  const row = db.prepare('SELECT action FROM pilot_priorities WHERE course=?').get(course)
  assert.equal(JSON.parse(row.action).code,'revise')
  assert.deepEqual(await learn(active,{action:'withdraw',revision:undefined}),{deleted:true})
  assert.equal(db.prepare('SELECT count(*) n FROM pilot_learners').get().n,0)
})

test('the server scores only the first valid pretest, binds the role and requires consent before progress', async t => {
  const {db,opened,learn} = setup(t)
  const {codes:[code]} = await opened()
  const inspect = await learn(code,{action:'inspect',revision:undefined})
  assert.deepEqual(inspect,{role:'student',revision,questions:quiz(0),state:null})
  for (const request of [progress,post,rate]) await learn(code,request,403,'locked')
  await learn(code,{...start,revision:'previous'},409,'stale')
  for (const changes of [
    {adult:false},{consent:1},{answers:[]},{answers:[0,3]},{answers:[0,'1']},{answers:[1,2,1]}
  ]) await learn(code,{...start,...changes},400,'invalid')
  assert.equal(db.prepare('SELECT used FROM pilot_invites').get().used,0)
  assert.equal(db.prepare('SELECT count(*) n FROM pilot_learners').get().n,0)
  const initial = await learn(code,{...start,role:'faculty',pre:2,finished:true})
  assert.deepEqual(initial,{
    role:'student',revision,questions:[],
    state:{started:epoch,seconds:0,step:1,mask:0,finished:false,pre:0,post:null,rating:null,issue:null}
  })
  assert.deepEqual(await learn(code,{...start,answers:answers(0)}),initial)
  assert.equal(db.prepare('SELECT used FROM pilot_invites').get().used,1)
  assert.equal(db.prepare('SELECT count(*) n FROM pilot_learners').get().n,1)
  await learn(code,post,400,'invalid')
  for (const changes of [{rating:0},{rating:11},{rating:1.1},{issue:'free text'}]) {
    await learn(code,{...rate,...changes},400,'invalid')
  }
  const early = await learn(code,rate)
  assert.equal(early.state.finished,false)
  assert.equal(early.state.rating,6)
  assert.equal(early.state.issue,'pace')
})

test('out-of-order checkpoints merge completed missions and cap elapsed time, filing locks progress and the first posttest', async t => {
  const {db,opened,learn,advance,daily} = setup(t)
  const {codes:[code]} = await opened()
  await learn(code,start)
  await learn(code,rate)
  for (const changes of [
    {step:0},{step:12},{mask:-1},{mask:1024},{seconds:-1},{seconds:1.5},{filed:1},{filed:true}
  ]) await learn(code,{...progress,...changes},400,'invalid')
  advance(30)
  const newer = await learn(code,{...progress,step:4,mask:5,seconds:900})
  assert.equal(newer.state.seconds,30)
  assert.deepEqual(await learn(code,progress),newer)
  const merged = await learn(code,{...progress,mask:2})
  assert.deepEqual(merged.state,{...newer.state,mask:7})
  advance(30)
  // A second window can have a newer clock but still lack some local completions.
  const later = await learn(code,{...progress,seconds:40})
  assert.deepEqual(later.state,{...merged.state,seconds:40})
  const all = {...progress,step:11,mask:1023,seconds:45}
  assert.equal((await learn(code,all)).state.finished,false)
  await learn(code,post,400,'invalid')
  const filed = await learn(code,{...all,filed:true})
  assert.deepEqual(filed.questions,quiz(2))
  assert.deepEqual(filed.state,{...merged.state,step:11,mask:1023,seconds:45,finished:true})
  advance(60)
  assert.deepEqual(await learn(code,{...progress,seconds:70}),filed)
  assert.deepEqual(await learn(code,{...all,filed:true,seconds:80}),filed)
  assert.equal(db.prepare('SELECT finished FROM pilot_learners').get().finished,epoch+60)
  await learn(code,{...post,answers:[0]},400,'invalid')
  const completed = await learn(code,post)
  assert.equal(completed.state.post,2)
  assert.deepEqual(await learn(code,{...post,answers:wrong(2)}),completed)
  const updated = await learn(code,{...rate,rating:9,issue:'none'})
  assert.deepEqual(updated.state,{...completed.state,rating:9,issue:'none'})
  assert.deepEqual(await learn(code,{action:'inspect'}),updated)
  await daily()
  const {student} = JSON.parse(db.prepare('SELECT summary FROM pilot_priorities WHERE course=?').get(course).summary)
  assert.deepEqual(student.paired,{count:1,pre:0,post:2,gain:2})
  assert.equal(student.completed,1)
  assert.equal(student.totalSeconds,45)
  assert.deepEqual(student.rating,{count:1,mean:9,responseRate:1,targetMet:false})
})

test('daily summaries infer an exit at seven inactive days, ignore replayed progress, and reflect a return or withdrawal', async t => {
  const {db,opened,learn,advance,panel,verify,daily} = setup(t)
  const {teacher,codes} = await opened(5)
  for (const code of codes) await learn(code,start)
  advance(30)
  const checkpoint = {...progress,step:4,mask:7,seconds:30}
  for (const code of codes) await learn(code,checkpoint)
  const summary = () => db.prepare('SELECT * FROM pilot_priorities WHERE course=?').get(course)
  advance(7*day-1)
  await daily()
  assert.equal(JSON.parse(summary().summary).student.active,5)
  assert.equal(JSON.parse(summary().action).code,'collect')
  await learn(codes[0],checkpoint)
  await learn(codes[1],progress)
  advance(1)
  await daily()
  const row = summary()
  await daily()
  assert.deepEqual(summary(),row)
  assert.equal(row.checked,epoch+30+7*day)
  assert.equal(row.revision,revision)
  assert.equal(row.status,'approved')
  assert.equal(db.prepare('SELECT count(*) n FROM pilot_priorities').get().n,outlines.length)
  const pending = db.prepare('SELECT action FROM pilot_priorities WHERE course=?').get(other.id)
  assert.equal(JSON.parse(pending.action).code,'faculty')
  const {student} = JSON.parse(row.summary)
  assert.deepEqual(student.exitSteps,[{step:4,count:5}])
  assert.equal(student.exited,5)
  assert.equal(JSON.parse(row.action).code,'exit')
  assert.equal(JSON.parse(row.action).step,4)
  const {report} = await panel(teacher)
  assert.equal(report.student.exited,5)
  assert.equal(report.faculty,null)
  assert(!('action' in report))
  assert.deepEqual((await panel(verify())).report,{student:null,faculty:null})
  await learn(codes[0],{...checkpoint,seconds:31})
  await daily()
  assert.equal(JSON.parse(summary().summary).student.active,1)
  assert.equal((await panel(teacher)).report.student.exited,null)
  const withdraw = {action:'withdraw',revision:undefined}
  await learn(codes[0],{...withdraw,course:other.id})
  assert.equal((await learn(codes[0],{action:'inspect'})).state.seconds,31)
  for (let i=0; i<2; i++) assert.deepEqual(await learn(codes[0],withdraw),{deleted:true})
  assert.equal(summary(),undefined)
  for (const request of [{action:'inspect'},start,rate,progress]) await learn(codes[0],request,403,'code')
  assert.equal((await panel(teacher)).report.student,null)
  await daily()
  assert.equal(JSON.parse(summary().summary).student.started,4)
})

test('30 days expire unused invitations only, and withdrawal still works after a version change', async t => {
  const {db,opened,learn,advance,daily} = setup(t)
  const {codes:[used,unused]} = await opened(2)
  advance(30*day-1)
  await learn(used,start)
  assert.equal((await learn(unused,{action:'inspect'})).state,null)
  advance(1)
  await learn(unused,{action:'inspect'},403,'code')
  await learn(unused,start,403,'code')
  await daily()
  assert.equal(db.prepare('SELECT count(*) n FROM pilot_invites').get().n,1)
  assert.equal((await learn(used,{action:'inspect'})).state.started,epoch+30*day-1)
  db.exec("UPDATE pilot_invites SET revision='previous'; UPDATE pilot_learners SET revision='previous'")
  await learn(used,progress,409,'stale')
  await learn(used,{action:'withdraw',revision:undefined})
  assert.equal(db.prepare('SELECT count(*) n FROM pilot_invites').get().n,0)
  assert.equal(db.prepare('SELECT count(*) n FROM pilot_learners').get().n,0)
})

test('90-day review and learner cutoffs apply before cleanup even if the course remains open', async t => {
  const {db,api,verify,review,invite,learn,advance,panel,daily} = setup(t)
  await api('apply',application)
  const teacher = verify({expires:epoch+91*day})
  await review(teacher)
  const {codes} = await invite(teacher,{count:5})
  await learn(codes[0],start)
  advance(day)
  const peer = verify()
  await review(peer)
  for (const code of codes.slice(1)) await learn(code,start)
  advance(89*day-1)
  await daily()
  assert.equal((await panel(teacher)).report.student.started,5)
  assert.equal((await learn(codes[0],{action:'inspect'})).state.started,epoch)
  advance(1)
  await learn(codes[0],{action:'inspect'},403,'code')
  await learn(codes[0],rate,403,'code')
  await invite(teacher,{},403,'locked')
  assert.equal((await panel(teacher)).review,null)
  const view = await panel(peer)
  assert.equal(view.status,'approved')
  assert.equal(view.report.student,null)
  await daily()
  const counts = () => ['applications','faculty','reviews','invites','learners'].map(table =>
    db.prepare('SELECT count(*) n FROM pilot_'+table).get().n)
  assert.deepEqual(counts(),[0,2,1,4,4])
  advance(day)
  assert.equal((await api('outlines')).courses[0].status,'pending')
  await invite(peer,{},403,'code')
  await daily()
  assert.deepEqual(counts(),[0,0,0,0,0])
  const row = db.prepare('SELECT status,summary FROM pilot_priorities WHERE course=?').get(course)
  assert.equal(row.status,'pending')
  assert.equal(JSON.parse(row.summary).student.started,0)
})

async function withdrawDuringSummary(t, replace) {
  const {db,env,opened,learn,daily} = setup(t)
  const {codes:[code,replacement]} = await opened(2)
  await learn(code,start)
  await learn(code,rate)
  await daily()
  const summary = () => db.prepare('SELECT summary FROM pilot_priorities WHERE course=?').get(course)
  assert.equal(JSON.parse(summary().summary).student.rating.count,1)
  // Interleave a real withdrawal with the batch of one diagnostic per outline.
  const batch = env.DB.batch
  let interrupted = false
  env.DB.batch = async commands => {
    if (commands.length===outlines.length && !interrupted) {
      interrupted = true
      await learn(code,{action:'withdraw',revision:undefined})
      if (replace) await learn(replacement,start)
      assert.equal(summary(),undefined)
    }
    return batch(commands)
  }
  await daily()
  assert(interrupted)
  assert.equal(summary(),undefined)
  await daily()
  const {student} = JSON.parse(summary().summary)
  assert.equal(student.started,replace?1:0)
  assert.equal(student.rating.count,0)
}

test('a withdrawal between a scheduled snapshot and its write cannot restore deleted feedback',
  t => withdrawDuringSummary(t,false))

test('the same-second arrival of a replacement learner cannot restore withdrawn scores at an unchanged headcount',
  t => withdrawDuringSummary(t,true))
