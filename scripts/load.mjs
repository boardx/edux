import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const tracks = [
 ['AI Foundations','AI 基础'], ['Research & Evidence','研究与证据'], ['Design Thinking','设计思维'],
 ['Innovation & Enterprise','创新与创业'], ['Inner Development','内在发展'], ['Collaboration & Leadership','协作与领导力'],
 ['Data & Computing','数据与计算'], ['Agents & Automation','智能体与自动化'], ['Ethics & Society','伦理与社会'], ['Teaching & Assessment','教学与评价']
]
const json = path => JSON.parse(readFileSync(new URL('../curriculum/'+path+'.json',import.meta.url)))
const valid = s => typeof s === 'string' && s.trim().length > 1
const modelWork = /\b(AI|models?|agents?|classifiers?|LLMs?)\b/i
const list = (a,n) => Array.isArray(a) && a.length===n && a.every(valid)
export const courses = []
for(const name of ['literacy','design','inner','engineering','faculty']){
 const {courses:batch,sources}=json(name)
 const kits=json('studios/'+name)
 assert.equal(batch.length,20)
 assert.equal(kits.length,4)
 for(const item of batch){
  const {id,refs,kit}=item
  const studio=kits.find(k=>k.id===id)
  const {native}=item
  assert(native && ['brief','briefZh','seed','evidence'].every(k=>valid(native[k])), 'Missing lab for '+id)
  assert(list(native.prompts,4) && native.prompts.every(s=>s.length>20), 'Incomplete labs for '+id)
  assert(/[一-鿿]/.test(native.briefZh) && native.seed.length>=50 && native.seed.length<=1500,'Check lab context for '+id)
  assert(item.sessions.every(s=>modelWork.test(s)),'AI missing from a session of '+id)
  assert(modelWork.test(item.outcome)&&modelWork.test(item.artifact),'Missing AI outcome or artifact for '+id)
  assert(item.rubric.some(s=>modelWork.test(s)),'Missing AI assessment for '+id)
  if(kit)assert.equal(native.seed,kit.case,'First case drift in '+id)
  assert.equal(id,courses.length+1)
  assert(['title','titleZh','question','questionZh','outcome','artifact','lab'].every(k=>valid(item[k])),id)
  assert(['Foundation','Intermediate','Advanced'].includes(item.level))
  assert(list(item.sessions,4)&&list(item.rubric,3))
  assert(refs.length>0 && refs.every(n=>sources[n] && valid(sources[n].name) && valid(sources[n].insight) && new URL(sources[n].url).protocol==='https:'))
  assert.equal(!!studio,(id-1)%10<2)
  assert.equal(!!kit,!!studio)
  if (studio){
   assert(studio.worksheet.every(s=>modelWork.test(s)),'Missing AI worksheet task for '+id)
   assert(list(studio.worksheet,4)&&valid(studio.guide)&&studio.more.length===3)
   for(const session of [kit,...studio.more]) assert(list(session.agenda,4)&&['example','debrief','case'].every(k=>valid(session[k])),id)
  }
  const track=Math.floor((id-1)/10)
  const [trackName,trackZh]=tracks[track]
  courses.push({...item,track,trackName,trackZh,studio,refs:refs.map(n=>sources[n])})
 }
}
for(const k of ['title','titleZh','question','outcome','lab','artifact']) assert.equal(new Set(courses.map(c=>c[k])).size,100,k)

assert.equal(new Set(courses.flatMap(c=>c.native.prompts)).size,400,'Duplicate session prompts')
