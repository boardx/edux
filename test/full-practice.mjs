import {chromium} from 'playwright-core'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {digest} from '../scripts/episodes.mjs'
const browser=await chromium.launch({channel:'chrome'})
const base=process.argv[2]||'http://127.0.0.1:24183'
const checks=[]
try{
 for(const id of [61,62,71,72])for(const [lang,width] of [['zh',320],['en',1280]]){
  const context=await browser.newContext({viewport:{width,height:800},hasTouch:width<500})
  try{
   const page=await context.newPage(),errors=[]
   page.setDefaultTimeout(15000)
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(base+'/?lang='+lang+'#learn-'+id+'-11',{waitUntil:'domcontentloaded',timeout:30000})
   const el=s=>page.locator(s),click=s=>el(s).click()
   await el('#project').fill('X'.repeat(15000))
   await click('.worksheets summary >> nth=0')
   await el('.worksheets [data-cell="0"]').fill('original #'+id)
   await click('.worksheets summary >> nth=0')
   await click('.experiment:not(.external71) > summary')
   const box=el('.practice-host')
   const log=async()=>el('#project').inputValue()
   let save
   if(id===61){
    const field=k=>el('[data-a61="'+k+'"]')
    save='[data-write61]'
    await field('hill').fill('450')
    assert(await el(save).isDisabled())
    for(const [key,value] of [['hill','500'],['dock','360'],['gap','15']])await field(key).fill(value)
    await field('base').press('Home')
    await field('route').selectOption('Dock')
    await field('rain').selectOption('cause')
    await field('nextHill').press('End')
    await field('nextDock').press('Home')
    assert(await el(save).isDisabled())
    await field('rain').selectOption('observed')
   }
   if(id===62){
    save='[data-write]'
    await click('[data-ai]')
    for(const [k,v] of Object.entries({retry:'flag',scale:'1000',unit:'s5',blank:'missing'}))await el('[data-rule="'+k+'"]').selectOption(v)
    await click('[data-run]')
    assert((await box.innerText()).includes('2950'))
   }
   if(id===71){
    save='[data-p71=save]'
    await click('[data-p71=run]')
    await click('[data-p71=replay]')
    await el('[data-trial="8"]').waitFor()
    assert.equal(await el('[data-trial]').count(),8)
    assert.equal(await el('[data-p71=ai]').count(),0)
    assert((await el('[data-trial="7"]').innerText()).includes('Wave'))
    assert((await el('[data-trial="8"]').innerText()).includes('STAFF_SMALL'))
   }
   if(id===72){
    save='[data-q72=save]'
    for(const action of ['B','Noor','link','verify','Noor','signature','check'])await click('[data-q72="'+action+'"]')
    assert.match(await box.innerText(),/阻断|block/i)
   }
   const overflow=await box.evaluate(el=>[el,el.closest('dialog')].map(s=>s.scrollWidth-s.clientWidth))
   assert(overflow.every(n=>n<=2),'overflow '+id+' '+lang+' '+overflow)
   await click(save)
   assert.equal((await log()).length,15000)
   assert(await el(save).isEnabled())
   assert.match(await el('.practice-note').textContent(),/不足|full/)
   const data=()=>el('.worksheets [data-cell]').evaluateAll(arr=>arr.map(c=>c.value))
   assert.equal((await data()).filter(Boolean).length,1)
   await el('#project').fill('My decision')
   await click(save)
   const text=await log(),cells=await data()
   assert(text.startsWith('My decision\n\n')&&text.length>80)
   assert.equal(cells[0],'original #'+id)
   assert(cells.filter(Boolean).length>=6)
   const download=page.waitForEvent('download')
   await click('#portfolio')
   const portfolio=await readFile(await (await download).path(),'utf8')
   assert(portfolio.includes(text)&&portfolio.includes(cells[0]))
   await page.reload({waitUntil:'domcontentloaded',timeout:30000})
   assert.equal(await log(),text)
   assert.deepEqual(await data(),cells)
   assert.deepEqual(errors,[])
   checks.push({id,lang,width,overflow,originalPreserved:true,fullDraftRetry:true,restored:true,exported:true,cells:cells.filter(Boolean).length,portfolio:digest(portfolio)})
   console.log('PASS',id,lang,checks.at(-1).cells)
  }finally{await context.close()}
 }
 await writeFile('docs/course-cycles/'+(base.startsWith('https:')?'live-':'')+'practice.json',JSON.stringify(checks,null,2)+'\n')
}finally{await browser.close()}
