import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {jobIds,topIds,paths} from '../public/job-paths.js'

const base=process.argv[2]||'http://127.0.0.1:24183'
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/)
mkdirSync('.local',{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:1360,height:930}})
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(5000)
 const fit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),page.url()+' '+await page.evaluate(()=>[document.querySelector('#name')?.textContent,document.documentElement.scrollWidth,innerWidth,...[...document.querySelectorAll('dialog[open],dialog[open] *')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.tagName+'.'+el.className+el.clientWidth+'-'+el.scrollWidth)].join(' ')))
 const visibleIds=()=>page.locator('.card h3 a').evaluateAll(links=>links.map(a=>Number(a.hash.slice(8))))
 await page.goto(base+'/?lang=zh#jobx')
 await page.waitForSelector('.card')
 assert.deepEqual(await visibleIds(),jobIds)
 await page.click('[data-topic="-30"]')
 assert.deepEqual(await visibleIds(),topIds)
 for(const role of Object.keys(paths)){
  await page.selectOption('#job',role)
  assert.deepEqual((await visibleIds()).slice(0,paths[role].steps.length),paths[role].steps.map(s=>s[0]))
  assert.equal(await page.locator('.rolebrief .joblink').first().getAttribute('href'),'https://jobx.us/projects?track='+role)
 }
 await page.selectOption('#job','Product')
 await page.fill('#search','EX004')
 assert.deepEqual(await visibleIds(),[4])
 await page.click('.card .job-action')
 await page.waitForSelector('.job-tasks')
 await page.click('#close')
 await page.fill('#search','')
 await page.selectOption('#job','Engineering')
 await page.locator('#courses').evaluate(e=>e.scrollIntoView({behavior:'instant'}))
 await page.screenshot({path:'.local/jobx-desktop.png'})
 for(const [lang,width] of [['zh',320],['en',1280]]){
  await page.setViewportSize({width,height:900})
  await page.goto(base+'/?lang='+lang+'#top30')
  await page.waitForSelector('.card')
  assert.deepEqual(await visibleIds(),topIds)
  await fit()
  for(const id of topIds){
   const p=JSON.parse(readFileSync('dist/site/materials/jobx-'+id+'.json'))
   await page.locator('a.job-action[href="#project-'+id+'"]').evaluate(el=>el.click())
   await page.waitForSelector('.job-tasks')
   const expected=p.tasks.map(x=>x[lang==='zh'?1:0])
   assert.deepEqual(await page.locator('.job-tasks li p').allTextContents(),expected)
   await fit()
   await page.locator('#close').evaluate(el=>el.click())
  }
 }
 await page.goto(base+'/skills#22')
 await page.waitForSelector('dialog[open]')
 assert.match(await page.locator('#name').textContent(),/设计思维/)
 await page.click('#close')
 await page.context().setOffline(true)
 for(const [width,height] of [[1360,960],[320,860]]){
  await page.setViewportSize({width,height})
  await page.goto(pathToFileURL('docs/JobX-Top30.html').href)
  assert.equal(await page.locator('.tile').count(),30)
  await fit()
  await page.screenshot({path:'.local/jobx-skills-'+width+'.png'})
  await page.fill('#q','设计思维')
  assert.equal(await page.locator('.tile').count(),1)
  await page.click('.tile')
  assert.match(await page.locator('#name').textContent(),/设计思维/)
  await fit()
  await page.click('#close')
  await page.click('#reset')
  await page.click('[data-tab=matrix]')
  assert.equal(await page.locator('#rows tr').count(),30)
  await fit()
  await page.screenshot({path:'.local/jobx-matrix-'+width+'.png'})
  await page.selectOption('#sort','low')
  await page.fill('#q','EX067')
  await page.click('#rows button')
  assert.equal(await page.locator('#detail .panel').count(),10)
  await fit()
  await page.click('#close')
  await page.click('[data-tab=rounds]')
  assert.equal(await page.locator('#round option').count(),100)
  const edits=await page.evaluate(()=>{
   const changes=new Set()
   const select=(s,k)=>{const el=document.querySelector(s);el.value=k;el.dispatchEvent(new Event('change'))}
   for(const opt of Array.from(document.querySelector('#which').options)){
    select('#which',opt.value)
    for(let i=1;i<=100;i++){
     select('#round',i)
     const card=document.querySelector('#changes .panel')
     if(!card.textContent.includes('EX'+opt.value.padStart(3,'0'))||card.querySelectorAll('li').length!==Math.floor((i-1)/10))throw Error('Incorrect round '+i)
     const change=card.querySelector('.unit').lastChild.textContent
     const key=handout(true),student=handout(false)
     if(!key.includes(change)||!student.includes('第 '+i+' 版'))throw Error('Handout '+opt.value+'/'+i)
     if(i>=31&&i<=40&&student.includes('给出可观察预期 · '+change))throw Error('Exposed key')
     changes.add(change)
    }
   }
   return changes.size
  })
  assert.equal(edits,3000)
  for(const [id,name] of [['key','评审单'],['handout','练习单']]){
   const ready=page.waitForEvent('download')
   await page.click('#'+id)
   const file=await ready
   assert.equal(file.suggestedFilename(),'EX090-v100-'+name+'.txt')
   const text=readFileSync(await file.path(),'utf8')
   assert.equal(text.includes('给出可观察预期 · '),id==='key')
   assert.equal(text.split('设置否决项 · ').length,11)
  }
  await fit()
  await page.click('[data-tab=axes]')
  assert.equal(await page.locator('.axis').count(),10)
  await fit()
  await page.click('[data-tab=list]')
  await page.click('#reset')
  for(const id of topIds){
   await page.locator('.tile[data-id="'+id+'"]').evaluate(el=>el.click())
   await fit()
   await page.locator('.sticky [data-view=job]').evaluate(el=>el.click())
   assert.equal(await page.locator('#detail > details').count(),10)
   await page.locator('#detail > details > summary').first().evaluate(el=>el.click())
   await fit()
   await page.locator('.sticky [data-view=exam]').evaluate(el=>el.click())
   await page.locator('#answer').fill('EX'+id)
   await page.locator('#detail summary').first().evaluate(el=>el.click())
   await fit()
   await page.locator('.sticky [data-view=review]').evaluate(el=>el.click())
   assert.equal(await page.locator('#detail .panel').count(),10)
   await fit()
   await page.locator('#close').evaluate(el=>el.click())
  }
  await page.locator('.tile').first().click()
  await page.click('.sticky [data-view=exam]')
  assert.equal(await page.inputValue('#answer'),'EX22')
  const downloading=page.waitForEvent('download')
  await page.click('#save')
  const download=await downloading
  assert.equal(download.suggestedFilename(),'EX022-答辩.txt')
  assert(readFileSync(await download.path(),'utf8').includes('EX22'))
  await page.click('#close')
  await page.goto(pathToFileURL('docs/JobX-选课指南.html').href)
  assert.equal(await page.locator('details.drill').count(),20)
  await page.click('[data-set="top"]')
  assert.equal(await page.locator('details.drill').count(),30)
  assert.equal(await page.locator('.drill li a[href^="https://"]').count(),300)
  await page.locator('.drill summary').first().click()
  assert.equal(await page.locator('.drill[open] li:visible').count(),10)
  await fit()
  await page.screenshot({path:'.local/jobx-guide-open-'+width+'.png'})
  for(const [key,total] of [['pilot',20],['all',100]]){
   await page.click('[data-set="'+key+'"]')
   assert.equal(await page.locator('article[data-course]').count(),total)
   await fit()
  }
 }
 assert.deepEqual(errors,[])
 console.log('PASS · 8 role filters · 30 bilingual projects · 30 × 100 editorial rounds · 10 axes · guide and report offline')
}finally{await browser.close()}
