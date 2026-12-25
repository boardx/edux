import outlines from '../dist/pilot-private.json' with {type:'json'}
import {metrics,redact,diagnose} from './pilot-metrics.mjs'

const day=86400, lifetime=90*day
const number=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
const validText=(v,a,b)=>typeof v==='string'&&v.trim().length>=a&&v.length<=b&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v)
const random=()=>crypto.randomUUID().replaceAll('-','')
const stamp=()=>Math.floor(Date.now()/1000)
const identity=async token=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token.toLowerCase()))),v=>v.toString(16).padStart(2,'0')).join('')
const gateSQL=`SELECT r.course, r.revision, MIN(r.total) AS low,
 MIN(CASE WHEN r.decision='approve' THEN 1 ELSE 0 END) AS ready,COUNT(*) AS reviews
 FROM pilot_reviews r JOIN pilot_faculty f ON f.reviewer=r.reviewer
 WHERE f.revoked=0 AND f.expires>? AND r.recorded>? GROUP BY r.course,r.revision`
const statusOf=row=>!row?'pending':row.low>=45&&row.ready===1?'approved':'revise'
async function gates(db,now){
 const {results}=await db.prepare(gateSQL).bind(now,now-lifetime).all()
 return new Map(results.map(r=>[r.course+':'+r.revision,r]))
}
const gate=(all,c)=>statusOf(all.get(c.id+':'+c.revision))
export async function publicOutlines(db){
 const all=await gates(db,stamp())
 return {courses:outlines.map(({tests,...c})=>({...c,status:gate(all,c)}))}
}
const questions=(c,offset)=>c.tests.slice(offset,offset+2).map(({stem,options})=>({stem,options}))
const validAnswers=a=>Array.isArray(a)&&a.length===2&&a.every(x=>number(x,0,2))
const score=(c,a,offset)=>a.reduce((n,v,i)=>n+Number(v===c.tests[i+offset].correct),0)
const own=(db,key,course,revision,now)=>db.prepare('SELECT scores,note,decision,total FROM pilot_reviews WHERE reviewer=? AND course=? AND revision=? AND recorded>?').bind(key,course,revision,now-lifetime).first()

export async function pilotRequest(path,db,p,{reply,fail},now=stamp()){
 const endpoint=path.split('/').at(-1)
 const bad=()=>fail('invalid')
 if(endpoint==='apply'){
  if(p.consent!==true||!validText(p.institution,2,160)||!validText(p.email,5,254)||!/^[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+$/.test(p.email))return bad()
  await db.prepare('INSERT OR IGNORE INTO pilot_applications(id,institution,email,created) VALUES (?,?,?,?)').bind(random(),p.institution.trim(),p.email.trim().toLowerCase(),now).run()
  return reply({received:true})
 }
 const c=outlines.find(v=>v.id===p.course)
 if(!c)return bad()
 if(typeof p.code!=='string'||!/^[a-f0-9]{32}$/i.test(p.code))return fail('code',403)
 const key=await identity(p.code)
 if(endpoint==='learn')return learner(db,c,p,key,now,{reply,fail,bad})
 const logged=await db.prepare('SELECT reviewer FROM pilot_faculty WHERE access_digest=? AND revoked=0 AND expires>?').bind(key,now).first()
 if(!logged)return fail('code',403)
 if(c.revision!==p.revision)return fail('stale',409)
 const faculty=logged.reviewer
 if(endpoint==='review'){
  if(!Array.isArray(p.scores)||p.scores.length!==5||!p.scores.every(n=>number(n,1,10))
   ||!['approve','revise'].includes(p.decision)||!validText(p.note,20,600)||p.consent!==true||p.faculty!==true)return bad()
  const total=p.scores.reduce((n,x)=>n+x,0)
  const created=await db.prepare(`INSERT OR IGNORE INTO pilot_reviews(reviewer,course,revision,scores,total,decision,note,recorded)
    VALUES (?,?,?,?,?,?,?,?) RETURNING total`).bind(faculty,c.id,c.revision,JSON.stringify(p.scores),total,p.decision,p.note.trim(),now).first()
  if(!created)return fail('duplicate',409)
  return reply({score:total/5,status:gate(await gates(db,now),c)})
 }
 const status=gate(await gates(db,now),c)
 const review=await own(db,faculty,c.id,c.revision,now)
 if(endpoint==='panel'){
  const report=review&&status==='approved'?redact(await metrics(db,c.id,c.revision,now)):{student:null,faculty:null}
  return reply({status,review:review?{scores:JSON.parse(review.scores),decision:review.decision,note:review.note}:null,report})
 }
 if(endpoint!=='invite')return fail('missing',404)
 if(!review||status!=='approved')return fail('locked',403)
 if(!number(p.count,1,30)||!['student','faculty'].includes(p.role))return bad()
 const codes=Array.from({length:p.count},random)
 const rows=await Promise.all(codes.map(identity))
 await db.batch(rows.map(id=>db.prepare('INSERT INTO pilot_invites(id,course,revision,role,created,expires) VALUES (?,?,?,?,?,?)').bind(id,c.id,c.revision,p.role,now,now+30*day)))
 return reply({codes})
}

async function learner(db,c,p,id,now,{reply,fail,bad}){
 const {action}=p
 if(action==='withdraw'){
  await db.batch([
   db.prepare('DELETE FROM pilot_invites WHERE id=? AND course=?').bind(id,c.id),
   db.prepare('DELETE FROM pilot_learners WHERE id=? AND course=?').bind(id,c.id)
  ])
  return reply({deleted:true})
 }
 if(!['inspect','start','progress','rate','post'].includes(action))return bad()
 const invite=await db.prepare('SELECT course,revision,role,used,expires FROM pilot_invites WHERE id=? AND course=?').bind(id,c.id).first()
 if(!invite||!invite.used&&invite.expires<=now)return fail('code',403)
 if(invite.revision!==c.revision||action!=='inspect'&&p.revision!==c.revision)return fail('stale',409)
 const read=()=>db.prepare('SELECT started,seconds,step,mask,finished,pre,post,rating,issue FROM pilot_learners WHERE id=? AND started>?').bind(id,now-lifetime).first()
 let row=await read()
 if(!row&&invite.used)return fail('code',403)
 // Existing learners can still withdraw or rate if a new review freezes enrolment.
 if(action!=='rate'&&gate(await gates(db,now),c)!=='approved')return fail('locked',403)
 if(action==='start'){
  if(!validAnswers(p.answers)||p.adult!==true||p.consent!==true)return bad()
  if(!row){
   await db.batch([
    db.prepare(`INSERT OR IGNORE INTO pilot_learners(id,course,revision,role,started,seen,pre)
     SELECT id,course,revision,role,?,?,? FROM pilot_invites WHERE id=? AND used=0 AND expires>?`).bind(now,now,score(c,p.answers,0),id,now),
    db.prepare('UPDATE pilot_invites SET used=1 WHERE id=?').bind(id)
   ])
   row=await read()
   if(!row)return fail('code',403)
  }
 }else if(action!=='inspect'){
  if(!row)return fail('locked',403)
  if(action==='progress'){
   if(!number(p.step,1,11)||!number(p.mask,0,1023)||!number(p.seconds,0,lifetime)||typeof p.filed!=='boolean'||(p.filed&&p.mask!==1023))return bad()
   // Merge clocks monotonically. A delayed heartbeat cannot undo a completed step.
   const seconds=Math.max(0,Math.min(p.seconds,now-row.started))
   if(!p.filed&&(row.mask|p.mask)===row.mask&&(row.seconds>seconds||row.seconds===seconds&&(row.mask!==p.mask||row.step===p.step))){
    return reply({revision:c.revision,role:invite.role,questions:row.finished?questions(c,2):[],state:{...row,finished:!!row.finished}})
   }
   await db.prepare(`UPDATE pilot_learners SET
    step=CASE WHEN ?=1 THEN 11 WHEN ? >= seconds AND (mask | ?)=? THEN ? ELSE step END,
    mask=(mask | ?), seconds=MAX(seconds,?), seen=CASE WHEN ?=1 OR (mask | ?)<>mask OR ?>seconds OR (?=seconds AND mask=? AND step<>?) THEN MAX(seen,?) ELSE seen END,
    finished=CASE WHEN ?=1 THEN ? ELSE NULL END WHERE id=? AND finished IS NULL`)
    .bind(+p.filed,seconds,p.mask,p.mask,p.step,p.mask,seconds,+p.filed,p.mask,seconds,seconds,p.mask,p.step,now,+p.filed,now,id).run()
  }else if(action==='post'){
   if(!row.finished||!validAnswers(p.answers))return bad()
   await db.prepare('UPDATE pilot_learners SET post=? WHERE id=? AND post IS NULL AND finished IS NOT NULL').bind(score(c,p.answers,2),id).run()
  }else{
   if(!number(p.rating,1,10)||!['none','content','pace','interaction','ai','feedback','other'].includes(p.issue))return bad()
   await db.prepare('UPDATE pilot_learners SET rating=?,issue=? WHERE id=?').bind(p.rating,p.issue,id).run()
  }
  row=await read()
  if(!row)return fail('code',403)
 }
 return reply({revision:c.revision,role:invite.role,questions:row?.finished?questions(c,2):row?[]:questions(c,0),
  state:row?{...row,finished:!!row.finished}:null})
}

// Keep only the latest diagnostic. No stored history of individual attempts.
export async function pilotDaily(db,now=stamp()){
 await db.batch([
  db.prepare('DELETE FROM pilot_learners WHERE started<=?').bind(now-lifetime),
  db.prepare('DELETE FROM pilot_invites WHERE (used=0 AND expires<=?) OR (used=1 AND NOT EXISTS (SELECT 1 FROM pilot_learners WHERE id=pilot_invites.id))').bind(now),
  db.prepare('DELETE FROM pilot_reviews WHERE recorded<=?').bind(now-lifetime),
  db.prepare('DELETE FROM pilot_faculty WHERE expires<=?').bind(now),
  db.prepare('DELETE FROM pilot_applications WHERE created<=?').bind(now-lifetime)
 ])
 const all=await gates(db,now)
 const {withdrawals}=await db.prepare("SELECT withdrawals FROM pilot_generation WHERE id=1").first()
 const updates=[]
 for(const c of outlines){
  const status=gate(all,c)
  const report=await metrics(db,c.id,c.revision,now)
  const action=status==='pending'?{code:'faculty',message:'招募并核实高校教师，取得本版独立签审'}:
   status==='revise'?{code:'revise',message:'按评阅意见修改大纲，提交新版本复评'}:diagnose(report)
  updates.push(db.prepare(`INSERT OR REPLACE INTO pilot_priorities(course,revision,checked,status,summary,action)
   SELECT ?,?,?,?,?,? WHERE (SELECT withdrawals FROM pilot_generation WHERE id=1)=? AND (SELECT COUNT(*) FROM pilot_learners WHERE course=? AND revision=? AND started>? AND started<=?)=?`)
   .bind(c.id,c.revision,now,status,JSON.stringify(report),JSON.stringify(action),withdrawals,c.id,c.revision,now-lifetime,now,report.student.started+report.faculty.started))
 }
 await db.batch(updates)
}
