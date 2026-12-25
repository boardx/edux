import {pilotView,pilotLeave,pilotProgress} from './pilot-learner.js'
import {sketchMarkup,bindSketch} from './sketch.js'
import {normalizeSheet,sheetMarkup,sheetSpecs,sheetRows,sheetCSV} from './worksheets.js'
const key='edux:learning:v2:',memory=new Map()
const bounded=(v,max,min=0)=>Number.isInteger(v)&&v>=min&&v<=max?v:min
const txt=(v,n=2000)=>typeof v==='string'?v.slice(0,n):''
const digits=(v)=>Array.isArray(v)&&v.length<=12?v.map(i=>bounded(i,1000000,-1)):[]
function sanitize(c){
 return {
  cells:normalizeSheet(c?.cells),criteria:[0,1,2].map(i=>c?.criteria?.[i]===true),challenge:bounded(c?.challenge,1,-1),recall:bounded(c?.recall,1,-1),
  at:bounded(c?.at,10),seconds:bounded(c?.seconds,315360000),projectSeconds:bounded(c?.projectSeconds,315360000),last:bounded(c?.last,Date.now()+86400000),
  due:/^\d{4}-\d\d-\d\d$/.test(c?.due)?c.due:'',goal:txt(c?.goal,180),project:txt(c?.project,15000),
  submitted:c?.submitted===true&&!!txt(c.project).trim(),rating:bounded(c?.rating,10),review:txt(c?.review),
  steps:Array.from({length:10},(_,i)=>{
   const r=c?.steps?.[i]
   return {tries:bounded(r?.tries,100000),solved:r?.solved===true,star:r?.star===true,note:txt(r?.note),
    seconds:bounded(r?.seconds,315360000),confidence:bounded(r?.confidence,100),firstCorrect:r?.firstCorrect===true,needsReview:r?.needsReview===true,latestMiss:digits(r?.latestMiss),
    response:digits(r?.response),first:digits(r?.first),assisted:r?.assisted===true}
  })
 }
}
function read(id){
 if(memory.has(id))return sanitize(memory.get(id))
 let value
 try{value=JSON.parse(localStorage.getItem(key+id))}catch{}
 return sanitize(value)
}
function save(id,state,root){
 try{localStorage.setItem(key+id,JSON.stringify(state));memory.delete(id)}
 catch{memory.set(id,state);const msg=root?.querySelector('.no-store');if(msg)msg.hidden=false}
}
function download(name,content){
 const a=document.createElement('a')
 a.download='Education-X-'+name
 a.href=URL.createObjectURL(new Blob([content],{type:name.endsWith('.json')?'application/json':name.endsWith('.csv')?'text/csv;charset=utf-8':'text/plain;charset=utf-8'}))
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
const total=s=>s.steps.filter(v=>v.solved).length
const clock=(s,t)=>Math.floor(s.seconds/60)+t('m ',' 分 ')+s.seconds%60+t('s',' 秒')
const list=data=>data.filter(c=>c.study).map(c=>({...c,s:read(c.id)})).sort((a,b)=>b.s.last-a.s.last||a.id-b.id)
const warning=t=>`<p class="no-store error" role="alert" hidden>${t('Storage unavailable. Export before leaving.','无法写入浏览器，请在关闭前导出记录。')}</p>`
export function studyInvite(el,{t,title,icon,data,byId}){
 const courses=list(data)
 if(!courses.length)return
 const c=courses.find(c=>c.s.last&&!c.s.submitted)??byId(41)??courses[0]
 const resume=c.s?.last
 el.innerHTML=`<span class="study-icon">${icon('level')}</span><a class="study-info" href="#study"><b>${t('My learning','我的学习')} ${icon('right')}</b><span>${resume?title(c)+' · '+total(c.s)+'/10':t(courses.length+' interactive courses · Keep your notes and progress on this device.',courses.length+' 门互动自学课 · 在这台设备保存进度和作品')}</span></a><a class="btn primary" href="#${resume?'learn-'+c.id:'study'}">${resume?t('Continue','继续学习'):t('Choose a course','选择自学课')} ${icon('right')}</a>`
}
function barContents(api,points){
 const {t,bar,icon}=api
 bar.innerHTML=`<a href="#study" class="course-home"><img alt="" src="/mark.svg">${t('My learning','我的学习')}</a><span class="points learn-points">${icon('star')}<span id="studyXP">${points*10} XP</span></span><button id="switch">${icon('globe')} ${t('中文','EN')}</button>`
}
function privacy(t){
 return t('Personal records stay in this browser. A voluntary coded trial shares progress, time, quiz scores and trial feedback separately. Clearing site data deletes them. Export to move devices. The timer pauses when hidden or after 90 seconds of inactivity.','个人档案保存在本浏览器。参加试教并同意后另行记录试教进度、时长、测验分和试教评分。清除网站数据会删除记录。换设备前请导出。切换到后台或闲置 90 秒后计时暂停。')
}
export function studyHome(api){
 const {t,data,esc,icon,art,title,bar,track,code}=api
 const root=document.createElement('div')
 root.className='learn home-study'
 function render(){
  const courses=list(data),active=courses.filter(c=>c.s.last)
  const points=active.reduce((sum,c)=>sum+total(c.s),0)
  const review=active.flatMap(c=>c.s.steps.flatMap((s,i)=>s.star||s.needsReview||s.tries&&!s.firstCorrect?[{c,i,s}]:[]))
  review.sort((a,b)=>b.s.confidence-a.s.confidence)
  const current=active.find(c=>!c.s.submitted)
  const minutes=active.reduce((sum,c)=>sum+c.s.seconds,0)
  barContents(api,points)
  bar.querySelector('#switch').onclick=()=>{api.switchLanguage();render()}
  root.innerHTML=`<div class="home-head"><div><div class="tag">Education X · ${t('Personal study','自主学习')}</div>
  <h2 tabindex="-1" id="subject">${t('My learning','我的学习')}</h2>
  <div>${points} ${t('missions','关通过')} · ${active.filter(c=>c.s.submitted).length} ${t('projects','件作品')} · ${clock({seconds:minutes},t)}</div></div>
  ${current?`<a class="btn primary" href="#learn-${current.id}">${t('Resume','继续')} ${code(current.id)} ${icon('right')}</a>`:''}</div>
  ${warning(t)}<details class="backup"><summary>${t('Records & privacy','学习档案与隐私')}</summary><p>${privacy(t)}</p>
  <div class="buttons"><button class="btn" id="export-all">${icon('download')}${t('Export self-study records','导出自学记录')}</button><button class="btn" id="import-all">${t('Import file','导入记录')}</button><input type="file" accept=".json" id="restore" hidden></div><div id="import-result" role="status"></div></details>
  ${review.length?`<details><summary>${t('Review · saved and retried','复习 · 收藏和错题')} (${review.length})</summary><div class="study-review">${review.map(({c,i,s})=>`<a class="chip" href="#learn-${c.id}-${i+1}">${s.needsReview?'↻ ':s.star?'★ ':''}${title(c)} · ${i+1}${s.confidence?' · '+s.confidence+'%':''}</a>`).join('')}</div></details>`:''}
  <div class="study-filter"><h3>${t('Self-paced courses','互动自学课')} · ${courses.length}</h3><select id="study-scope" aria-label="${t('Filter courses','筛选课程')}"><option value="">${t('All topics','全部主题')}</option><option value="progress">${t('In progress','学习中')}</option><option value="pilot">${t('20 pilot courses','20 门试教课')}</option>${[...new Set(courses.map(c=>c.track))].sort().map(k=>`<option value="${k}">${track(courses.find(c=>c.track===k))}</option>`).join('')}</select></div>
  <div class="course-list"></div>`
  const show=()=>{
   const v=root.querySelector('#study-scope').value
   root.querySelector('.course-list').innerHTML=courses.filter(c=>!v||(v==='progress'?c.s.last&&!c.s.submitted:v==='pilot'?c.pilot:c.track===+v)).map(c=>{
    const s=c.s
    return `<a class="study-card" href="#learn-${c.id}"><img alt="" loading="lazy" src="${art(c)}"><span><span class="study-meta">${track(c)} · ${t('~'+c.study.total+' min','约 '+c.study.total+' 分钟')}</span><b>${title(c)}</b>
    <span class="study-meter"><progress max="10" value="${total(s)}"></progress>${s.submitted?t('Filed','已归档'):total(s)+'/10'}</span>
    ${s.goal||s.due?`<small>${esc(s.goal)} ${esc(s.due)}</small>`:''}</span>${icon('right')}</a>`
   }).join('')||t('Choose a course to get started.','先从全部主题选一门课吧。')
  }
  root.querySelector('#study-scope').onchange=show
  show()
  root.querySelector('#export-all').onclick=()=>download('study.json',JSON.stringify({format:key,courses:Object.fromEntries(list(data).filter(c=>c.s.last).map(c=>[c.id,c.s]))},null,2))
  const file=root.querySelector('#restore')
  root.querySelector('#import-all').onclick=()=>file.click()
  file.onchange=async()=>{
   const out=root.querySelector('#import-result')
   try{
    if(!file.files[0]||file.files[0].size>12000000)throw Error()
    const input=JSON.parse(await file.files[0].text())
    if(input.format!==key)throw Error()
    const records=courses.filter(c=>input.courses[c.id]?.last&&input.courses[c.id].steps?.length===10)
    if(!records.length)throw Error()
    out.innerHTML=`<button class="btn" id="apply-import">${t('Replace local records for '+records.length+' courses?', '确认覆盖本机 '+records.length+' 门课的自学记录？')}</button>`
    out.firstChild.onclick=()=>{
     for(const c of records)save(c.id,sanitize(input.courses[c.id]),root)
     render()
     root.querySelector('.backup').open=true
     root.querySelector('#import-result').textContent=t('Records loaded','已导入记录')
     if(memory.size)root.querySelector('.no-store').hidden=false
    }
   }catch{out.textContent=t('Choose a valid Education X study export.','请选择有效的 Education X 自学记录文件。')}
   file.value=''
  }
 }
 return {root,mount(){
  render()
  const sync=e=>{
   if(!e.key?.startsWith(key)||root.querySelector('.backup').open)return
   const field=root.querySelector('#study-scope'),filter=field.value
   const roll=root.closest('dialog').scrollTop
   render()
   const next=root.querySelector('#study-scope')
   next.value=filter;next.onchange()
   root.closest('dialog').scrollTop=roll
  }
  addEventListener('storage',sync)
  return ()=>removeEventListener('storage',sync)
 }}
}
function startValues(r){
 if(r.kind==='order')return r.items.map((_,i)=>i)
 if(r.kind==='pair')return r.items.map(()=>-1)
 return r.kind==='tune'?[r.range[2]]:[]
}
const equal=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i])
function validDraft(r,values){
 const n=r.items?.length
 if(r.kind==='tune')return values.length===1&&values[0]>=r.range[0]&&values[0]<=r.range[1]
 if(['pair','order'].includes(r.kind)&&values.length!==n)return false
 if(r.kind==='branch'&&values.length>1)return false
 const set=values.filter(i=>i!==-1)
 return new Set(set).size===set.length&&values.every(i=>i<n&&(i>=0||r.kind==='pair'&&i===-1))
}
const label=(r,t)=>({order:t('Arrange','排序'),pair:t('Connect','配对'),branch:t('Decide','决策'),tune:t('Calibrate','调参'),select:t('Select all that apply','多选')})[r.kind]

const offline=!!document.querySelector('meta[name=edux-offline]')
export async function studio(api,id,step){
 const {byId,t,title,icon,esc,code,bar}=api,c=byId(id)
 const [m,{draw}]=await Promise.all([fetch('/missions/'+id+'.json').then(r=>r.json()),import('./scenes/s'+id+'.js')])
 const root=document.createElement('div'),s=read(id)
 root.className='learn studio'
 const q=sel=>root.querySelector(sel),all=sel=>[...root.querySelectorAll(sel)]
 const l=p=>esc(t(...p)),raw=p=>t(...p)
 const eligible=!offline&&c.pilot
 const stateForPilot=()=>({id,lang:t('en','zh'),step:i+1,mask:s.steps.reduce((bits,v,n)=>bits|(v.solved?1<<n:0),0),filed:s.submitted})
 const experiment={
  61:['Read the chart and test a counterexample','读图核算与反例实验'],
  62:['Replay the cleaning rules','重放清洗规则'],
  71:['Run a lending assistant','运行借用咨询助手'],
  72:['Test the approval queue','验证审批与拦截']
 }[id]
 async function loadExperiment(){
  const host=q('.practice-host')
  if(!host)return
  const status=q('.practice-note')
  const write=(field,value)=>{
   field.value=value
   field.dispatchEvent(new Event('input',{bubbles:true}))
  }
  try{
   const {mount}=await import('./practice'+id+'.js')
   if(!root.contains(host))return
   mount(host,{t,esc,offline,
    put(index,value){
     if(!root.contains(host)||!Number.isInteger(index))return
     const cell=q('.worksheets [data-cell="'+index+'"]')
     if(cell&&!cell.value.trim())write(cell,String(value).slice(0,320))
    },
    append(value){
     if(!root.contains(host))return
     const draft=q('#project'),next=[draft.value,String(value)].filter(Boolean).join('\n\n')
     if(next.length>draft.maxLength){
      status.textContent=t('Your draft is full. Shorten it and try again.','草稿空间不足，请精简后重试。')
      return false
     }
     write(draft,next)
     status.textContent=t('Evidence added to your project below. Existing worksheet entries are kept.','证据已追加到下方作品，表内原有内容保留。')
     return true
    }
   })
  }catch(err){
   status.textContent=t('Practice unavailable. Retry by opening My project again.','实验台载入失败，请重开“我的作品”重试。')
   console.error(err)
  }
 }
 const link=o=>`<a class="evidence-link" target="_blank" rel="noopener noreferrer" href="${esc(o.url)}">${esc(o.name)} ${icon('external')}</a>`
 let i=Number.isInteger(step)&&step>=1&&step<=11?step-1:s.at,r,entry,values,selected=-1,focus=-1,ok=false,miss=false,reviewing=false,drag=-1
 let active=performance.now(),frame,last=-100,start=active,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
 // Only write fields this tab has changed. Visiting another step or closing
 // an older tab must not discard a classmate's work in another window.
 let base=sanitize(s)
 function merge(){
  const remote=read(id)
  const apply=(current,previous,next)=>{
   for(const name of Object.keys(previous)){
    if(name==='steps'||name==='at'||name==='last')continue
    if(name==='cells'||name==='criteria'){
     current[name]=current[name].map((x,k)=>previous[name][k]===x?next[name][k]:x)
    }else if(name==='seconds'||name==='projectSeconds'){
     current[name]=next[name]+Math.max(0,current[name]-previous[name])
    }else if(Array.isArray(current[name])?equal(current[name],previous[name]):current[name]===previous[name]){
     current[name]=next[name]
    }
   }
  }
  apply(s,base,remote)
  for(const [j,item] of s.steps.entries())apply(item,base.steps[j],remote.steps[j])
  s.last=remote.last
  return remote.at
 }
 function commit(touch=true){
  const remoteAt=merge()
  if(touch===true)s.last=Date.now()
  save(id,{...s,at:touch===true?s.at:remoteAt},root)
  base=sanitize(s)
 }
 const flush=()=>commit(false)
 function sync(e){
  if(e.key!==key+id||!e.newValue)return
  merge()
  base=sanitize(read(id))
  if(!q('.steps-nav'))return
  nav()
  if(r&&entry.solved&&!entry.needsReview&&!ok&&!reviewing){
   ok=true;miss=false;values=r.answer.slice();update();feedback()
  }
  if(r){
   q('#keep').setAttribute('aria-pressed',entry.star)
   q('#keep').innerHTML=icon('bookmark')+' '+(entry.star?t('Saved','已收藏'):t('Review later','稍后复习'))
  }
  for(const field of all('.worksheets [data-cell]'))if(field!==document.activeElement)field.value=s.cells[+field.dataset.cell]
  for(const [selector,value] of [['#note',entry?.note],['#project',s.project],['#personal-goal',s.goal],['#deadline',s.due],['#review',s.review],['#rating',String(s.rating)]]){
   const field=q(selector)
   if(field&&field!==document.activeElement&&field.value!==value)field.value=value
  }
 }


 const record=()=>{
  if(!reviewing||entry.needsReview)entry.response=[...values]
  commit()
 }
 const article=()=>`<details class="lesson-plan"><summary>${t('Time & reference course','时间分配与对照课程')} · ${t('~'+c.study.total+' min','约 '+c.study.total+' 分钟')}</summary>
  <p>${t('Self-study estimate','自学估算')} · ${c.study.minutes} ${t('min for reading, practice and reflection + ','分钟阅读、操作和复盘 + ')}${c.study.projectMinutes} ${t('min for your project. Extra reading, AI lab and workshops are optional.','分钟独立作品。延伸阅读、AI 实验和教师研讨另计。')}</p>
  <div class="plan-table">${m.rounds.map((v,j)=>`<button data-goto="${j}"><span>${j+1}. ${l(v.title)}</span><b>${v.minutes} ${t('min','分钟')}<small data-time="${j}">${t('Spent ','已用 ')}${clock(s.steps[j],t)}</small></b></button>`).join('')}</div>
  <p><b>${t('Project','独立作品')}</b> · ${l(m.project)}</p><p><b>${t('Project time','作品计时')} · ${m.projectMinutes} ${t('min estimated','分钟预计')}</b> · <span data-time="10">${t('Spent ','已用 ')}${clock({seconds:s.projectSeconds},t)}</span></p>${link(m.comparator)}<p>${t('Provider workload','平台标注')} · ${l(m.comparator.duration)}</p><p>${l(m.comparator.scope)}</p></details>`
 const plan=()=>`<details class="study-goal" ${s.due||s.goal?'open':''}><summary>${t('Set a goal & deadline','设定目标与计划日期')}</summary><label>${t('What will you make?','你想完成什么？')}<input id="personal-goal" maxlength="180" value="${esc(s.goal)}"></label><label>${t('Target date','目标日期')}<input type="date" id="deadline" value="${esc(s.due)}"></label></details>`
 const localCoach=()=>`<details class="coach"><summary>${icon('spark')} ${offline?t('Local AI tutor','本地 AI 导师'):t('Ask the AI tutor','向 AI 导师提问')}</summary><p class="tip" role="status"></p><select aria-label="${t('Local model','本地模型')}"></select>
 <textarea maxlength="400" aria-label="${t('Question','提问')}" placeholder="${t('What would you like to understand?','哪里还不理解？')}"></textarea><button class="btn" disabled id="ask-local">${t('Ask for a hint','向导师提问')}</button><div class="coach-output" role="status"></div></details>`
 function coach(){
  const box=q('.coach')
  if(!box)return
  const menu=q('.coach select'),info=q('.coach p'),btn=q('#ask-local'),out=q('.coach-output')
  if(!offline){
   menu.remove()
   btn.disabled=false
   info.textContent=t('Ask for a question that challenges your reasoning. Your question and case go to Cloudflare Workers AI. Omit personal data. Check any reply against the evidence.','让 AI 追问你的推理。问题和案例会发送至 Cloudflare Workers AI，请勿填写个人信息，回答需核验。')
   btn.onclick=async()=>{
    btn.disabled=true
    out.textContent=t('Thinking…','思考中…')
    try{
     const result=await api.post('tutor',{courseId:id,lang:t('en','zh'),step:i+1,question:q('.coach textarea').value.trim()})
     if(result.mode!=='live')throw Error()
     out.textContent=result.model+'\n'+result.output
    }catch{out.textContent=t('AI unavailable. Try this course prompt instead. ','AI 暂不可用。可先试试这道课程追问。')+raw(r?r.transfer:m.project)}
    finally{btn.disabled=false}
   }
   return
  }
  box.ontoggle=async()=>{
   if(!box.open)return
   try{
    const data=await fetch('/api/local-models').then(r=>r.json())
    const models=data.models
    if(!data.online){
     info.textContent=t('Cannot reach local Ollama. Start it and reopen this panel to check installed models.','无法连接本机 Ollama。请启动后重新展开此面板，以核查已安装模型。')
     menu.innerHTML=''
     btn.disabled=true
     return
    }
    menu.innerHTML=models.map(v=>`<option ${!v.available?'disabled':''} ${v.id===data.defaultModel?'selected':''} value="${esc(v.id)}">${esc(v.name)} · ${v.installed?t('Installed','已安装'):esc(v.size)}</option>`).join('')
    btn.disabled=!models.some(v=>v.available)
    info.textContent=models.filter(v=>v.installed).length+'/'+models.length+t(' installed. Only this case and your question go to local Ollama. Verify the reply.',' 已安装。仅将本关案例和提问发送到本机 Ollama，回答需核实。')+(btn.disabled?t(' Start Ollama and install a listed model.','请启动 Ollama 并安装列表中的模型。'):'')
   }catch{info.textContent=t('Local server unavailable','本地服务不可用')}
  }
  btn.onclick=async()=>{
   const question=q('.coach textarea').value.trim()
   const message=[t('Tutor me. Ask one guiding question, avoid giving the solution.','请用中文提出一个引导问题，不要直接给答案。'),(r?[raw(r.goal),raw(r.task),...(r.items||[]).map(raw),...(r.targets||[]).map(raw),raw(r.source.finding)].join('\n'):raw(m.project)).slice(0,650),question].join('\n')
   btn.disabled=true
   out.textContent=t('Running on this device…','本机生成中…')
   try{
    const result=await api.post('local-coach',{model:menu.value,lang:t('en','zh'),courseId:id,message})
    if(result.mode!=='live')throw Error()
    out.textContent=result.model+'\n'+result.output
   }catch{out.textContent=t('Local inference unavailable. Check Ollama and try again.','本地推理暂时不可用，请检查 Ollama 后重试。')}
   finally{btn.disabled=false}
  }
 }
 function paint(now=performance.now()){
  if(!r)return
  const ctx=q('canvas').getContext('2d')
  ctx.save()
  ctx.setTransform(2,0,0,2,0,0)
  ctx.clearRect(0,0,640,320)
  draw(ctx,{round:i+1,time:(now-start)/1000,zh:t(false,true),kind:r.kind,values:values.slice(),count:values.filter(x=>x>=0).length,complete:ok,error:miss,range:r.range||null,items:(r.items||[]).map(raw),focus})
  ctx.restore()
 }
 function animate(now){
  if(!paused&&r&&now-last>41&&!document.hidden){paint(now);last=now}
  frame=requestAnimationFrame(animate)
 }
 function nav(){
  q('.steps-nav').innerHTML=m.rounds.map((v,j)=>`<button data-goto="${j}" class="${s.steps[j].needsReview?'retry-step':s.steps[j].solved?'solved':''}" aria-label="${j+1} · ${l(v.title)}" title="${l(v.title)}" ${i===j?'aria-current="step"':''}>${s.steps[j].needsReview?'↻':s.steps[j].solved?icon('check'):j+1}</button>`).join('')+`<button data-goto="10" ${i===10?'aria-current="step"':''} aria-label="${t('Project','作品')}">${icon('star')}</button>`
  bar.querySelector('#studyXP').textContent=total(s)*10+' XP'
 }
 const help=()=>({order:t('Drag or use the arrows. Start at the top.','拖动卡片或点击箭头，从上至下排列。'),pair:t('Choose a left card, then its match on the right. Pick again to reconnect.','先选左边，再选右边。重新选择可更换连线。'),tune:t('Drag or use + and − to adjust.','拖动滑块或用加减按钮调节。'),select:t('Pick every option you can defend.','选出所有有依据的选项。'),branch:t('Choose one action to see its consequence.','选择一个行动，观察后果。')})[r.kind]
 function controls(){
  const chosen=x=>values.includes(x)
  const letter=k=>String.fromCharCode(65+k)
  const tile=(side,a,k,badge,on)=>`<button class="tile" data-${side}="${k}" aria-pressed="${on}" ${ok?'disabled':''}><span class="token">${badge}</span><span>${l(a)}</span></button>`
  if(r.kind==='tune'){
   const [lo,hi]=r.range
   return `<div class="tuning"><output for="amount">${values[0]} ${l(r.unit)}</output><div><button data-adjust="-1" aria-label="${t('Less','减少')}">${icon('minus')}</button><input type="range" id="amount" aria-label="${l(r.unit)}" value="${values[0]}" min="${lo}" max="${hi}"><button data-adjust="1" aria-label="${t('More','增加')}">${icon('plus')}</button></div><div class="ends"><span>${lo}</span><span>${hi}</span></div></div>`
  }
  if(r.kind==='pair')return `<div class="connections"><div>${r.items.map((a,k)=>tile('left',a,k,letter(k),selected===k||values[k]>=0)).join('')}</div><div>${r.targets.map((a,k)=>tile('right',a,k,chosen(k)?letter(values.indexOf(k)):'?',chosen(k))).join('')}</div></div>`
  if(r.kind==='order')return values.map((k,j)=>`<div class="sort-tile" data-pos="${j}" draggable="${!ok}"><span class="token">${j+1}</span><span>${l(r.items[k])}</span>${[-1,1].map(d=>`<button aria-label="${d===-1?t('Move up','上移'):t('Move down','下移')} ${l(r.items[k])}" data-move="${d}" ${values[j+d]===undefined?'disabled':''}>${icon('down')}</button>`).join('')}</div>`).join('')
  return r.items.map((a,k)=>tile('pick',a,k,chosen(k)?icon('check'):letter(k),chosen(k))).join('')
 }
 function update(focusSelector){
  const field=q('.choices')
  field.innerHTML=controls()
  field.disabled=ok
  if(selected>=0)q('[data-left="'+selected+'"]')?.classList.add('selecting')
  if(focusSelector)q(focusSelector)?.focus({preventScroll:true})
  q('.effect').textContent=r.effects&&values.length?raw(r.effects[values[0]]):''
  q('.effect').hidden=!q('.effect').textContent
  q('#check-work').disabled=!values.length||values.includes(-1)
  paint()
 }
 function change(selector){
  miss=false
  q('.result').innerHTML=''
  record()
  update(selector)
 }
 function describe(r,v){
  if(!v?.length)return '—'
  if(r.kind==='tune')return v[0]+' '+raw(r.unit)
  return v.map((j,k)=>r.kind==='pair'?raw(r.items[k])+' → '+(j<0?'?':raw(r.targets[j])):raw(r.items[j])).join(' / ')
 }
 function diagnosis(){
  if(r.kind==='select'){
   const extra=values.filter(v=>!r.answer.includes(v)).length
   const missing=r.answer.filter(v=>!values.includes(v)).length
   return t(extra+' unsupported · '+missing+' missing',extra+' 项缺少依据 · 漏选 '+missing+' 项')
  }
  if(r.kind==='pair'){
   const right=values.filter((v,j)=>v===r.answer[j]).length
   return right+'/'+values.length+t(' matches hold',' 组配对成立')
  }
  if(r.kind==='order'){
   const at=values.findIndex((v,j)=>v!==r.answer[j])+1
   return t('Check step '+at+' first.','先检查第 '+at+' 步。')
  }
  if(r.kind==='tune')return t('You set ','当前设定 ')+values[0]+' '+raw(r.unit)+t('. Check the units.','，检查单位与约束。')
  return raw(r.effects[values[0]])
 }
 const support=m.support||{}
 function decision(name){
  const data=support[name]
  if(!data)return ''
  const selected=s[name]
  const heading=name==='challenge'?t('Would you trust this AI claim?','这条 AI 判断可靠吗？'):t('Try a new case from memory','换个案例，凭记忆试试')
  return `<details class="extra-case" data-help="${name}"><summary>${heading}</summary>
   <p>${l(data.claim)}</p>
   ${data.choices.map((option,k)=>`<button class="extra-option" data-option="${k}" aria-pressed="${selected===k}"><b>${k?'B':'A'}</b>${l(option)}</button>`).join('')}
   <div class="decision-result" role="status">${decisionFeedback(name,selected)}</div>
  </details>`
 }
 function decisionFeedback(name,value){
  if(value===-1)return ''
  const sample=support[name]
  const pass=sample.correct===value
  return `<div class="${pass?'decision-pass':'decision-rethink'}"><b>${pass?t('Supported','有依据'):t('Reconsider the assumption','再查一遍前提')}</b><p>${l(sample.reason)}</p>${pass?'':t('Change your choice to test it.','试着换一个判断并核对。')}</div>`
 }
 const materials=()=>support.resources?`<details data-help="resources" class="kit-doc"><summary>${t('Case file','案例材料')}</summary><p>${l(support.resources)}</p></details>`:''
 const examples=name=>{
  const value=support[name]
  if(!value)return ''
  const sample=name==='worked'
  return `<details data-help="${name}" class="kit-doc"><summary>${sample?t('See a worked example','先看一个例子'):t('Compare two drafts','对照两份作品片段')}</summary><p>${l(value[0])}</p><details><summary>${sample?t('Reveal the reasoning','展开推理过程'):t('See the revision and why','查看改写与理由')}</summary><p>${l(value[1])}</p></details></details>`
 }
 function orientation(){
  if(!support.brief)return ''
  return `<details class="course-intent" data-help="brief" ${i===0?'open':''}><summary>${icon('level')} ${t('Your assignment','本课任务')}</summary><p>${l(support.brief)}</p></details>`
 }
 function lens(){
  if(!support.lens||r.kind!=='tune')return ''
  const index=m.rounds.slice(0,i).filter(a=>a.kind==='tune').length
  return `<div class="graph-key" data-help="lens">${icon('sliders')}<span>${l(support.lens[index])}</span></div>`
 }
 const checklist=()=>support.criteria?`<div class="evidence-check" data-help="criteria">
  <div><b>${t('Check your work','作品自检')}</b><output>${s.criteria.filter(Boolean).length}/3</output></div>
  ${support.criteria.map((a,k)=>`<label><input type="checkbox" data-criterion="${k}" ${s.criteria[k]?'checked':''}><span>${l(a)}</span></label>`).join('')}
 </div>`:''
 function reviewPack(){
  const items=s.steps.map((e,j)=>e.note.trim()?`<button data-goto="${j}">${l(m.rounds[j].title)} ${icon('right')}</button><blockquote>${esc(e.note)}</blockquote>`:'').filter(Boolean)
  return items.length?`<details class="project-evidence"><summary>${t('Pull evidence from your notes','从笔记中找证据')} · ${items.length}</summary>${items.join('')}</details>`:''
 }
 function templateButton(){
  return support.template?`<button class="link" data-help="template">${icon('plus')} ${t('Insert project outline','插入作品提纲')}</button><div class="tip" id="template-msg" role="status"></div>`:''
 }
 function handleSupplement(b){
  if(b.dataset.help==='template'){
   const field=q('#project'),outline=raw(support.template),msg=q('#template-msg')
   const insert=(field.value.trim()?'\n\n':'')+outline
   if(field.value.includes(outline))msg.textContent=t('Outline already inserted.','提纲已在正文中。')
   else if(field.value.length+insert.length>field.maxLength)msg.textContent=t('There is not enough space left. Your draft is unchanged.','剩余字数不足，草稿已保留。')
   else{
    field.value+=insert
    field.dispatchEvent(new Event('input',{bubbles:true}))
    field.focus()
    msg.textContent=t('Replace the prompts with your own decisions.','请用自己的判断替换提示。')
   }
   return true
  }
  if(b.dataset.option!==undefined){
   const panel=b.closest('details[data-help]'),name=panel.dataset.help
   s[name]=+b.dataset.option
   for(const el of panel.querySelectorAll('[data-option]'))el.setAttribute('aria-pressed',el===b)
   panel.querySelector('.decision-result').innerHTML=decisionFeedback(name,s[name])
   commit()
   return true
  }
  return false
 }


 function feedback(reward=false){
  q('.confidence').hidden=!!entry.tries
  q('.check-row').hidden=ok
  q('.result').innerHTML=ok?`<div class="good ${reward?'won':''}"><b>${icon('star')} ${reward?'+10 XP · ':''}${t('Evidence checked','核验通过')}</b><p>${l(r.why)}</p></div>`:miss?`<div class="try"><b>${t('Try again','再试一次')} · ${entry.tries}</b><p>${esc(diagnosis())}</p><p>${l(r.hint)}</p>${support.rescue?`<p class="second-hint" data-help="rescue">${l(support.rescue[i<5?0:1])}</p>`:''}${entry.tries>=2?`<button class="link" id="reveal">${t('See a worked answer','查看参考解法')}</button><div id="worked" hidden>${esc(describe(r,r.answer))}<p>${l(r.why)}</p></div>`:''}</div>`:''
  q('.reflect').hidden=!ok
  if(ok)nav()
  paint()
 }
 function grade(){
  const win=equal(values,r.answer),reward=win&&!entry.solved
  if(!entry.tries){entry.first=values.slice();entry.firstCorrect=win}
  entry.tries++
  entry.needsReview=!win
  if(!win)entry.latestMiss=values.slice()
  entry.solved||=win
  if(eligible&&win)pilotProgress(stateForPilot())
  if(win)reviewing=false
  ok=win;miss=!win
  record()
  update()
  feedback(reward)
  q('.result').scrollIntoView({block:'nearest',behavior:'instant'})
 }

 function portfolio(){
  const body=[code(id)+' · '+t(c.title,c.titleZh),clock(s,t)+' · '+total(s)+'/10',s.goal,s.due]
  for(const [j,task] of m.rounds.entries()){
   const a=s.steps[j]
   body.push('# '+(j+1)+' · '+raw(task.title),raw(task.goal),raw(task.task),
    clock(a,t)+(a.confidence?' · '+t('Initial confidence','初次把握')+' '+a.confidence+'%':''),
    t('Attempts','尝试')+' · '+a.tries+(a.assisted?t(' · worked example viewed',' · 已看解法'):''),
    t('First try','首次判断')+' · '+(validDraft(task,a.first)?describe(task,a.first):'—'),
    a.latestMiss.length&&validDraft(task,a.latestMiss)?t('Most recent miss','最近一次误判')+' · '+describe(task,a.latestMiss):'',
    (a.needsReview?t('To review','待复习'):a.solved?t('Checked','已通过'):t('Draft','草稿'))+' · '+(validDraft(task,a.response)?describe(task,a.response):'—'),
    task.source.name+' · '+task.source.url,raw(task.transfer),a.note)
  }
  if(s.cells.some(v=>v.trim()))for(const spec of sheetSpecs(id,t)){
   body.push('## '+spec.name,...sheetRows(spec,s.cells).map(row=>row.join(' | ')))
  }
  if(support.criteria)body.push(t('Project checklist','作品自检'),...support.criteria.map((a,j)=>(s.criteria[j]?'[x] ':'[ ] ')+raw(a)))
  for(const name of ['challenge','recall'])if(support[name]&&s[name]!==-1)body.push(raw(support[name].claim),raw(support[name].choices[s[name]]),raw(support[name].reason))
  body.push('# '+t('Project','独立作品'),raw(m.project),clock({seconds:s.projectSeconds},t),s.project,s.rating?t('Personal rating','个人评分')+' · '+s.rating+'/10':'',s.review)
  download(code(id)+'-portfolio.txt',body.filter(Boolean).join('\n\n'))
 }
 function project(){
  const passed=total(s)
  const rated=s.steps.filter(a=>a.confidence&&a.tries)
  const predicted=rated.length?Math.round(rated.reduce((sum,a)=>sum+a.confidence,0)/rated.length):0
  const observed=rated.length?Math.round(rated.filter(a=>a.firstCorrect).length*100/rated.length):0
  return `<section class="project-view"><div class="project-heading"><img alt="" src="${api.art(c)}"><div class="tag">${t('Final project','独立作品')} · ${m.projectMinutes} ${t('minutes','分钟')}</div><h3>${title(c)}</h3><p>${l(m.project)}</p></div>
  ${rated.length?`<div class="calibrate"><strong>${t('Check your confidence','核对判断把握')} · ${rated.length} ${t('rated tasks','项有记录')}</strong>
  <label>${t('Expected','预计')} <progress max="100" value="${predicted}"></progress> ${predicted}%</label><label>${t('First try','首次答对')} <progress max="100" value="${observed}"></progress> ${observed}%</label>
  <p class="tip">${t('Only includes missions where you recorded confidence before checking. Review confident misses in My learning.','只统计首次核验前填写把握的任务。可到“我的学习”优先复盘把握高的错题。')}</p></div>`:''}
  ${materials()}${examples('exemplar')}${reviewPack()}${decision('recall')}
  ${sketchMarkup({id,t,esc})}
  ${experiment?`<details class="experiment"><summary>${icon('spark')} ${l(experiment)}</summary><p class="tip">${t('Optional practice. Add your findings to the draft before leaving.','选做实验。离开前请将发现写入草稿。')}</p><div class="practice-host"></div><p class="tip practice-note" role="status"></p></details>`:''}
  ${sheetMarkup(id,s.cells,api)}
  <div class="write-title"><label for="project">${t('Your evidence and decision','你的证据与决定')}</label>${templateButton()}</div><textarea id="project"  maxlength="15000" placeholder="${t('What did the AI miss? Show your reasoning.','AI 遗漏了什么？写下证据、修正和理由。')}">${esc(s.project)}</textarea>
  ${checklist()}
  <p class="tip">${t('Draft saved here. Complete all ten missions to file your work.','草稿会自动保存。完成十关后可归档作品。')} ${passed}/10</p>
  <div class="buttons">${passed<10?`<button class="btn primary" data-goto="${s.steps.findIndex(v=>!v.solved)}">${t('Next unsolved mission','继续未完成的关卡')}</button>`:`<button class="btn primary" id="submit-project" ${!s.project.trim()?'disabled':''}>${t('File on this device','在本机归档')}</button>`}
  <button class="btn" id="portfolio">${icon('download')} ${t('Export portfolio','导出作品集')}</button></div><div id="filed" role="status">${s.submitted?t('Project filed locally','作品已在本机归档'):''}</div>
  <details><summary>${t('Your field notes','复盘笔记')}</summary>${m.rounds.map((v,j)=>`<h4><button data-goto="${j}">${j+1}. ${l(v.title)} ${icon('right')}</button></h4><p>${l(v.transfer)}</p><p>${esc(s.steps[j].note)||'—'}</p>`).join('')}</details>
  <details><summary>${t('Rate this course privately','给这门课打分（仅本人可见）')}</summary>
  <label>${t('How useful was this course?','这门课对你有多大帮助？')}<select id="rating"><option value="0">—</option>${Array.from({length:10},(_,k)=>`<option ${s.rating===k+1?'selected':''} value="${k+1}">${k+1} / 10</option>`).join('')}</select></label>
  <label>${t('Which task would you change?','你想改进哪一关？')}<textarea id="review" maxlength="2000">${esc(s.review)}</textarea></label></details>
  ${localCoach()}${article()}</section>`
 }
 function mission(){
  return `<div class="study-grid ${r.kind==='tune'?'tuning-grid':''}">
  <section class="case-side"><div class="scene"><canvas width="1280" height="640" role="img" aria-label="${l(r.title)} · ${l(r.goal)}"></canvas></div>
  <div class="scene-info"><span>${t('Teaching simulation','教学模拟')} · ${code(id)}</span><button id="motion">${icon(paused?'play':'pause')} ${paused?t('Play','播放'):t('Pause','暂停')}</button></div>
  ${lens()}<p class="scenario">${l(r.goal)}</p>
  <div class="research"><strong>${t('Research note','研究线索')}</strong><p>${l(r.source.finding)}</p>${link(r.source)}</div>
  ${i===0?decision('challenge'):''}${materials()}${examples('worked')}
  ${localCoach()}${article()}${plan()}</section>
  <section class="task-side"><div class="mission-top"><div class="tag">${label(r,t)} · ${r.minutes} ${t('min','分钟')}</div>
  <button id="keep" aria-pressed="${entry.star}" aria-label="${t('Review later','加入复习')}">${icon('bookmark')} ${entry.star?t('Saved','已收藏'):t('Review later','稍后复习')}</button></div>
  <h3>${l(r.title)}</h3><p>${l(r.task)}</p><p class="tip">${help()}</p>
  <fieldset class="choices" aria-label="${l(r.task)}"></fieldset><p class="effect"></p>
  <div class="confidence"><span>${t('How sure are you? · optional','有多大把握？选填')}</span>${[30,60,90].map(n=>`<button data-certainty="${n}" aria-pressed="${entry.confidence===n}">${n}%</button>`).join('')}</div>
  <div class="check-row"><button id="check-work" class="btn primary">${t('Check my answer','核验答案')} ${icon('right')}</button><button class="link" id="reset-work">${icon('reset')} ${t('Reset','重置')}</button></div>
  <div class="result" role="status"></div>
  <div class="reflect">${support.bridge&&(i===4||i===9)?`<aside data-help="bridge"><b>${i===4?t('Halfway check','中途复盘'):t('From notes to project','带着笔记写作品')}</b><p>${l(support.bridge[i===4?0:1])}</p></aside>`:''}<label for="note">${l(r.transfer)}</label><textarea id="note" maxlength="2000" placeholder="${t('Save an optional note on this device','选填，自动保存在这台设备上')}">${esc(entry.note)}</textarea>
  <div class="buttons"><button data-goto="${i+1}" class="btn primary" id="next-mission">${i===9?t('Create project','完成作品'):t('Next mission','下一关')} ${icon('right')}</button><button class="link" id="replay">${t('Practise again','再练一次')}</button></div></div></section>
  </div>`
 }
 function render(j,keep=false){
  i=s.at=j
  r=m.rounds[j]
  entry=s.steps[j]
  if(!keep){
   if(location.hash.startsWith('#learn-'+id+'-')&&i+1!==step)history.replaceState(null,'','#learn-'+id)
   selected=focus=drag=-1;miss=reviewing=false
   reviewing=!!entry?.solved&&entry.needsReview
   ok=!!entry?.solved&&!reviewing
   miss=!!entry?.needsReview&&equal(entry.latestMiss,entry.response)&&validDraft(r,entry.response)&&entry.response.length>0
   if(r)values=ok?r.answer.slice():validDraft(r,entry.response)?entry.response.slice():startValues(r)
  }
  barContents(api,total(s))
  if(support.resources){
   const open=document.createElement('button')
   open.id='case-toggle'
   open.title=t('View case file','查看案例材料')
   open.setAttribute('aria-label',open.title)
   open.setAttribute('aria-expanded','false')
   open.setAttribute('aria-controls','quick-file')
   open.innerHTML=icon('bookmark')+'<span>'+t('Case file','材料')+'</span>'
   bar.insertBefore(open,bar.querySelector('.learn-points'))
   open.onclick=()=>{
    const file=q('#quick-file')
    file.hidden=!file.hidden
    open.setAttribute('aria-expanded',String(!file.hidden))
    if(!file.hidden)file.scrollTop=0
   }
  }
  bar.querySelector('#switch').onclick=()=>{api.switchLanguage();render(i,true)}
  root.innerHTML=`${support.resources?`<aside id="quick-file" tabindex="0" hidden><b>${t('Case file','案例材料')}</b><button type="button" class="link" data-hidefile>${icon('close')}${t('Close','收起')}</button><p>${l(support.resources)}</p></aside>`:''}<div class="study-heading"><div><a class="study-code" href="#course-${id}">${code(id)} · ${api.track(c)} ${icon('external')}</a><h2 tabindex="-1" id="subject">${title(c)}</h2></div>
  <div class="steps-nav" aria-label="${t('Missions','关卡')}"></div></div>${eligible?'<div class="pilot-host"></div>':''}${warning(t)}${r?orientation()+mission():project()}
  <div class="study-extras"><span>${icon('clock')} <span class="elapsed">${clock(s,t)}</span> · ${t('On this device','保存在本机')}</span><a href="#play-${id}">${icon('play')} ${t('3D challenge','3D 挑战')}</a><a href="#lab-${id}">${icon('spark')} ${t('AI lab','AI 实验室')}</a>
  <button class="link" id="open-project">${t('My project','我的作品')} ${icon('right')}</button></div>`
  nav()
  if(eligible)pilotView({host:q('.pilot-host'),...stateForPilot()})
  coach()
  if(r){update();feedback()}else{bindSketch(root,{id,t,esc});loadExperiment()}
  commit()
  if(!keep){
   q('#subject').focus({preventScroll:true})
   root.closest('dialog').scrollTop=0
  }
 }
 function move(from,to){
  if(from===to||from<0||to<0||to>=values.length||ok)return
  focus=values[from]
  values.splice(to,0,...values.splice(from,1))
  change('[data-pos="'+to+'"] [data-move="'+(to===0?1:-1)+'"]')
 }
 root.ondragstart=e=>{
  const el=e.target.closest('[data-pos]')
  if(!el||ok)return
  drag=+el.dataset.pos
  e.dataTransfer.setData('text/plain',String(drag))
 }
 root.ondragover=e=>{if(drag>=0)e.preventDefault()}
 root.ondrop=e=>{
  if(drag<0)return
  e.preventDefault()
  const el=e.target.closest('[data-pos]')
  if(el)move(drag,+el.dataset.pos)
  drag=-1
 }
 root.ondragend=()=>{drag=-1}
 root.oninput=e=>{
  if(e.target.closest('.sx-studio,.practice-host,.pilot-host'))return
  const {id:name,value}=e.target
  if(e.target.dataset.cell!==undefined){
   s.cells[+e.target.dataset.cell]=value
   s.submitted=false
   q('#filed').textContent=''
  }
  if(e.target.dataset.criterion!==undefined){
   s.criteria[+e.target.dataset.criterion]=e.target.checked
   q('.evidence-check output').textContent=s.criteria.filter(Boolean).length+'/3'
  }
  if(name==='amount'){
   values=[+value]
   q('output').textContent=value+' '+raw(r.unit)
   miss=false;q('.result').innerHTML=''
   paint();record();return
  }
  if(name==='note')entry.note=value
  if(name==='project'){
   s.project=value;s.submitted=false
   q('#filed').textContent=''
   if(q('#submit-project'))q('#submit-project').disabled=!value.trim()
  }
  if(name==='personal-goal')s.goal=value
  if(name==='deadline')s.due=value
  if(name==='rating')s.rating=Number(value)
  if(name==='review')s.review=value
  commit()
 }
 root.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled||b.closest('.sx-studio,.practice-host,.pilot-host'))return
  const d=b.dataset
  if('hidefile' in d){
   const toggle=bar.querySelector('#case-toggle')
   toggle.click()
   toggle.focus()
   return
  }
  if(d.sheet!==undefined){
   const spec=sheetSpecs(id,t)[+d.sheet]
   download(code(id)+'-'+spec.name+'.csv',sheetCSV(spec,s.cells))
   return
  }
  if(handleSupplement(b))return
  if('goto' in d)return render(Number(d.goto))
  if(b.id==='open-project')return render(10)
  if(b.id==='portfolio')return portfolio()
  if(b.id==='submit-project'&&total(s)===10&&s.project.trim()){
   s.submitted=true
   commit()
   if(eligible)pilotProgress(stateForPilot())
   q('#filed').textContent=t('Project filed locally','作品已在本机归档')
  }
  if(!r)return
  if(b.id==='motion'){
   paused=!paused
   b.innerHTML=icon(paused?'play':'pause')+' '+(paused?t('Play','播放'):t('Pause','暂停'))
  }
  if(b.id==='keep'){
   entry.star=!entry.star
   b.setAttribute('aria-pressed',entry.star)
   b.innerHTML=icon('bookmark')+' '+(entry.star?t('Saved','已收藏'):t('Review later','稍后复习'))
   commit()
  }
  if(b.id==='reveal'){
   entry.assisted=true;commit()
   q('#worked').hidden=false
   b.hidden=true
  }
  if(b.id==='reset-work'||b.id==='replay'){
   reviewing=entry.solved;ok=miss=false;focus=selected=-1
   values=startValues(r);change();feedback()
   q('.task-side').scrollIntoView({block:'nearest',behavior:'instant'})
  }
  if(ok)return
  if(b.id==='check-work')return grade()
  if('certainty' in d&&!entry.tries){
   entry.confidence=entry.confidence===+d.certainty?0:+d.certainty
   for(const el of all('[data-certainty]'))el.setAttribute('aria-pressed',entry.confidence===+el.dataset.certainty)
   commit()
  }
  if('pick' in d){
   focus=+d.pick
   if(r.kind==='branch')values=[focus]
   else values=values.includes(focus)?values.filter(v=>v!==focus):[...values,focus].sort((a,b)=>a-b)
   change('[data-pick="'+focus+'"]')
  }
  if('adjust' in d){
   const slider=q('#amount')
   slider.value=String(+slider.value+Number(d.adjust))
   slider.dispatchEvent(new Event('input',{bubbles:true}))
  }
  if('move' in d){
   const from=+b.parentElement.dataset.pos
   move(from,from+Number(d.move))
  }
  if('left' in d){
   focus=selected=+d.left;change('[data-left="'+selected+'"]')
  }
  if('right' in d){
   if(selected<0)selected=values.findIndex(v=>v<0)
   if(selected<0){q('[data-left]').focus();return}
   const prior=values.indexOf(+d.right)
   if(prior!==-1)values[prior]=values[selected]
   values[selected]=+d.right
   focus=selected;selected=-1
   change('[data-right="'+d.right+'"]')
  }
 }
 return {root,mount(){
  render(i)
  frame=requestAnimationFrame(animate)
  const events=['keydown','input','pointerdown','wheel','visibilitychange','touchmove']
  const mark=()=>{active=performance.now()}
  events.forEach(ev=>document.addEventListener(ev,mark,{passive:true}))
  const timer=setInterval(()=>{
   if(document.hidden||performance.now()-active>90000)return
   s.seconds++
   if(entry)entry.seconds++
   else s.projectSeconds++
   const activeTime=q('[data-time="'+i+'"]')
   if(activeTime)activeTime.textContent=t('Spent ','已用 ')+clock(entry||{seconds:s.projectSeconds},t)
   q('.elapsed').textContent=clock(s,t)
   if(s.seconds%10===0)flush()
  },1000)
  addEventListener('pagehide',flush)
  addEventListener('storage',sync)
  return ()=>{
   if(eligible)pilotLeave(id)
   cancelAnimationFrame(frame);clearInterval(timer);flush()
   removeEventListener('pagehide',flush)
   removeEventListener('storage',sync)
   events.forEach(ev=>document.removeEventListener(ev,mark))
  }
 }}
}
