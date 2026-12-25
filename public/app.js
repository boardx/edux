import {studio,studyHome,studyInvite} from './learn.js'
import {localize} from './localize.js'
import {classroom} from './classroom.js'
import {player,progressFor} from './play.js'
import {labPage} from './lab.js'
import {paths as jobs,topIds,dimensions,selectCourses,projectURL} from './job-paths.js'
const $=s=>document.querySelector(s)
const $$=s=>Array.from(document.querySelectorAll(s))
const paths={
 play:'M7 4.5 19 12 7 19.5Z',turn:'M6 6C-1 9 1 16 12 16s14-7 6-10m-9 7 3 3-3 3',pencil:'m15 5 4 4M4 20l5-1L21 7l-4-4L5 15z',undo:'M8 4 3 9l5 5M3 9h10a7 7 0 0 1 6 11',pause:'M9 5v14m6-14v14',reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',plus:'M5 12h14M12 5v14',minus:'M5 12h14',star:'m12 2 3.1 6.4 7 .9-5 5 .9 7-6-3.4-6 3.4.9-7-5-5 7-.9Z',grip:'M9 5v1m6-1v1M9 12v1m6-1v1M9 19v1m6-1v1',
 globe:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20Z',
 bookmark:'M6 3h12q1 0 1 1v17l-7-5-7 5V4q0-1 1-1Z',
 down:'m6 9 6 6 6-6',left:'M20 12H4m7-7-7 7 7 7',right:'M4 12h16m-7-7 7 7-7 7',
 arrowdown:'M12 3v17m-7-7 7 7 7-7',menu:'M3 6h18M3 12h18M3 18h18',
 spark:'M10 3C9 10 8 11 2 13c6 1 7 2 8 9 1-7 2-8 8-9-6-2-7-3-8-10ZM19 2v6m-3-3h6',
 search:'M17.5 10.5A7.5 7.5 0 1 1 2.5 10.5 7.5 7.5 0 1 1 17.5 10.5M16 16l5.5 5.5',
 sliders:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 0-4 0 2 2 0 1 0 4 0m6 10a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
 close:'m5 5 14 14M5 19 19 5',clock:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M12 6v6l4 2',
 download:'M12 2v13m-5-5 5 5 5-5M3 15v5h18v-5',
 level:'M4 19v-4m5 4v-8m5 8V7m5 12V3',
 check:'m4 12 5 5L20 6',external:'M6 18 18 6M7 6h11v11'
}
const icon=name=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`
const esc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const read=(key,def)=>{try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}}
const write=(key,v)=>{try{localStorage.setItem(key,JSON.stringify(v))}catch{}}
const onDevice=!!document.querySelector('meta[name=edux-offline]')
if(onDevice)document.documentElement.classList.add('on-device')
const requested=new URLSearchParams(location.search).get('lang')
let zh=(['zh','en'].includes(requested)?requested:read('language','en'))==='zh'
const t=(en,cn)=>zh?cn:en
const title=c=>esc(t(c.title,c.titleZh))
const question=c=>esc(t(c.question,c.questionZh))
const track=c=>esc(t(c.trackName,c.trackZh))
const lvl=l=>t(l,{Foundation:'入门',Intermediate:'中级',Advanced:'高级'}[l])
const code=id=>'EX'+String(id).padStart(3,'0')
const art=c=>'/art/'+(c.track+((c.id-1)%2)*10)+'.webp'
const saved=new Set(read('saved',[]))
const voted=new Set(read('voted',[]))
const panel=$('#panel'),body=$('#body'),search=$('#search'),filterbox=$('#filterbox')
const first=[1,21,31,41,11,51,61,71,81,91,2,22,32,42,12,52,62,72,82,92]
const levels=['Foundation','Intermediate','Advanced']
let data=[],subject=-1,level='',pilot=false,featured=0,role='',show=12,expanded=false,view='',routeId=0,historyStack=[],plannerDraft=null,lastPlan=null
let pendingLibrary=true
const byId=id=>data.find(c=>c.id===Number(id))
const reset=()=>{show=12;subject=-1;level='';pilot=false;featured=0;role='';search.value='';render()}
$$('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i))
const englishHeading=$('h1').innerHTML
$$('[data-zh]').forEach(el=>el.dataset.en=el.textContent)
function setLocale(next){
 zh=next
 const lang=t('en','zh')
 document.documentElement.lang=lang
 $('.faculty-call').href='/faculty?lang='+lang
 $$('[data-zh]').forEach(el=>el.textContent=el.dataset[lang])
 if(onDevice){
  $('.hero p').textContent=t('Practise offline with interactive cases, private notes and a local AI tutor.','离线练习，记录思考，用本机模型辅助学习。')
  $('#teach').href='#study'
  $('#teach span').textContent=t('My learning','我的学习')
 }
 $('h1').innerHTML=onDevice?t('Learn with<br><em>local AI.</em>','和本机 AI<br><em>一起学习。</em>'):t(englishHeading,'让学生学会<br><em>质疑 AI。</em>')
 search.placeholder=t('Search roles, tasks or courses','搜岗位、任务或课程')
 search.setAttribute('aria-label',search.placeholder)
 $('#close').setAttribute('aria-label',t('Close','关闭'))
 $('#back').setAttribute('aria-label',t('Back','返回'))
 $('#chips').setAttribute('aria-label',t('Topics','主题'))
 if(data.length){
  write('language',lang)
  const url=new URL(location.href)
  if(url.searchParams.has('lang')){url.searchParams.set('lang',lang);history.replaceState(null,'',url)}
  render()
 }
}
setLocale(zh)
$('#language').onclick=()=>setLocale(!zh)
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('#nav').classList.toggle('shown'))
$('header').addEventListener('click',e=>{if(e.target.closest('a')){$('#nav').classList.remove('shown');$('#menu').setAttribute('aria-expanded','false')}})
$('#filters').onclick=()=>{filterbox.hidden=!filterbox.hidden;$('#filters').setAttribute('aria-expanded',!filterbox.hidden)}
search.oninput=()=>{show=featured||12;draw()}
const opts=(items,val)=>items.map(([key,name])=>`<option value="${key}" ${key===val?'selected':''}>${name}</option>`).join('')
const roleName=k=>esc(t(...jobs[k].role))
const jobText=(j,key)=>esc(t(j[key],j[key+'Zh']))
const fit=j=>j.fit==='direct'?t('Role task','直接练习'):t('Transfer skill','能力迁移')
const external=(url,label)=>`<a class="joblink" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)} ${icon('external')}</a>`
function roleBrief(key){
 const p=jobs[key]
 return `<div class="rolebrief"><div><strong>${roleName(key)}</strong> · ${esc(t(...p.from))}
  <p>${esc(t(...p.sample))}</p>
  <div class="path-steps">${p.steps.map(([id,en,cn])=>`<a href="#course-${id}">${code(id)} ${esc(t(en,cn))}</a>`).join(icon('right'))}</div></div>
  <div><b>${t('Independent practice','独立加练')}</b><p>${esc(t(...p.check))}</p>
  ${external(projectURL(key),t('JobX seven-day project','JobX 七天作品'))} ${external(p.source[1],t('Job description','岗位原文'))}</div></div>`
}
$('#job').onchange=()=>{role=$('#job').value;show=featured||12;render()}
function render(){
 const order=[0,2,3,4,1,6,7,5,8,9]
 const topics=order.map(i=>[i,track(byId(i*10+1))])
 const visible=topics.filter(([key],i)=>expanded||i<5||subject===key)
 $('#job').innerHTML=opts([['',t('All roles','全部岗位')],...Object.keys(jobs).map(key=>[key,roleName(key)])],role)
 const scope=featured?-featured:pilot?-2:-1
 $('#scope').innerHTML=[[-1,t('All 100','全部 100')],[-20,t('JobX picks · 20','岗位精选 20')],[-30,t('Top 30 projects','Top 30 实战')],[-2,t('20 teaching kits','试教包 20')]].map(([n,name])=>`<button aria-pressed="${n===scope}" data-topic="${n}">${name}</button>`).join('')
 $('#job-brief').innerHTML=(role?roleBrief(role):featured?`<p>${featured===30?t('20 picks plus 10 specialist projects. Each adds ten steps to build and defend a work sample.','20 门精选加 10 门专项课。先做生活练习，再用十步实战完成一份岗位作品。'):t('Eight JobX roles. Choose a target role to see the suggested sequence and project.','覆盖 JobX 八类岗位。选择目标岗位，查看推荐顺序和作品要求。')} ${t('Teaching kits are marked separately.','有完整试教包的课程另行标注。')}</p>`:'')+(featured===30?`<a class="joblink" href="/skills">${t('30 skills for life and work · Chinese','从设计思维开始 · 生活与工作的 30 项技能')} ${icon('right')}</a>`:'')
 $('#chips').innerHTML=visible.map(([n,name])=>`<button aria-pressed="${subject===n}" data-topic="${n}" class="chip ${subject===n?'active':''}">${name}</button>`).join('')+
 `<button class="chip" id="expand">${expanded?t('Less','收起'):t('More','更多')} ${icon('down')}</button>`
 $('#expand').onclick=()=>{expanded=!expanded;render();if(expanded)$('#chips').lastElementChild.scrollIntoView({block:'nearest',inline:'end'})}
 $$('[data-topic]').forEach(b=>b.onclick=()=>{const n=Number(b.dataset.topic)
  if(n<0){featured=n<=-20?-n:0;pilot=n===-2;subject=-1;level='';search.value=''}
  else subject=subject===n?-1:n
  show=featured||(pilot?20:12);render()})
 filterbox.innerHTML=`<label>${t('Level','难度')}<select id="level">${opts([['',t('Any level','全部难度')],...levels.map(l=>[l,lvl(l)])],level)}</select></label>
 <label>${t('Topic','主题')}<select id="topic">${opts([[-1,t('All topics','全部主题')],...topics],subject)}</select></label>
 <label><input type="checkbox" id="kit" ${pilot?'checked':''}>${t('Teaching kits only (20)','仅限试教包（20 门）')}</label>
 <button class="link" data-reset>${t('Reset','重置')}</button>`
 filterbox.onchange=()=>{level=$('#level').value;subject=Number($('#topic').value);pilot=$('#kit').checked;show=featured||12;render()}
 $('#activecount').textContent=Number(!!level)+Number(pilot)+Number(subject!==-1)||''
 draw()
}
function saveBtn(c,label=false){
 const has=saved.has(c.id),name=has?t('Saved','已收藏'):t('Save','收藏')
 return `<button class="${label?'btn':'save'}" data-save="${c.id}" aria-label="${name} · ${title(c)}" aria-pressed="${has}">${icon('bookmark')}${label?name:''}</button>`
}
const brief=c=>esc(t(c.brief,c.briefZh))
function launchLabel(id){
 const p=progressFor(id)
 return (p.won?icon('check'):icon('play'))+(p.won?t('Replay','重玩'):p.started?t('Resume','继续'):t('Play','挑战'))
}
function refreshProgress(){
 studyInvite($('#continueStudy'),{t,title,icon,data,byId})
 $$('a.launch[href^="#play-"]').forEach(el=>{el.innerHTML=launchLabel(Number(el.hash.slice(6)))})
 const progress=data.map(c=>progressFor(c.id))
 const score=progress.reduce((sum,p)=>sum+p.score,0)
 $('#mastery').textContent=score?progress.filter(p=>p.won).length+'/100 '+t('completed','已通关')+' · '+score+' XP':''
}
function card(c){
 const j=c.job
 return `<article class="card"><img class="cover" width="550" height="276" loading="lazy" src="${art(c)}" alt="">${saveBtn(c)}
 <div class="copy"><div class="tag">${code(c.id)} · ${track(c)}${c.pilot?t(' · Kit',' · 试教包'):''}</div>
 <h3><a href="#course-${c.id}">${title(c)}</a></h3>
 <div class="card-role">${roleName(j.profiles[0])}${j.fit==='transfer'?' · '+fit(j):''}</div>
 <p>${jobText(j,'need')}</p><p class="card-output"><b>${t('Course work','课内作品')}</b> · ${jobText(j,'output')}</p></div>
 ${topIds.includes(c.id)?`<a class="job-action" href="#project-${c.id}">${t('JobX project · 10 steps','岗位实战 · 十步练习')} ${icon('right')}</a>`:''}
 <div class="meta">${icon('level')} ${lvl(c.level)} <span>·</span> ${icon('clock')} ${c.study?t('~'+c.study.total+' min','约 '+c.study.total+' 分钟'):t('4 sessions','4 节研讨')}<span class="spacer"></span>
 ${c.study?`<a class="launch" href="#learn-${c.id}">${icon('play')}${t('Learn','自学')}</a>`:`<a class="launch" href="#play-${c.id}">${launchLabel(c.id)}</a>`}</div></article>`
}
function draw(){
 $('#number').textContent=saved.size||''
 const matches=selectCourses(data,{role,featured,pilot,subject,level,query:search.value})
 $('#match').textContent=matches.length+t(' courses',' 门课程')
 $('#grid').innerHTML=matches.slice(0,show).map(card).join('')||`<div class="empty">${t('No courses found.','未找到课程。')} <button data-reset>${t('Clear filters','清除筛选')}</button></div>`
 $('#more').innerHTML=show<matches.length?`<button class="btn">${t('Show more courses','显示更多课程')} · ${show} / ${matches.length} ${icon('down')}</button>`:''
 refreshProgress()
}
$('#more').onclick=e=>{if(e.target.closest('button')){show+=12;draw()}}
function row(c){return `<a class="row" href="#course-${c.id}"><img src="${art(c)}" alt=""><span><strong>${title(c)}</strong><span class="tip">${track(c)} · ${lvl(c.level)}</span></span>${icon('right')}</a>`}
function head(name,tag='Education X'){
 return `<div class="tag">${tag}</div><h2 id="subject" tabindex="-1">${name}</h2>`
}
const list=items=>'<ol>'+items.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>'
const a=(href,label,style='')=>`<a class="btn ${style}" href="${href}">${label}</a>`
const plannerLink=(id='')=>a('#planner'+(id?'-'+id:''),t('Plan a syllabus','备课助手'),id?'':'primary')
const labLink=id=>a('#lab-'+id,icon('spark')+t('Open AI lab','进入 AI 实验室'),'primary')
function savedPage(){
 return head(t('Saved courses','我的收藏'))+`<p class="tip">${t('Saved in this browser on this device.','收藏保存在当前设备的浏览器中。')}</p>`+
 ([...saved].reverse().map(byId).filter(Boolean).map(row).join('')||`<p>${t('Select the bookmark on a course to keep it here.','点击课程上的书签图标，即可收藏。')}</p>`)+`<div class="buttons">${a('#courses',t('Browse courses','浏览课程'))}${plannerLink()}</div>`
}
function kitPage(c){
 const {studio,kit}=c
 if(!studio)return `<p class="inset">${t('Try the four AI tasks with the practice case. This course outline still needs instructor preparation.','这门设计课含四轮 AI 练习和起始案例，授课前仍需教师完善教学安排。')}</p>${list(c.sessions)}`
 return `<details><summary>${t('Instructor mini-lesson','教师导读')}</summary>${esc(studio.guide)}</details>`+[kit,...studio.more].map((session,i)=>
 `<details><summary>${t('Session ','第 ')}${i+1}${t(' · 90 min',' 节 · 90 分钟')}</summary><p><b>${esc(c.sessions[i])}</b></p>
 <h4>${t('Case','案例')}</h4>${esc(session.case)}
 <div class="inset"><strong>${t('Student task','学生任务')}</strong><p>${esc(studio.worksheet[i])}</p></div>
 <h4>${t('Model instruction','模型任务')}</h4><p>${esc(c.native.prompts[i])}</p> <h4>${t('Teaching plan','授课安排')}</h4>${session.agenda.map((s,j)=>`<p><b>${['0–10','10–30','30–70','70–90'][j]} min</b> · ${esc(s)}</p>`).join('')}
 <h4>${t('Worked example','示范答案')}</h4>${esc(session.example)}
 <h4>${t('Debrief','复盘')}</h4>${esc(session.debrief)}</details>`).join('')
}
const loadCourse=async id=>localize(await get('/materials/'+id+'.json'),t('en','zh'))
function benchmark(c){
 const r=c.benchmark
 return r?`<div class="benchmark"><b>${t('Compare workload','参考课程工作量')}</b>
 <p>${c.study?'':t('Self-study duration pending. ','本站自学时长待测。')}${esc(t(...r.scope))}</p>
 <a class="evidence-link" target="_blank" rel="noopener noreferrer" href="${esc(r.url)}">${esc(r.name)} ${icon('external')}</a>
 <div class="tip">${t('Provider estimate','对方平台标注')} · ${esc(t(...r.duration))}</div></div>`:''
}
function jobGuide(c){
 const j=c.job,key=j.profiles[0]
 return `<section class="job-guide"><div class="tag">JobX · ${fit(j)}</div><h3>${roleName(key)}</h3>
 <p>${jobText(j,'need')}</p>
 <p><b>${t('Suggested starting point','建议起点')}</b> · ${jobText(j,'ready')}</p>
 <p><b>${t('Extra practice','岗位加练')}</b> · ${jobText(j,'apply')}</p>
 ${j.profiles.length>1?`<p class="tip">${t('Related roles','兼用方向')} · ${j.profiles.slice(1).map(roleName).join(' · ')}</p>`:''}
 ${topIds.includes(c.id)?a('#project-'+c.id,t('Build a work sample','完成十步岗位实战')+icon('right'),'primary'):''}
 <a class="joblink" href="#jobs-${key}">${t('Browse this role','查看岗位路线')} ${icon('right')}</a>
 ${external(projectURL(key),t('JobX project','JobX 七天作品'))}</section>`
}
async function projectPage(id){
 const c=byId(id),key=c.job.profiles[0]
 const p=await get('/materials/jobx-'+id+'.json')
 return head(esc(t(p.title,p.titleZh)),code(id)+' · '+roleName(key))+
 `<p><a class="joblink" href="/skills#${id}">${t('Life exercise and full assessment · Chinese',esc(p.skill||'生活练习')+' · 生活练习与评审记录')} ${icon('right')}</a></p>
 <p>${t('Start with','先完成')} <a class="joblink" href="#course-${id}">${title(c)}</a> · ${jobText(c.job,'output')}</p>
 <p class="tip">${t('Read all ten steps first. Use fictional data, write your initial decision before asking AI and keep the input, original response and final judgment. Label simulations separately. Allow extra time. The criteria are for practice only.','先通读十步，准备虚构材料。调用 AI 前写下初判，保存输入、原始回复和人工裁决，模拟结果单列。课时另计，练习门槛不代表招聘标准。')}</p>
 <ol class="job-tasks">${p.tasks.map(([en,cn,url,name],i)=>`<li><b>${t(...dimensions[i])}</b><p>${esc(t(en,cn))}</p>${external(url,name)}</li>`).join('')}</ol>
 <p class="tip">${esc(t(...jobs[key].gap))}</p>
 <div class="buttons">${a('#course-'+id,t('View course','查看课程'))}${a('#lab-'+id,t('Original course lab','原课实验室'))}</div>
 ${external(projectURL(key),t('JobX seven-day project','JobX 七天作品'))}`
}
async function coursePage(id){
 const c=await loadCourse(id)
 return head(title(c),code(c.id)+' · '+track(c))+`<div class="meta">${lvl(c.level)} · ${t('Workshop option','建议课堂安排')} 4 × 90 min · ${c.kit?t('Pilot teaching kit','试教包'):t('Course design','课程设计')}</div>
  ${byId(id).study?`<div class="inset"><b>${t('Self-paced · about ','自主学习 · 约 ')}${byId(id).study.total}${t(' min including a project',' 分钟，含独立作品')}</b><div class="buttons">${a('#learn-'+id,t('Start 10 missions','进入十关练习')+icon('right'),'primary')}${a('#study',t('My learning','我的学习'))}</div></div>`:''}
 <p class="lead">${question(c)}</p><p>${brief(c.native)}</p>${benchmark(byId(id))}<div class="buttons">${a('#teach-'+id,t('Start a class','发起课堂')+icon('right'),'primary')} ${a('#play-'+id,icon('play')+t('3D challenge','3D 互动挑战'))} ${labLink(id)} ${plannerLink(id)} ${saveBtn(c,true)}</div>

 ${jobGuide(byId(id))}
 <h3>${t('Learning outcome','学习目标')}</h3>${esc(c.outcome)}
 <div class="inset"><b>${t('Final submission','成果作品')}</b><p>${esc(c.artifact)}</p><b>${t('Evidence of AI use','人机协作证据')}</b><p>${esc(c.native.evidence)}</p></div>
 <h3>${t('Course materials','课程材料')}</h3>
 <div class="buttons">${['teacher','student'].map((role,i)=>`<a class="btn" download href="/materials/${code(id)}-${role}${t('','-zh')}.md">${icon('download')}${i?t('Student workbook','学生练习单'):t('Instructor guide','教师指南')} · MD</a>`).join('')}</div>
 ${kitPage(c)}
 <details><summary>${t('AI practice & prompts','AI 练习与提示词')}</summary><p>${esc(c.lab)}</p>${list(c.native.prompts)}${labLink(id)}</details>
 <details><summary>${t('Assessment criteria','评分标准')}</summary>${list(c.rubric)}</details>
 <details class="prose"><summary>${t('Research & design notes','研究与设计依据')}</summary>${c.refs.map(r=>`<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.name)} ↗</a><p>${esc(r.insight)}</p>`).join('')}</details>
 <div class="vote">${voted.has(id)?t('Thank you for the feedback.','感谢反馈。'):t('Would you teach this?','会使用这门课吗？')+` <button class="chip" data-feedback="positive">${t('Yes','会')}</button><button class="chip" data-feedback="revise">${t('Needs work','需要改进')}</button>`}</div>`
}
function pathsPage(){
 const group=[
 [t('AI at work','AI 原生工作基础'),t('Decide what to delegate, check evidence, and build a small assistant.','判断何时可以委托，核实证据并搭建小型助手。'),[1,2,11,71]],
 [t('Design to venture','从设计到创业'),t('Interview users, prototype a service, test demand and price a workflow.','访谈用户，制作服务原型，测试需求并验证定价。'),[22,21,31,32]],
 [t('Independent judgment','自主判断与领导力'),t('Protect attention, surface disagreements and lead a human–AI team.','管理注意力、识别分歧并带领人机协作团队。'),[41,42,52,51]],
 [t('Evidence and equity','证据与公平'),t('Check data quality and justify a decision across groups.','检查数据质量，论证决策对不同群体的影响。'),[62,61,82,81]],
 [t('Faculty studio','高校教师工作坊'),t('Check citations, plan a class and redesign an assessment.','核实引用、备课并重新设计考核。'),[11,12,91,92]]]
 return head(t('Learning paths','学习路径'))+
 `<h3>${t('JobX · build a work sample','JobX · 按岗位准备作品')}</h3>
 <div class="job-menu">${Object.keys(jobs).map(key=>`<a href="#jobs-${key}">${roleName(key)} ${icon('right')}</a>`).join('')}</div>
 <h3>${t('Teaching paths','课堂路径')}</h3><p>${t('Each teaching path includes four kits. Faculty can schedule 24 workshop hours. Self-study estimates appear on each course.','每条课堂路径含四门试教课。教师可安排共 24 小时研讨。自主学习用时见各门课程。')}</p>`+group.map(([name,why,ids],i)=>`<details ${i===0?'open':''}><summary>${name}</summary><p>${why}</p>${ids.map(byId).map(row).join('')}</details>`).join('')
}
function about(){
 return head(t('Our approach','我们的教学理念'))+`<p class="lead">${t('What can a graduate still explain when the AI tool is closed?','关掉 AI 工具之后，毕业生还能独立解释什么？')}</p>
 <p>${t('The four wings of our X open like the pages of a book. Its rising orange wing marks a change of mind. In every session, learners record a judgment, work with a model and test its response. Their evidence shows how the exchange changed a design, a calculation or a decision. They defend the final choice themselves.','Education X 的四片蝶翼像展开的书页，向上舒展的橙色翅膀代表一次观念的转变。每节课，学生先独立判断，再与 AI 协作，核验输出，并用作品和证据说明自己修改了什么、为什么这样决定。')}</p>
 <h3>${t('100 designs, 20 pilot kits','100 门设计，20 门试教包')}</h3>
 <p>${t('Each of ten subject areas starts with two fully scripted pilot courses. The other 80 are outlines with learning outcomes, activities, an AI lab and assessment criteria. All await classroom evaluation. Challenges, labs and handouts are available in English and Chinese.','十个方向各有两门试教课程，提供逐课教案。其他 80 门包含目标、课堂活动、AI 实验和评分标准。所有课程均待课堂验证，挑战、实验与讲义均提供中英双语版本。')}</p>
 <p>${t('Our review draws on 56 public sources, including MIT OpenCourseWare, Harvard CS50, the University of Helsinki and UNESCO. The notes in each course explain which teaching methods informed the design. These organizations do not sponsor or endorse Education X.','研究参考了 56 个公开来源，包括 MIT OpenCourseWare、Harvard CS50、赫尔辛基大学和 UNESCO。每门课列出教学方法与出处。这些机构并未为本项目提供赞助或背书。')}</p>
 <p>${t('You may use and adapt our original materials for your own classes with credit to Education X. External resources keep their own terms. Worked examples are public, so change the inputs for graded assessments.','可以署名 Education X 在自己的课堂使用并改编原创材料。外部来源遵循各自条款。示范答案均可公开查看，正式评分时请更换题目数据。')}</p>
 <div class="buttons">${a('/Education-X.zip',icon('download')+t('All materials · ZIP','全部教材 · ZIP'),'primary')}${a('#universities',t('Plan a pilot','试教合作'))}</div>`
}
function privacy(){
 if(onDevice)return head(t('Privacy','隐私说明'))+t('This offline client keeps your progress in the current browser. Model requests go to local Ollama. Opening external research links needs an internet connection.','离线版把进度保存在当前浏览器。模型请求发给本机 Ollama。访问外部研究链接需要联网。')
 return head(t('Privacy','隐私说明'))+`<p>${t('Self-study notes, plans, ratings, projects, study time, bookmarks, language and feedback flags stay in this browser until you clear site data. We use no advertising cookies.','自学笔记、目标、自评、作品、用时、收藏、语言和反馈标记保存在此浏览器中，可清除站点数据删除。不使用广告 Cookie。')}</p>
 <p>${t('Joining a class does not submit a result. You may share completion and which of four steps took another try. The teacher sees counts. We use a random per-class receipt to prevent repeated submissions from this browser. Access expires after seven days. Room totals and receipt hashes are deleted on the next daily cleanup. Course-level counts are kept for 90 days. Keep teacher access on a private device.','加入课堂不会自动提交结果。你可以自愿提交通关情况与四个步骤中哪些发生过重试。教师看到汇总次数。系统为当前浏览器的本次课堂分配随机回执以防重复提交。七天后课堂失效，下次每日清理时删除课堂汇总与回执哈希。课程级运营统计保留 90 天。请在私人设备上管理课堂。')}</p>
 <p>${t('Cloudflare Workers AI may process teaching goals. Asking the AI tutor sends your question and course case to Workers AI. Running an AI lab sends the case, your note and the prior model reply to Workers AI. Your checks and decisions stay in this page unless you save them on your device or download them. Uncheck the save option to remove that device copy. Do not include student records, private data or unpublished research. We store counts by date and course, not your goal or the generated plan.','备课目标可能交给 Cloudflare Workers AI 处理。向 AI 导师提问时会发送问题和课程案例至 Workers AI。运行实验会将案例、本轮笔记和上一轮模型回答发送给 Workers AI。核验与决策记录只保留在当前页面，除非你选择保存到设备或下载。取消勾选即可移除本机保存的记录。请勿提供学生资料、私人信息或未发表研究。应用仅统计每日各课程次数，不保存目标和生成的计划。')}</p>
 <p>${t('Faculty review and optional trials are separate from private study. We keep reviewer applications and course reviews for up to 90 days, then remove them at daily cleanup. Adult volunteers can enter a course code, opt in to sharing progress, active time, quiz scores and feedback, and withdraw from the same device. We keep trial records for 90 days from entry. Notes and project drafts are excluded.','大纲评审和自愿试教有独立入口。教师申请及评审保留 90 天，到期后在每日清理时删除。成年人用单人码自愿参加试教，分享进度、活跃时长、测验得分和评价，可在原设备撤回。试教数据自参加起保留 90 天，笔记和作品草稿不上传。')}</p>
 <p>${t('Challenge progress, points and retries are stored in this browser. Drawings disappear on leaving the room. We use your institution, selected plan and work email only to respond to pilot requests. They are stored on Cloudflare D1 and scheduled for deletion after 90 days. Cloudflare processes connection information for delivery and rate limiting. This pilot is for adults.','挑战进度、积分与重试记录保留在本浏览器，离开课堂后画布笔迹会清除。院校、所选方案和工作邮箱仅用于回复试点咨询，存放在 Cloudflare D1，计划于 90 天后自动清理。Cloudflare 处理连接信息以提供服务和限制请求频率。试点面向成年人。')}</p>`
}
function universities(){
 const tiers=[
 ['educator',t('Educator','个人教师'),'199',t('One teacher. Editable subject templates, updates and group office hours.','一位教师，可编辑的学科模板、更新与集体答疑。')],
 ['department',t('Department','院系'),'4,900',t('Up to 30 educators. One local case, one faculty workshop and an adoption review.','至多 30 名教师，含一个本校案例、一次集体备课和一次复盘。')],
 ['campus',t('University','高校'),'19,500',t('Up to 200 educators. Four local cases, four workshops and two impact reviews.','至多 200 名教师，包括四个本校案例、四次工作坊和两次成效复盘。')]]
 return head(t('Run a faculty pilot','申请高校试点'))+`<p class="lead">${t('Pick one upcoming class. We’ll discuss how to adapt a case and check what students learned.','选一门即将开设的课程，一起讨论如何定制本校案例、检验学习成效。')}</p>
 <p class="tip">${t('The public materials are free to explore. Proposed annual support prices in USD are subject to an agreed scope. No payment is collected here.','公开教材可免费浏览。以下为年度支持服务的美元参考报价，具体交付以双方约定为准。网页不收款。')}</p>
 ${tiers.map(([,name,price,why])=>`<div class="section"><h3>${name} · $${price}</h3>${why}</div>`).join('')}
 <form id="inquiry"><fieldset>
 <label for="plan">${t('Plan of interest','意向方案')}</label><select id="plan" name="plan">${opts(tiers,'department')}</select>
 <label for="institution">${t('Institution or organization','院校或机构')}</label><input name="institution" id="institution" autocomplete="organization" minlength="2" maxlength="120" required>
 <label for="email">${t('Work email','工作邮箱')}</label><input type="email" id="email" autocomplete="email" name="email" maxlength="254" required>
 <input hidden name="website" tabindex="-1" autocomplete="off">
 <label class="ask"><input type="checkbox" name="consent" required> ${t('I agree to be contacted about this pilot. My details will be stored in Cloudflare D1 for up to 90 days plus the daily cleanup window.','我同意就试点事宜与我联系。资料保存在 Cloudflare D1，90 天后在下一次每日清理时删除。')}</label>
 <button type="submit" class="btn primary">${t('Request a pilot','提交试点申请')} ${icon('right')}</button>
 </fieldset><p class="error" role="alert"></p></form>`
}
const audiences=[['undergraduate',t('Undergraduates','本科生')],['graduate',t('Graduate students','研究生')],['faculty',t('University educators','高校教师')],['professional',t('Professionals','职场人士')]]
function planner(c){
 const draft=plannerDraft?.courseId===(c?.id??null)?plannerDraft:null
 const examples=[t('Help first-year students check AI-generated citations.','帮助新生核实 AI 生成的引文。'),t('Design a campus service with AI.','用 AI 设计校园服务。'),t('Redesign assessments for university classes.','帮助大学老师重新设计考核。')]
 return head(t('AI syllabus planner','AI 备课助手'))+`<p>${t('Set a goal and choose your audience. The planner selects courses from the library and builds a sequence of 90-minute sessions.','设定教学目标和受众，助手从课库中选课并编排每节 90 分钟的课程计划。')}</p>
 <form id="planner" data-id="${c?.id||''}"><fieldset>
 ${c?`<div class="inset">${t('Starting course','起始课程')} · <b>${title(c)}</b></div>`:''}
 <label for="goal">${t('What should learners be able to do?','学完后应该能做到什么？')}</label>
 <textarea name="goal" id="goal" minlength="2" maxlength="300" placeholder="${examples[0]}" required>${esc(draft?.goal??(c?t(c.question,c.questionZh):''))}</textarea>
 ${c?'':examples.map((s,i)=>`<button class="chip" type="button" data-example="${s}">${[t('Check citations','核实引文'),t('Design a service','服务设计'),t('Rethink assessment','重做考核')][i]}</button> `).join('')}
 <div class="split"><div><label for="audience">${t('Audience','受众')}</label><select id="audience" name="audience">${opts(audiences,draft?.audience||(c?.track===9?'faculty':'undergraduate'))}</select></div>
 <div><label for="weeks">${t('Duration','时长')}</label><select id="weeks" name="weeks">${opts([1,4,8,12].map(n=>[n,n+t(n===1?' session':' weeks',' 周')+' · '+n*1.5+t(' hours',' 小时')]),draft?.weeks||4)}</select></div></div>
 <p class="tip">${onDevice?t('Your teaching goal goes only to local Ollama. Without a model you will get a catalogue plan.','你的备课目标仅发往本机 Ollama，没有模型时按原始课纲排课。'):t('Your goal may be sent to Cloudflare Workers AI. Leave out private data. If AI is unavailable, you’ll get a plan based on the original course outlines.','目标可能交由 Cloudflare Workers AI 处理，请勿填写隐私信息。AI 不可用时将按原始课纲排课。')}</p>
 <button type="submit" class="btn primary">${icon('spark')}${t('Build my syllabus','生成教学计划')}</button></fieldset>
 <p role="status" class="note"></p><p role="alert" class="error"></p></form>`
}
function evidence(m){
 if(!m.opening)return ''
 const {scenario,task,key}=m.opening
 return '<details><summary>'+t('Original case & instructor check','原始案例与教师核对依据')+'</summary><p>'+esc(scenario)+'</p><h4>'+t('Student task','学生任务')+'</h4><p>'+esc(task)+'</p><h4>'+t('Instructor key','教师参考答案')+'</h4><p>'+esc(key)+'</p></details>'
}
function resultPage(){
 const {p,r}=lastPlan
 const audience=audiences.find(([key])=>key===p.audience)[1]
 return head(t('Your syllabus','你的教学计划'),audience+' · '+p.weeks+' × 90 min')+`<p class="lead">${esc(p.goal)}</p>
 <div class="buttons"><button id="download" class="btn primary">${icon('download')} ${t('Save syllabus','下载计划')}</button>${a('#planner'+(p.courseId?'-'+p.courseId:''),t('Revise goal','修改目标'))}</div>
 ${r.suggestion?`<div class="inset"><b>${t('AI teaching suggestion','AI 教学建议')}</b><p>${esc(r.suggestion)}</p><p class="tip">${t('Review this draft against the course materials before teaching.','授课前请结合原始材料复核 AI 草稿中的前提和数字。')}</p></div>`:`<p class="inset">${t('AI adaptation unavailable. This sequence uses matched course outlines.','AI 改编暂不可用，以下计划由课库检索和原始教案编排。')}</p>`}
 ${r.modules.map((m,i)=>`<div class="section"><h3>${code(m.id)} · ${title(m)}</h3>
 <p>${esc(m.outcome)}</p>
 ${evidence(m)}
 ${r.lessons.filter(x=>x.id===m.id).map(x=>`<p><b>${t('Session ','课次 ')}${i*4+x.session}</b> · ${esc(x.task)}</p>`).join('')}
 ${p.weeks>1?`<h4>${t('Final submission','成果作品')}</h4>${esc(m.artifact)}<details><summary>${t('Assessment','评分标准')}</summary>${list(m.rubric)}</details>`:''}
 <h4>${t('Required process evidence','过程证据')}</h4>${esc(m.native.evidence)}
 <div class="buttons">${labLink(m.id)}${a('#course-'+m.id,t('Open course','打开课程')+icon('right'))}</div></div>`).join('')}`
}
function download(){
 const {p,r}=lastPlan
 const text=['# Education X · '+p.goal,audiences.find(([k])=>k===p.audience)[1]+' · '+p.weeks+' × 90 min',r.suggestion?t('AI draft · Check against the original materials before teaching. ','AI 草稿 · 请先结合原始材料复核。')+r.suggestion:'Course outline sequence',...r.modules.flatMap((m,i)=>['## '+m.title+' / '+m.titleZh,m.outcome,...(m.opening?[m.opening.task]:[]),...r.lessons.filter(x=>x.id===m.id).map(x=>(i*4+x.session)+'. '+x.task),m.native.seed,...m.native.prompts,m.native.evidence,...(p.weeks>1?[m.lab,m.artifact,...m.rubric]:[]),location.origin+'/#lab-'+m.id,location.origin+'/#course-'+m.id])].join('\n\n')
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
 link.download='Education-X-syllabus.txt'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
async function get(url,params){
 const res=await fetch(url,params)
 if(!res.ok)throw new Error(String(res.status))
 return res.json()
}
const post=(key,p)=>get('/api/'+key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)})
function errorMessage(e){
 return e.message==='429'?t('Please wait a minute before trying again.','请求较多，请稍等一分钟重试。'):e.message==='400'?t('Check the information and try again.','请检查输入，重新提交。'):t('Could not connect. Please try again.','暂时无法连接，请重试。')
}
let stopPlayer
function cleanup(){
 if(stopPlayer){stopPlayer();stopPlayer=null;refreshProgress()}
 $('#playbar').replaceChildren()
 panel.classList.remove('playing')
}
function close(){
 cleanup()
 historyStack=[]
 view=''
 routeId++
 if(panel.open)panel.close()
 if(location.hash && location.hash!=='#courses')history.replaceState(null,'',location.pathname+location.search)
}
function navigate(hash,back=false){
 // A learner can click the hero before the catalogue request returns.
 // Preserve that destination and let the initial render open it once.
 if(pendingLibrary&&hash&&hash!=='#courses'){
  if(location.hash!==hash)history.replaceState(null,'',hash)
  $('#back').hidden=true
  body.innerHTML=`<p role="status">${t('Loading…','加载中…')}</p>`
  if(!panel.open)panel.showModal()
  return
 }
 if(['#pilot','#jobx','#top30'].includes(hash)||(hash.startsWith('#jobs-')&&Object.hasOwn(jobs,hash.slice(6)))){
   close()
   role=hash.startsWith('#jobs-')?hash.slice(6):''
   featured=hash==='#jobx'?20:hash==='#top30'?30:0
   pilot=hash==='#pilot';subject=-1;level='';search.value='';show=featured||20;render()
   $('#courses').scrollIntoView()
   return
 }
 if(!hash||hash==='#courses'){close();return}
 if(view&&!back&&hash!==view)historyStack.push(view)
 view=hash
 if(location.hash!==hash)history.replaceState(null,'',hash)
 route(hash)
}
async function route(hash){
 const key=hash.slice(1), [type,suffix,source]=key.split('-'),id=Number(suffix)
 if(onDevice&&['universities','classes','teach','host','join'].includes(type))return navigate('#study')
 const token=++routeId
 $('#back').hidden=!historyStack.length
 cleanup()
 const pages={play:async()=>player(await loadCourse(id),{t,esc,title,code,track,icon,bar:$('#playbar'),switchLanguage:()=>setLocale(!zh)}),lab:async()=>labPage(await loadCourse(id),{t,esc,title,code,head,icon,post}),paths:pathsPage,about,privacy,saved:savedPage,universities,planner:()=>planner(byId(id)),result:()=>lastPlan?resultPage():planner(),course:()=>coursePage(id)}
 const api={t,esc,title,track,art,code,byId,data,icon,post,loadCourse,head,navigate,bar:$('#playbar'),switchLanguage:()=>setLocale(!zh)}
 if(topIds.includes(id))pages.project=()=>projectPage(id)
 pages.study=()=>studyHome(api)
 pages.learn=()=>byId(id)?.study?studio(api,id,Number(source)):studyHome(api)
 for(const name of ['classes','teach','host','join'])pages[name]=()=>classroom(type,suffix,source,api)
 if(!Object.hasOwn(pages,type)||(['course','lab','play','teach'].includes(type)&&!byId(id))){close();return}
 body.innerHTML=`<p role="status">${t('Loading…','加载中…')}</p>`
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
 try{
  const html=await pages[type]()
  if(routeId!==token)return
  if(html?.mount){
   panel.classList.add('playing')
   body.replaceChildren(html.root)
   stopPlayer=html.mount()
  }else if(html instanceof Node)body.replaceChildren(html)
  else body.innerHTML=html
  $('#subject').focus({preventScroll:true})
 }catch{
  if(routeId===token)cleanup()
  if(routeId===token)body.innerHTML=`<p>${t('Unable to load course.','无法加载课程。')}</p><button class="btn" data-retry>${t('Try again','重试')}</button>`
 }
}
$('#close').onclick=close
$('#back').onclick=()=>navigate(historyStack.pop(),true)
panel.oncancel=e=>{e.preventDefault();close()}
panel.addEventListener('click',e=>{if(e.target===panel){
 const b=panel.getBoundingClientRect()
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()
}})
document.addEventListener('click',async e=>{
 const anchor=e.target.closest('a[href^="#"]')
 if(anchor&&!e.metaKey&&!e.ctrlKey){
  e.preventDefault()
  const hash=anchor.getAttribute('href')
  if(hash==='#courses'){close();$('#courses').scrollIntoView();return}
  navigate(hash);return
 }
 const btn=e.target.closest('button')
 if(!btn)return
 if(btn.hasAttribute('data-retry'))route(view)
 if(btn.hasAttribute('data-reset'))reset()
 if(btn.dataset.example)$('#goal').value=btn.dataset.example
 if(btn.id==='download')download()
 if(btn.dataset.save){
  const id=Number(btn.dataset.save)
  if(saved.has(id))saved.delete(id);else saved.add(id)
  write('saved',[...saved]);$('#number').textContent=saved.size||''
  $$('[data-save="'+id+'"]').forEach(b=>b.outerHTML=saveBtn(byId(id),b.classList.contains('btn')))
 }
 if(btn.dataset.feedback){
  const area=btn.parentElement,id=Number(view.split('-')[1])
  area.querySelectorAll('button').forEach(b=>b.disabled=true)
  try{
   await post('feedback',{courseId:id,event:btn.dataset.feedback})
   voted.add(id);write('voted',[...voted])
   area.textContent=t('Thank you for the feedback.','感谢反馈。')
  }catch(err){area.textContent=errorMessage(err)}
 }
})
body.addEventListener('submit',async e=>{
 e.preventDefault()
 const form=e.target,token=routeId,fields=form.querySelector('fieldset'),status=form.querySelector('[role=status]')
 const p=Object.fromEntries(new FormData(form))
 fields.disabled=true
 form.querySelector('[role=alert]').textContent=''
 try{
  if(form.id==='planner'){
   p.weeks=Number(p.weeks)
   p.courseId=Number(form.dataset.id)||null
   p.lang=t('en','zh')
   status.textContent=t('Matching courses and adapting activities…','正在匹配课程并改编教学活动…')
   const r=await post('plan',p)
   if(token!==routeId)return
   plannerDraft=p;lastPlan={p,r};navigate('#result')
  }else if(form.id==='inquiry'){
   p.consent=p.consent==='on'
   await post('inquiry',p)
   if(token!==routeId)return
   body.innerHTML=head(t('Request received','申请已收到'))+`<p>${t('Your pilot request is saved for review. No payment has been taken.','已记录你的试点申请，等待团队审核。未收取任何费用。')}</p>${a('#courses',t('Browse courses','浏览课程'))}`
   panel.scrollTop=0
  }
 }catch(err){
  if(status)status.textContent=''
  form.querySelector('[role=alert]').textContent=errorMessage(err)
  fields.disabled=false
 }
})
window.addEventListener('hashchange',()=>navigate(location.hash))
try{
 data=await get('/library.json')
 pendingLibrary=false
 data.sort((a,b)=>(first.includes(a.id)?first.indexOf(a.id):a.id+100)-(first.includes(b.id)?first.indexOf(b.id):b.id+100))
 render();navigate(location.hash)
}catch{
 pendingLibrary=false
 if(panel.open)close()
 $('#grid').innerHTML=`<div class="empty">${t('Library unavailable.','课库加载失败。')} ${a('/',t('Try again','重试'))}</div>`
}
