const $=s=>document.querySelector(s),esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const ids=Object.keys(catalog), labels=['先试一题','看懂原理','动手练习','独立测验','作品与 AI 评测','换个场景']
let c,s,step=0,frame=0,timer,paused=true
const menu=$('#courses'),body=$('article')
menu.innerHTML=ids.map(k=>`<option value="${k}">${k}　${esc(catalog[k].title)}</option>`).join('')
menu.onchange=()=>location.hash=menu.value
function save(){
 try{localStorage.setItem('edux-lesson-2-'+c.id,JSON.stringify(s))}catch{$('#local').textContent='浏览器不能保存，请先导出作品。'}
 progress()
}
function progress(){
 const flags=[s.firstShown,s.frames.length===3,s.game===true,s.quiz.every(x=>x===true),!!s.filed,!!s.laterShown]
 $('#progress').innerHTML='已练习 '+flags.filter(Boolean).length+' / 6 个环节<progress max="6" value="'+flags.filter(Boolean).length+'"></progress>'
 document.querySelectorAll('nav b').forEach((b,i)=>b.textContent=flags[i]?'✓':i+1)
}
function start(){
 c=catalog[location.hash.slice(1)]||catalog.B01
 s={frames:[],quiz:[null,null,null],order:[],draft:{},draw:Math.floor(Math.random()*8),drill:0}
 try{Object.assign(s,JSON.parse(localStorage.getItem('edux-lesson-2-'+c.id)||'{}'))}catch{}
 menu.value=c.id;document.title=c.title+' · Education X'
 $('h1').textContent=c.title;$('#meta').textContent=c.id+'　/　'+c.tag
 $('#back').href='/native#'+c.id
 $('#resources').innerHTML=`<a href="/native#${c.id}">← 返回课程目录</a>`+(c.old?`<a href="/skills?classic=1#${c.old}">原课资料与评审 ↗</a>`:'')+(c.id==='H02'?'<a href="/?lang=zh#learn-1">校园服务台十关练习 ↗</a>':'')
 $('nav').innerHTML=labels.map((l,i)=>`<button data-step="${i}"><b></b>${l}</button>`).join('')
 $('nav').onclick=e=>{let t=e.target.closest('button');if(t)show(+t.dataset.step)}
 show(s.at||0)
}
function show(i){
 clearInterval(timer);step=s.at=i;paused=true
 $('#crumb').textContent='0'+(i+1)+'　/　06　　 '+labels[i]
 document.querySelectorAll('nav button').forEach((el,k)=>{el.setAttribute('aria-current',k===i);if(k===i)$('nav').scrollLeft=el.offsetLeft-$('nav').offsetLeft-8})
 $('footer').innerHTML=(i?'<button id="prev">← 上一步</button>':'<span></span>')+(i<5?`<button class="go" id="next">${labels[i+1]} →</button>`:'<button id="next" class="go">回到课程目录 →</button>')
 if(i)$('#prev').onclick=()=>show(i-1)
 $('#next').onclick=()=>{if(i<5)show(i+1);else location.href='/native#'+c.id}
 ;[intro,explain,practice,quiz,work,later][i]()
 save();window.scrollTo(0,0)
}
const illustration=`<svg viewBox="0 0 182 128" aria-hidden="true"><circle cx="91" cy="65" r="59" fill="#cddff9"/><circle cx="145" cy="23" r="17" fill="#ffcc6b"/><g transform="rotate(-9 77 67)"><rect x="34" y="15" width="91" height="104" rx="9" fill="#224b60"/><rect x="39" y="19" width="81" height="94" rx="6" fill="white"/><rect x="59" y="11" width="40" height="14" rx="5" fill="#65c49d"/><path d="M51 42H105M51 56H92M51 70H105M51 85H74" stroke="#91b6d1" stroke-width="5" stroke-linecap="round"/></g><path d="M137 89l25 24" stroke="#163f52" stroke-width="12" stroke-linecap="round"/><circle cx="119" cy="71" r="26" stroke="#163f52" fill="#d3f4ed" stroke-width="6"/><text x="119" y="82" font-size="32" font-weight="bold" fill="#146550" text-anchor="middle">?</text></svg>`
function story(){return `<div class="hero">${illustration}<div><span class="k">${c.notice?'学校通知':'课堂案例 · 模拟'}</span><p>${esc(c.notice||c.case)}</p></div></div>`}
function area(key,label,placeholder,max=1400){
 return `<label><strong>${label}</strong><textarea name="${key}" maxlength="${max}" placeholder="${esc(placeholder)}">${esc(s.draft[key])}</textarea></label>`
}
body.oninput=e=>{const t=e.target;if(t.tagName==='TEXTAREA'){s.draft[t.name]=t.value;if(t.name==='work'){s.filed=false;$('#review').textContent='';$('#filed').textContent=''}save()}}
function intro(){
 body.innerHTML='<h2>'+esc(c.notice?c.case:c.scenes?'先读故事，再做一个决定':c.goal)+'</h2>'+story()
 if(c.id==='H02'){
 body.innerHTML+='<p>如果你在现场，会怎么回复小林？</p>'+['对，报名结束就说明 12 个名额都满了。','只能确定报名结束了。还不知道报了几个人，我帮你问问负责人。','肯定还有空位，你直接过来就行。'].map((t,k)=>`<button class="opt" data-k="${k}"><b>${'ABC'[k]}</b>${t}</button>`).join('')+'<div class="result" role="status"></div>'
 body.querySelectorAll('button').forEach((b,k)=>b.onclick=()=>{s.firstShown=true;s.firstChoice??=k;body.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));feedback(k===1,['通知只写了最多能来多少人，没有写已经报了多少人。','说得清楚。即使只报了 8 人，到了规定时间，报名也会关闭。','通知没有说还有空位，也没有说允许旁听。'][k]);save()})
 }else{
 body.innerHTML+=area('first',c.scenes?esc(c.scenes[0][4]):'你会怎么做？',c.scenes?'我会先……因为题目里说……':c.intro)+'<button class="go" id="submit">对照思路</button><div class="result" role="status"></div>'
 $('#submit').onclick=()=>{if(!s.draft.first?.trim())return feedback(false,'先用自己的话写一句，再看参考。');s.firstShown=true;s.original??=s.draft.first;feedback(true,c.scenes?c.scenes[0][1]+'。'+c.scenes[0][3]:c.answer);save()}
 }
}
function feedback(ok,msg){let box=$('.result');box.className='result'+(ok?'':' wrong');box.textContent=msg}
function scenes(){return c.scenes||[['看情境',c.goal,'',c.case],['动手试',c.intro,'',c.intro],['查证据',c.out,'',c.answer]]}
function explain(){
 frame=0
 body.innerHTML='<h2>'+esc(c.goal)+'</h2><p>'+esc(c.notice||c.case)+'</p><div class="track">'+scenes().map((x,i)=>`<button data-f="${i}">${i+1} · ${esc(x[0])}</button>`).join('')+'</div><div class="board"></div><div class="row"><button id="play">▶ 连续播放</button><button id="advance">下一幕 →</button></div><div id="why"></div><details><summary>跟着做一遍</summary><p>'+esc(c.lab)+'</p></details>'
 const render=()=>{
 const sc=scenes()[frame],names=scenes().map(x=>x[0])
 if(!s.frames.includes(frame))s.frames.push(frame)
 document.querySelectorAll('.track button').forEach((b,i)=>b.className=i===frame?'on':'')
 const counts=c.id==='H02'?[12,8,12]:null
 const art=counts?Array.from({length:12},(_,i)=>`<circle cx="${85+i%6*57}" cy="${45+Math.floor(i/6)*52}" r="19" stroke="#246353" stroke-dasharray="${i<counts[frame]?0:4}" fill="${frame===1&&i<8?'#178369':'#fff'}"/>`).join('')+`<text x="228" y="148" text-anchor="middle" fill="#19433f">${['最多坐 12 人，不知道来了多少人','假设只报了 8 人，截止后也不能再报名','先问负责人，不能自己把座位填满'][frame]}</text>`:
 `<path d="M74 76H370" stroke="#9abeb1" stroke-dasharray="6 6" stroke-width="3"/>${names.map((n,i)=>`<g><circle cx="${74+i*143}" cy="76" r="27" fill="${i===frame?'#0e6255':'white'}"/><text text-anchor="middle" x="${74+i*143}" y="83" fill="${i===frame?'white':'#0e6255'}" font-size="20">${i+1}</text><text x="${74+i*143}" y="132" text-anchor="middle" fill="#12473f" font-size="15">${esc(n)}</text></g>`).join('')}<g class="packet"><rect x="56" y="11" width="36" height="25" rx="5" fill="#f9bf58"/><path d="M64 20h19m-19 7h12" stroke="#755522" stroke-width="2"/></g><circle class="mark" cx="389" cy="54" r="9" fill="#0ca985"/>`
 const demo=c.scenes&&!counts?`<div class="film"><span class="bubble">${esc(sc[2])}</span><span class="stamp">先想一想</span><span class="bubble good">${esc(sc[1])}</span></div>`:'' 
 $('.board').innerHTML=`${demo}<svg viewBox="0 0 450 165" aria-label="第${frame+1}幕：${esc(sc[0])}" role="img">${art}</svg><h3>${esc(sc[4]||sc[0])}</h3><p>${esc(sc[3])}</p>`
 $('#why').innerHTML=sc[2]?`<div class="compare"><div><small>容易犯的错</small><br>${esc(sc[2])}</div><div><small>可以这样做</small><br><strong>${esc(sc[1])}</strong></div></div>`:''
 $('#advance').textContent=frame===2?'从头再看':'下一幕 →'
 $('.board').dataset.pause=paused;save()
 }
 const play=()=>{paused=!paused;clearInterval(timer);$('#play').textContent=paused?'▶ 连续播放':'Ⅱ 暂停';$('.board').dataset.pause=paused;if(!paused)timer=setInterval(()=>{frame=(frame+1)%3;render()},8500)}
 $('#play').onclick=play;$('#advance').onclick=()=>{frame=(frame+1)%3;render()}
 document.querySelectorAll('.track button').forEach((b,k)=>b.onclick=()=>{frame=k;render()})
 render();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)play()
}
function practice(){
 body.innerHTML='<h2>把三步做法排好顺序</h2><p>先读情境，再按你打算动手的顺序点选。这里练的是本课示范的一条路线。</p>'+story()+'<div id="sort"></div><div class="row"><button id="reset">重新排</button><button id="check" class="go">检查顺序</button></div><div class="result" role="status"></div><h3>现在轮到你</h3><p>'+esc(c.lab)+'</p><div id="drill"></div>'
 let order=[],seq=[[2,0,1],[1,2,0],[1,0,2],[2,1,0]][s.draw%4]
 const draw=()=>{
 $('#sort').innerHTML=seq.map(k=>`<button class="opt" aria-pressed="${order.includes(k)}"><b>${order.includes(k)?order.indexOf(k)+1:'○'}</b>${esc(scenes()[k][1])}</button>`).join('')
 document.querySelectorAll('#sort button').forEach((b,j)=>b.onclick=()=>{let k=seq[j];order=order.includes(k)?order.filter(x=>x!==k):order.concat(k);draw()})
 $('#check').disabled=order.length!==3}
 $('#reset').onclick=()=>{order=[];seq=seq.slice(1).concat(seq[0]);draw();feedback(true,'')}
 $('#check').onclick=()=>{let z=order.findIndex((x,k)=>x!==k);s.game=z<0;feedback(s.game,s.game?'完成了。再换一个条件，看看这套做法还适不适用。':'再看第 '+(z+1)+' 步。'+scenes()[z][3]);save()};draw()
 if(!c.deck){$('#drill').innerHTML=area('attempt','记录你的做法',c.prompt);return}
 const names=['圈出事实','判断一','判断二','判断三','修正建议','故意试错','换人操作','核对标准一','核对标准二','换个行业']
 function drill(){
 const k=s.drill,[scene,question,error,hint,ref,act,change,check,peer,redo]=c.deck[k]
 $('#drill').innerHTML=`<label>加练　<select id="pick">${names.map((x,i)=>`<option value="${i}" ${k===i?'selected':''}>${i+1} · ${x}</option>`).join('')}</select></label><div class="box">${esc(scene)}</div>${area('ex'+k,esc(question),'写下理由或计算过程')}<details><summary>需要一点提示</summary><p>${esc(hint)}</p><p>${esc(error)}</p></details><details><summary>参考思路与自查</summary><p>${esc(ref)}</p><p>${esc(check)}</p></details><details><summary>再难一点</summary>${[act,change,peer,redo].map(t=>'<p>'+esc(t)+'</p>').join('')}</details>`
 $('#pick').onchange=e=>{s.drill=Number(e.target.value);drill();save()}
 }
 drill()
}
function quiz(){
 if(!c.scenes){body.innerHTML='<h2>'+esc(c.job)+'</h2><p>'+esc(c.exam[0])+'</p>'+area('exam','你怎么判断？','试着给出理由。')+'<button class="go" id="check">看讲评</button><div class="result"></div>';$('#check').onclick=()=>{if(!s.draft.exam?.trim())return feedback(false,'请先写出你的判断。');s.quiz=[true,true,true];save();feedback(true,'参考思路　'+c.exam[1]+'\n常见误解　'+c.exam[2])};return}
 let k=s.quiz.indexOf(null);if(k<0)k=0
 function ask(){
 const q=c.scenes[k],options=[1,2];if((s.draw+k)%2)options.reverse()
 body.innerHTML='<small>第 '+(k+1)+' / 3 题　·　已答对 '+s.quiz.filter(Boolean).length+' 题</small><h2>'+esc(q[4])+'</h2>'+story()+options.map((v,i)=>`<button class="opt"><b>${'AB'[i]}</b>${esc(q[v])}</button>`).join('')+'<div class="result" aria-live="polite"></div><div class="row"><button id="other">换一题</button><button id="retry">重新测验</button></div>'
 body.querySelectorAll('.opt').forEach((b,i)=>b.onclick=()=>{
 const ok=options[i]===1;s.quiz[k]=ok;s.initialQuiz??={};s.initialQuiz[k]??=ok
 body.querySelectorAll('.opt').forEach(x=>x.setAttribute('aria-pressed',x===b))
 feedback(ok,(ok?'答对了。':'再想想。')+q[3]+(s.quiz.every(Boolean)?'\n三题全部答对，可以开始做作品了。':''));$('article small').textContent='第 '+(k+1)+' / 3 题　·　已答对 '+s.quiz.filter(Boolean).length+' 题';save()})
 $('#other').onclick=()=>{k=(k+1)%3;ask()}
 $('#retry').onclick=()=>{s.draw++;s.quiz=[null,null,null];k=0;save();ask()}
 }
 ask()
}
function work(){
 const key=c.id,st=s
 body.innerHTML='<h2>'+esc(c.out)+'</h2><p>'+esc(c.old?c.lab:c.task)+'</p><div class="box">'+esc(c.old?c.intro:c.lab)+'</div><h3>检查作品的两条标准</h3><ol><li>'+esc(c.a)+'</li><li>'+esc(c.b)+'</li></ol>'+area('work','作品摘要与证据','我做了什么？\n第一条的记录或数字……\n第二条的记录或数字……\n我在哪一步失败了？后来怎么改的？')+`
 <div class="row"><button id="file">本机归档</button><button id="export">导出学习记录 ↓</button><span id="filed">${s.filed?'已在本机归档':''}</span></div>
 <h3>请 AI 按这两条标准评阅</h3><p>每条 0–2 分。没有证据得 0 分，有尝试但缺记录或未达标得 1 分，有具体达标记录得 2 分。AI 只看文字，不能验证附件、实际成交或客户意见。</p>
 <label><input id="agree" type="checkbox"> 我已去除私人信息，同意仅将这份摘要与本课要求交给 Cloudflare Workers AI。</label>
 <p><button id="ai" class="go">请求 AI 评测</button></p><div class="result" id="review" role="status"></div><details><summary>查看历次评语</summary><div id="past"></div></details>`
 function past(){if(key===c.id&&step===4)$('#past').textContent=(st.reviews||[]).map(r=>r.date+'　'+r.text).join('\n')||'还没有 AI 评语。'}
 past()
 if(s.reviews?.at(-1)?.work===s.draft.work&&s.draft.work)$('#review').textContent=s.reviews.at(-1).text
 $('#file').onclick=()=>{s.filed=!!s.draft.work?.trim();if(s.filed)s.date=Date.now();$('#filed').textContent=s.filed?'已在本机归档，尚未由教师验收':'请先写下作品摘要';save()}
 $('#export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({course:c.title,requirements:[c.a,c.b],record:s},null,2)],{type:'application/json'}));a.download='EducationX-'+key+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
 $('#ai').onclick=async()=>{
 const result=$('#review'),btn=$('#ai'),text=s.draft.work?.trim()
 if(!text||text.length<20){result.textContent='至少写 20 个字，说明你做了什么和实测结果。';return}
 if(!$('#agree').checked){result.textContent='请先检查摘要并确认同意发送。';return}
 btn.disabled=true;result.textContent='AI 正在按两条标准阅读你的摘要…'
 try{
 const res=await fetch('/api/studio-review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:key,work:text})})
 const r=await res.json()
 if(!res.ok||!r.feedback){result.textContent=({limit:'今日全站 AI 额度已用完。',rate:'请求较多，请稍后再试。',redact:'请先移除电话、邮箱或长串号码。'})[r.error]||'AI 暂不可用，尚未评分。';return}
 ;(st.reviews??=[]).push({date:new Date().toISOString(),text:r.feedback,work:text})
 if(s===st){save();past();result.textContent=s.draft.work.trim()===text?r.feedback:'摘要已修改，上一版评语在历史记录中。'}
 else localStorage.setItem('edux-lesson-2-'+key,JSON.stringify(st))
 }catch{result.textContent='本次没有收到 AI 评分，请保留作品并稍后重试。'}finally{btn.disabled=false}
 }
}
function later(){
 body.innerHTML='<h2>换个场景，你还会这样做吗？</h2><p>'+(s.date?'建议在 '+new Date(s.date+604800000).toLocaleDateString('zh-CN')+' 独立重试。':'建议先归档作品，一周后再来。现在也可以试做。')+'</p><div class="box">'+esc(c.change)+'</div>'+area('later','你的回答','哪条原则还适用？这次需要重新确认什么？')+'<button class="go" id="compare">查看参考</button><div class="result"></div><details><summary>回顾第一次判断</summary><p>'+esc(s.original||s.draft.first||(s.firstChoice!==undefined?'首次选择 '+'ABC'[s.firstChoice]:'尚未记录'))+'</p></details>'
 $('#compare').onclick=()=>{if(!s.draft.later?.trim())return feedback(false,'请先试着写一句话。');s.laterShown=true;s.recall=Date.now();save();feedback(true,c.old&&!c.scenes?'回到本课目标，检查是否仍然做到「'+c.goal+'」。再找出新情境中改变的条件。':c.answer)}
 if(c.deck){
 const titles=['场景','要做的事','常见误解','提示','参考思路','实际操作','条件变化','自查','给同伴的问题','独立重做']
 body.insertAdjacentHTML('beforeend','<details><summary>练习设计记录 · 100 次自动修订</summary><p>按 10 项练习逐轮补充材料并检查结构。这里记录内容变更，不代表学生试教或学习效果。</p><ol>'+Array.from({length:100},(_,i)=>'<li>练习 '+(i%10+1)+' · '+titles[Math.floor(i/10)]+'　'+esc(c.deck[i%10][Math.floor(i/10)])+'</li>').join('')+'</ol></details>')
 }
}
window.onhashchange=start;start()
