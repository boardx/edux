const {courses,axes,phases,prompts,journal}=report
const $=s=>document.querySelector(s)
const $$=s=>Array.from(document.querySelectorAll(s))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const code=id=>'EX'+String(id).padStart(3,'0')
const num=n=>String(n).padStart(2,'0')
const grade=v=>'<span class="grade '+(v===1?'':v?'half':'none')+'">'+v+'</span>'
const get=id=>courses.find(x=>x.id===Number(id))
const tag=(k,v)=>'<div class="unit"><strong>'+esc(k)+'</strong>'+esc(v)+'</div>'
const link=(url,name)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(name)+' ↗</a>'
const ref=s=>'<p class="source">'+link(s.url,s.name)+'　'+esc(s.finding)+'</p>'
const launch=(c,view='review')=>'<button class="text" data-viewcourse="'+view+'" data-id="'+c.id+'">'+code(c.id)+'　'+esc(c.skill)+'</button>'
const note=new Map()
const dialog=$('#course')
let active,view,round=1
$('#summary').innerHTML=[['实战课程','30 门 · 8 类岗位'],['每门修订','100 轮'],['设计均分',report.after+' / 10'],['研究引证',report.sources+' 个页面']].map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('')
$('#role').innerHTML='<option value="">全部岗位</option>'+[...new Set(courses.map(c=>c.role))].map(v=>'<option>'+esc(v)+'</option>').join('')
const short=['决策','人机','对照','核验','恢复','验收','交接','权限','迁移','答辩']
$('#cols').innerHTML='<tr><th>技能与岗位</th><th>总分</th>'+short.map((v,i)=>'<th title="'+esc(axes[i].label)+'">'+v+'</th>').join('')+'</tr>'
function draw(){
 const q=$('#q').value.toLowerCase().trim().split(/\s+/),role=$('#role').value,sort=$('#sort').value
 const list=courses.filter(c=>{
  const text=[code(c.id),code(c.pair),c.paired,c.course,c.titleZh,c.title,c.skill,c.group,c.role,c.profile,c.situation,c.work,c.key].join(' ').toLowerCase()
  return (!role||c.role===role)&&q.every(w=>text.includes(w))
 })
 if(sort!=='path')list.sort((a,b)=>(a.after-b.after)*(sort==='low'?1:-1))
 $('#match').textContent=list.length+' 门'+(list.length?'':'，请试试别的关键词或重置')
 $('#rows').innerHTML=list.map(c=>'<tr><td>'+launch(c)+'<small>'+esc(c.role)+'</small></td><td><i>'+c.after+'</i></td>'+c.steps.map(s=>'<td>'+grade(s.now)+'</td>').join('')+'</tr>').join('')
 $('#catalogue').classList.toggle('complete',sort==='path'&&list.length===30)
 $('#catalogue').innerHTML=list.map((c,i)=>
  (sort==='path'&&list[i-1]?.group!==c.group?'<h2 class="group">'+esc(c.group)+'</h2>':'')+
  '<button class="tile" data-id="'+c.id+'" data-viewcourse="life"><span class="bar"><span class="num">'+num(c.num)+' / 30</span><span class="chip">'+c.after+' 分</span></span><strong>'+esc(c.skill)+'</strong><span class="soft">'+esc(c.situation)+'</span><span>'+esc(c.role)+'　·　'+esc(c.titleZh)+' →</span></button>').join('')
}
$('#role').onchange=$('#sort').onchange=$('#q').oninput=draw
$('#reset').onclick=()=>{$('#role').selectedIndex=0;$('#sort').selectedIndex=0;$('#q').value='';draw()}
$('#which').innerHTML=courses.map(c=>'<option value="'+c.id+'">'+code(c.id)+'　'+esc(c.skill)+'</option>').join('')
$('#round').innerHTML=Array.from({length:100},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+' · '+phases[Math.floor(i/10)]+'</option>').join('')
function showRound(n){
 round=n
 const c=get($('#which').value),r=journal[(c.num-1)*100+n-1],p=r.phase-1,d=r.axis-1,s=c.steps[d]
 $('#round').value=n
 $('#prev').disabled=n===1
 $('#next').disabled=n===100
 $('#changes').innerHTML='<article class="panel"><div class="bar"><b class="eyebrow">'+code(c.id)+'　'+n+' / 100 · D'+r.axis+' '+esc(axes[d].label)+'</b>'+grade(s.now)+' 终版分</div><h3>'+esc(c.skill)+'</h3><p>'+esc(c.profile)+'</p><p>原任务　'+esc(s.start)+'</p>'+
  (p?'<ol>'+s.edits.slice(0,p).map((v,i)=>'<li>'+phases[i]+'　'+esc(v)+'</li>').join('')+'</ol>':'')+
  tag('本轮 · '+prompts[p],s.edits[p])+'<p><b>终版判断</b>　'+esc(s.why)+'</p>'+ref(s.source)+
  '<p class="soft">第 '+(n-1)+' 版　'+r.before.slice(0,12)+'　→　第 '+n+' 版　'+r.after.slice(0,12)+'</p>'+launch(c)+'</article>'
}
$('#which').onchange=()=>showRound(1)
function downloadText(name,content){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}))
 a.download=name
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function handout(review){
 const c=get($('#which').value)
 const state={axes:c.steps.map((s,i)=>({start:s.start,changes:s.edits.filter((_,p)=>p*10+i<round)}))}
 const versions=cards(state,review)
 const body=[c.skill+' · '+code(c.id)+' · 第 '+round+' 版 '+(review?'评审单':'练习单'),
  '只使用虚构材料。先写个人判断，再对照模型输出。增补练习是独立变式。',
  c.situation,c.doIt,c.prompt,...(review?[c.evidence]:[]),c.later,c.profile,c.work,
  ...versions.map((v,d)=>[num(d+1)+'　'+axes[d].label,...v,c.steps[d].source.url].join('\n')),
  c.exam[0],...(review?c.exam.slice(1):[]),c.limit]
 return body.join('\n\n')
}
for(const key of ['handout','key']){
 const review=key==='key'
 $('#'+key).onclick=()=>downloadText(code(Number($('#which').value))+'-v'+round+(review?'-评审单.txt':'-练习单.txt'),handout(review))
}
$('#prev').onclick=()=>showRound(round-1)
$('#next').onclick=()=>showRound(round+1)
$('#round').onchange=e=>showRound(Number(e.target.value))
$('#standards').innerHTML=axes.map((a,i)=>'<div class="axis"><b>D'+(i+1)+'　'+esc(a.label)+'</b><div>'+esc(a.standard)+'<progress max="1" value="'+a.after+'"></progress></div><strong>'+a.after+' / 1　·　'+a.partial+' 门有缺口</strong></div>'+
 (a.partial?'<details><summary>查看 D'+(i+1)+' 尚待改进的课程</summary><div class="links">'+courses.filter(c=>c.steps[i].now<1).map(c=>launch(c)).join('')+'</div></details>':'')).join('')
function tab(id){
 for(const el of $$('[data-tab]')){
  const on=el.dataset.tab===id
  el.setAttribute('aria-pressed',String(on))
  $('#'+el.dataset.tab).hidden=!on
 }
 $('#filters').hidden=!['list','matrix'].includes(id)
 if(id==='rounds')showRound(round)
}
for(const el of $$('[data-tab]'))el.onclick=()=>tab(el.dataset.tab)
function showDetail(next){
 view=next
 const c=active
 $('#name').textContent=num(c.num)+'　'+c.skill
 for(const el of $$('[data-view]'))el.setAttribute('aria-pressed',String(view===el.dataset.view))
 const title='<div class="eyebrow">'+esc(c.role)+'　·　'+code(c.id)+'　·　'+c.after+'/10</div>'
 const pair='<p class="soft pair"><strong>相关原课</strong>'+link('https://edux.us/?lang=zh#course-'+c.pair,code(c.pair)+' '+c.paired)+link('https://edux.us/?lang=zh#course-'+c.id,code(c.id)+' '+c.course)+'</p>'
 const nextStep=(id,label)=>'<button data-view="'+id+'">'+label+' →</button>'
 let body
 if(view==='life'){
  body='<h3>'+esc(c.value)+'</h3>'+tag('今天的情境',c.situation)+'<b>先独立尝试</b><p>'+esc(c.doIt)+'</p>'+tag('再给 AI 的任务',c.prompt)+
   '<details><summary>完成后核对</summary><p>'+esc(c.evidence)+'</p></details><details><summary>一周后，关掉提示再试一次</summary><p>'+esc(c.later)+'</p></details>'+ref(c.lifeSource)+pair+nextStep('job','转到岗位实战')
 }else if(view==='job'){
  body='<h3>'+esc(c.titleZh)+'</h3><p>'+esc(c.profile)+'</p>'+tag('交付物',c.work)+'<p class="soft">只用虚构记录。先通读十步，写下独立判断，保存与模型的对话和人工裁决。下方各项附加练习可以单独抽取，局部变式不改写主案例。</p>'+
  c.steps.map((s,d)=>'<details><summary>'+num(d+1)+'　'+esc(axes[d].label)+'</summary><p>'+esc(s.start)+'</p><div class="source">'+link(s.original.url,s.original.name)+'</div><h3>加练 · 挑战一处错误</h3><ol>'+[0,1,2,4,8].map(p=>'<li>'+phases[p]+'　'+esc(s.edits[p])+'</li>').join('')+'</ol><p>写出预期、修改方案和复测办法。</p><details><summary>检查这次修改</summary>'+[3,5,6,7,9].map(p=>'<p><b>'+phases[p]+'</b>　'+esc(s.edits[p])+'</p>').join('')+'</details><details><summary>English · core brief</summary>'+esc(s.en)+'</details></details>').join('')+
  ref(c.jobSource)+'<p>'+link(c.project,'JobX 七天作品')+'</p><p class="soft">'+esc(c.limit)+'</p>'+nextStep('exam','独立答辩')
 }else if(view==='review'){
  body='<h3>'+esc(c.titleZh)+'</h3><p>'+esc(c.profile)+'</p><p>'+esc(c.work)+'</p>'+ref(c.jobSource)+ref(c.methodSource)+
   '<p class="soft">满分 10 分，各项等权。 0 分缺项，0.5 分有缺口，1 分可执行且能核查。'+esc(c.limit)+'</p>'+
   c.steps.map((s,d)=>'<article class="panel"><div class="bar"><b>D'+(d+1)+'　'+esc(axes[d].label)+'</b>'+grade(s.now)+'</div><p>'+esc(s.why)+'</p><details><summary>查看十轮修改及依据</summary><p>'+esc(s.start)+'</p>'+
   s.edits.map((v,p)=>'<p><button class="text" data-round="'+(p*10+d+1)+'">第 '+(p*10+d+1)+' 轮</button>　'+phases[p]+'　'+esc(v)+'</p>').join('')+ref(s.source)+'</details></article>').join('')+
   '<button data-round="1">从第 1 轮复核本课 →</button>'
 }else{
  body='<h3>先不看提示，给出你的判断。</h3>'+tag('新情境',c.exam[0])+
   '<label for="answer">你会怎么做？哪些证据能让你改判？</label><textarea class="note" id="answer" placeholder="仅在本页暂存，刷新即清空。请使用虚构材料。"></textarea>'+
   '<div class="bar"><button id="save">导出我的回答</button><small id="status" aria-live="polite"></small></div>'+
   '<details><summary>查看参考判断和易错点</summary><p>'+esc(c.exam[1])+'</p>'+tag('容易出错的地方',c.exam[2])+'</details>'+nextStep('review','查看评审依据')
 }
 $('#detail').innerHTML=title+body
 dialog.scrollTop=0
 if(view==='exam'){
  const field=$('#answer')
  field.value=note.get(c.id)||''
  field.oninput=()=>note.set(c.id,field.value)
  $('#save').onclick=()=>{
   if(!field.value.trim()){$('#status').textContent='请先写下判断。';field.focus();return}
   downloadText(code(c.id)+'-答辩.txt',c.skill+'\n\n'+c.exam[0]+'\n\n'+field.value+'\n')
   $('#status').textContent='已请求下载。'
  }
 }
}
function openSkill(c,v){
 active=c
 $('#which').value=c.id
 showRound(1)
 showDetail(v)
 if(!dialog.open)dialog.showModal()
}
document.onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.id)openSkill(get(b.dataset.id),b.dataset.viewcourse)
 if(b.dataset.view)showDetail(b.dataset.view)
 if(b.dataset.round){
  dialog.close()
  $('#which').value=active.id
  tab('rounds')
  showRound(Number(b.dataset.round))
  $('#which').focus()
 }
}
$('#close').onclick=()=>dialog.close()
$('#print').onclick=()=>window.print()
function follow(){
 const c=get(location.hash.slice(1))
 if(c)openSkill(c,'life')
}
window.addEventListener('hashchange',follow)
draw()
showRound(1)
follow()
