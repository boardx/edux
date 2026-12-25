import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {roomFlow} from './room-flow.mjs'
const base=process.argv[2]||'http://127.0.0.1:24183'
assert(['http://127.0.0.1:24183','https://edux.us'].includes(base))
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[]
let page
try{
 // Hold the catalogue response until after a click on the already visible hero.
 page=await browser.newPage()
 page.setDefaultTimeout(16000)
 let release
 const gate=new Promise(resolve=>{release=resolve})
 await page.route('**/library.json',async route=>{await gate;await route.continue()})
 await page.goto(base+'/?lang=zh',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>document.documentElement.lang==='zh')
 assert.equal(await page.locator('.card').count(),0)
 await page.locator('#start').click()
 assert.equal(new URL(page.url()).hash,'#play-21')
 assert.match(await page.locator('#body').innerText(),/加载中/)
 release()
 await page.waitForSelector('[data-view="3d"]')
 assert.match(await page.locator('#subject').textContent(),/座位/)
 await page.close()
 console.log('Cold-start navigation passed before the catalogue was loaded')
 for(const id of [21,1,92,100]){
  const c=JSON.parse(readFileSync('dist/site/materials/'+id+'.json'))
  page=await browser.newPage()
  page.setDefaultTimeout(9000)
  page.on('pageerror',err=>errors.push(err.message))
  const flat=id===100
  if(flat)await page.addInitScript(()=>{
   const get=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    return type==='webgl2'?null:get.call(this,type,...args)
   }
  })
  console.log(id,await roomFlow(page,base,c,{shot:'class-'+id,flat}))
  assert.deepEqual(errors,[])
  await page.close()
 }
 console.log('Student challenge checks passed',base)
}catch(e){
 console.log(errors)
 await page.screenshot({path:'.local/issue.png'})
 throw e
}finally{await browser.close()}
