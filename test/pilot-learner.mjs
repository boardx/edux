// Browser contract test with a local in-memory replica. No external requests.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome'})
try{
 const context=await browser.newContext({viewport:{width:345,height:812},hasTouch:true})
 const page=await context.newPage(),errors=[],calls=[]
 await page.clock.install()
 const code='0123456789abcdef0123456789abcdef'
 const questions=Array.from({length:2},()=>({stem:['Select 1','选择 1 <i>'],options:[['0','0'],['1','1'],['2','2']]}))
 let state=null,fail=false
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(3500)
 await context.route('**/*',async route=>{
  const req=route.request(),{pathname}=new URL(req.url())
  if(pathname==='/api/pilot/learn'){
   const body=req.postDataJSON()
   calls.push(body)
   const {action,rating,issue,step,mask,seconds,filed}=body
   if(fail)return route.fulfill({status:503,json:{error:'offline'}})
   if(action==='start')state={step:1,mask:0,seconds:0,pre:2,finished:false,post:null,rating:null,issue:null}
   if(action==='progress')Object.assign(state,{step,mask,seconds,finished:filed&&mask===1023})
   if(action==='rate')Object.assign(state,{rating,issue})
   if(action==='post')state.post=2
   if(action==='withdraw'){state=null;return route.fulfill({json:{deleted:true}})}
   return route.fulfill({json:{revision:'r1',role:'student',questions,state}})
  }
  if(pathname==='/' )return route.fulfill({contentType:'text/html',body:`
  <meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8">
  <link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/learn.css">
  <link rel="stylesheet" href="/pilot-learner.css">
  <div id="body"><div class="learn"><div class="pilot-host"></div></div></div>
  <script type="module">
  import {pilotView,pilotProgress,pilotLeave} from '/pilot-learner.js'
  window.mount=(mask=0,lang='zh')=>{
   const host=document.createElement('div')
   host.className='pilot-host'
   document.querySelector('.pilot-host').replaceWith(host)
   pilotView({host,id:41,step:1,lang,mask,filed:false})
  }
  window.pass=(mask,filed=false)=>pilotProgress({id:41,step:filed?11:1,mask,filed})
  window.leave=()=>pilotLeave(41)
  mount()
  </script>`})
  if(/^\/(?:pilot-learner.js|[\w-]+\.css)$/.test(pathname))return route.fulfill({body:readFileSync('public'+pathname),contentType:pathname.endsWith('js')?'text/javascript':'text/css'})
  return route.abort()
 })
 const click=action=>page.click('[data-pilot="'+action+'"]')
 const wait=action=>page.waitForSelector('[data-pilot="'+action+'"]:enabled')
 const answer=async action=>{
  await wait(action)
  await page.check('[name=q0][value="1"]')
  await page.check('[name=q1][value="1"]')
  await click(action)
 }
 const join=async()=>{
  await page.fill('[name=code]',code)
  await click('inspect')
  await page.check('[name=adult]')
  await click('inspect')
  assert.equal(calls.length,0)
  await page.check('[name=consent]')
  await click('inspect')
 }
 const fits=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 await page.goto('http://127.0.0.1/')
 assert.equal(await page.locator('details').getAttribute('open'),null)
 await page.evaluate(()=>mount(7))
 await page.click('summary')
 await join()
 await wait('cancel')
 assert.equal(await page.locator('[data-pilot=start]').count(),0)
 calls.length=0
 await page.goto('http://127.0.0.1/?pilot=1')
 await fits()
 await join()
 await wait('start')
 assert.equal(await page.locator('legend i').count(),0)
 await fits()
 await answer('start')
 await page.waitForSelector('details:not([open])')
 await page.clock.fastForward(75000)
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('edux:pilot:v1:41')).seconds>=59)
 const elapsed=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('edux:pilot:v1:41')).seconds)
 const first=await elapsed()
 assert.equal(first,60)
 await page.clock.fastForward(75000)
 assert.equal(await elapsed(),first)
 await page.click('summary')
 await wait('rate')
 await page.selectOption('[name=rating]','6')
 await page.evaluate(()=>mount(0,'en'))
 assert.equal(await page.inputValue('[name=rating]'),'6')
 await page.selectOption('[name=issue]','pace')
 await click('rate')
 await wait('resume')
 assert.equal(state.rating,6)
 await page.clock.fastForward(30000)
 assert.equal(await elapsed(),first)
 await click('resume')
 await page.click('summary')
 const second=await context.newPage()
 second.setDefaultTimeout(3500)
 await second.goto('http://127.0.0.1/?pilot=1')
 await second.waitForSelector('details:not([open])')
 const before=await elapsed()
 await page.clock.fastForward(16000)
 const added=await elapsed()-before
 assert.ok(added>=15&&added<=17,'Only one visible tab may count time, saw '+added+'s')
 await second.evaluate(()=>leave())
 await second.close()
 fail=true
 await page.evaluate(()=>pass(1))
 await page.waitForSelector('[role=status]:not(:empty)')
 fail=false
 await page.evaluate(()=>window.dispatchEvent(new Event('online')))
 await page.waitForSelector('[role=status]:empty',{state:'attached'})
 assert.equal(state.mask,1)
 await page.reload()
 await page.waitForSelector('details:not([open])')
 await page.evaluate(()=>pass(1023,true))
 await wait('post')
 await answer('post')
 await wait('confirm')
 assert.equal(state.post,2)
 await page.selectOption('[name=rating]','8')
 await click('rate')
 await wait('confirm')
 assert.equal(state.rating,8)
 await click('confirm')
 await click('withdraw')
 await page.waitForSelector('[data-pilot=inspect]',{state:'attached'})
 assert.equal(await page.evaluate(()=>localStorage.getItem('edux:pilot:v1:41')),null)
 assert.equal(state,null)
 assert(calls.every(c=>c.code===code&&c.course===41))
 assert.deepEqual(errors,[])
 console.log('Mock trial · mobile consent, prior progress, early rating, idle, two tabs, retry, reload, post and withdrawal passed')
}finally{await browser.close()}
