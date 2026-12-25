// This check must not create real applications, faculty reviews or pilot scores.
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const base=process.argv[2]||'http://127.0.0.1:24383'
assert(['https://edux.us','http://127.0.0.1:24383'].includes(base))
const content=JSON.parse(readFileSync('dist/pilot-private.json'))
const browser=await chromium.launch({channel:'chrome'})
const errors=[],posts=[],courses=[]
try{
 for(const [lang,width] of [['zh',375],['en',1280]]){
  const ctx=await browser.newContext({viewport:{width,height:960},reducedMotion:'reduce'})
  const page=await ctx.newPage()
  await ctx.route('**/*',route=>{
   const req=route.request()
   if(req.method()!=='GET'||new URL(req.url()).origin!==base){posts.push(req.method());return route.abort()}
   return route.continue()
  })
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(25000)
  await page.goto(base+'/?lang='+lang,{waitUntil:'domcontentloaded'})
  const start=page.locator('a.faculty-call')
  await page.locator('.card').first().waitFor()
  assert.match(await start.getAttribute('href'),new RegExp('lang='+lang))
  assert(await start.isVisible())
  const response=page.waitForResponse(r=>r.url().endsWith('/api/pilot/outlines'))
  await start.click()
  const result=await (await response).json()
  assert.equal(result.courses.length,20)
  const picker=page.locator('select#course')
  await picker.waitFor()
  for(const [i,c] of result.courses.entries()){
   const {status,...body}=c,{tests,...approved}=content[i]
   assert.deepEqual(body,approved)
   assert(['approved','pending','revise'].includes(status))
   await picker.selectOption({value:String(c.id)})
   const text=await page.locator('#outline').innerText()
   for(const pair of [c.title,c.boundary,c.standard,c.transfer,...c.outcomes,...c.steps.map(s=>s.title)])assert(text.includes(pair[lang==='zh'?1:0]),'missing '+pair[0]+' in '+c.id)
   assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth+1))
   courses.push({id:c.id,lang,width,status,revision:c.revision})
   if(c.id===1)await page.screenshot({path:'.local/faculty-'+lang+'.png'})
  }
  await page.click('#apply-toggle')
  assert(await page.locator('#apply').isVisible())
  assert(!await page.locator('#apply [name=consent]').isChecked())
  assert(!await page.locator('#apply').evaluate(element=>element.checkValidity()))
  await page.goto(base+'/?lang='+lang+'&pilot=1#learn-1-1',{waitUntil:'domcontentloaded'})
  await page.waitForSelector('.pilot-host [name=code]')
  assert.equal(await page.locator('.pilot-host input:checked').count(),0)
  assert.deepEqual(posts,[])
  await ctx.close()
 }
 assert.deepEqual(errors,[])
 console.log('PASS',base,40,'bilingual outlines, public enrollment, gates and empty consent, zero POST')
 writeFileSync('.local/faculty-check.json',JSON.stringify({base,checked:new Date().toISOString(),courses,posts,errors},null,2))
}finally{await browser.close()}
