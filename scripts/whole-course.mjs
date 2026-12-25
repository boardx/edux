import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {digest} from './episodes.mjs'
export const pilots=[1,2,11,12,21,22,31,32,41,42,51,52,61,62,71,72,81,82,91,92]
export const dir='curriculum/reviews/'
export const json=f=>JSON.parse(readFileSync(f,'utf8'))
export const input=(id,round)=>dir+id+'-'+round+'.json'
export const raw=id=>json('curriculum/missions/'+id+'.json')
const bilingual=v=>Array.isArray(v)&&v.length===2&&v.every(s=>typeof s==='string'&&s.trim())&&/[\u3400-\u9fff]/u.test(v[1])&&/[a-z]/i.test(v[0])
export function assertScores(a){
 assert(Array.isArray(a)&&a.length===5&&a.every(n=>Number.isFinite(n)&&n>=0&&n<=10&&Number.isInteger(2*n)),'five 0..10 scores')
}
export function revise(prev,record){
 const m=structuredClone(prev)
 const {patch,scores,problem,source,finding,change,check,next}=record
 assertScores(scores)
 assert([problem,source,finding,change,check,next].every(s=>typeof s==='string'&&s.trim().length>4),'review incomplete')
 assert.equal(new URL(source).protocol,'https:')
 assert(patch&&Object.keys(patch).length)
 for(const [key,value] of Object.entries(patch)){
  if(key==='edits'){
   assert(Array.isArray(value)&&value.length)
   for(const {step,...items} of value){
    assert(Number.isInteger(step)&&step>=1&&step<=10&&Object.keys(items).length,'step')
    for(const [field,v] of Object.entries(items)){
     assert(['goal','task','hint','why','transfer'].includes(field)&&bilingual(v),'invalid '+field)
     m.rounds[step-1][field]=v
    }
   }
   continue
  }
  if(['brief','template','resources'].includes(key))assert(bilingual(value),key)
  else if(['challenge','recall'].includes(key)){
   assert([0,1].includes(value.correct)&&bilingual(value.claim)&&bilingual(value.reason)&&value.choices.length===2&&value.choices.every(bilingual),key)
  }else{
   const count={worked:2,lens:m.rounds.filter(r=>r.kind==='tune').length,rescue:2,bridge:2,criteria:3,exemplar:2}
   assert(Object.hasOwn(count,key)&&value.length===count[key]&&value.every(bilingual),'bad '+key)
  }
  m.support??={}
  m.support[key]=value
 }
 assert(digest(m)!==digest(prev),'no change to lesson')
 return m
}
export function courseAt(id,iteration=10){
 let m=raw(id)
 if(pilots.includes(id))for(let j=1;j<=iteration;j++)m=revise(m,json(input(id,j)))
 return m
}

// Editorial clarifications found in a separate blind solve. Keep original
// snapshots reproducible and preserve the exact answer keys across builds.
export function published(id,cycle=10){
 const m=courseAt(id,cycle)
 if(cycle!==10||!pilots.includes(id))return m
 const extras=json(dir+'clarifications.json')[id]||[]
 for(const {step,item,wording,project,...fields} of extras){
  const r=m.rounds[step-1]
  for(const [k,v] of Object.entries(fields)){
   assert(['goal','task','hint','why','transfer'].includes(k)&&bilingual(v))
   r[k]=v
  }
  if(wording){
   assert(r.items[item]&&bilingual(wording))
   r.items[item]=wording
  }
  if(project){assert(bilingual(project));m.project=project}
 }
 return m
}
