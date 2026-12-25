import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {digest} from '../scripts/episodes.mjs'
import {advance,seed,cards} from '../scripts/jobx-cycles.mjs'
import {compileReviews} from '../scripts/jobx-review.mjs'
import {paths,jobIds,topIds,selectCourses} from '../public/job-paths.js'
const read=f=>readFileSync(f,'utf8')
const parse=f=>JSON.parse(read(f))
const library=parse('dist/site/library.json')
const report=compileReviews(library,parse('docs/selection/crosscheck.json'))
const ids=opts=>selectCourses(library,opts).map(c=>c.id)

test('JobX paths cover eight roles, with 20 featured, 30 extended and 20 teaching kits kept distinct',()=>{
 assert.equal(library.length,100)
 assert.deepEqual(ids({featured:20}),jobIds)
 assert.deepEqual(ids({featured:30}),topIds)
 assert.equal(ids({pilot:true}).length,20)
 assert.equal(ids({pilot:true,featured:20}).length,10)
 assert.equal(ids({pilot:true,featured:30}).length,12)
 assert.equal(ids({featured:30,role:'Product',query:'EX004'})[0],4)
 for(const [key,path] of Object.entries(paths)){
  const steps=path.steps.map(x=>x[0])
  assert.deepEqual(ids({featured:20,role:key}),steps)
  assert(ids({role:key,pilot:true}).length>0)
  for(const query of path.role)assert.equal(ids({query})[0],steps[0],query)
 }
 assert.deepEqual(ids({featured:30,role:'Product',subject:0,level:'Intermediate'}),[4,5])
 assert.deepEqual(ids({query:'AI 文献检索'}),[12])
 assert.equal(ids({query:'FDE'})[0],71)
 assert.equal(ids({query:'售前'})[0],31)
})

test('Thirty independent version chains each have 100 unique, reproducible edits against ten dimensions',()=>{
 const {journal,courses,axes}=report
 assert.deepEqual(parse('docs/jobx100/journal.json'),report)
 assert.equal(journal.length,3000)
 assert.equal(new Set(journal.map(r=>r.after)).size,3000)
 assert.equal(new Set(courses.flatMap(c=>c.steps.flatMap(s=>s.edits))).size,3000)
 assert.equal(axes.length,10)
 assert.deepEqual(new Set(courses.map(c=>c.id)),new Set(topIds))
 for(const c of courses){
  const rows=journal.filter(r=>r.id===c.id)
  const state=seed(c)
  assert.equal(rows.length,100)
  for(const [i,r] of rows.entries()){
   const d=i%10,p=Math.floor(i/10)
   assert.deepEqual([r.round,r.axis,r.phase],[i+1,d+1,p+1])
   assert.equal(digest(state),r.before)
   state.axes[d].changes.push(c.steps[d].edits[p])
   assert.equal(digest(state),r.after)
   assert.equal(cards(state,true)[d].length,p+2)
   assert.equal(cards(state,false)[d].at(-1)===cards(state,true)[d].at(-1),![3,5,6,7].includes(p))
  }
  assert.equal(digest(state),c.digest)
  assert.throws(()=>advance(seed(c),c,2))
  assert.equal(c.after,c.steps.reduce((v,s)=>v+s.now,0))
  assert(c.after>=0&&c.after<=10)
  assert(c.steps.every(s=>[0,.5,1].includes(s.now)&&s.why&&s.source.finding))
 }
 assert.equal(axes.reduce((n,d)=>n+d.partial,0),courses.flatMap(c=>c.steps).filter(s=>s.now<1).length)
})

test('The 30 life challenges including design thinking and related job rubrics reach the downloadable and online editions',()=>{
 const index=read('docs/courses-zh.md'),html=read('docs/JobX-Top30.html')
 assert.equal(report.courses[0].pair,21)
 assert.match(report.courses[0].skill,/设计思维/)
 assert(!html.includes('<!--JS-->'))
 assert(!read('dist/site/skills.html').includes('<script>'))
 for(const c of report.courses){
  const p=parse('dist/site/materials/jobx-'+c.id+'.json')
  const text=read('docs/jobx100/EX'+String(c.id).padStart(3,'0')+'.md')
  assert.equal(p.titleZh,c.titleZh)
  assert.equal(p.skill,c.skill)
  assert.deepEqual(p.tasks,c.steps.map(s=>[s.en,s.zh,s.original.url,s.original.name]))
  assert(p.tasks.every(([,zh])=>index.includes(zh.replaceAll('\n',' ').replaceAll('|','｜'))))
  for(const v of [c.prompt,c.doIt,c.situation,c.exam[0],c.skill,c.later])assert(html.includes(v)&&index.includes(v)&&text.includes(v),c.skill+' '+v)
  assert.equal((text.match(/^- 第 \d+ 轮/gm)||[]).length,100)
  assert.equal((text.match(/^### D\d+ /gm)||[]).length,10)
  assert(c.steps.flatMap(s=>s.edits).every(edit=>text.includes(edit)))
 }
})

test('EX004, EX030 and EX067 distinguish identical totals, cutoff equality and a held-out miss',()=>{
 const allowed=(clear,review)=>clear>=11&&review===4
 const failures=[]
 for(let clear=0;clear<=12;clear++)for(let review=0;review<=4;review++){
  if(clear+review>=15&&!allowed(clear,review))failures.push([clear,review])
 }
 assert.deepEqual(failures,[[12,3]])
 const clear=[...Array(11).fill(.2),.5],review=[.6,.8,.9,.95]
 for(const cutoff of [.5,.8]){
  const x=clear.filter(n=>n<cutoff).length,y=review.filter(n=>n>=cutoff).length
  assert.equal(x+y,15)
  assert.equal(allowed(x,y),cutoff===.5)
 }
 assert(.49<.5)
 assert.match(report.courses.find(c=>c.id===67).steps[8].zh,/0\.49/)
})

test('EX011, EX032, EX061, EX062 and EX077 reproduce the numerical counterexamples',()=>{
 assert.deepEqual([(20-2)/40,(12-2)/(20-2)],[.45,10/18])
 const activations=new Set([1,2,1,4,9].filter(n=>n<=8))
 assert.equal(activations.size/8,.375)
 const minutes=(n,extra=0)=>(10-n)*3+7*n+10*extra
 assert.deepEqual([2,5,6].map(n=>50-minutes(n)),[12,0,-4])
 assert(50>minutes(4)&&50<minutes(4,1))
 assert(19/20>18/20&&27/60>12/30)
 assert.deepEqual([(18+12)/50,(19+27)/80,Number((.4*19/20+.6*27/60).toFixed(2))],[.6,.575,.65])
 assert.equal((19+27+27)/(20+60+60),73/140)
 const changes=Array.from({length:12},(_,i)=>Number(i<2)-Number(i===6||i===7))
 assert.deepEqual([1,-1,0].map(x=>changes.filter(v=>v===x).length),[2,2,8])
})
