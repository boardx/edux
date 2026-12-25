import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {paths,jobIds,topIds,projectURL} from '../public/job-paths.js'

const code=id=>'EX'+String(id).padStart(3,'0')
const url=id=>'https://edux.us/?lang=zh#course-'+id
const kind=job=>job.fit==='direct'?'直接练习':'能力迁移'
const level={Foundation:'入门',Intermediate:'中级',Advanced:'高级'}
const name=key=>paths[key].role[1]
const source=group=>JSON.parse(readFileSync(new URL('../curriculum/selection/'+group+'.json',import.meta.url)))
export function attachSelection(courses){
 const fields=['need','ready','output','apply']
 const unique=new Set()
 for(const [i,group] of ['literacy','design','inner','engineering','faculty'].entries()){
  const batch=source(group)
  assert.equal(batch.length,20,group)
  for(const [j,{id,...job}] of batch.entries()){
   assert.equal(id,i*20+j+1,group)
   assert.equal(courses[id-1].id,id)
   const {profiles,fit}=job
   assert(Array.isArray(profiles)&&profiles.length>=1&&profiles.length<=3&&new Set(profiles).size===profiles.length&&profiles.every(k=>Object.hasOwn(paths,k)),code(id)+' profiles')
   assert(['direct','transfer'].includes(fit),code(id)+' fit')
   for(const f of fields)for(const lang of ['','Zh']){
    const value=job[f+lang]
    assert(typeof value==='string'&&(lang?/[一-鿿]/:/[a-z]/i).test(value)&&!/[<>|\n]/.test(value),code(id)+' '+f+lang)
    if(f==='ready')continue
    assert(!unique.has(value),code(id)+' repeated '+f+lang)
    unique.add(value)
   }
   courses[id-1].job=job
  }
 }
 assert.equal(Object.keys(paths).length,8)
 assert.equal(jobIds.length,20)
 assert.equal(new Set(jobIds).size,20)
 for(const [key,p] of Object.entries(paths)){
  assert(p.steps.length>=2&&p.steps.length<=3)
  assert(courses.some(c=>c.pilot&&c.job.profiles[0]===key),'No pilot for '+key)
  for(const [id] of p.steps){
   const {job}=courses[id-1]
   assert(job.fit==='direct'&&job.profiles[0]===key,code(id)+' path '+key)
  }
 }
}
export function jobIndex(courses){
 const pilots=courses.filter(c=>c.pilot)
 const shared=pilots.filter(c=>jobIds.includes(c.id)).length
 const parts=['# Education X · 从 JobX 岗位选课',
  '先选要交付的作品，再按缺口选课。八条路线共用一套 100 门课程库，课号固定。每条路线中的顺序是练习建议，有相应经验可以直接从缺少的证据开始。',
  '## JobX 岗位精选 20 门',
  '按工作任务精选 20 门，其中 '+shared+' 门已有完整试教包，另 '+(20-shared)+' 门为课程设计。教师找现成教案可看下方的试教清单。每门可安排 4 次 90 分钟课堂。自学估时另列，不含岗位加练。',
  '直接练习表示课上实际执行了一项岗位操作。能力迁移表示需要把课内方法用于另一个任务。下列数字和验收条件来自 JobX 的教学模拟，不能当作雇主筛选线或个人业绩。只使用虚构材料，注明模型、模拟输出和本人核查记录。']
 for(const [key,p] of Object.entries(paths)){
  parts.push('### '+name(key)+' / '+p.role[0],p.from[1]+'。'+p.sample[1],
    p.steps.map(([id,,task],i)=>{
     const c=courses[id-1]
     return (i+1)+'. ['+code(id)+' '+c.titleZh+']('+url(id)+') · '+task+' · '+(c.pilot?'试教包':'课程设计')+' · '+c.job.outputZh
    }).join('\n'),
    '**独立加练**　'+p.check[1]+p.gap[1]+' [JobX 七天作品]('+projectURL(key)+') · [岗位原文 · '+p.source[0]+']('+p.source[1]+')')
 }
 parts.push('## Top 30 岗位实战','以上 20 门加上下列 10 门专项，每门在本索引后文提供生活练习、十步实战、独立答辩题与外部依据。每门独立修订 100 轮。设计思维从 EX021 和 EX022 的组合练习开始。通读十步再开始，写下独立初判，保存模型输入、原始回复、人工核验和最终裁决。推荐顺序按工作流程编排，不代表招聘热度或学生成绩。',
   topIds.slice(jobIds.length).map(id=>{
    const c=courses[id-1]
    return '- ['+code(id)+' '+c.titleZh+']('+url(id)+') · '+name(c.job.profiles[0])+' · '+c.job.needZh
   }).join('\n'))
 const table=['| 课号与试教课 | 主要岗位 | 关联 | 课内作品 | 自学估时 |','|---|---|---|---|---:|']
 for(const c of pilots){
  const {job:j}=c
  table.push('| ['+code(c.id)+' '+c.titleZh+']('+url(c.id)+') | '+name(j.profiles[0])+' | '+kind(j)+' | '+j.outputZh+' | '+(c.study?c.study.total+' 分钟':'待测')+' |')
 }
 parts.push('## 20 门试教课程','十个教学方向各两门。每门有教师教案、学生任务和十项互动自学。下表按课号排列，岗位列只标主要用途。',table.join('\n'),
  '## 全部 100 门课程','各课附主要岗位、适用任务、准备建议和独立加练。兼用岗位只作相邻方向参考。课程设计也有案例和实验，完整试教包另行标注。')
 return parts
}
export function courseGuide(c){
 const {job:j}=c
 return [
  '**'+level[c.level]+' · '+name(j.profiles[0])+' · '+kind(j)+(jobIds.includes(c.id)?' · JobX 精选':'')+'**　'+j.needZh,
  '建议起点 · '+j.readyZh,
  '岗位加练（课外） · '+j.applyZh+(j.profiles.length>1?'　兼用方向 · '+j.profiles.slice(1).map(name).join('、'):'')
 ].join('\n\n')
}
