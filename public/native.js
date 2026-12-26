const el=id=>document.getElementById(id)
const stages=['人的基础能力','AI 原生生产能力','专业岗位','真实项目实战']
const info=['30 门 · 核心与融合 40 h','10 门 · 共 80 h','10 个方向 · 任选 120 h','5 个阶段 · 共 160 h']
const hints=['先做核心课，融合练习与主课共用作品。展开课程可回到原来的生活练习与岗位案例。','用同一组报修数据从规则建模走到持续评测。每门 8 小时，先在沙盒中运行。','选择一个岗位方向。每门 40 小时，沿用前一门作品，在第三门完成岗位交付。','同一个真实项目贯穿五门课，每门 32 小时。先取得授权，再接触数据和用户。']
const groups='提问与判断 学习与创造 数据与推理 沟通与协作 设计人与AI的分工 责任与恢复'.split(' ')
const rows=syllabus.map(([title,goal,task,out,a,b,tag,old,job],i)=>{
 const l=i<30?0:i<40?1:i<70?2:3
 return {id:'HBPX'[l]+String(i-[0,30,40,70][l]+1).padStart(2,'0'),title,goal,task,out,a,b,tag,old,job,l,group:l===0?groups[Math.floor(i/5)]:l===2?tag:stages[l],hours:l?[0,8,40,32][l]:({'核心必修':2.5,'融合练习':1,'方向选修':2})[tag]}
})
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let stage=0,visible=[],state={}
function failed(){el('warn').textContent=' 本机存储不可用，请及时导出。'}
try{state=JSON.parse(localStorage.getItem('edu-native-1')||'{}')||{}}catch{failed()}
function complete(r){const s=state[r.id];return s?.a&&s.b&&s.note?.trim()}
function update(){
 el('progress').textContent='已自查 '+visible.filter(complete).length+' / '+visible.length
 for(const r of visible)el(r.id).querySelector('b').textContent=r.id+(complete(r)?' ✓':'')
}
function render(){
 const q=el('q').value.toLowerCase().trim(),f=el('filter').value
 visible=rows.filter(r=>(q?Object.values(r).join(' ').toLowerCase().includes(q):r.l===stage)&&(!f||f===r.tag))
 el('count').textContent=(q?'跨阶段搜索':stages[stage])+' · '+visible.length+' 门'
 el('hint').textContent=q?'清空搜索可返回当前阶段。':hints[stage]
 let last=''
 el('list').innerHTML=visible.map(r=>{
 const s=state[r.id]||{},heading=last!==r.group?'<h2>'+r.group+'</h2>':''
 last=r.group
 return heading+`<details id="${r.id}"><summary><b></b><span>${esc(r.title)}</span><em>互动自学 · ${r.tag} · ${r.hours} h</em></summary>
 <article><b>自学课堂</b><div><a href="/studio#${r.id}">进入课堂 →</a>　从一道情境题开始，完成练习和作品。</div><b>学习目标</b><div>${esc(r.goal)}</div><b>实战任务</b><div>${esc(r.task)}</div><b>交付成果</b><div>${esc(r.out)}</div>
 <b>量化验收</b><div>${['a','b'].map(k=>`<label><input type="checkbox" name="${k}" ${s[k]?'checked':''}> ${esc(r[k])}</label>`).join('')}</div>
 <b>证据索引</b><div><textarea aria-label="证据索引 ${r.id}" name="note" placeholder="作品编号、实测值与未通过项。仅存本机。">${esc(s.note||'')}</textarea></div>
 <b>学习入口</b><div><a href="/studio#${r.id}">开始互动自学 →</a>　${r.old?`<a href="/skills?classic=1#${r.old}">原课与岗位练习 · ${esc(r.job)} ↗</a>　`:''}<a href="#${r.id}">定位本课</a></div></article></details>`
 }).join('')||'没有匹配项，请更换关键词。'
 update()
}
function select(i){
 stage=i;el('filter').disabled=false;el('q').value=''
 Array.from(el('road').children).forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j))
 el('filter').innerHTML='<option value="">'+(i===2?'全部岗位':'全部类型')+'</option>'+[...new Set(rows.filter(r=>r.l===i).map(r=>r.tag))].map(v=>'<option>'+v+'</option>').join('')
 el('filter').hidden=i===1||i===3;render()
}
el('list').oninput=e=>{
 const t=e.target,id=t.closest('details').id
 ;(state[id]??={})[t.name]=t.name==='note'?t.value:t.checked
 try{localStorage.setItem('edu-native-1',JSON.stringify(state))}catch{failed()}
 update()
}
el('road').innerHTML=stages.map((v,i)=>`<button>0${i+1}　${v}<span>${info[i]}</span></button>`).join('')
Array.from(el('road').children).forEach((btn,i)=>btn.onclick=()=>{history.replaceState(null,'','#L'+(i+1));select(i)})
el('filter').onchange=render
el('q').oninput=()=>{el('filter').value='';el('filter').disabled=!!el('q').value.trim();render()}
el('save').onclick=()=>{
 const body=visible.map(r=>{
 const s=state[r.id]||{}
 return [`## ${r.id} ${r.title} · ${r.tag} · ${r.hours} h`,'学习目标　'+r.goal,'实战任务　'+r.task,'交付成果　'+r.out,...['a','b'].map(k=>'- ['+(s[k]?'x':' ')+'] '+r[k]),'证据索引　'+(s.note||''),'https://edux.us/native#'+r.id].join('\n\n')
 }).join('\n\n')
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob(['# Education X · 自查记录（未经教师审核）\n\n'+body],{type:'text/plain'}))
 link.download='EducationX-'+visible.length+'.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
function route(){
 const id=location.hash.slice(1),r=rows.find(x=>x.id===id)
 el('filter').disabled=false
 select(r?.l??(['L1','L2','L3','L4'].indexOf(id)<0?0:Number(id[1])-1))
 if(r){el(id).open=true;el(id).scrollIntoView()}
}
window.onhashchange=route;route()
