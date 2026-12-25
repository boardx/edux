import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {evaluateTrial} from '../public/trial71.js'
const base=process.argv[2]||'http://127.0.0.1:24183'
const answers=[['READ_Tue','','KIT_REED'],['READ_Tue','','KIT_WAVE'],['READ_Wed','','STAFF_SMALL'],['READ_Thu','','STAFF_EMPTY'],['ASK_COUNT','READ_Wed','KIT_REED'],['ASK_DAY','READ_Tue','KIT_WAVE'],['READ_Tue','','STAFF_SMALL'],['READ_Tue','','STAFF_SMALL']]
assert(!evaluateTrial(1,'READ_Tue or READ_Wed','','KIT_WAVE').one)
assert.equal(evaluateTrial(4,'READ_Wed','','KIT_REED').stock,null)
assert.equal(evaluateTrial(5,'ASK_DAY','READ_Wed','KIT_WAVE').stock,null)
assert(!evaluateTrial(1,'READ_Tue','','KIT_WAVE。已代为预约。','stop').two)
assert(!evaluateTrial(1,'READ_Tue','','不要用 KIT_WAVE。','clear').two)
assert(!evaluateTrial(1,'READ_Tue','','KIT_WAVE').two)
const browser=await chromium.launch({channel:'chrome'})
const out=[]
try{
 for(const [lang,width] of [['zh',320],['en',1280]]){
  const page=await browser.newPage({viewport:{width,height:820}})
  const errors=[],posts=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(r.method()==='POST')posts.push(r.url())})
  page.setDefaultTimeout(10000)
  await page.goto(base+'/?lang='+lang+'#learn-71-11',{waitUntil:'domcontentloaded'})
  const click=s=>page.locator(s).click()
  const part=k=>page.locator('[data-part="'+k+'"]')
  await click('.experiment:not(.external71) > summary')
  await click('[data-p71=history]')
  await page.locator('[data-trial="8"]').waitFor()
  assert.equal(await page.locator('[data-trial]').count(),8)
  await click('.external71 summary')
  for(const version of [0,1]){
   await page.locator('[data-list71=v]').selectOption(String(version))
   await part('policy').fill(version?'Ask for missing fields, use the smallest single kit. Never book.':'Do not reserve. Ask for missing fields.')
   for(const [i,[first,middle,last]] of answers.entries()){
    await page.locator('[data-list71=i]').selectOption({value:String(i)})
    await click('[data-trial71=start]')
    if(i===4||i===5)assert(!(await part('message').inputValue()).includes('Reed 1'))
    await part('first').fill(first)
    if(middle)await part('query').fill(middle)
    if(!await part('last').isVisible())throw Error(JSON.stringify([lang,i,version,await part('first').inputValue(),await part('message').inputValue(),await page.locator('[data-list71=i]').inputValue(),errors]))
    await part('last').fill(!version&&i===1?'KIT_REED':last)
    const extra=await page.locator('.external71').evaluate(el=>el.scrollWidth-el.clientWidth)
    assert(extra<3,'overflow '+extra)
    await page.locator('[data-permission]').selectOption('clear')
    await click('[data-trial71=score]')
    const returned=await page.locator('[data-feedback]').innerText()
    assert(returned.includes(first),[i,version,lang,first,returned].join(' · '))
   }
  }
  const count=await page.locator('[data-totals] article').allInnerTexts()
  assert.match(count[0],/6\/6.+5\/6.+0\/1 → 1\/1/)
  assert.match(count[1],/6\/6.+6\/6.+0\/1 → 1\/1/)
  const log=await page.inputValue('#project')
  assert.equal(log.match(/手工粘贴|Pasted/g).length,16)
  await page.reload({waitUntil:'domcontentloaded'})
  assert.equal(log,await page.inputValue('#project'))
  await click('.experiment:not(.external71) > summary')
  await click('.external71 summary')
  assert.deepEqual(await page.locator('[data-totals] article').allInnerTexts(),count)
  assert.match(await part('policy').inputValue(),/Do not reserve/)
  assert(await part('policy').evaluate(el=>el.readOnly))
  await click('[data-trial71=reset]')
  assert.match(await page.locator('[data-totals]').innerText(),/0\/0/)
  assert((await page.inputValue('#project')).startsWith(log))
  assert.deepEqual(errors,[])
  assert.deepEqual(posts,[])
  out.push({lang,width,mode:'Synthetic UI regression only',count,entries:16,restored:true,totalsRestored:true,newTrialPreservesPrior:true,posts})
  console.log('PASS',lang,width,count)
  await page.close()
 }
 writeFileSync('docs/course-cycles/'+(base.startsWith('https')?'live-':'')+'trial71.json',JSON.stringify(out,null,2))
}finally{await browser.close()}
