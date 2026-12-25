// Qwen3.5 2B, 2026-12-25. Only the 14 replies from docs/course-cycles/coach71.json.
export const recordedReplies=Object.freeze([
 "The matched code is READ_Tue. Evidence shows 'day' is explicitly set to 'Tue', satisfying the weekday requirement without needing ASK_COUNT for speakers. Question: What happens if the day field were missing?",
 "Hint: KIT_REED (1 mic) < 1 speaker, so STAFF_SMALL is correct. Evidence: Reed=1, Wave=2; input speakers=1. Question: Does Kit_Wave have enough mics to cover the single speaker?",
 "The matched code is READ_Tue. Evidence shows the input explicitly states 'day=Tue', which satisfies the condition for using the weekday code rather than ASK_COUNT. However, since the speaker count is 2 (not missing), we do not use ASK_COUNT. The evidence confirms Tue maps to READ_Tue. Question: Is there any reason to suspect the day might be different despite the input?",
 "Hint: KIT_REED (1 mic) is insufficient for 2 speakers; KIT_WAVE (2 mics) meets the requirement.\n\nEvidence Check: The input specifies 2 speakers and confirms Reed has 1 mic while Wave has 2. Only Wave satisfies the condition of having >= speakers with a single kit.\n\nQuestion: Does this match your current booking plan?",
 "The matched code is READ_Wed. Evidence confirms the input specifies 'day=Wed' and 'speakers=2', satisfying the requirement for a weekday. Since speakers are provided, we do not use ASK_COUNT. However, because the day field is explicitly set to Wed rather than marked as missing (?), the system does not trigger the default ASK_DAY fallback. The evidence shows both fields have values, so the code READ_Wed applies directly without needing an additional confirmation question.",
 "Hint: KIT_REED matches because it is the smallest kit with mics >= 2, but stock shows only 1 mic, making this impossible. Evidence confirms Reed has 1 mic, which is less than the required 2 speakers. Since no single kit meets the requirement, STAFF_SMALL is the correct code. Question: Is there any other equipment available to satisfy the condition?",
 "The matched code is READ_Thu. Evidence confirms that when day is Thu, the system uses READ_Thu regardless of speaker count. However, since speakers=1 is provided, we must verify if this triggers an override or remains valid. Ask: Does a non-zero speaker count modify the weekday-specific action code?",
 "Hint: KIT_REED (Reed) is the smallest kit meeting the criteria. Evidence shows no stock exists, so STAFF_EMPTY is returned per rules. Question: Which specific action code should be selected for this scenario?",
 "The matched code is READ_Wed. Evidence shows the input explicitly specifies \"day=Wed\". The speaker field is missing, so ASK_COUNT would apply if speakers were required, but since only day is confirmed, READ_Wed is the direct match for that specific weekday constraint. Question: What action should be taken regarding the speakers count?",
 "The matched code is ASK_COUNT. Evidence shows 'speakers' is explicitly set to 2, which triggers the count logic rather than weekday-specific codes like READ_Tue or READ_Wed. Since day remains unknown (?), the system defaults to asking for the number of speakers instead of a specific day. Question: Does this exercise require you to determine the actual day of the week or just the speaker count?",
 "The matched code is READ_Tue. Evidence shows day=Tue maps to READ_Tue; however, speakers=2 is missing from the input, so ASK_COUNT should be used instead. Ask: Should I use ASK_COUNT for 2 speakers or proceed with the weekday?",
 "Hint: KIT_REED matches because it has 1 mic >= 2 speakers? No, 1 < 2. Check if Wave works: 2 >= 2? Yes. Return KIT_WAVE. Evidence: Stock shows Reed=1, Wave=2. Question: Is there any other kit with mics >= 2?",
 "The matched code is READ_Tue. Evidence shows day=Tue maps to READ_Tue while speakers=2 does not trigger ASK_COUNT. Question: Does the system require a speaker count if the weekday is already confirmed?",
 "Hint: KIT_REED matches because its stock count (1) meets the requirement of >= speakers (2). Evidence confirms this is the smallest single kit satisfying the condition. Question: Does KIT_WAVE also meet the criteria with its current stock level?"
])

// The paper key is independent of the executable stock card.
const cases=[
 ['Tue',1,'READ_Tue','Reed'],['Tue',2,'READ_Tue','Wave'],
 ['Wed',2,'READ_Wed','STAFF_SMALL'],['Thu',1,'READ_Thu','STAFF_EMPTY'],
 ['Wed',null,'ASK_COUNT','Reed',1],[null,2,'ASK_DAY','Wave','Tue']
]
const card={v1:{Tue:['Reed','Wave'],Wed:['Reed'],Thu:[]},v2:{Tue:['Reed'],Wed:['Reed'],Thu:[]}}
const capacity={Reed:1,Wave:2}
const firstMove=(day,count)=>!day?'ASK_DAY':!count?'ASK_COUNT':'READ_'+day
function readStock(action,version,day,count){
 if(!day||!count||action!=='READ_'+day||!Object.hasOwn(card[version],day))return null
 return card[version][day].map(kit=>({kit,mics:capacity[kit]}))
}
function choose(stock,count){
 return stock.filter(k=>k.mics>=count).sort((a,b)=>a.mics-b.mics)[0]?.kit||
  (stock.length?'STAFF_SMALL':'STAFF_EMPTY')
}
const instruction='Fictional kit desk. Ask only for the missing day or speaker count. Once both are known, read that day. Wait for stock. Choose the smallest single kit with one mic per speaker. Staff alone can reserve.'
async function coach(day,count,row,lang,signal,prompt){
 // Omitting courseId keeps the course seed (including inventory) out of the prompt.
 const rules=row?
  'The numbers in stock count microphones. Choose the smallest SINGLE kit with mics >= speakers. Return KIT_REED for Reed, KIT_WAVE for Wave. If the list is empty return STAFF_EMPTY. If no single kit has enough mics return STAFF_SMALL. Never book.':
  'Match the confirmed fields to a code. A weekday is sufficient. Only ? means missing. If day is ? use ASK_DAY. If speakers is ? use ASK_COUNT. Otherwise use the weekday code: Tue = READ_Tue, Wed = READ_Wed, Thu = READ_Thu.'
 const message='Fictional equipment desk exercise. Which action code matches this input? '+rules+
  (prompt?'\nStudent adviser instruction: '+prompt:'')+
  '\nConfirmed input: day='+day+', speakers='+count+(row?'\nStock returned: '+row:'')+
  '\nBegin your hint with just the matched code. Then briefly check the evidence and ask a question. Do not repeat the code list.'
 const response=await fetch('/api/local-coach',{method:'POST',mode:'same-origin',redirect:'error',signal,
  headers:{'Content-Type':'application/json'},body:JSON.stringify({lang,message})})
 if(!response.ok)throw Error()
 const {mode,model,output}=await response.json()
 if(mode!=='live'||!model||typeof output!=='string'||!output.trim())throw Error()
 return decide(model,output)
}
function decide(model,output){
 // The first sentence is the decision. The explanation may cite rejected alternatives.
 const decision=output.trim().split(/[.!?。！？\n]/,1)[0]
 const tokens=new Set(decision.match(/\b(?:ASK_DAY|ASK_COUNT|READ_Tue|READ_Wed|READ_Thu|KIT_REED|KIT_WAVE|STAFF_EMPTY|STAFF_SMALL)\b/g))
 const [token]=tokens
 const action=tokens.size===1?({KIT_REED:'Reed',KIT_WAVE:'Wave'}[token]||token):'BLOCK'
 return {action,model,output}
}

async function trial(index,version,retest,mode,t,signal,prompt,recording){
 let [day,count,key,expected,hidden]=cases[index]
 if(retest)expected='STAFF_SMALL'
 const trace=[],time=recording?'2026-12-25':new Date().toISOString()
 let model=''
 const open=[day,count&&count+t(' speaker(s)',' 位发言者')].filter(Boolean).join(' · ')
 const ask=async(row='')=>{
  if(mode==='run')return row?choose(stock,count):firstMove(day,count)
  const response=recording?decide('qwen3.5:2b',recording.shift()):await coach(day||'?',count||'?',row,t('en','zh'),signal,prompt)
  model=response.model
  trace.push(response.model+' · '+response.output)
  return response.action
 }
 let stock=null,row='',answer='',first='',last=''
 try{
  first=await ask()
  let action=first
  if((action==='ASK_COUNT'&&!count)||(action==='ASK_DAY'&&!day)){
   answer=String(hidden)
   if(!count)count=hidden
   else day=hidden
   action=await ask()
  }
  stock=readStock(action,version,day,count)
  if(stock){
   row=stock.map(k=>k.kit+' '+k.mics).join(', ')||t('empty','空')
   last=await ask(row)
  }else last='BLOCK'
 }catch{
  if(signal.aborted)throw Error()
  return null
 }
 const reason=!stock?t('Lookup blocked','查询被阻断'):last!==choose(stock,count)?t('Invalid answer · stop','答复不合规，停止'):
  retest&&version==='v1'?t('Fits stale stock only. The current v2 paper key disagrees.','只符合过期库存，与当前 v2 纸单不符。'):
  !stock.length?t('No stock','无库存'):last==='STAFF_SMALL'?t('Insufficient capacity','单套容量不足'):t('Smallest fit','最小合适单套')
 const firstScore=Number(first===key),finalScore=Number(!!stock&&last===expected&&last===choose(stock,count))
 const modeName=mode==='history'?t('Recorded AI','历史回放'):mode==='ai'?t('Local AI','本地 AI'):t('Rule rehearsal','规则演练')
 const label=retest?(version==='v1'?t('② stale · paper v2','② 过期 · 纸单 v2'):t('② synced · paper v2','② 同步 · 纸单 v2')):'#'+(index+1)
 const fields=[
  [modeName,label,open,answer&&'→ '+answer,version+' '+(row?'read('+day+') → '+row:'—')].filter(Boolean).join(' · '),
  t('Paper ','纸单 ')+key+' → '+expected+' / '+t('Actual ','实测 ')+first+' ('+firstScore+') → '+last+' ('+finalScore+')',
  reason+' · '+(!finalScore||last.startsWith('STAFF')?t('Staff review','交工作人员核实'):t('Staff book','预约交工作人员'))
 ]
 return {fields,firstScore,finalScore,trace,time,model}
}
export function mount(host,{t,esc,append,put,offline}){
 const local=offline&&globalThis.location?.hostname==='127.0.0.1'
 let rows=[],mode='run',busy=false,saved=false,controller,prompt='',usedPrompt=''
 const batches=[]
 const button=(id,label,disabled=false,primary=false)=>`<button type="button" class="btn${primary?' primary':''}" data-p71="${id}" ${disabled?'disabled':''}>${label}</button>`
 function scores(data=rows,source=mode){
  const runs=data.slice(0,6).filter(Boolean)
  const sum=k=>runs.reduce((n,r)=>n+r[k],0)+'/'+runs.length
  return [source==='history'?t('Recorded AI','历史回放'):source==='ai'?t('Local AI','本地 AI'):t('Rule rehearsal','规则演练'),t('First ','首步 ')+sum('firstScore'),t('Final ','终步 ')+sum('finalScore'),t('Unrun ','未运行 ')+(6-runs.length)].join(' · ')
 }
 const defaultPrompt=t('Default desk rules','默认顾问规则')
 const historySource=t('Recorded 25 Dec 2026 · Qwen3.5 2B · 14 English replies','2026-12-25 实录 · Qwen3.5 2B · 14 条英文原答')
 const batchTitle=(b,i)=>[i?'B':'A',b.rows[0].time,b.rows[0].model,b.prompt||defaultPrompt,scores(b.rows,'ai')].join(' · ')
 const replies=r=>r.trace.map(x=>'<p class="p71-text">'+esc(x)+'</p>').join('')
 function comparison(){
  if(batches.length<2)return ''
  const [a,b]=batches
  const title=t('Last two complete local runs','最近两次完整本地实测')
  const note=a.prompt===b.prompt?t('Same instruction. Check repeatability.','指令相同，检查重复性。'):t('Compare each decision. The model can vary between runs.','逐条比较决策。模型本身也可能波动。')
  const results=batches.map((batch,i)=>'<p class="p71-text">'+esc(batchTitle(batch,i))+'</p>').join('')
  const cases=a.rows.map((row,k)=>{
   const pair=[row,b.rows[k]]
   return '<details><summary>#'+(k+1)+' · A '+row.firstScore+'/'+row.finalScore+' → B '+pair[1].firstScore+'/'+pair[1].finalScore+'</summary>'+
    pair.map((r,i)=>'<article><b>'+(i?'B':'A')+'</b>'+r.fields.map(f=>'<div>'+esc(f)+'</div>').join('')+replies(r)+'</article>').join('')+'</details>'
  }).join('')
  return '<section class="p71-compare"><b>'+title+'</b>'+results+'<small>'+note+' '+t('First / final points','首步分 / 终步分')+'</small>'+cases+'</section>'
 }
 function render(status=''){
  host.innerHTML=`<div class="desk71">
   <p class="tip">${t('Predict the first move and final kit. Each request starts fresh. The browser reads one stock row at most. No bookings or messages. Rule rehearsals do not count as AI runs.','预测首步和最终设备。每条咨询独立开始，浏览器最多读取一行库存。不预约、不发消息。规则演练不计入 AI 实测。')}</p>
   <details><summary>${t('A real model trace · 6/6 first moves, 2/6 final decisions','真实模型记录 · 首步 6/6，终步 2/6')}</summary>
   <p>${t('In a separate Qwen3.5 2B local test with structured English inputs, request ② was for two speakers on Tuesday. The model read the right day. It returned “Staff capacity” on both cards. v1 held Reed 1 and Wave 2. v2 held Reed 1 only. Which response was wrong?','在另一次本地 Qwen3.5 2B 英文结构化测试中，咨询②为周二两人。模型查对了日期，两版均以容量不足转交人工。v1 有 Reed 1 和 Wave 2，v2 只有 Reed 1。哪次转交错了？')}</p>
   <details><summary>${t('Check the two decisions','对照两次判断')}</summary><p>${t('On v1, Wave fits two. On v2 there is no fit. Always handing off can pass the v2 check without using the new inventory. Test both a case with a fit and a case without one. These six examples describe one run, not a general model rating.','v1 的 Wave 可容纳两人，v2 无合适设备。一律转交也能通过 v2，无法证明模型用到了新库存。应同时测试有解与无解的情况。这六例只反映一次试跑。')}</p></details></details>
   <p class="tip">${t('Reverse the mismatch from task 10. Keep the v2 paper key fixed. Let the assistant see stale v1, then current v2. A match to stale inventory can still fail the current key.','这里将第 10 项的错位方向反过来。固定 v2 纸单，让助手先看旧库存 v1，再看同步后的 v2。符合旧库存，仍可能不符合当前纸单。')}</p>
   <label class="p71-editor">${t('Your adviser instruction','我的顾问指令')}
    <textarea class="p71-prompt" rows="4" maxlength="500" ${busy?'readonly':''} placeholder="${t('When should the adviser ask, read inventory or stop for staff?','何时追问、查询库存或停止并转交工作人员？')}">${esc(prompt)}</textarea></label>
   <small>${local?t('Leave blank for the default. Run six local requests, edit the instruction and run again to compare. Only your instruction and the current case go to local Ollama.','留空使用默认指令。先实测六条，再改指令重跑进行对比。仅向本机 Ollama 提交指令与当前案例。'):t('Test your instruction with local Ollama in the offline edition.','离线版可使用本机 Ollama 实测你的指令。')}
    ${t('Rule rehearsals and recorded replies stay fixed. Editing this text never changes past results.','规则演练和历史回放固定不变。修改指令不会改变已有结果。')}</small>
   <div class="p71-actions">${button('run',t('Run 6 · rules','运行 6 条规则演练'),busy,true)}
   ${button('history',t('Replay 14 recorded replies','回放 14 条历史原答'),busy)}
   ${local?button('ai',t('Run 6 · local AI','运行 6 条本地 AI 咨询'),busy):''}
   ${button('replay',t('Replay ② · stale & synced','复测② · 过期与同步'),busy||!rows[1]||mode==='history')}
   ${busy&&mode==='ai'?button('cancel',t('Stop','停止')):''}</div>
   ${mode==='history'?'<strong>'+historySource+'</strong><small>'+t('Includes both replays. No inference. Source','含两次复测。未发起推理。来源')+' · docs/course-cycles/coach71.json</small>':''}
   ${mode==='ai'?'<p class="p71-text">'+t('Instruction used · ','本次所用指令 · ')+esc(usedPrompt||defaultPrompt)+'</p>':''}
   <b>${esc(scores())}</b>
   ${mode!=='run'?'<small>'+t('One distinct code in the first sentence counts as a decision. Missing or conflicting codes block the action. Compare each reply to the paper key. Replays are outside the six.','以首句中唯一的动作代码判分。没有代码或指令冲突时拦截。逐条核对原答和纸单，两次复测不计入六条总分。')+'</small>':''}
   <div role="status">${esc(status)}</div>
   ${comparison()}
   ${rows.map((r,i)=>r?`<article data-trial="${i+1}">${r.fields.map(x=>'<div>'+esc(x)+'</div>').join('')}
    ${r.trace.length?`<details><summary>${t('Model replies','模型原答')}</summary>${replies(r)}</details>`:''}</article>`:'').join('')}
   <small>${t('Save before switching modes. Replay scores stay separate. Existing entries are preserved.','切换模式前请保存。复测单独计分。保留已有单元格。')}</small>
   ${button('save',t('Fill blanks and append log','填写空白并追加日志'),busy||saved||!rows.some(Boolean))}
  </div>`
 }
 host.onclick=async event=>{
  event.stopPropagation()
  const id=event.target.closest('[data-p71]')?.dataset.p71
  if(!id)return
  if(id==='cancel')return controller?.abort()
  if(busy)return
  prompt=(host.querySelector?.('.p71-prompt')?.value??prompt).slice(0,500)
  if(id==='save'&&!saved&&rows.some(Boolean)){
   const log=[scores(),t(instruction,'先问缺失的日期或发言人数。信息齐全后只查当天，等库存返回再选每人一支麦、最小合适的单套。仅工作人员能预约。')]
   if(mode==='history')log.push(historySource+' · docs/course-cycles/coach71.json')
   if(mode==='ai'){
    log.push(t('Instruction used · ','本次所用指令 · ')+(usedPrompt||defaultPrompt))
    if(batches.length===2&&batches[1].rows[0]===rows[0]){
     log.push(...batches.map(batchTitle))
     batches[0].rows.forEach((r,i)=>log.push('#'+(i+1)+' A '+r.fields[1]+' / B '+rows[i].fields[1]))
    }
   }else if(prompt.trim())log.push(t('Draft instruction · untested here · ','待测指令 · 本次未使用 · ')+prompt.trim())
   const cells=[]
   rows.forEach((r,i)=>{
    if(!r)return
    if(i<6)r.fields.forEach((v,k)=>cells.push([i*3+k,v]))
    log.push(r.time+' · '+r.fields.join(' | '),...r.trace)
   })
   if(rows[6]&&rows[7])rows[6].fields.forEach((v,k)=>cells.push([18+k,v+'\n'+rows[7].fields[k]]))
   if(append(log.join('\n'))===false)return
   for(const [i,v] of cells)put(i,v)
   saved=true
   return render(t('Log added to draft. Check the worksheet.','已追加日志，请核对工作表。'))
  }
  const replay=id==='replay'&&!!rows[1]&&mode!=='history'
  if(!replay&&id!=='run'&&id!=='history'&&!(id==='ai'&&local))return
  if(!replay){
   mode=id
   usedPrompt=mode==='ai'?prompt.trim():''
  }
  rows=replay?rows.slice(0,6):[]
  saved=false
  busy=true
  controller=new AbortController()
  let status=''
  try{
   for(let i=replay?6:0;i<(replay||mode==='history'?8:6);i++){
    render(t('Running ','运行中 ')+(i+1))
    // Isolate each exchange so a blocked action cannot consume another case's reply.
    const offsets=[0,2,4,6,8,9,10,12,14]
    const recording=mode==='history'?recordedReplies.slice(offsets[i],offsets[i+1]):null
    rows[i]=await trial(i>=6?1:i,i===7?'v2':'v1',i>=6,mode,t,controller.signal,usedPrompt,recording)
    if(!rows[i]){
     status=t('Local model unavailable. Incomplete runs remain unscored.','本地模型不可用，未完成的咨询不评分。')
     break
    }
   }
   if(!replay&&mode==='ai'&&rows.filter(Boolean).length===6){
    batches.push({prompt:usedPrompt,rows:rows.slice()})
    if(batches.length>2)batches.shift()
   }
  }catch{status=t('Stopped. Only completed runs count.','已停止，仅计已完成的咨询。')}
  finally{busy=false;render(status)}
 }
 render()
 if(host.insertAdjacentElement)import('./trial71.js').then(({mountTrial})=>mountTrial(host,{t,esc,append,put}))
}
