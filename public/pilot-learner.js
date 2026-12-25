// The trial is separate from self-study, including its storage and clock.
// Only the currently mounted course can send a heartbeat.
let current
const prefix='edux:pilot:v1:',valid=code=>/^[a-f\d]{32}$/.test(code)
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const issues={
 none:['No issue','没有遇到问题'],content:['Course content','课程内容'],pace:['Pace or time','节奏或用时'],
 interaction:['Controls or navigation','操作或导航'],ai:['AI tutor','AI 导师'],feedback:['Answer feedback','答题反馈'],other:['Other','其他']
}
function read(key){
 try{
  const item=JSON.parse(localStorage.getItem(key))
  if(item&&valid(item.code)&&item.expires>Date.now())return item
  if(item)localStorage.removeItem(key)
 }catch{}
}
function save(s){
 try{localStorage.setItem(s.key,JSON.stringify(s.record))}
 catch{s.noStore=true}
}
function remember(s){
 const old=read(s.key)
 if(!s.record||s.record.code!==old?.code)return
 s.seconds=Math.max(s.seconds,old.seconds)
 if(s.seconds>old.seconds){s.record={...old,seconds:s.seconds};save(s)}
}
const language=s=>(en,zh)=>s.lang==='zh'?zh:en
const learning=s=>s.data?.state&&!s.data.state.finished&&!s.record.paused&&!s.blocked
function summary(s){
 const t=language(s),state=s.data?.state
 if(!state)return s.record?t('Course trial','课程试教'):t('Have a trial code?','有试教码？')
 const status=state.finished?state.post==null?t('Take the exit quiz','请做后测'):state.rating==null?t('Rate this course','请给课程评分'):t('Complete','已完成')
  :s.record.paused?t('Paused','已暂停'):t('Feedback & exit','反馈与退出')
 return t('Course trial · ','课程试教 · ')+status
}
function draw(s,focus=false){
 if(s!==current)return
 const t=language(s),{host,fields:f,data,record}=s,state=data?.state
 const button=(action,label,primary=false)=>`<button class="btn${primary?' primary':''}" data-pilot="${action}" type="${primary?'submit':'button'}">${label}</button>`
 const checked=v=>v?' checked':''
 const fresh=t('You already have progress here. To start a new trial, use a fresh browser profile. Keep your existing work.','本浏览器已有学习进度。新试教请使用未学过本课的浏览器或新浏览器配置，保留现有记录。')
 const join=`<p>${t('Use your personal code from a university instructor. Joining is optional. You can study without a code.','请使用高校教师发给你的单人码。参加完全自愿，无须试教码也能自学。')}</p>
 <p>${t('We use the code, course version, quiz responses, progress, active time, filing status and feedback to evaluate the course. Records expire 90 days after you start. This browser saves your code. The trial sends no name, notes or project text. You can withdraw and erase your trial record at any time.','为评估课程，试教会记录试教码、课程版本、前后测作答、学习进度、活跃时间、归档状态与反馈，自试教开始保留 90 天。本浏览器会保存试教码。试教不上传姓名、笔记或作品正文。你可随时撤回并删除试教记录。')}</p>
 ${s.mask?`<p class="pilot-hint">${fresh}</p>`:''}
 <form autocomplete="off">
 <label>${t('Personal code · 32 characters','单人试教码 · 32 位')}<input type="text" name="code" value="${escape(f.code||'')}" required pattern="[A-Fa-f0-9]{32}" maxlength="32" spellcheck="false" autocapitalize="off" dir="ltr"></label>
 <label class="pilot-check"><input type="checkbox" name="adult" required${checked(f.adult)}>${t('I am 18 or older.','我已年满 18 周岁。')}</label>
 <label class="pilot-check"><input type="checkbox" name="consent" required${checked(f.consent)}>${t('I choose to join and agree to this use of my data.','我自愿参加，同意按上述方式记录和使用数据。')}</label>
 ${button('inspect',t('Check code','核验试教码'),true)}</form>`
 const quiz=post=>`<form><b>${post?t('Exit quiz','课后测验'):t('Before you begin','课前测验')}</b>
 ${data.questions.map(({stem,options},i)=>`<fieldset><legend>${i+1}. ${escape(t(...stem))}</legend>
 ${options.map((pair,k)=>`<label class="pilot-check"><input type="radio" name="q${i}" value="${k}" required${checked(f['q'+i]===String(k))}>${escape(t(...pair))}</label>`).join('')}</fieldset>`).join('')}
 ${button(post?'post':'start',post?t('Submit exit quiz','提交后测'):t('Submit & start trial','提交前测并开始试教'),true)}</form>`
 const rate=()=>`<form><b>${t('How useful was this course?','这门课对你有多大帮助？')}</b>
 <div class="pilot-select"><label>${t('Rating · 1 low, 10 high','评分 · 1 最低，10 最高')}<select required name="rating"><option value="">—</option>
 ${Array.from({length:10},(_,i)=>`<option value="${i+1}"${+f.rating===i+1?' selected':''}>${i+1} / 10</option>`).join('')}</select></label>
 <label>${t('Main difficulty','主要困难')}<select required name="issue"><option value="">—</option>
 ${Object.entries(issues).map(([name,pair])=>`<option value="${name}"${f.issue===name?' selected':''}>${t(...pair)}</option>`).join('')}</select></label></div>
 ${button('rate',state.finished?t('Send rating','提交试教评分'):t('Send rating & pause trial','提交评分并暂停试教'),true)}</form>`
 let content
 if(!record&&!data)content=join
 else if(!data)content=t('Restoring trial…','正在恢复试教…')
 else if(!state)content=(s.mask?`<p>${fresh}</p>`:quiz(false))+button('cancel',t('Cancel','取消参加'))
 else{
  content=`<p class="pilot-hint">${t('Entry quiz','前测')} ${Number(state.pre)}/2${state.post!=null?' · '+t('Exit quiz','后测')+' '+Number(state.post)+'/2':''}${state.rating?' · '+t('Rating','评分')+' '+Number(state.rating)+'/10':''}</p>`
  if(!state.finished){
   content+=`<p>${record.paused?t('Trial paused. Work completed while paused stays private. To include it, repeat those missions after resuming.','已暂停。暂停期间通过的关卡只保存在本机，如需计入试教，请恢复后重新完成这些关卡。'):t('Only time in a visible tab counts. Timing pauses after 60 seconds without activity. You can rate the course even if you stop early.','仅统计前台活跃时间，闲置 60 秒后暂停。提前结束也可以提交评分。')}</p>`
   content+=record.paused?button('resume',t('Resume trial','恢复试教')):button('pause',t('Pause without rating','暂停，不评分'))
  }
  if(state.finished&&state.post==null)content+=quiz(true)
  else if(state.rating==null||state.finished)content+=(state.rating?`<p>${t('Feedback recorded. You can revise your rating below.','已记录试教反馈。你可以在下方更新评分。')}</p>`:'')+rate()
 }
 if(record){
  if(s.blocked)content=`<p>${t('Trial sync has stopped. Check the code and course with your instructor.','试教同步已停止，请向教师核对试教码与课程。')}</p>`
  content+=`<div class="pilot-end">${s.confirm?`<p>${t('Delete the trial record from the server and remove this code here? Your personal course work stays on this device.','确认删除服务器试教记录并解除本机关联？本机自学记录和作品会保留。')}</p>${button('withdraw',t('Delete trial record','确认删除试教记录'))}${button('cancel-delete',t('Cancel','取消'))}`:button('confirm',t('Withdraw & delete trial data','撤回并删除试教记录'))}</div>`
 }
 host.innerHTML=`<details${s.open?' open':''}><summary>${summary(s)}</summary><div class="pilot-content">${content}</div></details><div role="status"></div>`
 const panel=host.querySelector('details')
 panel.ontoggle=()=>{if(panel.isConnected)s.open=panel.open}
 host.oninput=e=>{
  const field=e.target
  f[field.name]=field.type==='checkbox'?field.checked:field.value
 }
 host.onsubmit=e=>{
  e.preventDefault()
  e.stopPropagation()
  const action=e.target.querySelector('button[type=submit]').dataset.pilot
  if(s.busy)return
  if(action==='inspect'){
   if(!f.consent||!f.adult||!valid(f.code?.toLowerCase()))return
   s.code=f.code.toLowerCase()
   send(s,'inspect')
  }else if(action==='rate')send(s,'rate',{rating:+f.rating,issue:f.issue})
  else if(action==='post'||(!s.mask&&f.consent&&f.adult))send(s,action,{answers:[+f.q0,+f.q1],...(action==='start'?{adult:true,consent:true}:{})})
  else draw(s)
 }
 host.onclick=e=>{
  const b=e.target.closest('button[type=button]')
  if(!b||s.busy)return
  const action=b.dataset.pilot
  if(action==='withdraw')return void send(s,'withdraw')
  if(action==='cancel'){s.data=null;s.fields={};s.code=null;s.open=false}
  if(action==='pause'||action==='resume')pause(s,action==='pause')
  s.confirm=action==='confirm'
  draw(s,true)
 }
 status(s)
 if(focus)panel.querySelector('summary').focus()
}
function status(s){
 if(s!==current)return
 const t=language(s),node=s.host.querySelector('[role=status]')
 const message=s.busy?t('Sending…','提交中…'):s.error||s.notice||(s.noStore?t('Storage unavailable. Keep your code to return or withdraw.','无法本地保存。请保留试教码以便恢复或撤回。'):'')
 if(node.textContent!==message)node.textContent=message
 for(const b of s.host.querySelectorAll('button,input,select'))b.disabled=!!s.busy
}
function pause(s,paused){
 if(paused)progress(s,true)
 s.record.paused=paused
 s.record.seconds=s.seconds
 save(s)
 s.lastActive=s.tick=performance.now()
}
async function send(s,action,payload={},keepalive=false){
 const t=language(s),background=action==='progress'||(action==='inspect'&&s.record)
 if(!background){s.busy=true;s.error=s.notice='';status(s)}
 const rev=['inspect','withdraw'].includes(action)?{}:{revision:s.data.revision}
 try{
  const response=await fetch('/api/pilot/learn',{method:'POST',headers:{'Content-Type':'application/json'},keepalive,
   body:JSON.stringify({code:s.code,course:s.id,action,...rev,...payload}),signal:AbortSignal.timeout(12000)})
  if(!response.ok)throw Object.assign(Error(),{status:response.status})
  const data=await response.json()
  if(action==='withdraw'&&data.deleted){
   if(read(s.key)?.code===s.code)localStorage.removeItem(s.key)
   if(current===s)reset(s,t('Trial record deleted. Personal work kept.','试教记录已删除，本机自学记录已保留。'))
   return
  }
  if(s!==current)return
  const previous=s.data?.state,state=data.state
  if(action==='progress'&&(!learning(s)||previous.seconds>state.seconds))return
  if(!data.revision||!Array.isArray(data.questions))throw Error()
  if(s.record&&(!state||s.record.revision!==data.revision))throw Object.assign(Error(),{status:409})
  if(state){
   if(!s.record){
    s.record={code:s.code,revision:data.revision,expires:(state.started*1000||Date.now())+90*86400000,seconds:0,paused:false,mask:state.mask,filed:false}
    save(s)
   }
   s.seconds=Math.max(s.seconds,state.seconds)
   if(!previous)s.lastActive=s.tick=performance.now()
   if(action==='rate'&&!state.finished)pause(s,true)
   remember(s)
  }
  s.data=data
  s.error=''
  if(action==='progress'&&!state.finished)return
  s.fields=state?{rating:state.rating,issue:state.issue}:s.fields
  if(action==='start'||(action==='inspect'&&state&&!state.finished))s.open=false
  if((state?.finished&&(state.post==null||!state.rating))||!state)s.open=true
  draw(s,!background||action==='progress'&&state.finished)
  if(action==='inspect'&&state)progress(s)
 }catch(err){
  if(s!==current)return
  if(err.status>=400&&err.status<500&&err.status!==429){
   if(background)s.blocked=true
   s.error=t('Request declined. Check the code and course, then try again.','请求未通过，请确认试教码与课程是否匹配后重试。')
  }else s.error=background?t('Trial sync interrupted. Retrying automatically.','试教同步中断，将自动重试。'):t('Could not confirm submission. Please try again.','未能确认提交结果，请重试。')
  if(s.blocked)draw(s)
 }finally{
  if(!background)s.busy=false
  status(s)
 }
}
function progress(s,keepalive=false){
 if(!learning(s)||s.busy&&!keepalive||s.syncing&&!keepalive)return
 const state=s.data.state,mask=s.record.mask|state.mask
 if(!s.record.filed&&state.step===s.step&&state.mask===mask&&s.seconds===state.seconds)return
 remember(s)
 const payload={step:s.step,mask,seconds:s.seconds,filed:s.record.filed&&mask===1023}
 s.syncing=true
 s.sent=performance.now()
 send(s,'progress',payload,keepalive).finally(()=>{
  s.syncing=false
  if(current===s&&!s.error&&learning(s)&&(s.record.mask&~mask||s.record.filed&&!payload.filed&&s.record.mask===1023))progress(s)
 })
}
function tick(s){
 const now=performance.now(),elapsed=Math.max(0,Math.min(now,s.lastActive+60000)-s.tick)
 s.tick=now
 if(!s.host.isConnected)return pilotLeave(s.id)
 if(!s.record||s.blocked)return
 if(s.record.expires<=Date.now())return reset(s,language(s)('Trial expired.','试教记录已到期。'))
 if(document.hidden)return
 if(!s.data){
  if(!s.busy&&now-s.sent>=15000){s.sent=now;send(s,'inspect')}
  return
 }
 if(!learning(s))return
 if(elapsed){
  // Take a short lease so two visible windows never add the same seconds.
  const key=s.key+':clock'
  try{
   const lock=JSON.parse(localStorage.getItem(key))
   if(lock&&lock.owner!==s.owner&&lock.until>Date.now())return
   localStorage.setItem(key,JSON.stringify({owner:s.owner,until:Date.now()+2500}))
  }catch{if(!document.hasFocus())return}
  s.ms+=elapsed
  s.seconds+=Math.floor(s.ms/1000)
  s.ms%=1000
  remember(s)
 }
 if(now-s.sent>=15000)progress(s)
}
function release(s){
 try{
  const key=s.key+':clock'
  if(JSON.parse(localStorage.getItem(key))?.owner===s.owner)localStorage.removeItem(key)
 }catch{}
}
function reset(s,notice){
 s.blocked=true
 pilotLeave(s.id)
 pilotView(s)
 current.notice=notice
 status(current)
}
export function pilotLeave(id){
 if(current?.id!==id)return
 const s=current
 current=null
 s.events.abort()
 clearInterval(s.timer)
 progress(s,true)
 release(s)
}
export function pilotView({host,id,step,lang,mask,filed}){
 if(!host)return
 const view={host,id,step,lang,mask,filed}
 if(current?.id===id){
  current.open=current.host.querySelector('details')?.open??current.open
  const s=Object.assign(current,view)
  draw(s)
  return
 }
 if(current)pilotLeave(current.id)
 const key=prefix+id,record=read(key),events=new AbortController(),now=performance.now()
 const s=current={...view,key,record,code:record?.code,seconds:record?.seconds||0,ms:0,fields:{},events,
  tick:now,lastActive:now,sent:now,owner:Math.random().toString(36),open:new URLSearchParams(location.search).get('pilot')==='1'}
 const listen=(target,name,fn)=>target.addEventListener(name,fn,{signal:events.signal,passive:true})
 const mark=()=>{s.lastActive=performance.now()}
 for(const ev of ['keydown','pointerdown','input','wheel','touchmove'])listen(document,ev,mark)
 const flush=()=>{progress(s,true);release(s)}
 const resume=()=>{mark();s.tick=s.lastActive}
 listen(document,'visibilitychange',()=>document.hidden?flush():resume())
 listen(window,'pagehide',flush)
 listen(window,'pageshow',resume)
 listen(window,'online',()=>{if(s.record&&!s.data)send(s,'inspect');else progress(s)})
 listen(window,'storage',e=>{
  if(e.key!==key&&e.key!==null)return
  const next=read(key)
  if(!s.record)return
  if(next?.code!==s.code){s.blocked=true;reset(s,'');return}
  const changed=next.paused!==s.record.paused
  s.record=next
  s.seconds=Math.max(s.seconds,next.seconds)
  if(changed)draw(s)
 })
 s.timer=setInterval(()=>tick(s),1000)
 draw(s)
 if(record)send(s,'inspect')
}
export function pilotProgress({id,step,mask,filed}){
 if(current?.id!==id)return
 const gained=mask&~current.mask
 const s=Object.assign(current,{step,mask,filed})
 // Only report successes observed in the trial, never a prior personal archive.
 if(!s.record||s.blocked||s.data?.state?.finished)return
 const old=read(s.key)
 if(old?.code===s.code)s.record=old
 if(s.record.paused)return
 s.record.mask|=gained|(step<=10?mask&(1<<(step-1)):0)
 s.record.filed=filed&&s.record.mask===1023
 save(s)
 progress(s)
}
