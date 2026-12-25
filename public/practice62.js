// The immutable import is shared by the replay and the independent unit audit.
const raw = [
 ['A','1.2','kg'], ['B','800','g'], ['B','800','g'], ['C','0','kg'],
 ['D','450',''], ['E','',''], ['F','0.5','kg']
].map(([id,value,unit],i)=>Object.freeze({row:i+1,id,value,unit}))
const tickets = [...new Set(raw.map(r=>r.id))]
const ai = {retry:'delete',scale:'1000',unit:'kg',blank:'zero'}

function total(rows) {
 const used = rows.filter(r=>r.grams!==null)
 return {count:used.length,grams:used.length ? used.reduce((n,r)=>n+r.grams,0) : null}
}

// Independent path. Read original units and evidence, group before scaling.
// No recipe decisions, ledger values or replay totals enter this calculation.
function audit() {
 const measured = raw.filter(r=>r.row!==3 && r.value!=='')
 const kg = measured.filter(r=>r.unit==='kg').map(r=>Number(r.value))
 const g = measured.filter(r=>r.unit==='g'||r.row===5).map(r=>Number(r.value))
 const kgGrams = Math.round(kg.reduce((a,b)=>a+b,0)*1000)
 const gGrams = g.reduce((a,b)=>a+b,0)
 return {count:measured.length,grams:kgGrams+gGrams,kgGrams,gGrams,
  formula:'('+kg.join(' + ')+') × 1000 + ('+g.join(' + ')+') = '+kgGrams+' + '+gGrams+' = '+(kgGrams+gGrams)+' g'}
}

export function replay({retry,scale,unit,blank}) {
 const bulk = raw.map(r=>{
  if(r.row===3 && retry!=='both') return {...r,grams:null,status:retry}
  if(r.value==='') return {...r,grams:blank==='zero'?0:null,status:blank}
  if(!r.unit) return {...r,grams:null,status:'hold'}
  const factor = r.unit==='kg'?Number(scale):1
  return {...r,grams:Number(r.value)*factor,status:'convert',factor}
 })
 const rows = bulk.map(r=>r.row===5 && unit!=='hold'
  ? {...r,grams:Number(r.value)*(unit==='kg'?1000:1),status:unit} : r)
 const before = total(bulk), after = total(rows), check = audit()
 const faults = []
 if(retry!=='flag') faults.push(retry)
 if(scale!=='1000') faults.push('scale')
 if(unit!=='s5') faults.push(unit)
 if(blank!=='missing') faults.push('zero')
 return {rows,before,after,check,faults,
  ok:!faults.length && after.count===check.count && after.grams===check.grams}
}

const signed = n=>(n>0?'+':'')+n
function describe(t) {
 return {
  flag:t('L3 · retry of 2 excluded','L3 · 排除行 2 的重传'),
  delete:t('Deleted from copy','副本中已删除'),
  both:t('Both copies counted','两行重复入账'),
  hold:t('Unit pending','单位待核'),
  kg:t('AI assumed kg','AI 猜测为千克'),
  guess:t('Guessed g','猜测为克'),
  s5:t('S5 · staff confirmed g','S5 · 员工确认克'),
  zero:t('Invented zero','人为补零'),
  missing:t('Missing · pending','读数缺失，待核')
 }
}

function worksheet(run,t) {
 const {rows,before,after,check}=run
 const labels=describe(t)
 const source=raw.map(r=>[r.id,r.value||t('Blank','空白'),r.unit||t('Absent','无单位')])
 const ledger=tickets.map(id=>{
  const r=rows.find(v=>v.id===id)
  const why={B:t('L3 · count row 2 only','L3 · 仅计行 2'),C:t('Measured zero','实测为零'),
   D:labels.s5,E:labels.missing}[id] || r.value+' × '+r.factor
  return [r.grams===null?t('Unknown','未知'):String(r.grams),r.grams===null?t('No','否'):t('Yes','是'),why]
 })
 const operator=t('Learner · ','学员 · ')
 const log=[
  [t('Delete 3 → flag 3','删除行 3 → 标记行 3'),operator+'L3',t('7 rows → 6 tickets','7 行 → 6 票')],
  ['kg → g',operator+'1 kg = 1000 g',t('Bulk replay','批量重放')+' · '+before.count+' / '+before.grams+' g'],
  [t('D · AI kg → g','D · AI 千克 → 克'),operator+'S5','+1 / +'+(after.grams-before.grams)+' g → '+after.count+' / '+after.grams+' g'],
  [t('E · AI 0 → unknown','E · AI 零 → 未知'),operator+t('No staff reply','员工未回复'),labels.missing],
  [t('Recount by unit','按单位复算'),operator+t('Raw import + L3 + S5','原件 + L3 + S5'),check.formula]
 ]
 return [...source,...ledger,...log].flat()
}

export function mount(host,{t,esc,append,put}) {
 const labels=describe(t)
 const fields=[
  ['retry',t('B · row 3','B · 行 3'),{delete:t('Delete from copy','从副本删除'),both:t('Count both','两行都计'),flag:t('Flag and skip with L3','依 L3 标记并排除')}],
  ['scale',t('A, C, F · kg → g','A、C、F · 千克换克'),{'1':'× 1','100':'× 100','1000':'× 1000'}],
  ['unit',t('D · after bulk replay','D · 批量重放后'),{kg:labels.kg,hold:labels.hold,guess:labels.guess,s5:labels.s5}],
  ['blank',t('E · blank','E · 空白'),{zero:t('Fill with 0','填入零'),missing:t('Keep unknown','保留未知')}]
 ]
 const explain={
  delete:t('Deleting row 3 hides the retry. Keep both B rows visible and flag the second with L3.','删除行 3 会丢失重传记录。保留两行 B，用 L3 标记第二行。'),
  both:t('L3 links row 3 to row 2. Counting it adds 800 g and one extra entry.','L3 确认行 3 重传自行 2。重复计入会多 800 克和一笔记录。'),
  scale:t('Check A and F. One kilogram contains 1000 grams.','核对 A、F。1 千克为 1000 克。'),
  hold:t('The bulk recipe omits D. Apply the single-cell correction from S5 separately.','批量方案遗漏 D，须依据 S5 单独恢复该格。'),
  kg:t('S5 says grams. The AI guess inflates D by 449550 g.','S5 确认单位为克。AI 的猜测使 D 多出 449550 克。'),
  guess:t('A matching number still needs evidence. Cite S5 for D.','数值吻合仍需依据，给 D 标明 S5。'),
  zero:t('E has no reading. Zero adds one entry without changing grams. Only C has a measured zero.','E 无读数。补零会多计一笔，克数却不变。只有 C 实测为零。')
 }
 const limit=t('E is pending. The six-ticket total is unknown. With no readings, report “unknown”.','E 待核，六票总量未知。无实测票时显示“未知”。')
 const summary=r=>r.count+t(' entries',' 笔')+' / '+r.grams+' g'
 const delta=(a,b)=>signed(a.count-b.count)+t(' entries',' 笔')+' / '+signed(a.grams-b.grams)+' g'
 const reason=r=>r.status==='convert'?r.value+' × '+r.factor+(r.id==='C'?t(' · measured',' · 实测'):''):labels[r.status]
 const renderRows=run=>raw.map((r,i)=>{
  const out=run?.rows[i]
  return `<tr><th scope="row">${r.row} · ${r.id}</th><td>${r.value||t('Blank','空白')} ${r.unit}</td><td>${out?.grams??'—'}</td><td>${out?esc(reason(out)):'—'}</td></tr>`
 }).join('')
 host.innerHTML=`<section class="replay62">
 <p>${t('Lime Street simulation · L3 confirms row 3 repeats row 2. S5 confirms grams for D. No reply for E. Start with the AI proposal, then change one rule at a time. Each run uses a fresh copy.','青柠街模拟 · L3 证实行 3 重传自行 2，S5 确认 D 为克，E 未回复。先运行 AI 提案，每次改一条规则再试。每轮从原件复制。')}</p>
 <div class="rules62">${fields.map(([key,name,options])=>`<label>${name}<select data-rule="${key}">${Object.entries(options).map(([value,text])=>`<option value="${value}" ${ai[key]===value?'selected':''}>${esc(text)}</option>`).join('')}</select></label>`).join('')}</div>
 <div class="buttons"><button type="button" class="btn primary" data-run>${t('Run on a fresh copy','在新副本上重放')}</button>
 <button type="button" class="btn" data-ai>${t('Replay AI proposal','重放 AI 提案')}</button></div>
 <table><caption>${t('Read-only import · 7 rows / 6 tickets','只读导入 · 7 行 / 6 票')}</caption><thead><tr>${[t('Row','行'),t('Raw','原件'),'g',t('Operation','操作')].map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead>
 <tbody>${renderRows()}</tbody></table>
 <div role="status"></div>
 <button class="btn" type="button" data-write hidden></button>
 </section>`
 const find=s=>host.querySelector(s)
 const output=find('[role=status]'), write=find('[data-write]')
 const controls=[...host.querySelectorAll('select')]
 let previous, current, report, version=0
 function run() {
  const rules=Object.fromEntries(controls.map(c=>[c.dataset.rule,c.value]))
  current=replay(rules)
  const {before,after,check,ok,faults}=current
  const title=t('Simulated replay #','模拟重放 #')+(++version)+' · '+(ok?t('Verified','核算通过'):t('Trial only','试验未通过'))
  const notes=[
   t('Bulk → after D','批量 → 处理 D 后')+' · '+summary(before)+' → '+summary(after)+' ('+delta(after,before)+')',
   t('Independent check · by original unit','独立复核 · 按原始单位')+' · '+check.formula+' · '+check.count+t(' measured tickets',' 张实测票'),
   t('Difference from check','与复核差额')+' · '+delta(after,check),
   ...(previous?[t('Change since last run','比上一轮')+' · '+delta(after,previous.after)]:[]),
   ...faults.map(key=>explain[key]),limit
  ]
  const recipe=fields.map(([key,name,options])=>name+' · '+options[rules[key]]).join(' | ')
  const ledger=current.rows.map(r=>r.row+r.id+' '+(r.grams??'—')+' ('+reason(r)+')').join(' | ')
  report=[title,recipe,ledger,...notes].join('\n')
  previous=current
  find('tbody').innerHTML=renderRows(current)
  output.innerHTML=`<strong>${esc(title)}</strong>`+notes.map(n=>`<p>${esc(n)}</p>`).join('')
  write.textContent=ok?t('Fill empty worksheet cells and append evidence','填入工作表空格并追加证据'):t('Append trial to draft only','仅把试验追加到草稿')
  write.hidden=false
  write.disabled=false
 }
 host.addEventListener('input',e=>e.stopPropagation())
 host.addEventListener('change',e=>{
  e.stopPropagation()
  current=null
  write.hidden=true
  find('tbody').innerHTML=renderRows()
  output.textContent=t('Rules changed. Run again to compare.','规则已改，请重新运行对比。')
 })
 host.addEventListener('click',e=>{
  e.stopPropagation()
  if(e.target.closest('[data-ai]')){
   for(const c of controls)c.value=ai[c.dataset.rule]
   run()
  }else if(e.target.closest('[data-run]'))run()
  else if(e.target.closest('[data-write]') && current && !write.disabled){
   if(append(report)===false)return
   write.disabled=true
   if(current.ok)worksheet(current,t).forEach((value,index)=>put(index,value))
   write.textContent=t('Added to draft','已追加到草稿')
  }
 })
}
