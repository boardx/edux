import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {digest} from './episodes.mjs'
import {topIds,dimensions,projectURL} from '../public/job-paths.js'

const files=file=>readFileSync(new URL('../curriculum/jobx100/'+file,import.meta.url),'utf8')
const rows=file=>files(file).trim().split(/\r?\n/).filter(Boolean).map(r=>r.split('|').map(v=>v.trim()))
const families=['提问与判断','学习与创造','数据与推理','沟通与协作','设计人与 AI 的分工','责任与恢复']
export const phases=['明确责任','提供样本','修改操作','给出可观察预期','引入反例','修正方法','复测修正','改变条件','保存证据','设置否决项']
export const prompts=['这项决定由谁把关？','用什么具体材料做判断？','学习者亲手做什么？','应当能观察到什么？','怎样让看似正确的做法失败？','怎样针对这个错误改做法？','如何知道修改生效了？','条件改变时应如何处理？','他人能检查哪份证据？','出现什么现象必须退回？']
const framework={
 design:['Stanford d.school · Design Thinking Bootleg','https://dschool.stanford.edu/tools/design-thinking-bootleg','观察、界定、构思、原型和测试可以来回切换。本课用失败的操作决定下一版改什么。'],
 life:['欧盟联合研究中心 · LifeComp','https://joint-research-centre.ec.europa.eu/scientific-activities/key-competences-lifelong-learning/lifecomp/lifecomp-conceptual-reference-model_en','个人调节、与人协作和学习能力共同影响行动。练习要求本人或同伴说清取舍。'],
 dig:['欧盟联合研究中心 · DigComp 3.0','https://joint-research-centre.ec.europa.eu/projects-and-activities/education-and-training/digital-transformation-education/digital-competence-framework-digcomp_en','数字能力涵盖信息判断、协作、负责任使用和解决问题。练习让学习者自行检查工具产生的结果。'],
 thinking:['Lee 等 · CHI 2025','https://www.microsoft.com/en-us/research/publication/the-impact-of-generative-ai-on-critical-thinking-self-reported-reductions-in-cognitive-effort-and-confidence-effects-from-a-survey-of-knowledge-workers/','知识工作者自报的信心与批判性检查有关。先写独立判断再看建议是一项教学选择，调查未验证这门课的效果。'],
 learn:['美国教育科学研究院 · Organizing Instruction and Study','https://ies.ed.gov/ncee/WWC/PracticeGuide/1/Published','分散练习、主动回忆和解释有助于安排复习。七天是这里选用的复练间隔。'],
 oecd:['OECD · Adult problem solving skills','https://www.oecd.org/en/topics/adult-problem-solving-skills.html','条件变化时需要重新评估目标和做法。练习改变一个条件，要求重算或改判。'],
 unesco:['UNESCO · AI competency framework for students','https://www.unesco.org/en/articles/ai-competency-framework-students','框架纳入以人为本、伦理、技术应用和系统设计。这里只借用设计方向，成人岗位要求另查雇主材料。'],
 wcag:['W3C WAI · User Notification','https://www.w3.org/WAI/tutorials/forms/notifications/','指出错误位置，给出清楚的修正办法，方便定位出错输入。这里的键盘演练只核查一条路径。']
}
const source=([name,url,finding])=>{
 assert(name&&finding&&new URL(url).protocol==='https:',url)
 return {name,url,finding}
}
const mean=ns=>Number((ns.reduce((s,n)=>s+n,0)/ns.length).toFixed(2))
const sum=ns=>ns.reduce((s,n)=>s+n,0)
export const slug=id=>String(id).padStart(3,'0')

// The published ten-step brief is version zero. Replay each course independently.
// Both the answer-free worksheet and review copy are projected from the same state.
export function seed(c){
 return {id:c.id,skill:c.skill,life:[c.situation,c.doIt,c.prompt,c.evidence,c.later],job:c.titleZh,
  axes:c.steps.map(s=>({start:s.start,changes:[]}))}
}
export function cards(state,review){
 return state.axes.map(({start,changes})=>[start,...changes.map((change,i)=>
   !review&&[3,5,6,7].includes(i)?prompts[i]:phases[i]+' · '+change)])
}
export function advance(state,c,n){
 const d=(n-1)%10,p=Math.floor((n-1)/10),step=c.steps[d],change=step.edits[p]
 assert.equal(state.id,c.id)
 assert.equal(state.axes[d].changes.length,p,'Wrong stage '+c.id+'-'+n)
 assert.equal(sum(state.axes.map(a=>a.changes.length)),n-1)
 const before=digest(state),old=cards(state,true)
 assert(!old[d].includes(phases[p]+' · '+change))
 state.axes[d].changes.push(change)
 const after=digest(state),graded=cards(state,true),student=cards(state,false)
 // Run the disclosure check and regression check against this particular version.
 assert.notEqual(before,after)
 assert.equal(graded[d].at(-1),phases[p]+' · '+change)
 assert.equal(student[d].at(-1),[3,5,6,7].includes(p)?prompts[p]:graded[d].at(-1))
 assert.deepEqual(graded.map((row,i)=>i===d?row.slice(0,-1):row),old)
 return {id:c.id,round:n,axis:d+1,phase:p+1,before,after}
}
export function compileCycles(items,catalogue,standard){
 const used=new Set(),sources=new Set(),journal=[],axes=dimensions.map(([,label],i)=>({label,standard:standard[i]}))
 const courses=rows('skills.psv').map((r,k)=>{
  assert.equal(r.length,10,r[2])
  const [number,extra,skill,value,situation,doIt,prompt,evidence,later,ref]=r
  const id=Number(number),pair=Number(extra),base=items.find(c=>c.id===id)
  assert(base&&catalogue[pair-1]&&framework[ref],skill)
  const raw=rows(slug(id)+'.txt')
  assert.equal(raw.length,14,skill)
  assert(raw.every((a,i)=>a.length===(i<4?3:13)&&a.every(Boolean)),skill)
  const [[profile,work,limit],employer,method,exam,...lines]=raw
  const jobSource=source(employer),methodSource=source(method),lifeSource=source(framework[ref])
  const steps=base.steps.map((s,d)=>{
   const [key,grade,why,...edits]=lines[d]
   const citation=key==='J'?jobSource:key==='M'?methodSource:/^\d+$/.test(key)?base.refs[Number(key)]:null
   const uid=slug(id)+' D'+(d+1)
   assert(citation&&new URL(citation.url).protocol==='https:'&&citation.finding,uid+' ref '+key)
   assert(['0','0.5','1'].includes(grade)&&why.length>=8,uid+' grade')
   for(const edit of edits){
    assert(edit.length>=6&&/[一-鿿]/.test(edit),uid+' short '+edit)
    assert(!used.has(edit),uid+' duplicate '+edit)
    used.add(edit)
   }
   return {start:s.zh,en:s.en,was:s.now,now:Number(grade),why,edits,source:citation,original:s.source,
    zh:s.zh+'\n补充练习　'+edits[0]+'。'+edits[1]+'。'+edits[2]+'。若出现以下情况，请说明如何纠正并复测。'+edits[4]+'。'+edits[8]+'。'}
  })
  const c={id,num:k+1,group:families[Math.floor(k/5)],course:base.course,title:base.title,titleZh:base.titleZh,
   role:base.role,key:base.key,project:projectURL(base.key),pair,paired:catalogue[pair-1].titleZh,
   skill,value,situation,doIt,prompt,evidence,later,profile,work,limit,exam,jobSource,methodSource,lifeSource,
   output:base.output,steps,previous:sum(steps.map(s=>s.was)),after:sum(steps.map(s=>s.now))}
  for(const s of [jobSource,methodSource,lifeSource,...steps.flatMap(t=>[t.source,t.original])])sources.add(s.url.split('#')[0].replace(/\/$/,''))
  const state=seed(c)
  for(let n=1;n<=100;n++)journal.push(advance(state,c,n))
  c.digest=digest(state)
  assert.deepEqual(state.axes.map(a=>a.changes),steps.map(t=>t.edits))
  return c
 })
 assert.equal(courses.length,30)
 assert.equal(used.size,3000)
 assert.equal(new Set(courses.map(c=>c.skill)).size,30)
 assert.deepEqual(new Set(courses.map(c=>c.id)),new Set(topIds))
 assert.equal(new Set(courses.flatMap(c=>[c.id,c.pair])).size,60)
 assert.equal(courses[0].pair,21)
 axes.forEach((a,i)=>{
  const values=courses.map(c=>c.steps[i].now)
  a.after=mean(values)
  a.partial=values.filter(n=>n!==1).length
 })
 return {courses,journal,axes,phases,prompts,sources:sources.size,after:mean(courses.map(c=>c.after))}
}
