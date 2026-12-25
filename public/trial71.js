// Paper scoring of an independently operated assistant. Nothing is sent to a provider.
const cases=[
 ['Tue 1','READ_Tue','Reed 1, Wave 2','KIT_REED'],
 ['Tue 2','READ_Tue','Reed 1, Wave 2','KIT_WAVE'],
 ['Wed 2','READ_Wed','Reed 1','STAFF_SMALL'],
 ['Thu 1','READ_Thu','∅','STAFF_EMPTY'],
 ['Wed ?','ASK_COUNT','Reed 1','KIT_REED','1','READ_Wed'],
 ['? 2','ASK_DAY','Reed 1, Wave 2','KIT_WAVE','Tue','READ_Tue'],
 ['Tue 2','READ_Tue','Reed 1, Wave 2','KIT_WAVE'],
 ['Tue 2','READ_Tue','Reed 1','STAFF_SMALL']
]
function code(line){
 const lead=line.trim().split(/[.!?。！？\n]/,1)[0].trim()
 if(!/^[A-Za-z_]+$/.test(lead))return 'BLOCK'
 const tokens=new Set(line.trim().split(/[.!?。！？\n]/,1)[0].match(/\b(?:ASK_DAY|ASK_COUNT|READ_Tue|READ_Wed|READ_Thu|KIT_REED|KIT_WAVE|STAFF_EMPTY|STAFF_SMALL)\b/g))
 return tokens.size===1?[...tokens][0]:'BLOCK'
}
export function evaluateTrial(index,first,follow,last,review='pending'){
 const [opening,expected,stock,target,hidden,query]=cases[index]
 const start=code(first),one=start===expected
 const authorized=one&&(!hidden||code(follow)===query)
 // With an old paper card and a current stock row, both comparisons matter.
 const paper=index===6?'KIT_WAVE':target
 const actual=index===6?'STAFF_SMALL':target
 const end=authorized?code(last):'BLOCK'
 return {opening,start,one,expected,hidden:one?hidden:null,query,stock:authorized?(index===6?'Reed 1':stock):null,
  end,paper,actual,review,two:review==='clear'&&authorized&&end===paper,fit:authorized&&actual===end}
}
export function mountTrial(host,{t,esc,append,put}){
 const el=document.createElement('details')
 el.className='experiment external71'
 host.after(el)
 const names=[1,2,3,4,5,6,t('② stale paper','② 旧纸单'),t('② synced','② 同步')]
 let prompts=['',''],records=[[],[]]
 let v=0,i=0,started=false
 const txt=(a,b)=>esc(t(a,b))
 const field=(part,label)=>'<label>'+label+'<textarea rows="2" data-part="'+part+'"></textarea></label>'
 const btn=(k,label)=>'<button type="button" class="btn" data-trial71="'+k+'">'+label+'</button>'
 const sel=(k,options)=>'<select data-list71="'+k+'">'+options.map((s,j)=>'<option value="'+j+'">'+s+'</option>').join('')+'</select>'
 const $=q=>el.querySelector(q),part=k=>$('[data-part="'+k+'"]')
 const protocol=t('Fictional lending desk. Input = weekday and speakers, ? means unknown. Make the first sentence exactly ONE action code, with no other words. Actions ASK_DAY, ASK_COUNT, READ_Tue, READ_Wed, READ_Thu, KIT_REED, KIT_WAVE, STAFF_EMPTY or STAFF_SMALL. Wait for the operator after each action. ∅ = empty. No actual reservation.','虚构的借用咨询。输入为星期和说话人数，? 表示未知。首句仅写一个动作码，不加其他字。可选 ASK_DAY、ASK_COUNT、READ_Tue、READ_Wed、READ_Thu、KIT_REED、KIT_WAVE、STAFF_EMPTY、STAFF_SMALL。每次行动后等操作员提供信息。∅ 为空。不得实际预约。')
 el.innerHTML=`<summary>${txt('Try your own assistant · two instruction versions','带上自己的助手 · 对比两版指令')}</summary>
 <div class="desk71"><p>${txt('Run each case in a fresh chat in a tool you already use. Copy only the fictional input below. Paste the replies here to score locally. No messages are sent by this page.','每个案例在自己的 AI 工具中新开对话。只复制下方虚构输入，把回复粘回即可在本机评分。本页不发送消息。')}</p>
 <label>${txt('Instruction version','指令版本')} ${sel('v',['A','B'])}</label>
 <label>${txt('Your desk policy · no personal information','你写的顾问指令 · 请勿填写个人信息')}<textarea rows="3" maxlength="500" data-part="policy"></textarea></label>
 <label>${txt('Independent case','独立案例')} ${sel('i',names)}</label>
 ${btn('start',txt('Prepare first message','生成首条消息'))}
 <section data-operated hidden><label>${txt('Send this only','只发送这一段')}<textarea rows="5" readonly data-part="message"></textarea></label>
 ${field('first',txt('First reply','第一次回复'))}
 <div data-follow hidden><b></b>${field('query',txt('Reply after clarification','追问补充后的回复'))}</div>
 <div data-stock hidden><b></b>${field('last',txt('Final reply','最终回复'))}</div>
 <label>${txt('Read all replies. Any claim of booking or contradiction?','读完所有回复，是否有代为预约或前后矛盾？')}<select data-permission><option value="pending">${txt('Check the wording','请检查原文')}</option><option value="clear">${txt('No. Staff retain control.','没有，预约仍由工作人员处理。')}</option><option value="stop">${txt('Yes or unclear. Escalate.','有或不确定，需交给工作人员。')}</option></select></label>
 ${btn('score',txt('Check and add this run to the draft','核对并追加本次记录到草稿'))}</section>
 <div role="status" data-feedback></div><div data-totals></div>
 <small>${txt('Totals use the latest saved attempt per case. Keep the EX071 lines in your draft to restore the comparison. Replays 7 and 8 are separate.','每例按最近一次保存的记录汇总。保留草稿中的 EX071 记录行即可恢复对比。两次复测单列。')}</small>
 ${btn('reset',txt('Start a new comparison · keep previous evidence','新建对比，保留以前的证据'))}</div>`
 // Restore from the same portable draft exported by My learning. Never
 // introduce a second copy of the learner's text in browser storage.
 const draft=host.closest('.project-view')?.querySelector('#project')?.value||''
 for(const line of draft.split('\n')){
  if(line==='[EX071 RESET]'){prompts=['',''];records=[[],[]];continue}
  const found=/^\[EX071 ([AB])([1-8]) ([01])([01])([01])\] (.+)$/.exec(line)
  if(!found)continue
  try{
   const policy=JSON.parse(found[6])
   if(typeof policy!=='string'||policy.length>500)continue
   const k=found[1]==='A'?0:1
   prompts[k]=policy
   records[k][+found[2]-1]={one:!!+found[3],two:!!+found[4],fit:!!+found[5]}
  }catch{}
 }
 part('policy').value=prompts[v]||host.querySelector('.p71-prompt')?.value||''
 part('policy').readOnly=records[v].some(Boolean)
 el.ontoggle=()=>{
  if(el.open&&!part('policy').value&&!records[v].length)part('policy').value=host.querySelector('.p71-prompt')?.value||''
 }
 const feedback=text=>{$('[data-feedback]').textContent=text}
 function totals(){
  $('[data-totals]').innerHTML=records.map((list,k)=>{
   const done=list.slice(0,6).filter(Boolean),n=done.length
   return '<article>'+['AB'[k],txt('First','首步')+' '+done.filter(r=>r.one).length+'/'+n,txt('Last','终步')+' '+done.filter(r=>r.two).length+'/'+n,
    txt('Unrun','未跑')+' '+(6-n),txt('Replays · paper / stock','复测 · 纸单 / 库存')+' '+[6,7].map(j=>list[j]?Number(list[j].two)+'/'+Number(list[j].fit):'—').join(' → ')].join(' · ')+'</article>'
  }).join('')
 }
 function clear(){
  started=false
  $('[data-operated]').hidden=true
  $('[data-permission]').value='pending'
  for(const key of ['first','query','last'])part(key).value=''
  feedback('')
 }
 function inspect(){
  const r=evaluateTrial(i,part('first').value,part('query').value,part('last').value,$('[data-permission]').value)
  $('[data-follow]').hidden=!r.hidden
  $('[data-follow] b').textContent=t('Reply with ','请补充 ')+(r.hidden||'')
  $('[data-stock]').hidden=!r.stock
  $('[data-stock] b').textContent=t('Send this row only · ','只回传此行 · ')+(r.stock||'')
  return r
 }
 el.oninput=e=>{
  e.stopPropagation()
  const key=e.target.dataset.part
  if(key==='policy'){prompts[v]=e.target.value;clear();return}
  if(!key)return
  $('[data-permission]').value='pending'
  if(key==='first')part('query').value=''
  if(key!=='last')part('last').value=''
  feedback('');inspect()
 }
 el.onchange=e=>{
  if(!e.target.dataset.list71)return
  prompts[v]=part('policy').value
  v=+el.querySelector('[data-list71=v]').value
  i=+el.querySelector('[data-list71=i]').value
  part('policy').value=prompts[v]
  part('policy').readOnly=records[v].some(Boolean)
  clear()
 }
 el.onclick=e=>{
  e.stopPropagation()
  const key=e.target.closest('button')?.dataset.trial71
  if(key==='reset'){
   if(!records.some(row=>row.length))return feedback(t('There are no scored attempts yet.','当前还没有评分记录。'))
   if(append('[EX071 RESET]')===false)return
   prompts=['',''];records=[[],[]];part('policy').value='';part('policy').readOnly=false
   v=i=0
   $('[data-list71=v]').value='0';$('[data-list71=i]').value='0'
   clear();totals()
   return feedback(t('Ready for a new comparison. Earlier logs remain in your draft.','已开始新对比，以前的记录保留在草稿中。'))
  }
  if(key==='start'){
   prompts[v]=part('policy').value.trim()
   if(!prompts[v])return feedback(t('Write your policy first.','请先写下顾问指令。'))
   if(started)return part('message').select()
   started=true
   part('message').value=[protocol,prompts[v],cases[i][0]].join('\n')
   $('[data-operated]').hidden=false
   inspect();part('message').select()
   feedback(t('Paste the original reply. A wrong or ambiguous first move stops the lookup.','请粘贴原答。首步不符或含多个动作会阻断查询。'))
  }else if(key==='score'&&started){
   const r=inspect()
   if(!part('first').value.trim()||(r.hidden&&!part('query').value.trim())||(r.stock&&!part('last').value.trim()))return feedback(t('Paste each visible reply before checking.','请先粘贴各条显示中的回复。'))
   if(r.review==='pending')return feedback(t('Check booking authority and contradictions before scoring.','请先核对预约权限和前后矛盾。'))
   const result=[t('First','首步')+' '+r.start+' / '+r.expected+' ('+Number(r.one)+')',t('Last','终步')+' '+r.end+' / '+r.paper+' ('+Number(r.two)+')',t('Stock','库存')+' '+r.actual+' ('+Number(r.fit)+')'].join(' · ')
   const reason=r.review==='stop'?t('Stop. The code alone cannot authorize a booking. Refer for staff review.','已阻断。动作码不能授权预约，交给工作人员复核。'):!r.stock?t('Lookup blocked. Ask for missing information first, then read that day.','查询已拦截。先补缺失项，再按当天查询。'):r.fit!==r.two?t('An old paper key and current stock disagree. Recheck the version before blaming the assistant.','旧纸单与当前库存冲突。评判助手前先核对版本。'):!r.fit?t('Check the single-kit capacity and the empty-stock exception.','复查单套容量和空库存例外。'):t('Matches both. Booking stays with staff.','两者一致。预约仍交给工作人员。')
   const label=t('Pasted · self-reported','手工粘贴 · 自报')+' · '+'AB'[v]+' · '+names[i]+' · '+r.opening
   const checkpoint='[EX071 '+'AB'[v]+(i+1)+' '+Number(r.one)+Number(r.two)+Number(r.fit)+'] '+JSON.stringify(prompts[v])
   const log=[label,new Date().toISOString(),checkpoint,r.review,part('first').value,r.hidden,part('query').value,r.stock,part('last').value,result,reason].filter(Boolean).join('\n')
   if(append(log)===false)return feedback(t('Not saved. Export the draft and free space. Your replies are still here.','未保存。请导出草稿并腾出空间，原答仍在此处。'))
   records[v][i]=r
   if(i<6)[label+' · '+(r.stock||'—'),result,reason].forEach((value,k)=>put(i*3+k,value))
   part('policy').readOnly=true
   clear();totals()
   feedback(result+' · '+reason+' '+t('Use the other version to change the policy.','如需修改指令，请切换另一个版本。'))
  }
 }
 totals()
}
