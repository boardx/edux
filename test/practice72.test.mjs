import test from 'node:test'
import assert from 'node:assert/strict'
import {mount} from '../public/practice72.js'
import {sheetSpecs} from '../public/worksheets.js'

function rehearsal(zh=false){
 const t=(en,cn)=>zh?cn:en
 const host={querySelector(){return {focus(){}}}}
 const cells=[],drafts=[]
 mount(host,{t,esc:String,append:line=>drafts.push(line),put:(i,v)=>{cells[i]||=v}})
 function click(...actions){
  for(const q72 of actions){
   let stopped=false
   assert.ok(host.innerHTML.includes('data-q72="'+q72+'"'))
   host.onclick({target:{closest:()=>({dataset:{q72}})},stopPropagation(){stopped=true}})
   assert.ok(stopped)
  }
 }
 return {host,cells,drafts,click}
}

test('EX072 · ambiguous, missing, duplicate and evidence rows cannot be signed',()=>{
 const {cells,click,host}=rehearsal()
 assert.doesNotMatch(host.innerHTML,/<form| style=|<button(?! type="button")/)
 for(const id of 'BCDEFHIJ')click(id,'Noor')
 click('save')
 const [sheet]=sheetSpecs(72,en=>en)
 assert.equal(cells.length,sheet.rows.length*sheet.columns.length)
 assert.ok(cells.every(v=>v.length>0&&v.length<=320))
 assert.match(cells[0],/10:00, Noor approved/)
 assert.match(cells[2],/Blocked · unsigned/)
 assert.match(cells[3],/05\/06\/27.*6 May 2027/)
 assert.match(cells[4],/Date blank/)
 assert.match(cells[8],/Room missing/)
 assert.match(cells[11],/→ A/)
 assert.match(cells[14],/→ A/)
 assert.match(cells[17],/Date unclear/)
 assert.match(cells[20],/Pending/)
 assert.match(cells[22],/Room 2 unsupported/)
 assert.match(cells[26],/Evidence only/)
 assert.match(cells[29],/→ G/)
 assert.match(host.innerHTML,/Duplicate holds 3 · Distinct approvals 0/)
})

test('EX072 · signing requires verified revision, copy failures leave source intact',()=>{
 const {cells,click,drafts,host}=rehearsal()
 click('verify','Noor','link','Noor','verify')
 assert.match(host.innerHTML,/Distinct approvals 0/)
 click('unsigned')
 assert.match(host.innerHTML,/F v2 · Blocked · unsigned/)
 click('Noor','signature','check','save','save')
 assert.equal(drafts.length,1)
 assert.match(drafts[0],/Noor removed · expected block · observed block.*→ Noor/)
 assert.match(drafts[0],/Ari check removed · expected block · observed block.*→ Ari/)
 assert.match(drafts[0],/peer test pending/)
 assert.match(drafts[0],/Distinct approvals 1/)
 assert.match(cells[15],/07\/08\/27.*8 July 2027/)
 assert.match(cells[16],/I → Ari ✓ → F v2 · 2027-07-08/)
 assert.equal(cells[17],'Cleared · Noor')
 assert.match(cells[25],/F v2/)
 click('G','Noor','save')
 assert.match(drafts[1],/Distinct approvals 2/)
 assert.equal(cells[20],'Pending · Noor')
})

test('EX072 · Chinese simulation labels and operator handoff',()=>{
 const {click,drafts,cells}=rehearsal(true)
 click('link','verify','Noor','signature','check','save')
 assert.match(drafts[0],/模拟.*同伴测试待做/)
 assert.match(drafts[0],/删除 Noor 署名 · 预期阻断 · 实测阻断/)
 assert.match(drafts[0],/获批独立活动数 1/)
 assert.match(cells[17],/模拟通过 · Noor/)
})
