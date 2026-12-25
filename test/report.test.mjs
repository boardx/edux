import assert from 'node:assert/strict'
import test from 'node:test'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {roomSQL,roomReport} from '../scripts/report.mjs'

function setup(t){
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  db.exec(readFileSync(new URL('../migrations/0001_operations.sql',import.meta.url),'utf8'))
  db.exec(readFileSync(new URL('../migrations/0002_rooms.sql',import.meta.url),'utf8'))
  const insert=db.prepare("INSERT INTO counts(day,course,event,n) VALUES(date('now',?),?,?,?)")
  return {
    db,
    add(days,counts,course=21){
      for(const [key,n] of Object.entries(counts)) insert.run('-'+days+' days',course,'room_'+key,n)
    },
    report:()=>roomReport(db.prepare(roomSQL).all())
  }
}

test('An empty room window has zero volume and no activation percentage',t=>{
  const {report}=setup(t)
  const {activity,cohorts,courses}=report()
  assert.equal(activity.length,4)
  assert(activity.every(w=>w.created===0&&w.activated===0&&w.receipts===0))
  assert.equal(cohorts.length,8)
  assert(cohorts.every(row=>row.rate==='—'))
  assert.deepEqual(courses,[])
})

test('A room that activates in another week stays in its creation cohort',t=>{
  const {add,report}=setup(t)
  add(8,{create:4,repeat:1,referral:2,cohort_active:2,cohort_repeat_active:1,cohort_referral_active:1})
  add(7,{complete:6,active:2,repeat_active:1,referral_active:1})
  add(1,{create:1,complete:1},1)
  const {activity,cohorts,courses}=report()
  assert.deepEqual(activity.map(x=>[x.created,x.activated,x.receipts]),[[0,0,0],[1,2,7],[4,0,0],[-3,2,7]])
  assert.deepEqual(cohorts.slice(0,4).map(x=>[x.source,x.created,x.activated_7d,x.rate]),[
    ['All',4,2,'50.0%'],['No source',1,0,'0.0%'],['Repeat',1,1,'100.0%'],['Referral',2,1,'50.0%']
  ])
  assert.deepEqual(courses.map(x=>[x.course,x.repeat_active,x.referral_active]),[[21,1,1],[1,0,0]])
})

test('UTC boundaries separate today and exclude immature cohorts, older days and unrelated events',t=>{
  const {add,report}=setup(t)
  add(0,{create:100,active:100,complete:300})
  add(1,{create:5,cohort_active:5,other:99})
  add(14,{create:3,cohort_active:1})
  add(15,{create:2,cohort_active:1})
  add(21,{create:3,cohort_active:2})
  add(22,{create:21,cohort_active:21})
  const {activity,cohorts}=report()
  assert.equal(activity[0].created,100)
  assert.equal(activity[0].receipts,300)
  assert.equal(activity[1].created,5)
  assert.equal(activity[1].activated,0)
  assert.equal(activity[1].receipts,0)
  assert.deepEqual(cohorts.filter(x=>x.source==='All').map(x=>[x.created,x.rate]),[[3,'33.3%'],[5,'60.0%']])
})

test('An inconsistent backfill is flagged instead of presenting an impossible rate',t=>{
  const {add,report}=setup(t)
  add(8,{create:1,cohort_active:2})
  assert.equal(report().cohorts[0].rate,'Check counts')
})

test('Room triggers credit each source once at receipt three, even after the room expires',t=>{
  const {db,report}=setup(t)
  // The room opens in the earlier UTC window. Exercise its real triggers at
  // day four of its lifetime, then read only the counters after expiry.
  const {day}=db.prepare("SELECT date('now','-5 days') AS day").get()
  db.function('current_date',()=>day)
  const make=db.prepare(`INSERT INTO rooms(id,course,owner_hash,origin,created,expires)
    VALUES (?,21,'private',?,datetime('now','-9 days'),datetime('now','-2 days'))`)
  for(const origin of ['direct','repeat','referral']){
    make.run('private-'+origin,origin)
  }
  for(let i=0;i<4;i++) db.exec('UPDATE rooms SET total=total+1')
  db.exec('DELETE FROM rooms')
  const {activity,cohorts}=report()
  assert.equal(activity[1].activated,3)
  assert.equal(activity[1].receipts,12)
  assert.equal(activity[1].repeat_active,1)
  assert.equal(activity[1].referral_active,1)
  assert.equal(activity[2].created,3)
  assert(cohorts.slice(0,4).every(row=>row.rate==='100.0%'))
  assert.equal(JSON.stringify(report()).includes('private'),false)
})
