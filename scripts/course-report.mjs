import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {pilots,input,json,courseAt,assertScores} from './whole-course.mjs'
import {digest} from './episodes.mjs'
const site=process.env.EDUX_EVALUATED_SITE||'dist/site/'
const folder='docs/course-cycles/',runs='.local/course-cycles/',draft=process.argv.includes('--draft')
mkdirSync(folder,{recursive:true})
const metadata=json(site+'library.json')
const sourceFiles=new Set(),materials=new Set()
const archive=[]
const out=[]
let walked=0
const avg=a=>+(a.reduce((x,y)=>x+y,0)/5).toFixed(1)
function brief(v,id,k,phase){
 assert(v.id===id&&v.cycle===k&&v.phase===phase)
 assert(v.portfolio&&v.restored&&v.filed&&v.errors.length===0)
 assert.equal(v.steps.length,10)
 assert(v.steps.filter(q=>q.attempts>1).length>=5)
 assert(v.steps.every(q=>q.feedback&&q.finding&&q.frames?.length===3))
 assert(v.review.length>=5&&v.exportSha256.length===64)
 const result={start:v.started,end:v.finished,build:v.hash,ui:v.ui,steps:v.steps.length,secondTries:v.steps.filter(q=>q.attempts>1).length,portfolio:v.exportSha256,restored:v.restored,reviewLinks:v.review.length,checked:v.supportChecked||[],sheet:v.worksheet||false,newSample:!!v.updated}
 walked++
 return result
}
const issues=[]
for(const id of pilots){
 const c=metadata.find(m=>m.id===id)
 const row={id,title:c.titleZh,rounds:[]}
 const final=existsSync(input(id,'final'))?json(input(id,'final')):null
 let last=0
 const path=(k,p)=>runs+id+'-'+k+'-'+p+'.json'
 for(let k=1;k<=10;k++){
  if(draft&&!existsSync(path(k,'post')))break
  const item=json(input(id,k)),prev=json(path(k,'pre')),after=json(path(k,'post'))
  assert(Date.parse(prev.started)>=last&&prev.finished<=after.started&&after.finished>=after.started,'ordering EX'+id+' '+k)
  assert.notEqual(prev.hash,after.hash)
  assert.equal(prev.hash,digest(courseAt(id,k-1)))
  assert.equal(after.hash,digest(courseAt(id,k)))
  if(after.reviewHash!==digest(item)){
   assert(id===2&&k===1,'review record changed '+id+' '+k)
   issues.push('EX002 第 1 轮在复测后清理了研究链接的重定向尾注，课程内容摘要未变。')
  }
  const reassessed=k===10?final:existsSync(input(id,k+1))?json(input(id,k+1)):null
  if(reassessed)assertScores(reassessed.scores)
  sourceFiles.add(item.source)
  for(const f of [path(k,'pre'),path(k,'post'),input(id,k)])archive.push(f)
  const {patch,...record}=item
  const delta=Object.keys(patch).filter(name=>name!=='edits')
  for(const key of delta)assert(after.supportChecked.includes(key))
  row.rounds.push({...record,number:k,score:avg(item.scores),afterScores:reassessed?.scores,afterScore:reassessed?avg(reassessed.scores):null,
   edits:patch.edits?.map(e=>e.step)||[],delta,lang:prev.lang,width:prev.width,
   before:brief(prev,id,k,'pre'),after:brief(after,id,k,'post')})
  last=Date.parse(after.finished)
 }
 if(!draft){
  assert.equal(row.rounds.length,10)
  assert(final?.reason,'missing final assessment for '+id)
  assertScores(final.scores)
  assert(existsSync(input(id,'student')))
  archive.push(input(id,'student'),input(id,'final'))
  for(const name of ['sample','unseen'])if(existsSync(input(id,name)))archive.push(input(id,name))
 }
 if(final){
  row.scores=final.scores
  row.reason=final.reason
  row.score=avg(final.scores)
 }
 if(existsSync(input(id,'unseen'))){
  const sample=json(input(id,'unseen')),m=courseAt(id)
  row.unseen={notes:sample.notes,disagreement:m.rounds.flatMap((r,j)=>digest(r.answer)!==digest(sample.answers[j])?[j+1]:[])}
  row.clarified=json('curriculum/reviews/clarifications.json')[id]?.map(x=>x.step)||[]
 }
 row.rechecks=[]
 for(const key of ['followup','second']){
  if(!existsSync(input(id,key)))continue
  const extra=json(input(id,key))
  assertScores(extra.scores)
  for(const k of ['reason','source','finding','problem','check','change'])assert(extra[k])
  row.rechecks.push({...extra,before:row.scores,initial:row.score,score:avg(extra.scores)})
  row.scores=extra.scores
  row.reason=extra.reason
  row.score=avg(extra.scores)
  archive.push(input(id,key))
 }
 if(row.rounds.length)out.push(row)
}
const names=['目标与知识','AI 判断与证据','交互与认知负担','纠错与独立完成','迁移与作品评价']
const diff=out.map(r=>r.unseen?.disagreement?.length||0).reduce((a,b)=>a+b)
const doc={blindDifferences:diff,method:'AI 以学生视角评阅。五项等权，9 分指整门均分。每轮体验全部活动与作品，前九轮用下一轮同版评阅复评，第十轮单独复评。浏览器按答案表操作，含故意错答与模拟作品。另做 200 题独立盲答和专项补修，原分保留。',walked,sources:sourceFiles.size,names,issues,courses:out}
if(!draft){
 assert.equal(walked,400)
 archive.push('curriculum/reviews/clarifications.json','curriculum/reviews/README.md','scripts/walk-course.mjs','scripts/run-course-cycles.mjs','scripts/whole-course.mjs','scripts/independent.mjs','scripts/replay-release.mjs','scripts/try71.mjs','test/full-practice.mjs','test/trial71.mjs')
 for(const path of ['ollama71','coach71','trial71','live-trial71','practice','live-practice','release'])if(existsSync(folder+path+'.json'))archive.push(folder+path+'.json')
 for(const id of pilots)archive.push('curriculum/missions/'+id+'.json')
 archive.push(folder+'records.json')
 writeFileSync(folder+'records.json',JSON.stringify(doc,null,1)+'\n')
 execFileSync('zip',['-q','-X',folder+'evidence.zip',...archive])
}
const mixed=JSON.stringify(doc).replaceAll('<','\\u003c')
const template=readFileSync('scripts/course-report.html','utf8')
writeFileSync(draft?'.local/report.html':folder+'index.html',template.replace('/*DATA*/',()=>mixed))
console.log(walked,'full journeys ·',sourceFiles.size,'unique sources ·',out.filter(r=>r.score>=9).length,'at 9+')

