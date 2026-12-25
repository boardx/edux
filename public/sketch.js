// Project studio for EX021 and EX061. Independent from the self-study archive.
// Design references: https://www.designkit.org/methods/rapid-prototyping.html
// https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html
// https://www.w3.org/WAI/tutorials/images/complex/
// https://analysisfunction.civilservice.gov.uk/support/communicating-analysis/introduction-to-data-visualisation-e-learning/module-5-bar-charts/
const W=640,H=380,SCALE=2
const navy='#10244c',blue='#214ed4',teal='#007968',warm='#be451e',cream='#fff2cf',white='#ffffff'
const key=id=>'edux:sketch:v1:'+id
const defaults=[450,50,270,90]
const types=['seat','table','door','label']
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const limit=(s,n)=>typeof s==='string'?s.slice(0,n):''
const side=i=>i?'B':'A'
const kindName=(type,t)=>({seat:t('Seat','座椅'),table:t('Table','桌子'),door:t('Door','门'),label:t('Note','注记')})[type]
const button=(cmd,name,extra='')=>`<button type="button" data-sketch-action="${cmd}" ${extra}>${name}</button>`
const symbols={seat:'▣',table:'▰',door:'◱',label:'T'}
const setup=()=>[
 {type:'table',x:252,y:162},{type:'seat',x:205,y:97},{type:'seat',x:299,y:97},
 {type:'seat',x:205,y:227},{type:'seat',x:299,y:227},{type:'door',x:90,y:336}
]
const isInt=n=>Number.isInteger(n)&&n>=0&&n<=9999
function load(id){
 let src
 try{src=JSON.parse(localStorage.getItem(key(id)))}catch{}
 const data=Array.isArray(src?.data)&&src.data.length===4&&src.data.every(isInt)?src.data:defaults.slice()
 const page=i=>{
  const saved=src?.pages?.[i]
  const common={title:limit(saved?.title,60),note:limit(saved?.note,220)}
  if(id===61)return {...common,metric:['count','rate'].includes(saved?.metric)?saved.metric:i?'rate':'count'}
  const shapes=Array.isArray(saved?.shapes)?saved.shapes.slice(0,28).filter(p=>types.includes(p?.type)&&isInt(p.x)&&p.x<=W&&isInt(p.y)&&p.y<=H).map(p=>{
   const obj={type:p.type,x:p.x,y:p.y}
   if(obj.type==='label')obj.text=limit(p.text,24)
   return constrain(obj)
  }):setup()
  const lines=Array.isArray(saved?.lines)?saved.lines.slice(0,60).filter(Array.isArray).map(points=>
   points.slice(0,300).filter(p=>Array.isArray(p)&&p.length===2&&isInt(p[0])&&p[0]<=W&&isInt(p[1])&&p[1]<=H)
  ).filter(line=>line.length):[]
  return {...common,shapes,lines}
 }
 return {pages:[page(0),page(1)],data,active:src?.active===1?1:0}
}

export function sketchMarkup({id,t}){
 if(id!==21&&id!==61)return ''
 const layout=id===21
 const explanation=layout?
  t('Start both plans from the same fictional corner. Move one table in A, try a sign in B. Predict a visitor’s first action and compare it with a walkthrough.',
    '两张图从同一个虚构角落开始。A 试着只移一张桌子，B 试着只加一块标牌。写下你预测的第一步动作，再与走查记录比较。'):
  t('Compare how many boarding attempts failed with the share of attempts that failed. Label both views so a reader can check your recommendation without relying on colour.',
    '用同一组数据对比未上车人次和未上车率。为两图写标题与说明，让读者不依赖颜色也能核对建议。')
 const dataGrid=layout?'':`<fieldset class="sx-data"><legend>${t('Five mornings · 08:00 · simulated records','五天早八 · 模拟记录')}</legend>
 <div class="sx-inputs"><span></span><b>${t('Boarded','上车人次')}</b><b>${t('Missed','未上车人次')}</b>
 ${['Hill','Dock'].map((name,j)=>`<strong>${name}</strong>${[0,1].map(k=>`<input aria-label="${name} ${k?t('missed attempts','未上车人次'):t('boarded','上车人次')}" type="number" min="0" max="9999" step="1" inputmode="numeric" data-cell="${2*j+k}">`).join('')}`).join('')}</div>
 <div class="sx-row">${button('restore-data',t('Restore case values','恢复案例原数'))}<span data-model></span></div>
 <div class="sx-denominator"></div></fieldset>`
 const toolbox=layout?`<div class="sx-row sx-modes">${button('move',t('Move','移动'))}${button('pen',t('Pen','画笔'))}
 ${button('undo',t('Undo drawing','撤销绘图'))}</div>`:`<label>${t('Measure for this view','本图指标')}
 <select data-field="metric"><option value="count">${t('Missed boarding attempts','未上车人次')}</option>
 <option value="rate">${t('Missed ÷ all attempts','未上车人次 ÷ 全部尝试人次')}</option></select></label>`
 const objects=layout?`<div class="sx-items">
 <div class="sx-row">${types.map(k=>button('add-'+k,'+ '+kindName(k,t))).join('')}</div>
 <label>${t('Select an object','选中物件')}<select data-field="object"></select></label>
 <label class="sx-note-label" hidden>${t('Text on the plan','图上注记')}<input type="text" maxlength="24" data-field="annotation"></label>
 <div class="sx-row sx-nudge">${[['left','←',t('Left','左移')],['up','↑',t('Up','上移')],['down','↓',t('Down','下移')],['right','→',t('Right','右移')]].map(([action,symbol,label])=>button(action,symbol,`aria-label="${label}"`)).join('')}
 ${button('delete',t('Remove','移除'))}</div></div>`:''
 return `<details class="sx-studio" data-sketch="${id}"><summary>${layout?t('Draw two library plans','绘制两张图书馆平面图'):t('Make two bus charts','制作两张校车对比图')}</summary>
 <p>${explanation}</p>
 ${dataGrid}
 <div class="sx-switch" role="group" aria-label="${t('Choose a view','选择图纸')}">
 ${[0,1].map(i=>button('page-'+i,(layout?t('Plan ','方案 '):t('Chart ','图表 '))+side(i))).join('')}</div>
 <label>${t('Title for this view','本图标题')}<input type="text" data-field="title" maxlength="60"></label>
 ${toolbox}
 <strong class="sx-figure-title"></strong>
 <canvas class="sx-board" width="1280" height="760" ${layout?'tabindex="0"':''} role="img" aria-describedby="sx-desc-${id}"></canvas>
 <div class="sx-description" id="sx-desc-${id}"></div>
 ${objects}
 <label>${layout?t('AI prediction and what you would observe','AI 预测和要观察的动作'):t('Text equivalent for readers who cannot see this chart','为看不到图表的读者写等价说明')}
 <textarea maxlength="220" rows="2" data-field="note" placeholder="${layout?t('What might a visitor do? What would change your mind?','访客会做什么？看到什么会让你改判？'):t('Include the period, both values, units and limits of the data.','说明时段、两个数值、单位和证据局限。')}"></textarea></label>
 <div class="sx-check" role="status" aria-live="polite"></div>
 <div class="sx-row">${button('download',t('Save both as PNG','导出双图 PNG'),'class="sx-save"')}<span class="sx-status" role="status"></span></div>
 <small>${t('Drawings stay in this browser. Export PNG separately. The portfolio and study backup do not contain images.','图纸保存在此浏览器，需单独导出 PNG。作品集与学习备份均不含图纸。')}</small>
 </details>`
}

const rect=(c,x,y,w,h,colour,r=0)=>{
 c.fillStyle=colour
 c.beginPath()
 c.roundRect(x,y,w,h,r)
 c.fill()
}
function text(c,s,x,y,size,colour=navy,align='left',width=600){
 c.font='650 '+size+'px system-ui, sans-serif'
 c.textAlign=align
 c.textBaseline='middle'
 c.fillStyle=colour
 c.fillText(s,x,y,width)
}
function stroke(c,points,colour=warm,thick=5){
 c.strokeStyle=colour
 c.lineWidth=thick
 c.lineCap='round'
 c.lineJoin='round'
 c.beginPath()
 points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 if(points.length===1)c.lineTo(points[0][0]+.5,points[0][1])
 c.stroke()
}
function dims(p){
 if(p.type==='label')return [Math.min(240,Math.max(86,24+[...p.text].length*20)),44]
 if(p.type==='table')return [150,60]
 if(p.type==='door')return [82,66]
 return [50,48]
}
function constrain(obj){
 const [w,h]=dims(obj)
 obj.x=clamp(Math.round(obj.x),w/2+12,W-w/2-12)
 obj.y=clamp(Math.round(obj.y),h/2+12,H-h/2-12)
 return obj
}
function drawPlan(c,page,t,selected,cursor){
 rect(c,0,0,W,H,'#edf4fc')
 for(let x=20;x<W;x+=20)stroke(c,[[x,10],[x,H-10]],'#dce6f4',1)
 for(let y=20;y<H;y+=20)stroke(c,[[10,y],[W-10,y]],'#dce6f4',1)
 c.strokeStyle=navy;c.lineWidth=5
 c.strokeRect(7,7,W-14,H-14)
 rect(c,18,24,112,83,'#dae7fa',10)
 rect(c,47,35,54,37,navy,4)
 rect(c,53,30,42,17,white)
 rect(c,55,60,38,17,white)
 text(c,t('Printer','打印机'),74,92,18,navy,'center',102)
 rect(c,446,17,175,285,'#d6f2e9',13)
 text(c,t('Alcove','壁龛'),536,48,20,teal,'center',132)
 text(c,t('Illustrative corner','局部示意'),615,345,18,navy,'right',175)
 page.shapes.forEach((obj,i)=>{
  const {x,y,type}=obj
  const [w,h]=dims(obj)
  if(type==='seat'){
   rect(c,x-24,y-22,48,44,teal,11)
   rect(c,x-16,y-14,32,20,'#e2fff5',5)
   rect(c,x-14,y+11,28,5,'#e2fff5',2)
  }else if(type==='table'){
   rect(c,x-75,y-30,150,60,navy,10)
   rect(c,x-71,y-26,142,52,'#f9d795',8)
   text(c,t('Table','桌'),x,y,19,navy,'center')
  }else if(type==='door'){
   rect(c,x-39,y+25,78,8,white)
   stroke(c,[[x-37,y+25],[x-37,y-26],[x-29,y-26]],navy,5)
   c.strokeStyle=navy;c.lineWidth=2;c.setLineDash([5,5])
   c.beginPath();c.arc(x-37,y+25,51,-Math.PI/2,0);c.stroke();c.setLineDash([])
   text(c,t('Door','门'),x+3,y+10,17,navy,'center')
  }else{
   rect(c,x-w/2,y-22,w,44,cream,8)
   text(c,obj.text||t('Note','注记'),x,y,21,navy,'center',w-12)
  }
  if(selected===i){
   c.strokeStyle=blue;c.setLineDash([7,4]);c.lineWidth=4
   c.strokeRect(x-w/2-5,y-h/2-5,w+10,h+10);c.setLineDash([])
  }
 })
 for(const points of page.lines)stroke(c,points)
 if(cursor){
  const [x,y]=cursor
  stroke(c,[[x-12,y],[x+12,y]],blue,3)
  stroke(c,[[x,y-12],[x,y+12]],blue,3)
 }
}


function numbers(data,rate){
 return ['Hill','Dock'].map((name,j)=>{
  const boarded=data[j*2],missed=data[j*2+1],total=boarded+missed
  const value=rate?total?100*missed/total:null:missed
  const label=value===null?'—':rate?(+value.toFixed(2))+'%':String(value)
  return {name,boarded,missed,total,value,label}
 })
}
const metricName=(metric,t)=>metric==='rate'?t('Missed boarding rate','未上车率'):t('Missed boarding attempts','未上车人次')
const edited=data=>data.some((v,k)=>v!==defaults[k])
function chartSummary(page,data,t){
 const rate=page.metric==='rate',rows=numbers(data,rate)
 const scope=edited(data)?t('Modified simulation','已修改的模拟数据'):t('Five mornings, 08:00','五天早八')
 const description=rows.map(row=>row.name+' '+(row.value===null?t('no attempts','无尝试'):row.label+(rate?' ('+row.missed+'/'+row.total+')':t(' missed',' 人次')))).join(' · ')
 return [scope,metricName(page.metric,t),description,page.note].filter(Boolean).join(' · ')
}
function drawChart(c,page,data,t){
 const rate=page.metric==='rate'
 const rows=numbers(data,rate)
 const bound=rate?100:Math.max(4,4*Math.ceil(Math.max(...rows.map(x=>x.missed))/4))
 rect(c,0,0,W,H,'#f5f8fe')
 text(c,metricName(page.metric,t),21,33,23)
 text(c,edited(data)?t('Modified · 08:00','修改后 · 早八'):t('5 days · 08:00','五天 · 早八'),617,33,18,blue,'right',165)
 const left=96,span=421
 for(let i=0;i<=4;i++){
  const x=left+span*i/4
  stroke(c,[[x,80],[x,275]],i?'#c6d4e8':navy,i?1.5:3)
  text(c,String(i*bound/4)+(rate?'%':''),x,302,20,navy,'center',86)
 }
 rows.forEach((row,j)=>{
  const y=130+93*j,w=span*(row.value??0)/bound
  text(c,row.name,18,y,22)
  if(w>0){
   rect(c,left,y-23,w,46,j?teal:blue)
   if(j){
    c.save();c.beginPath();c.rect(left,y-23,w,46);c.clip()
    for(let k=left-50;k<left+w;k+=14)stroke(c,[[k,y+23],[k+46,y-23]],'#9fe0d4',3)
    c.restore()
   }
  }
  text(c,row.label,left+w+10,y,23,navy,'left',100)
 })
 text(c,t('Each attempt counts · zero baseline','按尝试人次统计 · 同一人可多次尝试 · 从零起算'),22,347,18,navy,'left',590)
}
function linesOf(ctx,copy,width,font){
 ctx.font='650 '+font+'px system-ui, sans-serif'
 const lines=[]
 for(const paragraph of copy.split(/\r?\n/)){
  let current=''
  for(const char of paragraph){
   if(ctx.measureText(current+char).width>width&&current){lines.push(current);current=''}
   current+=char
  }
  if(current)lines.push(current)
 }
 return lines
}
function downloadPng(id,state,t,onError){
 const file=document.createElement('canvas')
 const context=file.getContext('2d')
 const views=state.pages.map((page,i)=>{
  const fallback=id===21?t('Library plan','图书馆平面图'):metricName(page.metric,t)
  const title=linesOf(context,side(i)+'  /  '+(page.title||fallback),W,26)
  const note=id===21?page.note:chartSummary(page,state.data,t)
  const caption=linesOf(context,note,W,20)
  return {title,caption,page,height:24+title.length*34+H+caption.length*27+36}
 })
 file.width=(W+60)*SCALE
 file.height=(views[0].height+views[1].height+60)*SCALE
 context.scale(SCALE,SCALE)
 rect(context,0,0,file.width,file.height,white)
 text(context,id===21?t('EX021   /   Reed Bay · simulated plans','EX021   /   Reed Bay · 平面模拟'):t('EX061   /   Bay College · simulated data','EX061   /   Bay College · 模拟数据'),30,35,19,blue)
 let y=60
 for(const {title,caption,page,height} of views){
  context.save()
  context.translate(30,y)
  title.forEach((line,k)=>text(context,line,0,k*34+16,26,navy,'left',W))
  context.translate(0,24+title.length*34)
  if(id===21)drawPlan(context,page,t,-1)
  else drawChart(context,page,state.data,t)
  caption.forEach((line,k)=>text(context,line,0,H+24+k*27,20,navy,'left',W))
  context.restore()
  y+=height
 }
 file.toBlob(blob=>{
  if(!blob){onError();return}
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download='Education-X-EX0'+id+'-AB.png'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 },'image/png')
}

const deltas={left:[-10,0],right:[10,0],up:[0,-10],down:[0,10]}
export function bindSketch(root,{id,t,esc}){
 const host=root.querySelector('.sx-studio[data-sketch="'+id+'"]')
 if(!host||host.dataset.bound)return
 host.dataset.bound='true'
 const state=load(id),layout=id===21
 const q=sel=>host.querySelector(sel),all=sel=>[...host.querySelectorAll(sel)]
 const field=name=>q('[data-field="'+name+'"]')
 const buttonFor=cmd=>q('[data-sketch-action="'+cmd+'"]')
 const board=q('canvas'),ctx=board.getContext('2d')
 const page=()=>state.pages[state.active]
 const history=[[],[]]
 const undoList=()=>history[state.active]
 const remembered=()=>({shapes:structuredClone(page().shapes),lines:structuredClone(page().lines),selected})
 let selected=0,pen=false,drag=null,cursor=[300,270],drawing=false
 const status=message=>{q('.sx-status').textContent=message}
 function save(){
  try{localStorage.setItem(key(id),JSON.stringify(state));status(t('Saved on this device','本机已保存'))}
  catch{status(t('Cannot save here. Export before leaving.','无法在本机保存，离开前请导出。'))}
 }
 function remember(snapshot=remembered()){
  const list=undoList()
  list.push(snapshot)
  if(list.length>18)list.shift()
 }
 function advice(){
  const [a,b]=state.pages,check=q('.sx-check')
  if(layout){
   const count=(p,type)=>p.shapes.filter(s=>s.type===type).length
   const moved=(p,type)=>JSON.stringify(p.shapes.filter(o=>o.type===type))
   const diffs=types.filter(k=>moved(a,k)!==moved(b,k)).map(k=>kindName(k,t))
   const names=diffs.join(' · ')
   const summary=t('Seats, A and B','座位，A 与 B')+' · '+count(a,'seat')+' / '+count(b,'seat')+' · '
   const tip=!diffs.length?
    t('Object positions match. Mark one change to test.','物件布局一致，试着只改一个条件。'):
    diffs.length>1?
    t('Multiple changes ('+names+'). Which will you hold fixed for a fair test?', '多类变化（'+names+'）。下一次对照要固定什么？'):
    t('Changed category — '+names+'. Compare the first observed actions.','变化类别为'+names+'。对照访客的第一个动作。')
   check.textContent=summary+tip
  }else{
   const rows=numbers(state.data,true)
   const denominators=rows.map(r=>r.name+' '+r.boarded+' + '+r.missed+' = '+r.total).join(' · ')
   q('.sx-denominator').textContent=t('All attempts · ','全部尝试人次 · ')+denominators
   q('[data-model]').textContent=edited(state.data)?t('Modified · do not report as original','已改数，不能当作原始记录发布'):t('Original case','案例原数')
   const invalid=all('[data-cell]').some(input=>!isInt(input.valueAsNumber))
   const message=invalid?t('Use integers from 0 to 9999. Charts show the last valid input.','请输入 0 至 9999 的整数。图表保留最近有效输入。'):
    rows.some(r=>!r.total)?t('No attempts. A dash means the rate is undefined.','分母为零，长横线表示未定义的比率。'):
    a.metric===b.metric?t('Both views show the same measure. Compare count and rate.','两个视图指标相同。试着比较人次和比率。'):
    t('Dock minus Hill','Dock 减 Hill')+' · '+(rows[1].missed-rows[0].missed)+t(' missed',' 人次')+' · '+(+(rows[1].value-rows[0].value).toFixed(2))+t(' percentage points. Check both units.',' 个百分点。核对两个单位。')
   check.textContent=message
   buttonFor('download').disabled=invalid
  }
 }
 function paint(){
  const p=page()
  ctx.setTransform(SCALE,0,0,SCALE,0,0)
  if(layout)drawPlan(ctx,p,t,pen?-1:selected,pen?cursor:null)
  else drawChart(ctx,p,state.data,t)
  q('.sx-figure-title').textContent=p.title
  board.setAttribute('aria-label',side(state.active)+' · '+(p.title||(layout?t('Library plan','平面图'):metricName(p.metric,t))))
 }
 function describe(){
  const p=page()
  const description=q('.sx-description')
  if(!layout){
   description.textContent=chartSummary(p,state.data,t)
   return
  }
  const shape=p.shapes[selected]
  const position=pen?cursor:shape?[shape.x,shape.y]:null
  const how=pen?t('Sketch a route. Press Space to start or end a line. Arrow keys move the pen.','画出行走路线。空格开始或结束线条，方向键移动画笔。'):
   t('Drag a piece, or select it and tap empty space. Use arrow keys on the plan or the buttons below.','拖动物件，或选中后轻触空白处。聚焦图纸后用方向键，或用下方按钮。')
  description.textContent=how+(position?' · '+position.join(', '):'')
 }
 function refresh(){
  const p=page()
  for(let i=0;i<2;i++)buttonFor('page-'+i).setAttribute('aria-pressed',String(state.active===i))
  field('title').value=p.title
  field('title').placeholder=layout?t('Name the design change','写下改动名称'):metricName(p.metric,t)
  field('note').value=p.note
  if(layout){
   selected=p.shapes.length?clamp(selected,0,p.shapes.length-1):-1
   const chosen=p.shapes[selected]
   field('object').innerHTML=p.shapes.map((obj,i)=>`<option value="${i}">${i+1}. ${kindName(obj.type,t)} ${esc(obj.text||'')} (${obj.x}, ${obj.y})</option>`).join('')
   field('object').disabled=!chosen
   field('object').value=String(selected)
   field('annotation').value=chosen?.text||''
   q('.sx-note-label').hidden=chosen?.type!=='label'
   buttonFor('move').setAttribute('aria-pressed',String(!pen))
   buttonFor('pen').setAttribute('aria-pressed',String(pen))
   buttonFor('undo').disabled=!undoList().length
   buttonFor('delete').disabled=!chosen||pen
   for(const cmd of Object.keys(deltas))buttonFor(cmd).disabled=!chosen&&!pen
  }else field('metric').value=p.metric
  paint();describe();advice()
 }
 function changed(){refresh();save()}
 function nudge(cmd){
  const [dx,dy]=deltas[cmd],obj=page().shapes[selected]
  if(pen){
   cursor=[clamp(cursor[0]+dx,0,W),clamp(cursor[1]+dy,0,H)]
   if(drawing&&page().lines.at(-1).length<300)page().lines.at(-1).push(cursor.slice())
  }else if(obj){
   remember()
   obj.x+=dx;obj.y+=dy
   constrain(obj)
  }
  changed()
 }


 function startLine(){
  if(page().lines.length>=60){status(t('60 lines reached. Undo before drawing more.','已画 60 笔，撤销后再试。'));return false}
  remember()
  page().lines.push([cursor.slice()])
  return true
 }
 function resetData(){
  state.data=defaults.slice()
  all('[data-cell]').forEach(input=>{input.value=String(state.data[+input.dataset.cell])})
 }
 host.addEventListener('input',e=>{
  if(drag)return
  const input=e.target,k=input.dataset.field
  if(k==='title'||k==='note')page()[k]=input.value
  else if(k==='metric'){page().metric=input.value;changed();return}
  else if(k==='object'){
   selected=Number(input.value);pen=drawing=false;refresh();return
  }else if(k==='annotation'){
   const obj=page().shapes[selected]
   obj.text=input.value
   constrain(obj)
   field('object').options[selected].text=(selected+1)+'. '+kindName('label',t)+' '+obj.text+' ('+obj.x+', '+obj.y+')'
  }else if(input.hasAttribute('data-cell')){
   const value=input.valueAsNumber
   const invalid=!isInt(value)
   input.setAttribute('aria-invalid',String(invalid))
   if(invalid){advice();return}
   state.data[+input.dataset.cell]=value
  }else return
  paint();describe();advice();save()
 })
 host.addEventListener('click',e=>{
  const cmd=e.target.closest('button')?.dataset.sketchAction
  if(!cmd||drag)return
  if(cmd==='download'){
   downloadPng(id,state,t,()=>status(t('PNG could not be generated.','PNG 生成失败。')))
   return
  }
  if(cmd.startsWith('page-')){
   state.active=cmd==='page-0'?0:1
   selected=0;pen=drawing=false
  }else if(cmd==='restore-data'){
   resetData()
   all('[data-cell]').forEach(input=>input.removeAttribute('aria-invalid'))
  }else if(cmd==='move'||cmd==='pen'){
   pen=cmd==='pen';drawing=false
   refresh()
   board.focus({preventScroll:true})
   return
  }else if(cmd.startsWith('add-')){
   const shapes=page().shapes
   if(shapes.length>=28){status(t('Remove one piece before adding more.','请先移除一个物件。'));return}
   remember()
   const type=cmd.slice(4)
   pen=drawing=false
   selected=shapes.length
   const obj={x:302+(selected%4)*50,y:306-(selected%3)*55,type}
   if(type==='label')obj.text=''
   shapes.push(constrain(obj))
   changed()
   if(type==='label')field('annotation').focus()
   return
  }else if(cmd==='undo'){
   const snapshot=undoList().pop()
   if(!snapshot)return
   Object.assign(page(),{shapes:snapshot.shapes,lines:snapshot.lines})
   selected=snapshot.selected;drawing=false
  }else if(cmd==='delete'){
   remember();page().shapes.splice(selected,1);selected=Math.max(0,selected-1)
  }else if(Object.hasOwn(deltas,cmd)){nudge(cmd);return}
  changed()
 })
 if(layout){
  board.addEventListener('keydown',e=>{
   if(drag)return
   if(e.key.startsWith('Arrow')){
    e.preventDefault()
    nudge(e.key.slice(5).toLowerCase())
   }else if(pen&&e.key===' '&&!e.repeat){
    e.preventDefault()
    drawing=!drawing&&startLine()
    changed()
   }
  })
  const point=e=>{
   const b=board.getBoundingClientRect()
   return [clamp(Math.round((e.clientX-b.left)*W/b.width),0,W),clamp(Math.round((e.clientY-b.top)*H/b.height),0,H)]
  }
  function move(e){
   if(drag?.pointer!==e.pointerId)return
   const [x,y]=point(e)
   if(pen){
    cursor=[x,y]
    const line=page().lines.at(-1)
    if(line.length<300)line.push(cursor.slice())
   }else{
    const obj=page().shapes[selected]
    obj.x=x+drag.dx;obj.y=y+drag.dy;constrain(obj)
   }
   paint();describe()
  }
  board.addEventListener('pointerdown',e=>{
   if(drag||e.button!==0||!e.isPrimary)return
   const [x,y]=point(e)
   drawing=false
   const before=remembered()
   if(pen){
    cursor=[x,y]
    if(!startLine())return
    drag={before,pointer:e.pointerId}
   }else{
    const shapes=page().shapes
    const hit=shapes.findLastIndex(obj=>{
     const [w,h]=dims(obj)
     return Math.abs(x-obj.x)<=w/2+5&&Math.abs(y-obj.y)<=h/2+5
    })
    if(hit>=0)selected=hit
    if(selected<0)return
    const obj=shapes[selected]
    drag={before,pointer:e.pointerId,dx:hit<0?0:obj.x-x,dy:hit<0?0:obj.y-y}
   }
   board.setPointerCapture(e.pointerId)
   move(e)
  })
  board.addEventListener('pointermove',move)
  function finish(e){
   if(drag?.pointer!==e.pointerId)return
   const before=drag.before
   if(e.type==='pointerup'){
    move(e)
    if(!pen&&JSON.stringify(before.shapes)!==JSON.stringify(page().shapes))remember(before)
   }else{
    Object.assign(page(),{shapes:before.shapes,lines:before.lines})
    selected=before.selected
    if(pen)undoList().pop()
   }
   drag=null;changed()
  }
  board.addEventListener('pointerup',finish)
  board.addEventListener('pointercancel',finish)
  board.addEventListener('lostpointercapture',finish)
 }else{
  all('[data-cell]').forEach(input=>{input.value=String(state.data[+input.dataset.cell])})
 }
 refresh()
}

