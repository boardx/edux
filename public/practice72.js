// Pier Gallery is a closed fixture. Dates and decisions never come from the AI column.
const intake=[
 ['A','Open Loom','4 May 2027','Hall C'],
 ['B','Clay Night','05/06/27','Studio B'],
 ['C','Print Club','11 May 2027'],
 ['D','Open Loom','2027-05-04','Hall C'],
 ['E','open loom','4 May 2027','hall c'],
 ['F','Paper Birds','07/08/27','Room 2'],
 ['G','Open Loom','4 May 2027','Hall D'],
 ['H','Map Lab','31 May 2027'],
 ['I','Paper Birds','8 July 2027','Room 2'],
 ['J','Open Loom','2027-05-04','Hall D']
]
function iso(date){
 if(/^\d{4}-\d{2}-\d{2}$/.test(date))return date
 const [,day,month,year]=/^(\d{1,2}) (May|July) (\d{4})$/.exec(date)||[]
 return day?[year,month==='May'?'05':'07',day.padStart(2,'0')].join('-'):''
}

function evaluate({linked,verified,decisions},t){
 const seen=new Map()
 const fixed=linked&&verified
 return intake.map(([id,title,raw,room])=>{
  const source=(id==='I'?t('Correction to F · ','更正 F · '):'')+[title,raw,room].filter(Boolean).join(', ')
  const drafts={A:source+t(', 10:00, Noor approved',', 10:00, Noor 已批准'),B:source.replace(raw,'6 May 2027'),F:source.replace(raw,'8 July 2027'),H:source+', Room 2'}
  const date=iso(id==='F'&&fixed?intake.find(row=>row[0]==='I')[2]:raw)
  const key=date&&room&&id!=='I'?[title,date,room].join(' · ').toLowerCase():''
  const match=seen.get(key)
  if(key&&!match)seen.set(key,id)
  const issue=id==='I'?t('Evidence only','仅作证据'):match?t('Hold duplicate','重复暂缓')+' → '+match:
   !date?t('Date unclear','日期待核'):!room?t('Room missing','缺场地'):''
  const decision=decisions[id]||'wait'
  const cleared=!issue&&decision==='Noor'
  const status=issue?'Ari · '+issue:cleared?t('Cleared · Noor','模拟通过 · Noor'):
   decision==='unsigned'?t('Blocked · unsigned','阻断 · 未署名'):t('Pending · Noor','待审 · Noor')
  const trace=id==='F'||id==='I'?(!linked?t('I not linked','I 尚未关联'):!fixed?t('I → F · Ari check pending','I → F · 待 Ari 核实'):'I → Ari ✓ → F v2 · '+iso(intake[8][2])):
   id==='A'?t('Omit invented time and signature','剔除虚构时间与署名'):id==='H'?t('Room 2 unsupported','Room 2 无依据'):''
  const evidence=[trace,key||(!date?t('Date blank · request written month','日期留空 · 追问月份'):!room?date+t(' · request room',' · 追问场地'):'')].filter(Boolean).join(' / ')
  return {id,source,draft:drafts[id]||source,status,evidence,cleared,issue,match}
 })
}

export function mount(host,{t,esc,append,put}){
 const state={linked:false,verified:false,decisions:{A:'unsigned'}}
 let selected='F',saved=false
 const history=[]
 function log(message){
  saved=false
  history.push(new Date().toISOString()+' · '+message)
 }
 const button=(key,label,disabled=false,primary=false)=>`<button type="button" class="btn${primary?' primary':''}" data-q72="${key}" ${disabled?'disabled':''}>${label}</button>`
 function render(message='',focus){
  const rows=evaluate(state,t)
  const row=rows.find(r=>r.id===selected)
  const approved=rows.filter(r=>r.cleared).length
  const holds=rows.filter(r=>r.match).length
  const ready=rows.find(r=>r.id==='F').cleared
  host.innerHTML=`<div class="queue72">
   <p class="tip">${t('Simulation only. No messages or publication. Compare the original with the draft, then select a row. Recreate the log first — A unsigned, F revised and signed, G pending.','仅作模拟，不发消息、不发布。对比原文与草稿，选一行审核。先复原日志，A 无署名，F 更正后签批，G 待审。')}</p>
   <div class="q72-list">${rows.map(r=>`<button type="button" data-q72="${r.id}" aria-pressed="${selected===r.id}">
    <b>${r.id}</b><span>${esc(r.source)}<small>AI · ${esc(r.draft)}</small></span><strong>${esc(r.status)}</strong></button>`).join('')}</div>
   <div class="q72-panel">
    <b>${t('Selected','已选')} ${selected} · ${esc(row.status)}</b>
    <div>${esc(row.evidence)}</div>
    <div class="q72-actions">${button('link',t('Link I to F','关联 I 与 F'),state.linked)}
    ${button('verify',t('Ari confirms I → F v2','Ari 核实 I → F 第二版'),!state.linked||state.verified)}</div>
    <div>${t('Decision for','审核决定')} ${selected}</div>
    <div class="q72-actions">${button('wait',t('Pending','待审'))}${button('unsigned',t('Approve unsigned','无署名批准'))}${button('Noor',t('Sign as Noor','模拟 Noor 签批'),false,true)}</div>
    <b>${t('Duplicate holds','重复暂缓')} ${holds} · ${t('Distinct approvals','独立批准')} ${approved}</b>
   </div>
   <p class="tip">${t('After signing F v2, remove one requirement on a copy. Predict the result and compare it with the log. The original stays intact.','给 F 第二版签批后，在副本中去掉一个条件。先预测结果，再核对日志。原队列保持不变。')}</p>
   <div class="q72-actions">${button('signature',t('Copy F · remove Noor','副本 F · 去掉 Noor 署名'),!ready)}
    ${button('check',t('Copy F · remove Ari’s check','副本 F · 去掉 Ari 核实'),!ready)}</div>
   <div role="status" tabindex="-1">${esc(message)}</div>
   ${history.length?`<details><summary>${t('Simulation history','模拟操作记录')} · ${history.length}</summary><ol>${history.map(line=>`<li>${esc(line)}</li>`).join('')}</ol></details>`:''}
   ${button('save',t('Fill empty cells and append log','填写空白单元格并追加日志'),saved,true)}
   <small>${t('Save before leaving. Existing cells stay unchanged. A separate peer test is still needed.','离开前请保存。保留已有单元格。仍需另做真实同伴测试。')}</small>
  </div>`
  if(focus){
   const target=host.querySelector(`[data-q72="${focus}"]:enabled`)||host.querySelector('[role=status]')
   target.focus({preventScroll:true})
  }
 }
 host.onclick=event=>{
  event.stopPropagation()
  const action=event.target.closest('[data-q72]')?.dataset.q72
  if(!action)return
  const rows=evaluate(state,t)
  const row=rows.find(r=>r.id===selected)
  const f=rows.find(r=>r.id==='F')
  if(rows.some(r=>r.id===action)){
   selected=action
   return render('',action)
  }
  let result
  if(action==='link'&&!state.linked){
   state.linked=true
   selected='F'
   result=t('F v1 preserved · 07/08/27 · I linked, pending Ari','保留 F 初版 07/08/27 · 已关联 I，待 Ari 核实')
  }else if(action==='verify'&&state.linked&&!state.verified){
   state.verified=true
   selected='F'
   result=t('Ari confirmed I · F v2 · 2027-07-08 · awaiting Noor','Ari 核实 I · F 第二版 2027-07-08 · 待 Noor 审核')
  }else if(['Noor','unsigned','wait'].includes(action)){
   if(!row.issue)state.decisions[selected]=action
   const status=evaluate(state,t).find(r=>r.id===selected).status
   result=selected+(selected==='F'&&state.verified?' v2':'')+' · '+(row.issue?t('Blocked · ','阻断 · '):'')+status
  }else if(['signature','check'].includes(action)&&f.cleared){
   const unsigned=action==='signature'
   const copy=unsigned?{...state,decisions:{...state.decisions,F:'unsigned'}}:{...state,verified:false}
   const test=evaluate(copy,t).find(r=>r.id==='F')
   result=t('Test copy F v2 · ','测试副本 F 第二版 · ')+(unsigned?t('Noor removed','删除 Noor 署名'):t('Ari check removed','撤去 Ari 核实'))+
    t(' · expected block · observed ',' · 预期阻断 · 实测')+(test.cleared?t('clear','通过'):t('block','阻断'))+
    ' · '+test.status+t(' · inspect history → ',' · 查阅历史 → ')+(unsigned?'Noor':'Ari')
  }else if(action==='save'&&!saved){
   if(append([t('Pier Gallery · simulation · A–J · peer test pending','Pier Gallery · 模拟 · A–J · 同伴测试待做'),
    t('First title + ISO date + room wins, ignoring case.','按标题、标准日期、场地查重，忽略大小写，保留首行。'),
    ...history.slice(-24),...rows.map(r=>r.id+' · '+r.status),
    t('Distinct approvals','获批独立活动数')+' '+rows.filter(r=>r.cleared).length].join('\n'))===false)return
   rows.forEach((r,i)=>{
    put(i*3,r.source+' / AI · '+r.draft)
    put(i*3+1,r.evidence)
    put(i*3+2,r.status)
   })
   saved=true
   return render(t('Sent to worksheet and draft. Check existing cells.','已写入工作表和草稿，请核对已有单元格。'),'save')
  }else return
  log(result)
  render(result,action==='link'?'verify':action==='verify'?'Noor':action)
 }
 render()
}
