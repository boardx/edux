import {player} from './play.js'

// Sharing a room URL grants no report access. Keep teacher credentials on the creating browser.
const hosts=new Map()
const prefix='edux:host:v1:'
const validId=value=>/^[a-f0-9]{32}$/.test(value)
function restore(){
 try{
  for(const key of Object.keys(localStorage)){
   if(!key.startsWith(prefix)&&!key.startsWith('edux:classplay:v1:'))continue
   const room=JSON.parse(localStorage.getItem(key))
   if(Date.parse(room?.expires)<Date.now()){localStorage.removeItem(key);continue}
   if(key.startsWith(prefix)&&validId(room?.roomId)&&/^[a-f0-9]{64}$/.test(room.owner))hosts.set(room.roomId,room)
  }
 }catch{}
 for(const [key,r] of hosts)if(Date.parse(r.expires)<Date.now())hosts.delete(key)
}
restore()
const locale=(t,date)=>new Date(date).toLocaleString(t('en','zh-CN'),{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
const urlFor=(t,hash)=>location.origin+'/?lang='+t('en','zh')+'#'+hash
const issue=(t,e)=>e.message==='429'?t('Please wait a minute, then try again.','请稍等一分钟后重试。'):t('Connection failed. Try again.','连接失败，请重试。')
async function drawCode(canvas,link){
 const {default:qrcode}=await import('./qr.js')
 const qr=qrcode(0,'M')
 qr.addData(link);qr.make()
 const n=qr.getModuleCount()
 const size=12
 canvas.width=canvas.height=(n+8)*size
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.fillStyle='#0d1b37'
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(qr.isDark(i,j))ctx.fillRect((j+4)*size,(i+4)*size,size,size)
}

export async function classroom(type,suffix,source,api){
 const {t,esc,title,code,art,icon,loadCourse,byId,track,post,data,head,navigate}=api
 const root=document.createElement('div')
 root.className='classroom'
 const $=s=>root.querySelector(s)
 const show=html=>{root.innerHTML=html;return root}
 const text=pair=>esc(t(...pair))
 const missing=()=>show(head(t('Class unavailable','课堂暂时无法打开'))+`<p>${t('The link may have expired. Classes stay open for seven days. Ask your teacher for a new link.','课堂有效期为七天，链接可能已过期。请向老师索取新的链接。')}</p><a class="btn" href="#courses">${t('Browse courses','回到课程库')}</a>`)
 async function create(button,courseId,from,owner){
  if(button.disabled)return
  const msg=$('#classMessage')
  msg.textContent=t('Opening a new class…','正在创建新课堂…')
  button.disabled=true
  try{
   const room=await post('rooms',{courseId,source:from,owner})
   hosts.set(room.roomId,room)
   try{localStorage.setItem(prefix+room.roomId,JSON.stringify(room))}
   catch{room.temporary=true}
   if(button.isConnected)navigate('#host-'+room.roomId)
  }catch(err){
   msg.textContent=err.message==='404'?t('The invitation expired. Open a fresh class from the course library.','邀请已过期，请从课程库重新发起课堂。'):issue(t,err)
  }finally{button.disabled=false}
 }
 restore()
 if(type==='classes'){
  const list=Array.from(hosts.values()).filter(r=>byId(r.courseId)).sort((a,b)=>b.expires.localeCompare(a.expires))
  return show(head(t('My classes','我的课堂'))+`<p>${t('Private reports are available here in the browser that opened each class, for seven days.','仅在发起课堂的浏览器中查看报告。每节课堂保留七天。')}</p>
   ${list.map(r=>`<a class="row" href="#host-${r.roomId}"><img src="${art(byId(r.courseId))}" alt=""><span><strong>${title(byId(r.courseId))}</strong><span class="tip">${t('Open until ','有效至 ')}${locale(t,r.expires)} · ${r.roomId.slice(-5)}</span></span>${icon('right')}</a>`).join('')}
   <div class="buttons"><a class="btn primary" href="#teach-21">${t('Start a class','发起课堂')} ${icon('right')}</a><a class="btn" href="#universities">${t('Arrange a department pilot','申请院系试教')}</a></div>`)
 }
 if(type==='teach'){
  const c=await loadCourse(Number(suffix)),e=c.challenge
  const invited=validId(source)
  show(head(text(e.hook),t(invited?'Shared by an educator':'Start a class',invited?'来自同事的课堂邀请':'发起课堂')+' · '+code(c.id))+`
   <div class="briefing">
    <img src="${art(c)}" alt="">
    <div><b>${text(e.scene)}</b><p>${t('Simulated AI claim','模拟 AI 判断')} · ${text(e.claim)}</p></div>
   </div>
   <label class="picker">${t('Class activity','课堂案例')}<select id="lessonPicker">${data.map(item=>`<option value="${item.id}" ${item.id===c.id?'selected':''}>${code(item.id)} · ${title(item)}</option>`).join('')}</select></label>
   <div class="lesson-plan">
    ${[[t('1 min','1 分钟'),t('Project a QR code or send a link. Students join without an account.','投屏二维码或分享链接，学生无需注册。')],
        [t('6 min','6 分钟'),t('Students check three statements, then decide what to do when the facts change.','学生核验三条说法，再根据新条件独立决策。')],
        [t('3 min','3 分钟'),t('Refresh the report. Discuss the step that needed the most retries.','刷新报告，讨论重试最多的一步。')]].map(([time,step])=>`<div><b>${time}</b> ${step}</div>`).join('')}
   </div>
   <p class="tip">${t('Free for this pilot. Responses are optional. Return to My classes in this browser to see the anonymous summary for seven days.','试教期间免费。学生自愿提交。七天内可在当前浏览器的“我的课堂”查看匿名汇总。')}</p>
   <div class="buttons"><button class="btn primary" id="createRoom">${t('Create class link','生成课堂链接')} ${icon('right')}</button>
   <a class="btn" href="#play-${c.id}">${icon('play')} ${t('Preview activity','预览挑战')}</a></div>
   <p id="classMessage" role="status"></p>`)
  $('#lessonPicker').onchange=ev=>navigate('#teach-'+ev.target.value)
  $('#createRoom').onclick=ev=>create(ev.currentTarget,c.id,invited?source:undefined)
  return root
 }
 if(!validId(suffix))return missing()
 const credential=type==='host'?hosts.get(suffix):null
 if(type==='host'&&!credential){
  return show(head(t('Private class report','课堂报告仅限教师查看'))+`<p>${t('Open My classes in the browser that created this class. Students need the student link or QR code.','请在创建课堂的浏览器中打开“我的课堂”。学生请使用专属学生链接或扫描二维码。')}</p><a href="#classes" class="btn">${t('My classes','我的课堂')}</a>`)
 }
 const query=()=>post('room',{roomId:suffix,owner:credential?.owner})
 let room
 try{room=await query()}
 catch(err){if(['404','403'].includes(err.message))return missing();throw err}
 const c=await loadCourse(room.courseId)
 if(type==='join')return player(c,{...api,room})
 const challenge=c.challenge
 const link=urlFor(t,'join-'+suffix),invite=urlFor(t,'teach-'+c.id+'-'+suffix)
 const share=(id,url,label)=>`<div class="share-line"><input id="${id}" readonly aria-label="${label}" value="${esc(url)}"><button data-copy="${id}" class="btn">${t('Copy link','复制链接')}</button></div>`
 show(head(text(challenge.hook),code(c.id)+' · '+track(c))+`<div class="expiry">${t('Open until ','有效至 ')}${locale(t,room.expires)} · ${t('Return via My classes','可从“我的课堂”重新打开')}</div>
  ${credential.temporary?`<p role="alert">${t('Storage unavailable. Keep this tab open to retain access.','本机存储不可用，请保留此标签页以继续查看报告。')}</p>`:''}
  <div class="projector">
   <div class="brand">Education<img width="38" height="34" alt="X" src="/mark.svg?v=3"></div>
   <button id="showCode" aria-expanded="false"><canvas id="classQR" aria-label="${t('Student QR code','学生二维码')}"></canvas><span></span></button>
   <div><b>${t('Join the class','加入课堂')}</b><p>${t('Students can scan this code or open the link. No sign-in needed.','学生扫码或打开链接即可参与，无需注册。')}</p>${share('studentLink',link,t('Student link','学生链接'))}</div>
  </div>
  <div class="host-only">
   <div class="result-head"><b>${t('Anonymous responses','匿名回执')}</b><button class="btn" id="refreshRoom">${icon('reset')} ${t('Refresh','刷新')}</button></div>
   <div id="classStats" aria-live="polite"></div>
   <div class="repeat"><button class="btn primary" id="repeatRoom">${t('Run again with a new class','为另一班开课')} ${icon('right')}</button><a href="#teach-${c.id}" class="btn">${t('Choose another case','换个案例')}</a></div>
   <p id="classMessage" role="status"></p>
   <div class="invite"><strong>${t('Share the activity with a colleague','邀请同事试教')}</strong><p>${t('They can launch a separate class. Your report stays private.','同事可以另开一班，无法查看本班报告。')}</p>
   ${share('teacherLink',invite,t('Colleague link','同事邀请链接'))}</div>
   <a class="link" href="#universities">${t('Plan a department pilot','申请院系试教')}</a>
  </div>`)
 const qr=$('#classQR')
 drawCode(qr,link).catch(()=>{$('#showCode').hidden=true;$('.projector').classList.add('no-code')})
 const codeLabel=on=>$('#showCode span').textContent=on?t('Exit projection','退出投屏'):t('Enlarge QR','放大投屏')
 codeLabel(false)
 $('#showCode').onclick=()=>{
  const on=root.classList.toggle('projecting')
  $('#showCode').setAttribute('aria-expanded',on)
  codeLabel(on);root.closest('dialog').scrollTop=0
 }
 for(const b of root.querySelectorAll('[data-copy]'))b.onclick=async()=>{
  const input=$('#'+b.dataset.copy)
  try{await navigator.clipboard.writeText(input.value);b.textContent=t('Copied','已复制')}
  catch{input.select();b.textContent=t('Copy selection','请手动复制')}
  setTimeout(()=>b.textContent=t('Copy link','复制链接'),2500)
 }
 function renderStats({total,first,misses}){
  const names=[...challenge.cards.map(a=>text(a.name)),t('Changed conditions','变式决策')]
  const hot=misses.indexOf(Math.max(...misses))
  const prompt=misses[hot]&&hot!==3?text(challenge.cards[hot].text):text(challenge.next)
  const why=hot!==3&&misses[hot]?text(challenge.cards[hot].why):text(challenge.options[challenge.answer].why)
  $('#classStats').innerHTML=`<div class="totals"><div><b id="roomTotal">${total}</b> ${t('Submitted','份已提交')}</div><div><b>${first}</b> ${t('No retries','份一次通过')}</div></div>
   <p class="tip">${t('Each row counts responses that needed a retry. Optional submissions can’t measure attendance.','每行统计该步发生过重试的回执数。提交自愿，不能据此统计出勤。')}</p>
   ${names.map((name,i)=>`<div class="miss-line"><span>${name}</span><progress value="${misses[i]}" max="${total||1}"></progress><strong id="miss-${i}">${misses[i]}</strong></div>`).join('')}
   <div class="debrief"><strong>${total?(misses[hot]?t('Discuss first','建议先讨论')+' · '+names[hot]:t('Go deeper','进一步探究')):t('Waiting for responses','等待学生提交')}</strong>
   <p>${total?prompt:t('Students choose whether to submit after the last decision. Refresh here to see results.','学生完成最后一道决策题后可自愿提交。点击刷新查看汇总。')}</p>
   ${total&&misses[hot]?`<details><summary>${t('Instructor note','教师提示')}</summary>${why}</details>`:''}</div>`
 }
 renderStats(room.stats)
 $('#refreshRoom').onclick=async ev=>{
  const button=ev.currentTarget
  button.disabled=true
  $('#classMessage').textContent=''
  try{renderStats((await query()).stats)}
  catch(err){$('#classMessage').textContent=err.message==='404'?t('Class expired.','课堂已过期。'):issue(t,err)}
  finally{button.disabled=false}
 }
 $('#repeatRoom').onclick=ev=>create(ev.currentTarget,c.id,suffix,credential.owner)
 return root
}
