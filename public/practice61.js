// The audit uses the fixed Bay log, independent of any edited chart in the studio.
const routes = [
 {key:'hill',name:'Hill',boarded:450,missed:50,min:9,max:15},
 {key:'dock',name:'Dock',boarded:270,missed:90,min:13,max:20}
].map(r=>({...r,total:r.boarded+r.missed,rate:100*r.missed/(r.boarded+r.missed)}))
const [hill,dock]=routes
const gap=dock.rate-hill.rate
const ratio=dock.rate/hill.rate
const integer=(value,min,max)=>/^\d+$/.test(String(value)) && +value>=min && +value<=max

export function audit61(a){
 const base=+a.base
 const valid={
  hill:integer(a.hill,hill.total,hill.total),
  dock:integer(a.dock,dock.total,dock.total),
  base:integer(a.base,0,0),
  gap:integer(a.gap,gap,gap),
  route:a.route===dock.name,
  rain:a.rain==='observed',
  future:routes.every(r=>integer(a['next'+r.name],r.min,r.max)) && +a.nextHill>+a.nextDock
 }
 const lengths=integer(a.base,0,9)?routes.map(r=>r.rate-base):[]
 return {valid,ok:Object.values(valid).every(Boolean),lengths,
  multiple:lengths.length?Number((lengths[1]/lengths[0]).toFixed(2)):null}
}

function report(a,t){
 const cells=routes.flatMap(r=>[
  r.missed+' / ('+r.boarded+' + '+r.missed+') = '+r.missed+'/'+r.total,
  r.rate+'% · '+t('Next morning scenario, ','明早情境 ')+r.min+'–'+r.max+t(' misses. Rate unknown.',' 人次未上车，比例未知。'),
  r===hill?t('Track Hill as a comparison.','同步记录 Hill 作对照。'):t('Trial one extra 08:00 bus. Recheck both rates after five mornings.','早八试加一班车，五天后复查两线未上车率。')
 ])
 const notes=[
  t('Bay simulated log · Five mornings at 08:00 · Missed boardings by route','模拟 Bay 观察表 · 五天早八 · 两线未上车情况'),
  ...routes.map((r,i)=>r.name+' · '+t('boarded ','上车 ')+r.boarded+t(', missed / attempts ', ' 人次，未上车人次 / 全部尝试人次 ')+cells[i*3]+' = '+r.rate+'%'),
  t('Dock had 40 more missed attempts and a rate 15 percentage points higher. With bars starting at 0%, Dock is 2.5 times as long as Hill (150% higher rate).','Dock 多 40 人次未上车，未上车率高 15 个百分点。从 0% 起画条形，Dock 的长度是 Hill 的 2.5 倍，未上车率相对高 150%。'),
  t('AI correction · Dock peaked at 26 misses on day 4, when rain was recorded. Repeat attempts are possible. No rider IDs or comparable dry-day controls establish how many people were affected or why.','修正 AI 图注 · Dock 第四天未上车 26 人次，达到峰值，当天有降雨记录。可能重复尝试，无身份标识，无法确认独立人数。缺少可比的无雨对照，不能归因于雨。'),
  t('Possible next morning only · Misses','仅为明早的一种可能 · 未上车人次')+' Hill '+a.nextHill+' (9–15) > Dock '+a.nextDock+' (13–20). '+t('No attempt totals for tomorrow, so no rate ranking.','缺少明早尝试总数，无法比较未上车率。'),
  t('Dock had the higher observed rate. ','实测未上车率以 Dock 较高。')+cells[5]+' '+cells[2]
 ]
 return {cells,text:notes.join('\n')}
}

export function mount(host,{t,esc,append,put}){
 const input=(key,label)=>`<input type="text" inputmode="numeric" maxlength="4" data-a61="${key}" aria-label="${esc(label)}" aria-describedby="note61-${key}">`
 const feedback=key=>`<div id="note61-${key}" role="status" aria-atomic="true"></div>`
 const slider=(key,label,min,max,value)=>`<label>${label}<input data-a61="${key}" type="range" min="${min}" max="${max}" value="${value}"></label>`
 const choose=(key,label,choices)=>`<label>${label}<select data-a61="${key}"><option value="">${t('Choose…','请选择…')}</option>${choices.map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join('')}</select></label>${feedback(key)}`
 host.innerHTML=`<section class="audit61">
 <h4>1 · ${t('Reconstruct all attempts','还原尝试总人次')}</h4>
 <table><caption>${t('Original Bay simulation · five mornings at 08:00. Edits to the drawing studio do not change this log.','Bay 原始模拟记录 · 五天早八。作图区的修改不影响本表。')}</caption>
 <thead><tr>${[t('Route','线路'),t('Boarded','上车'),t('Missed','未上车'),t('Attempts','尝试总数')].map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead>
 <tbody>${routes.map(r=>`<tr><th scope="row">${r.name}</th><td>${r.boarded}</td><td>${r.missed}</td><td>${input(r.key,r.name+t(' total attempts',' 尝试总人次'))}</td></tr>`).join('')}</tbody></table>
 ${feedback('hill')}${feedback('dock')}
 <h4>2 · ${t('Repair the clipped scale','修复截断的刻度')}</h4>
 ${slider('base',t('Move the bar origin until the lengths match the rate ratio. Ceiling 30%.','移动条形起点，让长度之比符合真实比率之比。上限 30%。'),0,9,8)}
 <div class="length61" aria-hidden="true">${routes.map(r=>`<b>${r.name}</b><svg viewBox="0 0 300 15" preserveAspectRatio="none"><rect width="300" height="15" fill="var(--wash)"/><rect data-bar61="${r.key}" height="15" fill="currentColor"/></svg><b>${r.rate}%</b>`).join('')}</div>
 ${feedback('base')}
 <label>${t('Dock minus Hill in percentage points','Dock 比 Hill 高几个百分点')}${input('gap',t('Gap in percentage points','百分点差'))}</label>${feedback('gap')}
 ${choose('route',t('Which route had the higher observed failure rate?','按实测未上车率，优先在哪条线试车？'),[['Hill','Hill'],['Dock','Dock']])}
 <h4>3 · ${t('Check the AI claim','核查 AI 断言')}</h4>
 <p>${t('“Dock lost 40 more students because of rain.” Daily Dock misses were 13, 15, 17, 26 and 19. Rain was noted on day 4. No rider IDs.','“雨使 Dock 多流失了 40 名学生。”Dock 逐日未上车 13、15、17、26、19 人次，第四天记录到降雨。没有乘客身份标识。')}</p>
 ${choose('rain',t('What can the log establish?','记录能证实什么？'),[
 ['cause',t('Rain caused 26 misses','降雨导致 26 人次未上车')],
 ['observed',t('Day 4 peak of 26 misses coincided with rain','第四天峰值为 26 人次，当天有雨')],
 ['people',t('40 additional students were stranded','额外滞留 40 名学生')]])}
 <p>${t('Separate forecast · Show that Hill could have more missed attempts tomorrow. Move both sliders within the possible ranges.','独立的明早情境 · 调节范围内的两个数，举例说明 Hill 未上车人次可能反超。')}</p>
 <div class="ranges61">${routes.map((r,i)=>slider('next'+r.name,r.name+t(' misses ',' 未上车人次 ')+r.min+'–'+r.max,r.min,r.max,i?r.max:r.min)).join('')}</div>
 ${feedback('future')}
 <div data-preview61 hidden></div>
 <button type="button" class="btn primary" data-write61 disabled>${t('Fill empty cells and append to draft','填入工作表空格并追加至草稿')}</button>
 ${feedback('save')}
 </section>`
 const root=host.querySelector('.audit61')
 const controls=Object.fromEntries([...root.querySelectorAll('[data-a61]')].map(el=>[el.dataset.a61,el]))
 const write=root.querySelector('[data-write61]'), preview=root.querySelector('[data-preview61]')
 const set=(el,text)=>{if(el.textContent!==text)el.textContent=text}
 const note=(k,text)=>set(root.querySelector('#note61-'+k),text)
 let saved=''
 function update(){
  const a=Object.fromEntries(Object.entries(controls).map(([k,v])=>[k,v.value]))
  const {valid,ok,lengths,multiple}=audit61(a)
  for(const [i,r] of routes.entries()){
   const k=r.key
   controls[k].setAttribute('aria-invalid',String(!!a[k]&&!valid[k]))
   note(k,!a[k]?'':r.name+' · '+(valid[k]?r.missed+' ÷ ('+r.boarded+' + '+r.missed+') = '+r.rate+'%':
    +a[k]===r.boarded?t('That counts boardings alone. Include missed attempts too.','仅计了上车人次，分母还要加未上车人次。'):t('Add boarded and missed attempts on this route. Enter a whole number.','将本线上车和未上车人次相加，填整数。')))
   root.querySelector('[data-bar61='+k+']').setAttribute('width',String(300*lengths[i]/(30-a.base)))
  }
  controls.base.setAttribute('aria-valuetext',a.base+'%')
  note('base',t('Origin ','起点 ')+a.base+'% · Hill 10% / Dock 25% · '+t('Visible lengths in points','可见长度按百分点计')+' '+lengths[0]+' / '+lengths[1]+' · Dock ÷ Hill ≈ '+multiple+'×. '+(valid.base?t('Zero preserves the rate ratio.','从零起保留比率之比。'):t('Clipping exaggerates the 2.5× ratio.','截断放大了真实的 2.5 倍关系。')))
  controls.gap.setAttribute('aria-invalid',String(!!a.gap&&!valid.gap))
  note('gap',!a.gap?'':valid.gap?t('Correct. The gap is 15 points. Relative to Hill the increase is 150%.','正确。相差 15 个百分点，相对 Hill 高 150%。'):t('Subtract the two printed percentages. Division gives a ratio.','将两个标注的百分数相减。相除得到倍数。'))
  note('route',!a.route?'':valid.route?t('Dock had fewer attempts but a higher failure rate.','Dock 尝试较少，未上车率却更高。'):t('Hill had more attempts. Compare the two rates instead.','Hill 尝试更多，请比较未上车率。'))
  note('rain',!a.rain?'':valid.rain?t('A shared date supports an observation. Compare similar dry and wet mornings before attributing a cause.','记录说明两者同日出现。归因前还需比较条件相近的雨天与晴天。'):a.rain==='people'?t('90 − 50 counts missed attempts. Riders can repeat.','90 − 50 是未上车人次差，同一人可能反复尝试。'):t('The log cannot tell what would have happened without rain.','日志无法说明假如没有降雨会发生什么。'))
  note('future','Hill '+a.nextHill+' · Dock '+a.nextDock+' · '+(valid.future?t('Reversal possible. Tomorrow’s attempt totals are unknown.','可以反超。明早尝试总数未知。'):a.nextHill===a.nextDock?t('A tie. Find a strict reversal.','两线相同，试着让 Hill 严格超过 Dock。'):t('Dock still leads. Explore the overlap from 13 to 15.','Dock 仍较多，试试 13 至 15 的重叠区间。')))
  const result=ok?report(a,t):null
  preview.hidden=!ok
  set(preview,result?.text||'')
  write.disabled=!ok||saved===result.text
  note('save',!ok?t('Complete all checks to preview your evidence.','完成全部核查后可预览证据。'):write.disabled?t('Added to draft. Existing cells were preserved.','已追加到草稿，保留了原有单元格。'):t('Checks passed. Review the text before adding.','核查通过。追加前请复核上方文字。'))
  return result
 }
 for(const type of ['input','change'])root.addEventListener(type,e=>{e.stopPropagation();update()})
 root.addEventListener('click',e=>{
  e.stopPropagation()
  if(!e.target.closest('[data-write61]'))return
  const result=update()
  if(!result||write.disabled)return
  if(append(result.text)===false){
   note('save',t('Shorten the draft and try again. No cells were changed.','请精简草稿后重试。工作表未改变。'))
   return
  }
  result.cells.forEach((v,i)=>put(i,v))
  saved=result.text
  update()
 })
 update()
}
