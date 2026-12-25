// Separate solo attempts from class attempts. No notes or model output enter this store.
const memory=new Map()
const key=id=>'edux:play:v1:'+id
function fresh(){
 const order=[0,1,2]
 for(let i=2;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[order[i],order[j]]=[order[j],order[i]]
 }
 return {solved:[false,false,false],index:0,misses:0,missed:[false,false,false,false],won:false,record:0,move:-1,phase:'check',order}
}
function stateFor(id){
 if(memory.has(id))return memory.get(id)
 let state=fresh()
 try{
  const a=JSON.parse(localStorage.getItem(key(id)))
  if(a&&a.solved?.length===3&&a.solved.every(x=>typeof x==='boolean')&&[0,1,2].includes(a.index)&&
     ['check','choose','finish'].includes(a.phase)&&[-1,0,1,2].includes(a.move)&&
     [0,10,20,30,50].includes(a.record)&&Number.isSafeInteger(a.misses)&&
     Array.isArray(a.order)&&a.order.length===3&&[0,1,2].every(i=>a.order.includes(i)))state=a
 }catch{}
 memory.set(id,state)
 state.missed??=[false,false,false,false]
 return state
}
export function progressFor(id){
 const s=stateFor(id)
 return {won:s.record===50,started:s.solved.some(Boolean)||s.misses>0,score:s.record}
}

export function player(course,{t,esc,code,track,icon,bar,switchLanguage,room,post}){
 const {id,challenge:e}=course
 const roomKey=room&&'edux:classplay:v1:'+room.roomId
 const root=document.createElement('div')
 let state=stateFor(id),sending=false,sendError=''
 if(room){
  const local=()=>({...fresh(),expires:room.expires,receipt:crypto.randomUUID().replaceAll('-','')})
  if(!memory.has(roomKey)){
   let old
   try{old=JSON.parse(localStorage.getItem(roomKey))}catch{}
   memory.set(roomKey,old?.expires===room.expires&&old.missed?.length===4?old:local())
  }
  state=memory.get(roomKey)
 }
 const $=s=>root.querySelector(s)
 const tr=pair=>esc(t(...pair))
 const solved=()=>state.solved.filter(Boolean).length
 let motion=matchMedia('(prefers-reduced-motion: reduce)').matches,scene,disposed=false,mode='orbit',wrong=false,stroke=null
 let saved=true
 const lines=[]
 root.className='room'
 root.innerHTML=`<section class="viewbox">
   <div class="maphead"></div>
   <div class="model" data-view="loading">
    <canvas class="ink" aria-hidden="true"></canvas>
    ${e.cards.map((_,i)=>`<button class="pin" data-pin="${i}"></button>`).join('')}
   </div>
   <div class="tools"></div>
  </section>
  <section class="casehead"></section>
  <section class="work"></section>`
 const host=$('.model'),canvas=$('.ink'),ctx=canvas.getContext('2d')
 const pins=Array.from(root.querySelectorAll('[data-pin]'))
 function store(){
  state.record=Math.max(state.record,state.won?50:10*solved())
  try{localStorage.setItem(roomKey||key(id),JSON.stringify(state))}
  catch{saved=false}
 }
 if(room)store()
 function submission(){
  if(!room)return ''
  if(state.sent)return `<div id="receipt" role="status">${icon('check')} ${t('Anonymous response received.','已收到匿名回执。')}</div>`
  return `<div class="consent"><b>${t('Send a class response?','是否向本班提交回执？')}</b>
   <p>${t('Optional. Share completion and which steps took retries on your first run. No name, notes or drawings. The report lasts seven days.','自愿提交首次通关情况及哪些步骤发生过重试。无需姓名，不含笔记和画布。课堂报告保留七天。')}</p>
   <button id="submitResult" class="btn primary" ${sending?'disabled':''}>${sending?t('Submitting…','提交中…'):t('Submit anonymously','匿名提交')}</button>
   <span role="status">${esc(sendError)}</span></div>`
 }
 async function submit(){
  if(!room||sending||state.sent||!state.won)return
  sending=true;sendError='';view()
  try{
   const res=await post('complete',{roomId:room.roomId,courseId:id,receipt:state.receipt,misses:state.firstRun})
   if(res.received){state.sent=true;store()}
  }catch(err){
   sendError=err.message==='404'?t('The class has ended.','课堂已过期。'):t('Unable to submit. Please retry.','暂时无法提交，请重试。')
  }finally{sending=false;if(!disposed)view()}
 }
 function tools(){
  const tool=(id,name,label,on)=>`<button data-tool="${id}" aria-label="${label}" title="${label}" ${on===undefined?'':`aria-pressed="${on}"`}>${icon(name)}</button>`
  const flat=host.dataset.view==='flat'
  $('.maphead').innerHTML=`<span>${code(id)} · ${track(course)}</span><span>${flat?t('2D','二维'):t('3D','三维')}</span>`
  $('.tools').innerHTML=`<span class="gesture">${mode==='pen'?t('Sketch on the scene','在场景上标注'):flat?t('Choose a clue','选择线索'):t('Drag to rotate','拖动旋转')}</span>
    <div class="toolset">
    ${flat?'':tool('orbit','turn',t('Rotate left','向左旋转'))+tool('in','plus',t('Zoom in','放大'))+tool('out','minus',t('Zoom out','缩小'))+tool('reset','reset',t('Reset camera','恢复视角'))}
    ${tool('pen','pencil',t('Annotate the scene','标注场景'),mode==='pen')}
    ${tool('undo','undo',t('Undo last stroke','撤销上次标注'))}
    ${flat?'':tool('pause',motion?'play':'pause',motion?t('Play animation','播放动画'):t('Pause animation','暂停动画'))}
    </div>`
  host.classList.toggle('drawing',mode==='pen')
  root.classList.toggle('still',motion)
  host.setAttribute('role','group')
  host.setAttribute('aria-label',t('Case map. Choose one of three clues.','案例地图，选择三条线索之一。'))
 }
 function view(){
  const total=solved(),final=state.phase==='finish'
  const n=state.index,card=e.cards[n],pass=state.solved[n]
  const stage=state.phase
  root.dataset.step=stage
  bar.innerHTML=`<a class="course-home" href="#course-${id}"><img src="/mark.svg?v=3" alt="">${t('Course guide','课程指南')}</a>
   <div class="meter" aria-label="${t('Progress','进度')} ${total+(state.won?1:0)}/4" role="img">${[...state.solved,state.won].map(ok=>`<i class="${ok?'filled':''}"></i>`).join('')}</div>
   <span class="points">${icon('star')} ${state.record} XP</span>
   <button id="switch" aria-label="Switch language · 切换语言">${icon('globe')} ${t('中文','EN')}</button>`
  bar.querySelector('#switch').onclick=()=>{
   switchLanguage();tools();view();bar.querySelector('#switch').focus({preventScroll:true})
  }
  $('.casehead').innerHTML=`<div class="eyebrow">${room?t('Class · ','课堂 · '):''}${stage==='check'?t('Check the evidence','核验证据'):final?t('Challenge complete','挑战完成'):t('Change of plans','条件变化')}</div>
   <h2 id="subject" tabindex="-1">${tr(e.hook)}</h2>
   ${stage==='check'?`<p class="story">${tr(e.scene)}</p><div class="aiquote"><b>${icon('spark')} ${t('Simulated AI claim','模拟 AI 判断')}</b>${tr(e.claim)}</div>`:
     final?'':`<p class="story">${tr(e.twist)}</p>`}`
  pins.forEach((pin,j)=>{
   const label=tr(e.cards[j].name)
   pin.setAttribute('aria-pressed',stage==='check'&&n===j)
   pin.setAttribute('aria-label',(j+1)+' · '+t(...e.cards[j].name)+(state.solved[j]?t(' · checked',' · 已核验'):''))
   pin.classList.toggle('checked',state.solved[j])
   pin.innerHTML=`<span>${state.solved[j]?icon('check'):j+1}</span><em>${label}</em>`
  })
  const feedback=(good,what,why)=>`<div role="status" tabindex="-1" class="response ${good?'good':'retry'}"><b>${what}</b> ${tr(why)}</div>`
  const action=(name,label)=>`<button class="btn primary go" data-action="${name}">${label} ${icon('right')}</button>`
  let html=''
  if(stage==='check'){
   html=`<div class="cluehead"><strong>${t('Clue','线索')} ${n+1} / 3</strong>
    <span>${t('Select a pin to switch clues','点击场景标记切换线索')}</span></div>
    <div class="slip ${pass?'settled':''}">
      <span>${pass?icon('check'):icon('grip')}</span>
      <div><b>${tr(card.name)}</b><div>${tr(card.text)}</div></div>
    </div>`
   if(!pass){
    html+=`<div class="hint">${t('Drag the card or tap a verdict. Use only the case facts.','只看案例中的事实。拖放卡片或点击下方判断。')}</div>
     <div class="bins"><button data-bin="1">${icon('check')} ${t('Verified','有证据')}</button>
     <button data-bin="0">${icon('search')} ${t('Unsupported','证据不足')}</button></div>`
    if(wrong)html+=feedback(false,t('Try again.','再试一次。'),card.why)
   }else{
    html+=feedback(true,(card.valid?t('Verified','有证据'):t('Unsupported','证据不足'))+' · 10 XP',card.why)+
     action(total===3?'choose':'next',total===3?t('Test a new situation','挑战新条件'):t('Next clue','下一条线索'))
   }
  }else if(stage==='choose'){
   html=`<div class="picks">${state.order.map((i,k)=>`<button data-pick="${i}" class="${state.move===i?'miss':''}"><b>${'ABC'[k]}</b> ${tr(e.options[i].text)}</button>`).join('')}</div>`
   if(state.move!==-1)html+=feedback(false,t('Try another move.','换个做法。'),e.options[state.move].why)
  }else{
   const best=e.options[e.answer]
   html=`<div class="trophy">${icon('star')}<span>${state.misses?t('Evidence explorer','证据探索者'):t('First-try expert','一次通关')} · 50 / 50 XP</span></div>
    <div class="outcome"><b>${tr(best.text)}</b><p>${tr(best.why)}</p></div>
    ${submission()}
    <div class="pursue"><b>${t('Your next investigation','下一步探究')}</b><div>${tr(e.next)}</div></div>
    <div class="finishlinks"><a class="btn primary" href="#lab-${id}">${icon('spark')} ${t('Continue in the AI lab','进入 AI 实验室')}</a>
    <a class="btn" href="#play-${id%100+1}">${t('Next case','下一关')} ${icon('right')}</a></div>
    <div class="recap"><button data-action="review">${t('Review clues','回顾线索')}</button>
    <button data-action="replay">${t('Replay','重新挑战')}</button><small>${saved?t('Best score saved here','本机已保存最高分'):t('Progress in memory only','本次进度暂存于页面')}</small></div>`
  }
  $('.work').innerHTML=html
  if(stage==='check'&&!pass)draggable($('.slip'))
  scene?.paint()
 }
 function cue(node){
  node?.focus({preventScroll:true})
  if(node&&node.getBoundingClientRect().bottom>root.closest('dialog').getBoundingClientRect().bottom-6)
   node.scrollIntoView({block:'nearest',behavior:'instant'})
 }
 function change(){store();view()}
 function select(i){
  state.index=i;state.phase='check';wrong=false;change()
  cue($('.go')||$('[data-bin]'))
 }
 function decide(value){
  if(state.phase!=='check'||state.solved[state.index])return
  wrong=value!==e.cards[state.index].valid
  if(wrong){state.misses++;state.missed[state.index]=true}
  else state.solved[state.index]=true
  change()
  cue(wrong?$('.response'):$('.go'))
 }
 function draggable(el){
  let start
  el.onpointerdown=ev=>{
   if(ev.button!==0||!ev.isPrimary)return
   start=[ev.clientX,ev.clientY]
   el.setPointerCapture(ev.pointerId)
  }
  const target=ev=>document.elementFromPoint(ev.clientX,ev.clientY)?.closest('[data-bin]')
  el.onpointermove=ev=>{
   if(!start)return
   el.classList.add('held')
   el.style.transform=`translate(${ev.clientX-start[0]}px,${ev.clientY-start[1]}px) rotate(-2deg)`
   const bin=target(ev)
   root.querySelectorAll('[data-bin]').forEach(b=>b.classList.toggle('over',b===bin))
  }
  el.onpointercancel=el.onpointerup=ev=>{
   if(!start)return
   const bin=target(ev)
   start=null
   el.style.transform=''
   el.classList.remove('held')
   root.querySelectorAll('[data-bin]').forEach(b=>b.classList.remove('over'))
   if(ev.type==='pointerup'&&bin)decide(bin.dataset.bin==='1')
  }
 }

 function redraw(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  canvas.width=w*2;canvas.height=h*2
  ctx.scale(2,2)
  ctx.strokeStyle='#ee4950'
  ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=3
  for(const path of lines){
   ctx.beginPath()
   for(const [x,y] of path)ctx.lineTo(x*w,y*h)
   ctx.stroke()
  }
 }
 const resize=new ResizeObserver(redraw)
 let drag
 const point=ev=>{
  const r=host.getBoundingClientRect()
  return [(ev.clientX-r.left)/r.width,(ev.clientY-r.top)/r.height]
 }
 host.onpointerdown=ev=>{
  if(!ev.isPrimary||ev.button!==0||ev.target.closest('button'))return
  host.setPointerCapture(ev.pointerId)
  if(mode==='pen'){
   stroke=[point(ev)]
   lines.push(stroke)
   if(lines.length>100)lines.shift()
  }else drag=ev.clientX
 }
 host.onpointermove=ev=>{
  if(!ev.isPrimary)return
  if(stroke){
   if(stroke.length<2000)stroke.push(point(ev))
   redraw()
  }else if(drag!==undefined&&Math.abs(ev.clientX-drag)>1){
   scene?.rotate((drag-ev.clientX)*.011)
   drag=ev.clientX
  }
 }
 host.onpointercancel=host.onlostpointercapture=host.onpointerup=()=>{drag=undefined;stroke=null}
 function clear(){lines.length=0;redraw()}
 root.onclick=ev=>{
  const b=ev.target.closest('button')
  if(!b)return
  const {pin,bin,pick,action,tool}=b.dataset
  if(b.id==='submitResult'){submit();return}
  if(pin!==undefined)select(Number(pin))
  if(bin!==undefined)decide(bin==='1')
  if(pick!==undefined){
   state.move=Number(pick)
   if(state.move===e.answer){state.won=true;state.phase='finish';state.firstRun??=state.missed.slice()}
   else {state.misses++;state.missed[3]=true}
   change()
   if(state.won)cue($('#submitResult')||$('.finishlinks a'))
   else cue($('.response'))
  }
  if(action==='next')select(state.solved.findIndex(v=>!v))
  if(action==='choose'){
   state.phase=state.won?'finish':'choose'
   change()
   cue($('[data-pick]')||$('.finishlinks a'))
  }
  if(action==='review')select(0)
  if(action==='replay'){
   Object.assign(state,fresh(),{record:state.record,solved:state.solved.fill(false)})
   clear();scene?.reset();select(0)
  }
  if(tool){
   if(tool==='pen'||tool==='pause'){
    if(tool==='pen')mode=mode==='pen'?'orbit':'pen'
    else {motion=!motion;scene?.pause(motion)}
    tools()
    $('[data-tool="'+tool+'"]').focus({preventScroll:true})
   }
   if(tool==='undo'){lines.pop();redraw()}
   if(['reset','orbit','in','out'].includes(tool)){
    if(tool==='reset')scene?.reset()
    else if(tool==='orbit')scene?.rotate(.45)
    else scene?.zoom(tool==='in'?.12:-.12)
   }
  }
 }
 function flat(){
  scene=null
  host.dataset.view='flat'
  host.style.backgroundImage='url(/art/'+course.track+'.webp)'
  pins.forEach((b,i)=>{b.style.left=[22,49,78][i]+'%';b.style.top=[45,68,34][i]+'%'})
  tools()
 }
 function mount(){
  resize.observe(canvas)
  tools();view()
  import('./scene-bundle.js').then(({mountStage})=>{
   if(!disposed)scene=mountStage(host,course,pins,state.solved,motion,flat)
  }).catch(()=>{if(!disposed)flat()})
  return ()=>{disposed=true;resize.disconnect();scene?.dispose()}
 }
 return {root,mount}
}
