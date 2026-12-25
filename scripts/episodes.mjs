import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

export const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
export function episodeFor(course,draft=false){
 const path='curriculum/episodes/'+course.id+'.json'
 if(draft&&!existsSync(path))return
 const e=JSON.parse(readFileSync(path,'utf8'))
 assert.equal(e.id,course.id,path)
 const isText=s=>typeof s==='string'&&s.trim().length>0
 const cn=s=>isText(s)&&/[\u3400-\u9fff]/.test(s)
 function pair(a,k){
  assert(Array.isArray(a)&&a.length===2&&a.every(isText)&&cn(a[1])&&/[a-z]/i.test(a[0])&&a[0]!==a[1],path+' '+k+' '+JSON.stringify(a))
 }
 for(const k of ['hook','scene','claim','twist','next'])pair(e[k],k)
 assert.equal(e.cards.length,3,path)
 assert.deepEqual(new Set(e.cards.map(c=>c.valid)),new Set([true,false]),path)
 assert.equal(e.options.length,3,path)
 assert([0,1,2].includes(e.answer),path)
 for(const card of e.cards)pair(card.name,'name')
 for(const item of [...e.cards,...e.options]){
  pair(item.text,'text')
  pair(item.why,'why')
 }
 for(const lang of [0,1]){
  for(const group of [e.cards,e.options]){
   for(const key of ['text','why'])assert.equal(new Set(group.map(i=>i[key][lang])).size,3,path+' '+key)
  }
 }
 for(const k of ['seed','outcome','artifact','evidence'])assert(cn(e.zh[k]),path+' '+k)
 for(const [k,n] of Object.entries({sessions:4,prompts:4,rubric:3,cases:course.studio?3:0})){
  assert.equal(e.zh[k].length,n,path+' '+k)
  assert(e.zh[k].every(cn),path+' '+k)
 }
 if(course.studio){
  const kitPath='curriculum/episodes/'+course.id+'-kit.json'
  if(!draft||existsSync(kitPath)){
   const kit=JSON.parse(readFileSync(kitPath,'utf8'))
   assert(cn(kit.guide)&&kit.worksheet.length===4&&kit.worksheet.every(cn),kitPath)
   assert.equal(kit.lessons.length,4,kitPath)
   for(const l of kit.lessons)assert(l.agenda.length===4&&l.agenda.every(cn)&&cn(l.example)&&cn(l.debrief),kitPath)
   e.zh.teaching=kit
  }
 }
 return e
}
export function material(c,draft=false){
 const episode=episodeFor(c,draft)
 if(!episode)return c
 const {zh,...challenge}=episode
 return {...c,zh,challenge}
}
