import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {audit61,mount} from '../public/practice61.js'
import {sheetSpecs,sheetRows} from '../public/worksheets.js'

const valid={hill:'500',dock:'360',base:'0',gap:'15',route:'Dock',rain:'observed',nextHill:'15',nextDock:'13'}
test('Bay audit requires complete denominators, points, a defensible caption and a strict reversal',()=>{
 assert.ok(audit61(valid).ok)
 for(const change of [{hill:'450'},{dock:'270'},{hill:'5e2'},{gap:'150'},{gap:'15%'},{route:'Hill'},{rain:'cause'},{rain:'people'},{base:''},{nextHill:'16'},{nextDock:'12'}]){
  assert.equal(audit61({...valid,...change}).ok,false)
 }
 for(let nextHill=9;nextHill<=15;nextHill++)for(let nextDock=13;nextDock<=20;nextDock++){
  assert.equal(audit61({...valid,nextHill,nextDock}).ok,nextHill>nextDock)
 }
})
test('An 8% origin exaggerates 2.5 to 8.5 and only zero preserves relative lengths',()=>{
 for(let base=0;base<=9;base++){
  const run=audit61({...valid,base})
  assert.deepEqual(run.lengths,[10-base,25-base])
  assert.equal(run.ok,base===0)
  assert.equal(run.multiple===2.5,base===0)
 }
 assert.equal(audit61({...valid,base:8}).multiple,8.5)
})
for (const t of [function en(a){return a},function zh(a,b){return b}])test('Editing, rejection and safe worksheet export · '+t.name,()=>{
 const controls=Object.entries(valid).map(([a61,value])=>({dataset:{a61},value,setAttribute(){}}))
 const els={},events={},cells=['kept'],draft=[]
 let full=true
 const root={querySelector:s=>els[s]??={setAttribute(){}},querySelectorAll:()=>controls,addEventListener:(name,handle)=>events[name]=handle}
 const host={querySelector:()=>root}
 mount(host,{t,esc:String,offline:true,put:(i,v)=>{cells[i] ||= v},append:value=>full?false:draft.push(value)})
 const fire=type=>{
  let stopped=false
  events[type]({stopPropagation(){stopped=true},target:{closest:()=>true}})
  assert.ok(stopped)
 }
 assert.equal(host.innerHTML.match(/scope="row"/g).length,2)
 assert.equal(host.innerHTML.match(/scope="col"/g).length,4)
 assert.doesNotMatch(host.innerHTML,/<form| style=/)
 fire('click')
 assert.equal(cells.length,1)
 full=false
 controls[1].value='270'
 fire('input')
 assert.equal(els['[data-preview61]'].hidden,true)
 fire('click')
 assert.equal(draft.length,0)
 controls[1].value='360'
 fire('change')
 fire('click')
 fire('click')
 assert.equal(draft.length,1)
 assert.match(draft[0],/50\/500 = 10%/)
 assert.match(draft[0],/90\/360 = 25%/)
 assert.match(draft[0],/Hill 15 .* > Dock 13/)
 assert.match(draft[0],/day 4|第四天/)
 assert.equal(cells.length,6)
 const [,hill,dock]=sheetRows(sheetSpecs(61,t)[0],cells)
 assert.equal(hill[1],'kept')
 assert.match(hill[2],/10%.*9–15/)
 assert.match(dock[1],/90\/360/)
 assert.match(dock[2],/25%.*13–20/)
 assert.match(dock[3],/08:00|早八/)
})

// Like test/sketch.mjs, run Chrome separately from the portable Node suite.
if(process.env.CHECK_BROWSER61==='1')test('Mobile keyboard and accessibility tree · real DOM',async()=>{
 const {chromium}=await import('playwright-core')
 const browser=await chromium.launch({channel:'chrome'})
 try{
  for(const lang of ['en','zh']){
   const page=await browser.newPage({viewport:{width:320,height:740}})
   await page.route('**/*',route=>route.abort())
   await page.setContent('<section id="body"><div class="learn studio"><section class="project-view"><details><summary>Audit</summary><div id="host"></div></details></section></div></section>')
   for(const file of ['style','play','learn','practice61'])await page.addStyleTag({path:'public/'+file+'.css'})
   const script=await readFile('public/practice61.js','utf8')
   await page.addScriptTag({type:'module',content:script+'\nmount(document.querySelector("#host"),{t:(a,b)=>'+(lang==='zh'?'b':'a')+',esc:String,put:(i,v)=>document.body.dataset["cell"+i]=v,append:v=>document.body.dataset.draft=v})'})
   await page.locator('summary').click()
   const el=k=>page.locator('[data-a61='+k+']')
   const button=page.locator('[data-write61]')
   assert.ok(await button.isDisabled())
   assert.match(await page.locator('.audit61').ariaSnapshot(),/8\.5×/)
   await el('dock').fill('270')
   assert.equal(await el('dock').getAttribute('aria-invalid'),'true')
   for(const k of ['hill','dock','gap'])await el(k).fill(valid[k])
   for(const k of ['base','nextHill','nextDock'])await el(k).press(k==='nextHill'?'End':'Home')
   for(const k of ['route','rain'])await el(k).selectOption(valid[k])
   assert.ok(await button.isEnabled())
   assert.equal(await page.locator('[data-bar61=hill]').getAttribute('width'),'100')
   assert.equal(await page.locator('[data-bar61=dock]').getAttribute('width'),'250')
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   await button.press('Enter')
   assert.ok(await button.isDisabled())
   assert.match(await page.getAttribute('body','data-draft'),/15.*150%/s)
   assert.match(await page.getAttribute('body','data-cell5'),/08:00|早八/)
   await page.close()
  }
 }finally{await browser.close()}
})
