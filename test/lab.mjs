import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
const base=process.argv[2]||'http://127.0.0.1:24183'
const local=base==='http://127.0.0.1:24183'
assert(local||base==='https://edux.us')
mkdirSync('.local',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}})
 page.setDefaultTimeout(12000)
 page.on('pageerror',err=>{console.error(err.message);errors.push(err.message)})
 await page.goto(base,{waitUntil:'networkidle'})
 const brand=page.locator('header .brand')
 assert.equal(await brand.getAttribute('aria-label'),'Education X')
 await brand.screenshot({path:'.local/brand.png'})
 await page.locator('a[href="#course-21"]').first().click()
 await page.locator('a[href="#lab-21"]').first().click()
 await page.waitForSelector('#prediction')
 assert.match(await page.locator('.case').innerText(),/Reed Bay Library/)
 await page.screenshot({path:'.local/lab.png'})
 await page.click('#runAI')
 assert.match(await page.textContent('#runMsg'),/prediction/)
 await page.fill('#prediction','The bags may suggest a seat is taken. I would look for a competing explanation.')
 await page.click('#runAI')
 if(local){
  await page.waitForSelector('#source')
  await page.fill('#source','Test fixture')
  await page.fill('#recording','This is a fixture. <img src=x> Try a sign.')
  await page.click('#attach')
  assert.equal(await page.locator('.model img').count(),0)
 }else{
  await page.waitForSelector('.model p',{timeout:23000})
  console.log('Live AI response', (await page.textContent('.model p')).slice(0,240))
 }
 await page.click('#advance')
 assert.match(await page.textContent('#checkMsg'),/evidence/)
 await page.fill('#check','Nine seats had bags, but only two visitors gave reasons for leaving.')
 await page.fill('#decision','I reject the assumption about all ten visitors.')
 await page.check('#keep')
 await page.click('#advance')
 await page.reload()
 await page.waitForSelector('#prediction')
 assert.match(await page.locator('#allInput').inputValue(),/Prior AI response/)
 assert.match(await page.textContent('#progress'),/1\/4/)
 await page.uncheck('#keep')
 if(local){
  for(let j=2;j<=4;j++){
   await page.fill('#prediction','A paired test should check order effects.')
   await page.locator('#import summary').click()
   await page.fill('#source','Test fixture '+j)
   await page.fill('#recording','Testing a changed prediction '+j)
   await page.click('#attach')
   await page.fill('#check','Checked against the paired walkthroughs.')
   await page.fill('#decision','Revise and test another layout.')
   await page.click('#advance')
  }
  assert.match(await page.textContent('#progress'),/4\/4/)
 }
 const pending=page.waitForEvent('download')
 await page.click('#logFile')
 const log=readFileSync(await (await pending).path(),'utf8')
 assert.match(log,/Nine seats had bags/)
 assert.match(log,/I reject/)
 if(local)assert.match(log,/Testing a changed prediction 4/)
 await page.setViewportSize({width:375,height:810})
 await page.goto(base+'/#lab-92')
 await page.waitForFunction(()=>document.querySelector('.case')?.textContent.includes('240'))
 await page.screenshot({path:'.local/lab-phone.png'})
 assert(await page.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth))
 await page.goto(base+'/#lab-100')
 await page.waitForFunction(()=>document.querySelector('#body .tag')?.textContent.includes('EX100'))
 assert.equal(await page.locator('[data-stage]').count(),4)
 assert.deepEqual(errors,[])
 console.log('AI labs passed',base)
}finally{await browser.close()}
