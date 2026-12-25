import {progressFor} from './play.js'
// Session drafts stay in memory until the learner chooses to keep them on this device.
const drafts=new Map()
const storageKey=id=>'edux:lab:v1:'+id
const newStep=()=>({note:'',attempts:[],check:'',decision:''})
function openDraft(id){
 if(drafts.has(id))return drafts.get(id)
 let state={steps:Array.from({length:4},newStep),save:false,index:0}
 try{
  const cached=JSON.parse(localStorage.getItem(storageKey(id)))
  if(cached?.steps?.length===4 && cached.steps.every(step=>Array.isArray(step.attempts)) &&
    Number.isInteger(cached.index) && cached.index>=0 && cached.index<4)state=cached
 }catch{}
 drafts.set(id,state)
 return state
}
const last=step=>step?.attempts.at(-1)
const done=step=>!!(last(step)&&step.check.trim().length>=3&&step.decision.trim().length>=3)
const sessionCase=(course,i)=>i>0?course.studio?.more[i-1].case:''
function fullPrompt(c,i,note,previous,t){
 return [c.native.prompts[i],c.native.seed,sessionCase(c,i),previous&&t('Prior AI response (unverified)\n','上轮 AI 回答（待核验）\n')+previous,note&&t('Learner note\n','学生笔记\n')+note].filter(Boolean).join('\n\n')
}

function exportLog(c,state,t){
 const content=['Education X · '+c.title+' / '+c.titleZh,'https://edux.us/?lang='+t('en','zh')+'#lab-'+c.id,c.native.evidence,
  ...state.steps.flatMap((step,i)=>[
   '## '+t('Session '+(i+1),'第 '+(i+1)+' 节')+' · '+(done(step)?t('Recorded','已记录'):t('Incomplete','未完成')),c.sessions[i],c.native.prompts[i],
   ...step.attempts.flatMap((a,n)=>[
    '### '+t('Run '+(n+1),'第 '+(n+1)+' 次')+' · '+t(a.source,a.source==='live'?'实时':'导入')+' · '+a.model+' · '+a.time,
    t('Learner note\n','学生笔记\n')+a.note,t('Case, instruction and context\n','案例、任务和上下文\n')+a.prompt,t('Model output\n','模型回答\n')+a.output,
    t('Independent evidence\n','独立证据\n')+a.check,t('Decision\n','决定\n')+a.decision
   ]),
   step.note&&!last(step)?t('Draft prediction\n','初始预测\n')+step.note:''
  ]),
  t('## Final submission','## 成果作品'),c.artifact,...c.rubric
 ].filter(Boolean).join('\n\n')
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}))
 link.download='Education-X-'+String(c.id).padStart(3,'0')+'-lab.txt'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}

export function labPage(c,{t,esc,title,code,head,icon,post},requested){
 const state=openDraft(c.id)
 if(requested>=1&&requested<=4)state.index=requested-1
 const root=document.createElement('div')
 root.className='lab'
 const $=s=>root.querySelector(s)
 const persist=()=>{
  try{
   if(state.save)localStorage.setItem(storageKey(c.id),JSON.stringify(state))
   else localStorage.removeItem(storageKey(c.id))
  }catch{
   state.save=false
   $('#keep').checked=false
   $('#saveError').textContent=t('Storage unavailable. Download your work before leaving.','设备存储不可用，请在离开前下载记录。')
  }
 }
 const label=i=>t('Session '+(i+1),'第 '+(i+1)+' 节')
 function draw(focus=''){
  const i=state.index,step=state.steps[i],reply=last(step)
  const revision=reply&&step.revising
  const extra=sessionCase(c,i)
  const task=c.studio?.worksheet[i]??c.sessions[i]
  const previous=reply?.output||last(state.steps[i-1])?.output||''
  const prompt=c.native.prompts[i]
  const heading=t('AI lab','AI 实验室')
  const bridge=c.challenge&&progressFor(c.id).won
  root.innerHTML=head(title(c),code(c.id)+' · '+heading)+`
    <p class="lab-brief">${esc(t(c.native.brief,c.native.briefZh))}</p>
    ${bridge?`<div class="carry"><b>${t('From your challenge','带着挑战中的问题继续')}</b><div>${esc(t(...c.challenge.next))}</div><small>${t('Look for a similar gap in the new case. Keep the two sets of facts separate.','在新案例中寻找类似的证据缺口，注意两组材料的事实可能不同。')}</small></div>`:''}
    <div class="stages">${state.steps.map((s,j)=>`<button data-stage="${j}" type="button" aria-pressed="${i===j}">${label(j)} <span>${done(s)?icon('check'):''}</span></button>`).join('')}</div>
    <div class="case"><b>${t('Your task','本节任务')}</b><p>${esc(task)}</p>
    ${extra?`<details><summary>${t('Original case','初始案例')}</summary>${esc(c.native.seed)}</details>`:''}
    <b>${extra?t('New evidence','新增材料'):t('Case file','案例材料')}</b>
    <p>${esc(extra||c.native.seed)}</p></div>
    ${step.attempts.slice(0,-1).map((r,n)=>`<details><summary>${t('Earlier run','之前的回答')} ${n+1} · ${esc(r.model)}</summary><p>${esc(r.note)}</p><p>${esc(r.output)}</p><p>${esc(r.check)}</p><p>${esc(r.decision)}</p></details>`).join('')}
    ${reply?`<div class="lab-record">
      <h3>${t('Your initial judgment','你的初始判断')}</h3><p>${esc(reply.note)}</p>
      <div class="model"><b>${reply.source==='live'?t('Live AI response','AI 实时回答'):t('Imported model response','导入的模型回答')}</b>
      <p dir="auto">${esc(reply.output)}</p><small>${esc(reply.model)} · ${esc(reply.time.slice(0,10))}</small>
      <details><summary>${t('View inputs','查看本轮输入')}</summary><div>${esc(reply.prompt)}</div></details></div>
      <h3>${t('Check the answer','核验回答')}</h3>
      <p class="tip">${esc(c.native.evidence)}</p>
      <label for="check">${t('Which claim did you test? Show the evidence or calculation.','你核验了哪项判断？写出证据或计算过程。')}</label>
      <textarea id="check" maxlength="1600">${esc(step.check)}</textarea>
      <label for="decision">${t('What did you keep, change or reject, and why?','你决定保留、修改或拒绝什么？为什么？')}</label>
      <textarea id="decision" maxlength="1200">${esc(step.decision)}</textarea>
      <div class="buttons">
      <button id="advance" type="button" class="btn primary">${i<3?t('Next session','下一节')+icon('right'):t('Review your work','查看学习记录')}</button>
      <button type="button" class="btn" id="revise">${revision?t('Cancel revision','取消修订'):t('Test a revision','修改后再试')}</button></div>
      <p role="alert" id="checkMsg" class="error"></p>
    </div>`:''}
    ${!reply||revision?`<div id="runArea">
      <h3>${revision?t('Test a revision','修改后再试'):t('Decide before you ask','先独立判断')}</h3>
      <label for="prediction">${revision?t('Which assumption or instruction should the model reconsider?','希望模型重新考虑哪条假设或指令？'):t('What do you expect to find, and what would change your mind?','你预计会得到什么结论？什么证据会让你改变看法？')}</label>
      <textarea id="prediction" maxlength="400" placeholder="${t('Use only the fictional case.','仅使用虚构案例信息。')}">${esc(revision?step.edit??'':step.note)}</textarea>
      <div class="instruction"><b>${t('The model’s task','模型任务')}</b><p>${esc(prompt)}</p></div>
      <p class="tip">${document.querySelector('meta[name=edux-offline]')?t('Only local Ollama receives your case and note. Verify the response.','案例和笔记仅发往本机 Ollama，回答需核实。'):t('The case, your note and any prior model reply go to Cloudflare Workers AI. Leave out personal and confidential data.','案例、本轮笔记及上一轮模型回答将发送给 Cloudflare Workers AI。请勿填写个人或保密信息。')}</p>
      <div class="buttons"><button type="button" id="runAI" class="btn primary">${icon('spark')} ${t('Run with AI','运行 AI 实验')}</button></div>
      <p id="runMsg" role="status"></p>
      <details id="import"><summary>${t('Use a different model or a recorded run','使用其他模型或教师保存的回答')}</summary>
      <p class="tip">${t('Use an approved model with this prompt, or import its documented output from your instructor.','可将完整提示词交给已获批准的模型，或导入教师事先保存的真实模型回答。')}</p>
      <textarea readonly aria-label="${t('Full prompt','完整提示词')}" id="allInput"></textarea>
      <button class="link" id="copyPrompt" type="button">${t('Copy prompt','复制提示词')}</button>
      <label for="source">${t('Model or recording ID and date','模型名称或回放编号及日期')}</label>
      <input id="source" maxlength="100">
      <label for="recording">${t('Actual model output','模型原始回答')}</label>
      <textarea id="recording" maxlength="1800"></textarea>
      <button type="button" class="btn" id="attach">${t('Attach response','导入回答')}</button>
      <p class="error" id="importMsg" role="alert"></p></details></div>`:''}
    <div id="log">
     <div class="row"><b id="progress"></b><button class="link" id="logFile" type="button">${t('Download record','下载学习记录')}</button></div>
     <div id="finish" hidden><p>${esc(c.artifact)}</p><ul>${c.rubric.map(r=>`<li>${esc(r)}</li>`).join('')}</ul></div>
     <label class="ask"><input type="checkbox" id="keep" ${state.save?'checked':''}> ${t('Keep my work on this device after I leave','退出后在此设备保留学习记录')}</label>
     <p class="tip" id="saveError"></p>
     <a class="link" href="#course-${c.id}">${t('View course','查看课程')}</a>
    </div>`
  function progress(){
   const total=state.steps.filter(done).length
   $('#progress').textContent=total+'/4 '+t('sessions documented','节已记录')
   root.querySelectorAll('[data-stage] span').forEach((el,j)=>el.innerHTML=done(state.steps[j])?icon('check'):'')
  }
  function move(j){
   state.index=j
   persist()
   draw()
   root.closest('dialog').scrollTop=0
  }
  root.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>move(Number(b.dataset.stage)))
  $('#keep').onchange=e=>{state.save=e.target.checked;persist()}
  $('#logFile').onclick=()=>exportLog(c,state,t)
  progress()
  if(reply){
   for(const field of ['check','decision']){
    $('#'+field).oninput=e=>{
     step[field]=reply[field]=e.target.value
     $('#checkMsg').textContent=''
     progress();persist()
    }
   }
   $('#advance').onclick=()=>{
    if(!done(step)){
     $('#checkMsg').textContent=t('Record the evidence and your decision first.','请先写下核验证据和你的决定。')
     return
    }
    if(i<3)move(i+1)
    else{
     $('#finish').hidden=false
     $('#log').scrollIntoView({block:'nearest'})
    }
   }
   $('#revise').onclick=()=>{
    step.revising=!step.revising
    draw(step.revising?'prediction':'decision')
   }
  }
  if(!reply||revision){
   const input=$('#prediction'),btn=$('#runAI'),importer=$('#import'),msg=$('#runMsg')
   const assemble=()=>fullPrompt(c,i,input.value.trim(),previous,t)
   $('#allInput').value=assemble()
   input.oninput=()=>{
    if(revision)step.edit=input.value
    else step.note=input.value
    $('#allInput').value=assemble()
    persist()
   }
   $('#copyPrompt').onclick=async e=>{
    const b=e.currentTarget
    try{await navigator.clipboard.writeText(assemble());b.textContent=t('Copied','已复制')}
    catch{$('#allInput').select();b.textContent=t('Select and copy','选中后复制')}
   }
   function checkNote(){
    if(input.value.trim().length>=3)return true
    msg.textContent=t('Write a prediction or correction before using AI.','请在使用 AI 前写下判断或修订意见。')
    input.focus()
    return false
   }
   function attach(output,model,source){
    step.note=input.value.trim()
    step.attempts.push({note:step.note,output,model,source,prompt:assemble(),time:new Date().toISOString(),check:'',decision:''})
    step.revising=false
    step.edit=step.decision=step.check=''
    persist();draw('lab-record')
   }
   $('#attach').onclick=()=>{
    if(!checkNote())return
    const model=$('#source').value.trim(),output=$('#recording').value.trim()
    if(!model||!output){$('#importMsg').textContent=t('Include both the source and its response.','请填写来源和回答。');return}
    attach(output,model,'import')
   }
   btn.onclick=async()=>{
    if(!checkNote())return
    const controls=root.querySelectorAll('button,textarea,input')
    controls.forEach(el=>el.disabled=true)
    msg.textContent=t('Waiting for a model response…','正在等待模型回答…')
    try{
     const r=await post('lab',{courseId:c.id,session:i+1,note:input.value.trim(),previous,lang:t('en','zh')})
     if(!btn.isConnected)return
     if(r.mode!=='live')throw new Error('external')
     attach(r.output,r.model,'live')
    }catch(err){
     msg.textContent=err.message==='429'?t('Try again in a minute or use the prompt below.','请稍后重试或使用下方提示词。'):t('The built-in model is unavailable. Use the prompt below with an approved model.','内置模型暂不可用。请在获准使用的模型中运行下方提示词。')
     importer.open=true
    }finally{controls.forEach(el=>el.disabled=false)}
   }
  }
  if(focus==='lab-record')$('.lab-record').scrollIntoView({block:'start'})
  else if(focus)$('#'+focus).focus()
 }
 draw()
 return root
}
