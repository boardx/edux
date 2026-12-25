import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import {diagnose, metrics, redact} from '../src/pilot-metrics.mjs'

const now = 1800000000
const week = 7 * 86400
const finished = now - 60

function setup(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(readFileSync(new URL('../migrations/0003_faculty_pilot.sql', import.meta.url), 'utf8'))
  const defaults = {
    course:71, revision:'current', role:'student', started:now-2*week, seen:now,
    finished:null, seconds:0, step:1, mask:0, pre:0, post:null, rating:null, issue:null
  }
  const fields = Object.keys(defaults)
  const insert = db.prepare(`INSERT INTO pilot_learners(id,${fields.join(',')}) VALUES (?,${fields.map(() => '?').join(',')})`)
  let id = 0
  function add(n, values = {}) {
    const row = {...defaults, mask:values.finished ? 1023 : 0, ...values}
    for (let i = 0; i < n; i++) insert.run('private-' + ++id, ...fields.map(field => row[field]))
  }
  const d1 = {
    prepare(sql) {
      const stmt = db.prepare(sql)
      return {bind:(...args) => ({all:async () => ({results:stmt.all(...args)})})}
    }
  }
  return {db, add, report:() => metrics(d1, 71, 'current', now)}
}

test('No starts in this course revision gives no rates, no scores and no teacher breakdown', async t => {
  const {add, report} = setup(t)
  add(20, {course:72, rating:10})
  add(20, {revision:'older', rating:10})
  add(1, {started:now+1, seen:now+1})
  const raw = await report()
  assert.deepEqual(raw.student, {
    started:0, completed:0, active:0, exited:0, closed:0, completionRate:null,
    closedCompletionRate:null, totalSeconds:0, meanSeconds:null, exitSteps:[],
    paired:{count:0, pre:null, post:null, gain:null},
    rating:{count:0, mean:null, responseRate:null, targetMet:null}, issues:[]
  })
  assert.deepEqual(redact(raw), {course:71, revision:'current', asOf:now, student:null, faculty:null})
  assert.equal(diagnose(raw).code, 'collect')
})

test('Seven inactive days infer an exit, completion takes priority and activity reopens the learner', async t => {
  const {db, add, report} = setup(t)
  add(1, {seen:now-week, seconds:35, step:7, rating:3})
  add(1, {seen:now-week+1, seconds:45, step:10, mask:1023})
  add(1, {finished:now-week-1, seen:now-week-1, seconds:40, step:11, rating:9})
  add(5, {role:'faculty', finished, seconds:200, rating:10})
  const raw = await report()
  const s = raw.student
  assert.deepEqual([s.started,s.completed,s.active,s.exited,s.closed], [3,1,1,1,2])
  assert.deepEqual([s.completionRate,s.closedCompletionRate], [1/3,1/2])
  assert.deepEqual([s.totalSeconds,s.meanSeconds], [120,40])
  assert.deepEqual(s.exitSteps, [{step:7, count:1}])
  assert.deepEqual(s.rating, {count:2, mean:6, responseRate:2/3, targetMet:false})
  assert.equal(raw.faculty.meanSeconds, 200)
  assert.equal(raw.faculty.rating.mean, 10)
  assert.equal(raw.faculty.rating.targetMet, null)
  assert.equal(redact(raw).student, null)
  assert.equal(redact(raw).faculty.rating.count, 5)
  assert(!JSON.stringify(raw).includes('private-'))
  db.prepare('UPDATE pilot_learners SET seen=? WHERE step=7').run(now)
  const next = (await report()).student
  assert.deepEqual([next.active,next.exited,next.closedCompletionRate,next.exitSteps], [2,0,1,[]])
})

test('Only valid paired scores on the same completed record count, including zeros', async t => {
  const {db, add, report} = setup(t)
  add(1, {finished, pre:0, post:2, rating:1, issue:'other'})
  add(1, {finished, pre:2, post:1, rating:10, issue:'none'})
  // Deliberately malformed rows should not inflate valid rating or test counts.
  db.exec('PRAGMA ignore_check_constraints=ON')
  add(1, {finished, pre:0, rating:11, issue:'ai'})
  add(1, {finished, pre:1.5, post:2, rating:0, issue:'pace'})
  add(1, {finished, pre:1, post:3, rating:9.5})
  add(1, {pre:0, post:2, seconds:100, started:now-15})
  const {student} = await report()
  assert.deepEqual(student.paired, {count:2, pre:1, post:1.5, gain:0.5})
  assert.deepEqual(student.rating, {count:2, mean:5.5, responseRate:1/3, targetMet:false})
  assert.deepEqual(student.issues, [{issue:'other', count:1}, {issue:'none', count:1}])
  assert.equal(student.totalSeconds, 15)
})

test('Withdrawing a fifth learner immediately hides the role and its nested summaries', async t => {
  const {db, add, report} = setup(t)
  add(5, {finished, pre:0, post:2, rating:9, issue:'ai'})
  assert.equal(redact(await report()).student.paired.count, 5)
  db.prepare('DELETE FROM pilot_learners WHERE id=?').run('private-1')
  const raw = await report()
  assert.equal(raw.student.rating.count, 4)
  assert.equal(redact(raw).student, null)
})

test('Student target uses unrounded mean, at least 20 ratings and at least half of all starts', async t => {
  const {add, report} = setup(t)
  add(30, {role:'faculty', rating:10, seen:now-week, step:9})
  add(19, {rating:9, finished, issue:'none'})
  let raw = await report()
  assert.equal(raw.student.rating.targetMet, false)
  assert.equal(raw.faculty.rating.targetMet, null)
  assert.equal(diagnose(raw).code, 'collect')
  add(1, {rating:8, step:3, seen:now-week})
  raw = await report()
  assert.equal(raw.student.rating.mean, 8.95)
  assert.equal(raw.student.rating.targetMet, false)
  assert.equal(diagnose(raw).code, 'rating')
  add(1, {rating:10})
  add(21)
  raw = await report()
  assert.deepEqual(raw.student.rating, {count:21, mean:9, responseRate:0.5, targetMet:true})
  assert.equal(diagnose(raw).code, 'pairs')
  add(1)
  raw = await report()
  assert.equal(raw.student.rating.targetMet, false)
  assert.equal(diagnose(raw).code, 'response')
})

test('Small response and pair groups are private even in a large class, including residual groups', async t => {
  const {add, report} = setup(t)
  add(4, {finished, pre:1, post:2, rating:8, issue:'pace'})
  add(6, {finished})
  let view = redact(await report()).student
  assert.equal(view.paired, null)
  assert.equal(view.rating, null)
  assert.deepEqual(view.issues, [])
  add(1, {finished, pre:1, post:2, rating:8, issue:'pace'})
  view = redact(await report()).student
  assert.deepEqual(view.paired, {count:5, pre:1, post:2, gain:1})
  assert.equal(view.rating.count, 5)
  assert.deepEqual(view.issues, [{issue:'pace', count:5}])

  const second = setup(t)
  second.add(5, {finished, pre:1, post:2, rating:10})
  second.add(1, {finished, rating:10})
  second.add(14, {rating:10})
  second.add(1)
  const raw = await second.report()
  assert.equal(raw.student.rating.targetMet, true)
  const teacher = redact(raw).student
  assert.equal(teacher.completed, 6)
  assert.equal(teacher.paired, null)
  assert.equal(teacher.rating, null)
})

test('Closed counts and derived rates do not reveal a small exit or active group', async t => {
  const {add, report} = setup(t)
  add(5, {finished})
  add(4)
  add(1, {step:9, seen:now-week})
  const raw = await report()
  const view = redact({...raw, diagnosis:{message:'private diagnosis'}})
  assert(!('diagnosis' in view))
  const s = view.student
  assert.equal(s.completed, 5)
  assert.equal(s.completionRate, 0.5)
  assert.deepEqual([s.active,s.exited,s.closed,s.closedCompletionRate], [null,null,null,null])
  assert.deepEqual(s.exitSteps, [])
  assert.deepEqual(raw.student.exitSteps, [{step:9, count:1}])
})

test('Step and issue breakdowns hide a second cell if a residual of one could be discovered', async t => {
  const {add, report} = setup(t)
  add(10, {step:11, seen:now-week, rating:8, issue:'content'})
  add(1, {step:2, seen:now-week, rating:4, issue:'ai'})
  const first = redact(await report()).student
  assert.equal(first.exited, 11)
  assert.deepEqual(first.exitSteps, [])
  assert.deepEqual(first.issues, [])
  add(5, {step:4, seen:now-week, rating:7, issue:'feedback'})
  const second = redact(await report()).student
  assert.deepEqual(second.exitSteps, [{step:11, count:10}])
  assert.deepEqual(second.issues, [{issue:'content', count:10}])
  add(4, {step:2, seen:now-week, rating:4, issue:'ai'})
  const third = redact(await report()).student
  assert.deepEqual(third.exitSteps, [{step:11, count:10}, {step:2, count:5}, {step:4, count:5}])
  assert.equal(third.issues.length, 3)
})

test('Daily review locates repeated inferred exits, flags weak paired evidence and ignores faculty signals', async t => {
  const {add, report, db} = setup(t)
  add(10, {role:'faculty', step:1, seen:now-week})
  add(5, {step:6, seen:now-week})
  add(6, {step:8, seen:now-week})
  let advice = diagnose(await report())
  assert.equal(advice.code, 'exit')
  assert.equal(advice.step, 8)
  assert.match(advice.message, /继续收集/)
  db.prepare("UPDATE pilot_learners SET seen=? WHERE role='student'").run(now)
  add(5, {finished, pre:2, post:1, rating:8})
  assert.equal(diagnose(await report()).code, 'learning')
  db.exec('UPDATE pilot_learners SET pre=0 WHERE post IS NOT NULL')
  add(10, {rating:8, issue:'none'})
  add(5, {rating:6, issue:'interaction'})
  advice = diagnose(await report())
  assert.equal(advice.code, 'rating')
  assert.equal(advice.issue, 'interaction')
  db.exec('UPDATE pilot_learners SET rating=9 WHERE rating IS NOT NULL')
  assert.equal(diagnose(await report()).code, 'monitor')
})
