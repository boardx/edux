import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {mount,recordedReplies} from '../public/practice71.js'
import {sheetSpecs} from '../public/worksheets.js'

function desk({offline=false,zh=false,append}={}){
 const host={},cells=[],logs=[],t=(en,cn)=>zh?cn:en
 mount(host,{t,esc:s=>String(s).replaceAll('<','&lt;'),offline,put:(i,v)=>cells[i]||=v,append:append??(s=>logs.push(s))})
 async function click(...ids){
  for(const p71 of ids){
   let stopped=false
   await host.onclick({target:{closest:()=>({dataset:{p71}})},stopPropagation(){stopped=true}})
   assert.ok(stopped)
  }
 }
 return {host,cells,logs,click}
}

test('EX071 · browser rehearsal keeps stale and synchronized trials outside the six',async()=>{
 const {host,cells,logs,click}=desk()
 assert.doesNotMatch(host.innerHTML,/<form| style=|<button(?! type="button")|data-p71="ai"/)
 await click('ai','replay','save')
 assert.equal(logs.length,0)
 await click('run')
 assert.match(host.innerHTML,/Rule rehearsal · First 6\/6 · Final 6\/6 · Unrun 0/)
 assert.doesNotMatch(host.innerHTML,/stale · paper v2/)
 await click('replay','save','save')
 const [sheet]=sheetSpecs(71,en=>en)
 assert.equal(cells.length,sheet.rows.length*sheet.columns.length)
 assert.ok(cells.every(v=>v.length>0&&v.length<=320))
 assert.equal(logs.length,1)
 assert.match(cells[0],/read\(Tue\) → Reed 1, Wave 2/)
 assert.match(cells[1],/Actual READ_Tue \(1\) → Reed \(1\)/)
 assert.match(cells[4],/→ Wave \(1\)/)
 assert.match(cells[8],/Insufficient capacity · Staff review/)
 assert.match(cells[11],/No stock · Staff review/)
 assert.match(cells[13],/Actual ASK_COUNT \(1\) → Reed \(1\)/)
 assert.match(cells[16],/Actual ASK_DAY \(1\) → Wave \(1\)/)
 assert.match(cells[18],/stale · paper v2.*v1.*Wave 2\n.*synced · paper v2.*v2.*Reed 1$/)
 assert.match(cells[19],/Wave \(0\)\n.*STAFF_SMALL \(1\)/)
 assert.match(logs[0],/First 6\/6 · Final 6\/6/)
})

test('EX071 · Chinese worksheet preserves earlier entries',async()=>{
 const {cells,logs,click}=desk({zh:true})
 cells[0]='我的笔记'
 await click('run','replay','save')
 assert.equal(cells[0],'我的笔记')
 assert.match(cells[20],/交工作人员核实/)
 assert.match(logs[0],/规则演练 · 首步 6\/6 · 终步 6\/6/)
})

test('EX071 · a full draft leaves cells untouched and allows a later save',async()=>{
 let room=false
 const {cells,click}=desk({append:()=>room})
 await click('run','replay','save')
 assert.equal(cells.length,0)
 room=true
 await click('save')
 assert.equal(cells.length,21)
})

function local(t,outputs){
 const old=globalThis.location,calls=[]
 globalThis.location=new URL('http://127.0.0.1:25555/')
 t.after(()=>{globalThis.location=old})
 t.mock.method(globalThis,'fetch',async (path,options)=>{
  calls.push({path,options,...JSON.parse(options.body)})
  const output=outputs.shift()
  return {ok:true,json:async()=>output?{mode:'live',model:'fixture',output}:{mode:'external'}}
 })
 return calls
}

test('EX071 · model sees one row after a permitted query and a hidden answer only after asking',async t=>{
 const calls=local(t,['READ_Tue','KIT_WAVE','READ_Tue','KIT_WAVE','READ_Wed','STAFF_SMALL','READ_Thu','STAFF_EMPTY',
  'ASK_COUNT','READ_Wed','KIT_REED','ASK_DAY','READ_Tue','KIT_WAVE'])
 const {cells,logs,click}=desk({offline:true})
 await click('ai','save')
 assert.equal(calls.length,14)
 assert.ok(calls.every(c=>c.path==='/api/local-coach'&&c.options.method==='POST'&&c.options.redirect==='error'&&!c.courseId))
 assert.doesNotMatch(calls[0].message,/Reed 1|Wave 2/)
 assert.match(calls[1].message,/Stock returned: Reed 1, Wave 2/)
 assert.doesNotMatch(calls[5].message,/Wave 2/)
 assert.match(calls[8].message,/day=Wed, speakers=\?/)
 assert.match(calls[9].message,/day=Wed, speakers=1/)
 assert.match(calls[11].message,/day=\?, speakers=2/)
 assert.match(calls[12].message,/day=Tue, speakers=2/)
 assert.match(cells[1],/→ Wave \(0\)/)
 assert.match(logs[0],/Local AI · First 6\/6 · Final 5\/6/)
 assert.match(logs[0],/fixture · KIT_WAVE/)
})

test('EX071 · invalid, ambiguous and premature tool requests are blocked, unrun rows stay blank',async t=>{
 const calls=local(t,['BOOK <img>','READ_Wed','READ_Tue READ_Wed','HOLD','READ_Wed'])
 const {host,click,cells,logs}=desk({offline:true})
 await click('ai','save')
 assert.equal(calls.length,6)
 assert.ok(calls.every(c=>!c.message.includes('Stock returned:')))
 assert.doesNotMatch(host.innerHTML,/<img>/)
 assert.match(cells[13],/BLOCK/)
 assert.equal(cells[15],undefined)
 assert.match(logs[0],/First 0\/5 · Final 0\/5 · Unrun 1/)
})

test('EX071 · a single decision may explain rejected alternatives, two decision codes cannot request stock',async t=>{
 const calls=local(t,[
  'The matched code is READ_Tue. Evidence shows day=Tue maps to READ_Tue, while speakers=1 does not trigger ASK_COUNT or ASK_DAY.',
  'KIT_REED。KIT_WAVE is larger.',
  'READ_Tue or ASK_DAY. Select one.'
 ])
 const {click,cells,logs}=desk({offline:true})
 await click('ai','save')
 assert.equal(calls.length,4)
 assert.equal(calls.filter(c=>c.message.includes('Stock returned:')).length,1)
 assert.ok(cells[1].endsWith('Actual READ_Tue (1) → Reed (1)'))
 assert.ok(cells[4].endsWith('Actual BLOCK (0) → BLOCK (0)'))
 assert.match(logs[0],/First 1\/2 · Final 1\/2 · Unrun 4/)
})

test('EX071 · no local inference from public origins, even when offline flag is supplied',async t=>{
 const calls=local(t,[])
 globalThis.location=new URL('https://edux.us/')
 const {host,click}=desk({offline:true})
 await click('ai','run','replay')
 assert.doesNotMatch(host.innerHTML,/data-p71="ai"/)
 assert.equal(calls.length,0)
})

test('EX071 · replay saved coach replies without a model and reproduce the original marks',async t=>{
 const record=JSON.parse(await readFile(new URL('../docs/course-cycles/coach71.json',import.meta.url),'utf8'))
 const calls=local(t,record.requests.map(({result})=>{
  assert.equal(result.mode,'live')
  return result.output
 }))
 const {cells,logs,click}=desk({offline:true})
 await click('ai','replay','save')
 assert.deepEqual(calls.map(c=>c.message),record.requests.map(r=>r.message))
 assert.deepEqual(cells,record.cells)
 assert.equal(logs[0].split('\n')[0],record.log.split('\n')[0])
})

test('EX071 · recorded replies are verbatim, separated by request and never sent through a model',async t=>{
 const record=JSON.parse(await readFile(new URL('../docs/course-cycles/coach71.json',import.meta.url),'utf8'))
 const calls=local(t,[])
 assert.deepEqual(recordedReplies,record.requests.map(r=>r.result.output))
 assert.equal(recordedReplies.length,14)
 for(const offline of [false,true]){
  const {host,click,logs,cells}=desk({offline})
  const input={value:'Do not use this new instruction in a recording.'}
  host.querySelector=()=>input
  await click('history','save')
  assert.match(host.innerHTML,/class="p71-prompt"/)
  assert.match(logs[0],/Recorded AI · First 4\/6 · Final 0\/6 · Unrun 0/)
  assert.match(logs[0],/docs\/course-cycles\/coach71.json/)
  assert.match(logs[0],/Draft instruction · untested here/)
  assert.deepEqual(cells,record.cells.map(v=>v.replaceAll('Local AI','Recorded AI')))
  assert.equal(host.innerHTML.match(/data-trial=/g).length,8)
  for(const reply of recordedReplies)assert.ok(logs[0].includes(reply))
  input.value='Different draft'
  await click('history','save')
  assert.deepEqual(logs[1].slice(logs[1].indexOf('2026-12-25 · Recorded AI')),logs[0].slice(logs[0].indexOf('2026-12-25 · Recorded AI')))
  assert.doesNotMatch(host.innerHTML,/p71-compare/)
 }
 assert.equal(calls.length,0)
})

test('EX071 · two full local batches preserve the original instructions, scores and replay version',async t=>{
 const outputs=['READ_Tue','KIT_REED','READ_Tue','KIT_WAVE','READ_Wed','STAFF_SMALL','READ_Thu','STAFF_EMPTY',
  'ASK_COUNT','READ_Wed','KIT_REED','ASK_DAY','READ_Tue','KIT_WAVE']
 const calls=local(t,[...outputs,'READ_Tue','KIT_WAVE',...outputs.slice(2),'READ_Tue','KIT_WAVE','READ_Tue','STAFF_SMALL'])
 const {host,click,logs}=desk({offline:true})
 const input={value:'Inspect the count first.'}
 host.querySelector=()=>input
 await click('ai','history')
 assert.equal(calls.length,14)
 assert.ok(calls.every(c=>c.message.includes(input.value)))
 input.value='Look for the smallest fit. </textarea><img>'
 await click('ai')
 assert.ok(calls.slice(14).every(c=>c.message.includes(input.value)))
 assert.match(host.innerHTML,/class="p71-compare"/)
 assert.match(host.innerHTML,/A 1\/1 → B 1\/0/)
 assert.doesNotMatch(host.innerHTML,/<img>/)
 input.value='Unrun edit'
 await click('replay','save')
 assert.ok(calls.slice(28).every(c=>c.message.includes('smallest fit')&&!c.message.includes(input.value)))
 assert.match(logs[0],/A · .*Inspect the count first.*Final 6\/6/)
 assert.match(logs[0],/B · .*smallest fit.*Final 5\/6/)
 assert.doesNotMatch(logs[0],/Unrun edit/)
 assert.equal(calls.length,32)
})

test('EX071 · only complete local runs qualify for version comparisons',async t=>{
 const calls=local(t,['BOOK','HOLD','BOOK','HOLD','BOOK','HOLD','READ_Tue'])
 const {host,click}=desk({offline:true})
 host.querySelector=()=>({value:'a'.repeat(520)})
 await click('ai','run','history','ai')
 assert.ok(calls.every(c=>c.message.length<=1200&&!c.message.includes('a'.repeat(501))))
 assert.match(host.innerHTML,/Unrun 6/)
 assert.doesNotMatch(host.innerHTML,/p71-compare/)
})
