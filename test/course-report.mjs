import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {pilots} from '../scripts/whole-course.mjs'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL('docs/course-cycles/index.html').href)
 await page.waitForSelector('#menu button',{timeout:5000})
 for(const width of [320,1280]){
  await page.setViewportSize({width,height:800})
  const rounds=await page.evaluate(ids=>{
   let seen=0
   for(const id of ids){
    document.querySelector('[data-id="'+id+'"]').click()
    if(Number(document.querySelector('#course').value)!==id)throw Error('Bad id')
    for(let n=1;n<=10;n++){
     document.querySelector('[data-round="'+n+'"]').click()
     const text=document.querySelector('#body').textContent
     if(!text.includes('第 '+n+' 轮')||!text.includes('浏览器')&&!text.includes('验收目标')||!text.includes('查看整课流程证据'))throw Error(id+' '+n)
     if(id===71&&!text.includes('追加复评 2'))throw Error('Missing followup')
     if(document.body.scrollWidth>innerWidth+2)throw Error('overflow '+id+' '+n+' '+document.body.scrollWidth)
     seen++
    }
   }
   return seen
  },pilots)
  assert.equal(rounds,200)
  console.log(width,rounds,'review cards')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
