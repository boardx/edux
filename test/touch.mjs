import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

const origin=process.argv[2]||'http://127.0.0.1:24183'
assert(['http://127.0.0.1:24183','https://edux.us'].includes(origin))
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:375,height:810},reducedMotion:'reduce'})
page.setDefaultTimeout(14000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
try{
 const s=await page.context().newCDPSession(page)
 const touch=(type,touchPoints)=>s.send('Input.dispatchTouchEvent',{type,touchPoints})
 const center=async selector=>{
  const b=await page.locator(selector).boundingBox()
  return {x:b.x+b.width/2,y:b.y+b.height/2}
 }
 await page.goto(origin+'/?lang=zh#play-21')
 await page.waitForSelector('.room.still [data-view="3d"]')
 await page.waitForFunction(()=>document.fonts.status==='loaded')
 await page.locator('.bins').scrollIntoViewIfNeeded()
 const card=await center('.slip')
 const bin=await center('[data-bin="1"]')
 await touch('touchStart',[card])
 for(let i=1;i<=6;i++)await touch('touchMove',[{x:card.x+(bin.x-card.x)*i/6,y:card.y+(bin.y-card.y)*i/6}])
 await touch('touchEnd',[])
 await page.waitForSelector('.response.good')
 assert.match(await page.textContent('.points'),/10 XP/)
 await page.locator('.go').tap()
 await page.locator('[data-bin="0"]').tap()
 await page.locator('.go').tap()
 await page.reload()
 await page.waitForSelector('.room.still')
 assert.match(await page.textContent('.points'),/20 XP/)
 assert.equal(await page.locator('[data-pin="2"]').getAttribute('aria-pressed'),'true')
 await page.locator('#switch').tap()
 assert.equal(await page.locator('html').getAttribute('lang'),'en')
 await page.locator('[data-bin="0"]').tap()
 await page.locator('.go').tap()
 await page.locator('[data-pick="1"]').tap()
 await page.waitForSelector('.trophy')
 assert.match(await page.textContent('.points'),/50 XP/)
 assert.match(await page.textContent('.trophy'),/First-try/)
 await page.keyboard.press('Escape')
 assert.equal(await page.locator('dialog[open]').count(),0)
 assert.match(await page.textContent('#mastery'),/1\/100/)
 await page.reload()
 await page.waitForSelector('.card')
 assert.match(await page.textContent('#mastery'),/50 XP/)
 assert.deepEqual(errors,[])
 console.log('Touch drag, reduced motion, saved progress, language handoff and dismissal passed',origin)
}finally{await browser.close()}
