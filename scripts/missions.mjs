import {published,input} from './whole-course.mjs'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'

export const tracks=[1,2,11,12,21,22,31,32,41,42,43,44,45,46,47,48,49,50,51,52,61,62,71,72,81,82,91,92]
export function validate(m,id){
 const check=(ok,why)=>assert(ok,'EX'+id+' '+why)
 const pair=p=>Array.isArray(p)&&p.length===2&&p.every(s=>typeof s==='string'&&s.trim().length)&&(p[0]!==p[1]||!/[a-zA-Z]{3}/.test(p[0]))
 const source=x=>x?.name&&new URL(x.url).protocol==='https:'
 check(m.id===id&&m.rounds.length===10,'10 steps')
 check(source(m.comparator)&&pair(m.comparator.scope)&&pair(m.comparator.duration)&&pair(m.project)&&Number.isInteger(m.projectMinutes)&&m.projectMinutes>0,'course')
 const kinds=new Set(['select','branch','tune','pair','order'])
 for(const [i,r] of m.rounds.entries()){
  check(['title','goal','task','why','hint','transfer'].every(k=>pair(r[k])),i+' text')
  check(Number.isInteger(r.minutes)&&r.minutes>0&&source(r.source)&&pair(r.source.finding),i+' research')
  check(kinds.has(r.kind)&&r.kind!==m.rounds[i-1]?.kind,i+' mechanic')
  const a=r.answer,n=r.items?.length
  check(Array.isArray(a)&&a.length&&a.every(Number.isInteger),i+' answer')
  if(r.kind==='tune'){
   const [lo,hi,x]=r.range
   check(lo<=x&&x<=hi&&x!==a[0]&&a.length===1&&lo<=a[0]&&a[0]<=hi&&pair(r.unit),i+' range')
  }else{
   check(r.items.every(pair)&&new Set(a).size===a.length&&a.every(j=>j>=0&&j<n),i+' choices')
   if(r.kind==='select')check(a.length<n&&a.every((j,k)=>k===0||j>a[k-1]),i+' subset')
   if(r.kind==='branch')check(a.length===1&&r.effects.length===n&&r.effects.every(pair),i+' consequences')
   if(r.kind==='pair')check(a.length===n&&r.targets.length===n&&r.targets.every(pair),i+' pairs')
   if(r.kind==='order')check(a.length===n&&a.some((j,k)=>j!==k),i+' shuffle')
  }
 }
 check(new Set(m.rounds.map(r=>r.kind)).size===5,'five interactions')
 check(new Set(m.rounds.map(r=>r.title[1])).size===10,'distinct missions')
}
export function makeMissions(site,courses,draft){
 mkdirSync(site+'/missions',{recursive:true})
 const map=new Map(),names=new Set(),sources=new Set()
 const doc=['# Education X · 自学时长与课程研究','每门的自学估计等于十项操作、阅读与复盘任务的设计分钟数，加上独立作品时间。未包含可选实验室、老师安排的研讨、等待模型或站外深入阅读。对照课按平台原口径列出。实际用时请在学习中心查看。','课程采用原创教学模拟。引用页提供方法、观察或真实数据，练习中的另设情境不代表来源机构的结论。','| 课程 | 十项任务 | 作品 | 预计自学 | 参考课程 | 平台时长 |','|---|---:|---:|---:|---|---|']
 const details=[]
 for(const id of tracks){
  const path='curriculum/missions/'+id+'.json'
  if(draft&&(!existsSync(path)||!existsSync('public/scenes/s'+id+'.js')))continue
  let iterations=10
  if(draft){
   iterations=0
   while(iterations<10&&existsSync(input(id,iterations+1)))iterations++
  }
  const m=published(id,iterations)
  validate(m,id)
  assert(existsSync('public/scenes/s'+id+'.js'))
  const c=courses[id-1],ref=m.comparator
  const minutes=m.rounds.reduce((s,r)=>s+r.minutes,0)
  const total=minutes+m.projectMinutes
  map.set(id,{minutes,total,projectMinutes:m.projectMinutes})
  names.add(ref.url)
  writeFileSync(site+'/missions/'+id+'.json',JSON.stringify(m))
  doc.push(`| [${c.titleZh}](https://edux.us/?lang=zh#learn-${id}) | ${minutes} | ${m.projectMinutes} | ${total} 分钟 | [${ref.name.replaceAll('|','·')}](${ref.url}) | ${ref.duration[1]} |`)
  details.push('\n## '+id+' · '+c.titleZh+'\n\n'+ref.scope[1]+'\n\n独立作品 · '+m.project[1]+'\n')
  for(const [j,r] of m.rounds.entries()){
   sources.add(r.source.url)
   details.push(`### ${j+1}. ${r.title[1]} · ${r.minutes} 分钟\n\n${r.task[1]}\n\n${r.source.finding[1]} [${r.source.name}](${r.source.url})\n\n追问 · ${r.transfer[1]}\n`)
  }
 }
 if(!draft){
  writeFileSync('docs/workload-research.md',[...doc,...details].join('\n'))
  console.log(map.size,'studios',names.size,'comparator URLs',sources.size,'research URLs')
 }
 return map
}
