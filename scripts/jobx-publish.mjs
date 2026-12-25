import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {slug,cards} from './jobx-cycles.mjs'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const put=(file,content)=>writeFileSync(file,typeof content==='string'?content:JSON.stringify(content))
const md=s=>s.replaceAll('|','｜').replaceAll('\n',' ')
const link=s=>'['+md(s.name)+']('+s.url+')'
const code=id=>'EX'+slug(id)
const tick=x=>x===1?'可核查':x===.5?'有缺口':'缺项'
export function publish(report,site){
 const {courses,journal,phases,axes,after,sources}=report
 const folder='docs/jobx100/'
 mkdirSync(folder,{recursive:true})
 const outlines=new Map(),matrix=[
 '# AI 原生时代的生活与工作 · 30 门核心课',
 '[进入互动课表](JobX-Top30.html) · [研究与复核](jobx-research.md) · [按来源查课程](jobx100/sources.md) · [可重建的版本记录](jobx100/journal.json)',
 '按学习顺序排列，点击课名读该课的 100 轮变更和十维理由。每项等权，0 表示缺项，0.5 表示材料或核验方法仍有缺口，1 表示有具体操作和可区分成败的证据。初稿为已有十步岗位任务，新增内容用中文。当前平均 '+after+' / 10，评价的是任务设计。每门分别累计 100 轮，合计 '+journal.length+' 轮。外部引证覆盖 '+sources+' 个页面，按去除锚点与尾斜线后的网址去重。',
 ['| 维度 | 评审标准 | 平均分 | 仍有缺口 |','|---|---|---:|---:|',...axes.map((a,d)=>'| D'+(d+1)+' '+a.label+' | '+a.standard+' | '+a.after+' | '+a.partial+' 门 |')].join('\n'),
 ['| 顺序 | 课程与技能 | 目标岗位 | 得分 | '+axes.map((a,d)=>'D'+(d+1)).join(' | ')+' |','|---:|---|---|---:|'+'---:|'.repeat(10),
 ...courses.map(c=>'| '+c.num+' | ['+c.skill+'](jobx100/'+code(c.id)+'.md) | '+c.role+' | '+c.after+' | '+c.steps.map(s=>s.now).join(' | ')+' |')].join('\n'),
 '## 如何使用', '每门课配一个生活任务和一个 JobX 工作样本。先记录独立判断，再让 AI 尝试，检查分歧并在七天后换一个情境重做。只用虚构材料，邀请参与者前征得同意。不能把演练写成真实用户反馈。',
 '第 1–10 轮逐项明确责任，第 11–20 轮逐项补充输入，之后依次修订操作、预期、反例、纠正、复测、变式、证据与退回条件。一轮只改变该门课的一个核查点。每一版重建学员页和审阅页，核对变更和上版内容。实际试教与雇主验证另计。'
 ]
 for(const c of courses){
  const id=c.id,file=code(id),records=journal.filter(r=>r.id===id)
  const tasks=c.steps.map(s=>[s.en,s.zh,s.original.url,s.original.name])
  put(site+'/materials/jobx-'+id+'.json',{id,title:c.title,titleZh:c.titleZh,skill:c.skill,tasks})
  const starter=['**'+c.skill+'**',c.value,'**生活练习**　'+c.situation+c.doIt,'**给 AI 的任务**　'+c.prompt,
   '**完成标准**　'+c.evidence,'**一周后独立重做**　'+c.later,'**JobX 岗位实战 · '+c.titleZh+'**',c.profile+' '+c.work,
   c.steps.map((s,d)=>(d+1)+'. '+axes[d].label+' · '+md(s.zh)+' [实战依据]('+s.original.url+')'+(s.source.url!==s.original.url?' [延伸依据]('+s.source.url+')':'')).join('\n'),
   '**独立答辩题**　'+c.exam[0],c.limit]
  outlines.set(id,starter.join('\n\n'))
  const body=['# '+String(c.num).padStart(2,'0')+' · '+c.skill,
   '[返回 30 门课](../jobx-top30.md) · [互动练习](../JobX-Top30.html#'+id+') · [JobX 作品]('+c.project+')',
   file+' '+c.course+'　×　'+code(c.pair)+' '+c.paired+'　·　'+c.role+'　·　'+c.after+' / 10',
   ...starter.slice(1),'## 研究依据',...[c.jobSource,c.methodSource,c.lifeSource].map(s=>link(s)+'　'+s.finding),
   '## 口试参考','**参考判断**　'+c.exam[1],'**易错判断**　'+c.exam[2],
   '## 十维评审','每项分值按本版的可复核程度给出。以下为编辑定性判断。题量、人物、门槛和所有测试用例是教学设定。']
  for(const [d,s] of c.steps.entries())body.push('### D'+(d+1)+' '+axes[d].label+' · '+s.now+'/1　'+tick(s.now),s.why,
   '**原任务**　'+s.start+' '+link(s.original),'**修订依据**　'+link(s.source)+'　'+s.source.finding,
   s.edits.map((v,p)=>'- 第 '+(p*10+d+1)+' 轮 · '+phases[p]+'　'+v).join('\n'))
  body.push('## 逐轮版本索引','每轮在上一版上修订。下表为摘要前 12 位，完整记录见 [journal.json](journal.json)。',
   ['| 轮 | 维度 | 修订 | 加入该课的具体内容 | 版本变更 |','|---:|---|---|---|---|',
    ...records.map(r=>'| '+r.round+' | D'+r.axis+' | '+phases[r.phase-1]+' | '+md(c.steps[r.axis-1].edits[r.phase-1])+' | '+r.before.slice(0,12)+' → '+r.after.slice(0,12)+' |')].join('\n'))
  put(folder+file+'.md',body.join('\n\n')+'\n')
 }
 const pages=new Map()
 for(const c of courses){
  const record=(s,role)=>{
   const key=s.url.split('#')[0].replace(/\/$/,'')
   const v=pages.get(key)||{s,uses:new Map()}
   if(!v.uses.has(c.id))v.uses.set(c.id,new Set())
   v.uses.get(c.id).add(role)
   pages.set(key,v)
  }
  record(c.jobSource,'职责')
  record(c.methodSource,'方法')
  record(c.lifeSource,'生活')
  c.steps.forEach((s,d)=>{record(s.source,'D'+(d+1));record(s.original,'原课 D'+(d+1))})
 }
 put(folder+'sources.md',['# '+pages.size+' 个外部来源与对应练习',
  '[返回课表](../jobx-top30.md) · [研究口径](../jobx-research.md)',
  '每个来源只列一次。点击课号查看该课如何转用证据及其局限。职责、方法、生活对应课程研究的三类依据，D1 至 D10 对应评分维度。原课指本次逐轮修订前的岗位任务。',
  ...Array.from(pages.values(),({s,uses},i)=>'## '+(i+1)+'　'+link(s)+'\n\n'+
   Array.from(uses,([id,labels])=>'- ['+code(id)+']('+code(id)+'.md)　'+Array.from(labels).join('、')).join('\n'))
 ].join('\n\n')+'\n')
 put(folder+'journal.json',report)
 put('docs/jobx-top30.md',matrix.join('\n\n')+'\n')
 const template=read('jobx-report.html'),css=read('jobx-report.css'),
  js='const report='+JSON.stringify(report).replaceAll('<','\\u003c')+'\n'+cards.toString()+'\n'+read('jobx-report.js')
 put('docs/JobX-Top30.html',template.replace('<!--CSS-->',()=>'<style>'+css+'</style>').replace('<!--JS-->',()=>'<script>'+js+'</script>'))
 put(site+'/skills.html',template.replace('<!--CSS-->','<link rel="stylesheet" href="/skills.css">').replace('<!--JS-->','<script src="/skills.js"></script>'))
 put(site+'/skills.css',css)
 put(site+'/skills.js',js)
 console.log('JobX',courses.length,'× 100 =',journal.length,'course edits,',sources,'pages, mean',after)
 return outlines
}
