import assert from 'node:assert/strict'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {pilots,json} from './whole-course.mjs'
import {digest} from './episodes.mjs'

export function compileOutlines(){
 const curriculum=json('dist/site/library.json')
 // Use one complete set so a missing private assessment cannot silently become a demo.
 const plans=existsSync('curriculum/faculty')?'curriculum/faculty':'curriculum/faculty-demo'
 const dual=v=>assert(Array.isArray(v)&&v.length===2&&v.every(s=>typeof s==='string'&&s.trim())&&/[a-z]/i.test(v[0])&&/[\u3400-\u9fff]/u.test(v[1]),'Expected bilingual content')
 const result=pilots.map(id=>{
  const lesson=json('dist/site/missions/'+id+'.json'),plan=json(plans+'/'+id+'.json')
  const c=curriculum.find(c=>c.id===id)
  assert(c.pilot&&lesson.rounds.length===10&&c.study.total===lesson.projectMinutes+lesson.rounds.reduce((a,s)=>a+s.minutes,0))
  assert.equal(plan.outcomes.length,3)
  ;[plan.prerequisite,...plan.outcomes,plan.standard,plan.boundary,plan.transfer,plan.evidence.finding].forEach(dual)
  assert.equal(new URL(plan.evidence.url).protocol,'https:')
  assert.equal(plan.tests.length,4)
  for(const q of plan.tests){
   assert([0,1,2].includes(q.correct)&&q.options.length===3)
   ;[q.stem,...q.options,q.why].forEach(dual)
   for(const n of [0,1])assert.equal(new Set(q.options.map(o=>o[n])).size,3)
  }
  assert.equal(new Set(plan.tests.map(q=>q.stem[0])).size,4)
  const title=[c.title,c.titleZh]
  const revision=digest([title,lesson,plan,readFileSync('public/scenes/s'+id+'.js','utf8')]).slice(0,16)
  const steps=lesson.rounds.map(({title,goal,task,minutes})=>({title,goal,task,minutes}))
  return {id,title,revision,steps,minutes:c.study.total,project:lesson.project,projectMinutes:lesson.projectMinutes,
   prerequisite:plan.prerequisite,outcomes:plan.outcomes,standard:plan.standard,boundary:plan.boundary,transfer:plan.transfer,evidence:plan.evidence,tests:plan.tests}
 })
 writeFileSync('dist/pilot-private.json',JSON.stringify(result))
 return result
}
