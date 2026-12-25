import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

// This flow creates three rooms and submits a result. Run only against local D1.
const base='http://127.0.0.1:24183'
assert(process.argv.slice(2).every(arg=>arg===base),'Classroom tests are local only')
const browser=await chromium.launch({
 channel:'chrome',
 args:['--enable-unsafe-swiftshader','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']
})
const errors=[]
const owners=new Set()
const isLocal=url=>new URL(url).origin===base
const leak=value=>[...owners].some(key=>value.includes(key))

async function participant(role){
 const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'})
 context.setDefaultTimeout(16000)
 await context.route('**/*',route=>isLocal(route.request().url())?route.continue():route.abort())
 const page=await context.newPage()
 page.on('pageerror',error=>errors.push(role+' '+error.name))
 page.on('request',req=>{
  if(leak(req.url()))errors.push(role+' sent an owner key in a URL')
  if(role==='student'&&leak(req.postData()||''))errors.push('Student sent an owner key')
 })
 return page
}

async function postAfter(page,path,action){
 const [res]=await Promise.all([
  page.waitForResponse(r=>r.url()===base+'/api/'+path&&r.request().method()==='POST'),
  action()
 ])
 assert(res.ok(),path+' returned '+res.status())
 return {sent:res.request().postDataJSON(),body:await res.json()}
}

async function totals(page,total,misses){
 await page.waitForFunction(([n,m])=>
  document.querySelector('#roomTotal')?.textContent.trim()===String(n)&&
  document.querySelector('#miss-0')?.textContent.trim()===String(m),[total,misses])
}

async function dashboard(page,id){
 const address=new URL(page.url())
 assert(isLocal(address)&&address.hash==='#host-'+id,'Unexpected host address')
 const studentInput=page.locator('#studentLink')
 await studentInput.waitFor()
 assert(await studentInput.evaluate(input=>input.readOnly),'Student URL must be read-only')
 const studentURL=new URL(await studentInput.inputValue())
 const teacherURL=new URL(await page.locator('#teacherLink').evaluate(el=>el.value||el.href))
 assert(isLocal(studentURL)&&studentURL.hash==='#join-'+id,'Unexpected student URL')
 assert(isLocal(teacherURL)&&teacherURL.hash==='#teach-21-'+id,'Unexpected colleague URL')
 const html=await page.content()
 for(const value of [address.href,studentURL.href,teacherURL.href,html]){
  assert(!leak(value),'Dashboard exposed an owner key')
 }
 return {studentURL,teacherURL}
}

async function create(page,button='#createRoom',source){
 const {sent,body}=await postAfter(page,'rooms',()=>page.locator(button).click())
 const {roomId,owner,courseId}=body
 assert.equal(sent.courseId,21)
 if(source)assert.equal(sent.source,source)
 if(button==='#createRoom')assert(!sent.owner,'Public creation must not send another teacher’s key')
 assert.equal(courseId,21)
 assert(/^[0-9a-f]{32}$/.test(roomId),'Invalid room ID')
 assert(/^[0-9a-f]{64}$/.test(owner)&&!owners.has(owner),'Missing or reused owner key')
 owners.add(owner)
 await page.waitForURL(url=>url.hash==='#host-'+roomId)
 const links=await dashboard(page,roomId)
 await totals(page,0,0)
 return {roomId,owner,...links}
}

// Exercise the same-origin API from the participant's browser, with no stored host UI state.
async function assertPrivate(page,roomId,owner){
 const result=await page.evaluate(async payload=>{
  const res=await fetch('/api/room',{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)
  })
  return {status:res.status,body:await res.json()}
 },{roomId,owner})
 if(owner){
  assert.equal(result.status,403,'A different room’s credentials must be rejected')
  assert(!('stats' in result.body))
  return
 }
 assert.equal(result.status,200)
 assert.equal(result.body.roomId,roomId)
 assert.equal(result.body.courseId,21)
 assert(!('stats' in result.body)&&!('owner' in result.body),'A non-owner received private room data')
 assert(!leak(JSON.stringify(result.body)),'Public lookup exposed an owner key')
}

try{
 const teacher=await participant('teacher')
 await teacher.goto(base+'/?lang=zh#teach-21')
 const first=await create(teacher)
 const student=await participant('student')
 let submissions=0
 student.on('request',req=>{if(req.url()===base+'/api/complete')submissions++})
 await student.goto(first.studentURL.href)
 await student.locator('.room [data-bin="0"]').waitFor()
 assert.match(await student.locator('.maphead').innerText(),/EX021/)
 assert.equal(await student.locator('#refreshRoom,#roomTotal,#repeatRoom').count(),0)
 await assertPrivate(student,first.roomId)

 const tap=selector=>student.locator(selector).click()
 await tap('[data-bin="0"]')
 await student.locator('.retry').waitFor()
 await tap('[data-bin="1"]')
 await student.locator('.good').waitFor()
 const oldLang=await student.locator('html').getAttribute('lang')
 await tap('#switch')
 await student.waitForFunction(lang=>document.documentElement.lang!==lang,oldLang)
 await student.locator('.good').waitFor()
 await tap('.go')
 for(let i=1;i<=2;i++){
  await tap('[data-bin="0"]')
  await tap('.go')
 }
 await tap('[data-pick="1"]')
 await student.locator('#submitResult').waitFor()
 assert.equal(submissions,0,'Results must wait for the student to submit')
 const {sent,body}=await postAfter(student,'complete',()=>tap('#submitResult'))
 assert.equal(sent.roomId,first.roomId)
 assert.equal(sent.courseId,21)
 assert(/^[0-9a-f]{32}$/.test(sent.receipt))
 assert.deepEqual(sent.misses,[true,false,false,false])
 assert(!('owner' in sent))
 assert.equal(body.received,true)
 await student.locator('#receipt').waitFor()
 assert.equal(submissions,1)

 const refresh=await postAfter(teacher,'room',()=>teacher.locator('#refreshRoom').click())
 assert(refresh.sent.owner===first.owner,'Teacher did not use the local owner key')
 assert.equal(refresh.body.stats.total,1)
 assert.deepEqual(refresh.body.stats.misses,[1,0,0,0])
 await totals(teacher,1,1)
 await teacher.reload()
 await totals(teacher,1,1)
 await dashboard(teacher,first.roomId)

 // Even copying the exact host address into a different profile must not restore its authority.
 const colleague=await participant('colleague')
 await colleague.goto(teacher.url(),{waitUntil:'networkidle'})
 assert.equal(await colleague.locator('#roomTotal,#refreshRoom,#repeatRoom').count(),0)
 await assertPrivate(colleague,first.roomId)
 await colleague.goto(first.teacherURL.href)
 const shared=await create(colleague,'#createRoom',first.roomId)
 assert.notEqual(shared.roomId,first.roomId)
 await assertPrivate(colleague,first.roomId,shared.owner)

 const repeat=await create(teacher,'#repeatRoom')
 assert.equal(new Set([first.roomId,shared.roomId,repeat.roomId]).size,3)
 await assertPrivate(teacher,repeat.roomId,first.owner)
 assert.equal(submissions,1)
 assert.deepEqual(errors,[])
 console.log('Local classroom passed: opt-in results, language switch, owner isolation, reload, repeat and colleague handoff')
}finally{
 await browser.close()
}
