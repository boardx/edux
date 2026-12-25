import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
export function attachBenchmarks(catalogue,draft){
 const refs=new Map()
 for(const file of readdirSync('curriculum/benchmarks').filter(s=>s.endsWith('.json'))){
  for(const item of JSON.parse(readFileSync('curriculum/benchmarks/'+file))){
   assert(Number.isInteger(item.id)&&catalogue[item.id-1]&&!refs.has(item.id)&&!catalogue[item.id-1].study,'benchmark ID '+item.id)
   refs.set(item.id,item)
  }
 }
 const intro=['# 全部课程的线上课程工作量对照','本站的课堂组织与学生的自主学习各有独立的时间口径。','- 互动自学课按实作拆分。每项包括题内材料阅读、一次操作与判断、查看反馈、简短复盘。独立作品另列。合计是学习设计估时，尚未用学生样本校准。','- 其余课程已提供教学设计、3D 挑战与 AI 实验。自学总时长待测，避免从相邻 MOOC 的完整学期或视频长度直接推算。','- 课堂时间由教师另行安排。试教包提供四次 90 分钟的可选教案。课外实践、站外原文深读、额外实验及模型等待时间不计入自学估时。','- 平台公布的时间可能变化。周数与每周投入、全课工作量、单元时间和视频长度应分别理解。','[逐关研究与计时](workload-research.md) · [内在发展与协作](comparison-inner.md) · [AI 素养与检索](comparison-literacy.md) · [设计与创业](comparison-design.md) · [数据与智能体](comparison-data.md) · [教师发展与公平](comparison-faculty.md)','| 课号与课程 | 本站预计自学 | 相邻公开课 | 对方公布的时间 | 与本课的关系 |','|---|---:|---|---|---|']
 const urls=new Set()
 const clean=s=>s.replaceAll('|','·').replaceAll('\n',' ')
 for(const c of catalogue){
  const ref=c.study?JSON.parse(readFileSync('curriculum/missions/'+c.id+'.json')).comparator:refs.get(c.id)
  if(draft&&!ref)continue
  assert(ref?.name&&new URL(ref.url).protocol==='https:','Missing reference EX'+c.id)
  for(const pair of [ref.scope,ref.duration])assert(pair.length===2&&pair.every(s=>typeof s==='string'&&s.trim()),'reference copy EX'+c.id)
  urls.add(ref.url)
  c.benchmark=ref
  const path=c.study?'learn':'course'
  intro.push(`| [${c.id} · ${clean(c.titleZh)}](https://edux.us/?lang=zh#${path}-${c.id}) | ${c.study?c.study.total+' 分钟':'待测'} | [${clean(ref.name)}](${ref.url}) | ${clean(ref.duration[1])} | ${clean(ref.scope[1])} |`)
 }
 if(!draft){
  writeFileSync('docs/comparison-all.md',intro.join('\n')+'\n')
  console.log('100 course comparisons ·',urls.size,'distinct online course URLs')
 }
}
