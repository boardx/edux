import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compileCycles} from './jobx-cycles.mjs'
import {publish} from './jobx-publish.mjs'
import {paths,topIds} from '../public/job-paths.js'

const groups=['engineering','product','business','data','creative']
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const code=id=>'EX'+String(id).padStart(3,'0')
const score=n=>[0,0.5,1].includes(n)
export const standard=[
 '明确工作场景、谁作决定、谁有权中止或接手。',
 '有独立初判、可执行的模型任务、保留原输出及人工裁决。',
 '输入和预期可重建，有可比较的人工或规则基线。',
 '用可查的原始记录、独立计算或盲审检验输出。',
 '可诱发具体故障，说明何时暂停，并复测恢复结果。',
 '提前说明计分对象和放行条件，无法通过时有处理办法。',
 '第三人凭版本、输入和操作记录可重做并比较结果。',
 '明确哪些数据可交给谁，并能检查越权或移除记录。',
 '改变一个关键条件，独立作出新判断并说明何时改判。',
 '交付可查证作品，向指定对象解释取舍和适用边界。'
]
export function compileReviews(catalogue,checks){
 const selected=groups.map(k=>JSON.parse(read('curriculum/selection/review-'+k+'.json')))
 const items=[],unique=new Set()
 assert.equal(new Set(topIds).size,30)
 for(const {courses,sources:refs} of selected){
  assert.equal(courses.length,6)
  assert(new Set(refs.map(r=>r.url)).size>=4)
  for(const {id,titleZh,title,rounds} of courses){
   const {job,pilot,titleZh:course}=catalogue[id-1]
   assert(topIds.includes(id)&&job.fit==='direct'&&rounds.length===10&&titleZh&&title,code(id))
   const key=job.profiles[0]
   const extra=checks.find(v=>v.id===id)?.checks||[]
   assert.equal(new Set(extra.map(x=>x.dimension)).size,extra.length)
   assert(extra.every(x=>Number.isInteger(x.dimension)&&x.dimension>=1&&x.dimension<=10&&score(x.now)&&x.reason))
   const steps=rounds.map(({zh,en,why,was,now,ref},d)=>{
    const source=refs[ref]
    const review=extra.find(x=>x.dimension===d+1)
    assert(Number.isInteger(ref)&&source?.finding&&source.name&&new URL(source.url).protocol==='https:',code(id)+' ref')
    assert(score(was)&&score(now)&&why.length>7&&/[一-鿿]/.test(zh)&&/[a-z]/i.test(en),code(id)+' rubric '+d)
    for(const s of [zh,en]){
     assert(s.length>=12&&!unique.has(s),code(id)+' repeated '+s)
     unique.add(s)
    }
    return {zh,en,why,was,initial:now,now:review?.now??now,review:review?.reason,source}
   })
   items.push({id,course,refs,title,titleZh,key,role:paths[key].role[1],pilot,base:job.applyZh,output:job.outputZh,steps,
    before:steps.reduce((sum,v)=>sum+v.was,0),after:steps.reduce((sum,v)=>sum+v.now,0)})
  }
 }
 assert.deepEqual(new Set(items.map(x=>x.id)),new Set(topIds))
 assert.deepEqual(checks.map(x=>x.id).sort((a,b)=>a-b),[...topIds].sort((a,b)=>a-b))
 return compileCycles(items,catalogue,standard)
}
export function writeProjects(catalogue,site){
 const report=compileReviews(catalogue,JSON.parse(read('docs/selection/crosscheck.json')))
 return {report,outlines:publish(report,site)}
}
