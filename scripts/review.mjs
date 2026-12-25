import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {tracks,validate} from './missions.mjs'
import {digest} from './episodes.mjs'
export const site='dist/site/',read=f=>readFileSync(site+f,'utf8'),draft=process.argv.includes('--draft')
const base='http://127.0.0.1:24183'
const stamp=()=>new Date().toISOString()
const catalogue=JSON.parse(read('library.json'))
const runtime=digest(['learn.js','learn.css','index.html','app.js','job-paths.js','play.css','style.css'].map(read).concat(readFileSync('scripts/review.mjs','utf8')))
const log=[],errors=[]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
mkdirSync('.local/missions',{recursive:true})
const test=async task=>{
 const {r,round,id,minutes,project}=task
 const $=s=>document.querySelector(s)
 const expect=(value,why)=>{if(!value)throw Error(id+' / '+round+' '+why)}
 const tap=selector=>{
  const node=$(selector)
  expect(node&&!node.matches(':disabled')&&node.getClientRects().length,'cannot operate '+selector)
  node.click()
 }
 const fill=(selector,v)=>{
  const input=$(selector)
  input.value=v
  input.dispatchEvent(new Event('input',{bubbles:true}))
 }
 const checkFit=()=>{
  const nodes=['dialog','.steps-nav','.scene','.choices','.study-grid','.connections','.result','.case-side','#playbar','#body']
  for(const selector of nodes){
   const el=$(selector)
   if(el&&el.clientWidth>0)expect(el.scrollWidth<=el.clientWidth+2,selector+' overflow '+el.scrollWidth+' vs '+el.clientWidth)
  }
 }
 const pixels=()=>{
  const ctx=$('.scene canvas').getContext('2d')
  const copy=document.createElement('canvas')
  copy.width=100;copy.height=50
  const draw=copy.getContext('2d')
  draw.drawImage(ctx.canvas,0,0,100,50)
  const data=new Uint32Array(draw.getImageData(0,0,100,50).data.buffer)
  expect(new Set(data).size>18,'blank artwork')
  return data.reduce((a,b)=>Math.imul(a^b,16777619),2166136261)>>>0
 }
 const change=(good)=>{
  const a=r.answer
  if(r.kind==='branch'||r.kind==='select'){
   const indices=good?a:[r.items.findIndex((_,j)=>!a.includes(j))]
   indices.forEach(k=>tap('[data-pick="'+k+'"]'))
   if(r.kind==='branch')expect($('.effect').textContent===r.effects[indices[0]][1],'branch effect')
  }else if(r.kind==='tune'){
   fill('#amount',good?a[0]:r.range[2])
   expect($('output').textContent.includes(good?a[0]:r.range[2]),'live quantity')
  }else if(r.kind==='pair'){
   a.forEach((v,k)=>{tap('[data-left="'+k+'"]');tap('[data-right="'+(good?v:(v+1)%a.length)+'"]')})
  }else if(good){
   const order=r.items.map((_,k)=>k)
   for(let k=0;k<a.length;k++){
    let j=order.indexOf(a[k])
    while(j>k){
     tap('[data-pos="'+j+'"] [data-move="-1"]')
     ;[order[j-1],order[j]]=[order[j],order[j-1]]
     j--
    }
   }
  }
 }
 expect($('.steps-nav [aria-current]').dataset.goto===String(round-1),'sequence')
 expect($('.task-side h3').textContent===r.title[1]&&$('.research p').textContent===r.source.finding[1],'Chinese/source')
 expect($('.research a').getAttribute('href')===r.source.url,'citation')
 checkFit()
 const before=pixels()
 const {draw}=await import('/scenes/s'+id+'.js')
 const virtual=document.createElement('canvas')
 virtual.width=640;virtual.height=320
 const context=virtual.getContext('2d')
 const initial=r.kind==='order'?r.items.map((_,k)=>k):r.kind==='pair'?r.items.map(()=>-1):r.kind==='tune'?[r.range[2]]:[]
 const snapshot=(time,values,focus)=>{
  context.save()
  context.clearRect(0,0,640,320)
  draw(context,{time,values,focus,round,kind:r.kind,range:r.range||null,zh:true,items:(r.items||[]).map(p=>p[1]),count:values.filter(v=>v>=0).length,complete:false,error:false})
  context.restore()
  return virtual.toDataURL()
 }
 const idle=snapshot(0,initial,-1)
 expect(idle!==snapshot(.7,initial,-1),'missing motion over time')
 expect(idle!==snapshot(0,r.answer,0),'no response to input')
 expect($('.steps-nav').children.length===round+1,'unapproved mission visible')
 if(round===1){
  expect($('.lesson-plan summary').innerText.includes(String(minutes)),'time')
  tap('.study-goal summary')
  fill('#personal-goal','Study '+id);fill('#deadline','2027-02-15')
  tap('#keep')
 }
 tap('#switch')
 expect($('.task-side h3').textContent===r.title[0]&&$('.research p').textContent===r.source.finding[0],'English/source')
 checkFit()
 tap('#switch')
 tap('[data-certainty="90"]')
 change(false)
 tap('#check-work')
 expect($('.try')?.textContent.includes(r.hint[1]),'no hint')
 expect($('#studyXP').textContent===(round-1)*10+' XP','miss got points')
 if(round===1){
  tap('#check-work');tap('#reveal')
  expect($('#worked').innerText.includes(r.why[1]),'example')
 }
 checkFit()
 tap('#reset-work')
 change(true)
 const manipulated=pixels()
 tap('#check-work')
 expect($('.good')?.textContent.includes(r.why[1]),'missing rationale')
 expect($('#studyXP').textContent===round*10+' XP','score')
 expect($('.reflect label').textContent===r.transfer[1],'transfer')
 const after=pixels()
 expect(before!==after||manipulated!==before,'unchanged scene')
 checkFit()
 if(round===1){
  tap('#replay');change(true);tap('#check-work')
  expect($('#studyXP').textContent==='10 XP','replay points')
 }
 fill('#note','evidence '+round)
 const step=JSON.parse(localStorage.getItem('edux:learning:v2:'+id)).steps[round-1]
 expect(step.confidence===90&&!step.firstCorrect&&step.solved&&step.tries>=2&&step.note==='evidence '+round,'lost state')
 return {before,manipulated,after,attempts:step.tries}
}
try{
 let revision
 const page=await browser.newPage({reducedMotion:'no-preference'})
 await page.route(base+'/missions/*.json',route=>{
  if(!revision||!route.request().url().endsWith('/'+revision.id+'.json'))return route.abort()
  return route.fulfill({json:revision,headers:{'cache-control':'no-store'}})
 })
 page.on('pageerror',err=>errors.push(err.message))
 page.setDefaultTimeout(7000)
 for(const id of tracks){
  const c=catalogue[id-1]
  if(draft&&(!c.study||!existsSync(site+'scenes/s'+id+'.js')))continue
  const m=JSON.parse(read('missions/'+id+'.json'))
  validate(m,id)
  const input=digest([m,read('scenes/s'+id+'.js'),c,runtime])
  const evidence='.local/missions/'+id+'.json'
  if(process.argv.includes('--resume')&&existsSync(evidence)){
   const previous=JSON.parse(readFileSync(evidence))
   if(previous.input===input&&previous.rounds?.length===10){log.push(previous);continue}
  }
  console.log('START',id,c.titleZh)
  const minutes=m.rounds.reduce((n,r)=>n+r.minutes,m.projectMinutes)
  assert.equal(minutes,c.study.total)
  const rec={id,title:c.titleZh,minutes,reference:m.comparator.url,runtime,input,rounds:[]}
  const approved=[]
  for(const [j,r] of m.rounds.entries()){
   const start=stamp(),round=j+1,width=[390,1280,320,1024,375,1440,412,1140,360,900][j]
   // Publish only the next activity on top of this course's accepted build.
   revision={...m,rounds:[...approved,r]}
   const build=digest(revision)
   await page.setViewportSize({width,height:860})
   if(!j)await page.goto(base+'/?lang=zh#learn-'+id,{waitUntil:'domcontentloaded'})
   else await page.evaluate(hash=>{location.hash=hash},'#learn-'+id+'-'+round)
   await page.waitForSelector('.steps-nav [aria-current][data-goto="'+j+'"]')
   if(!j){
    const compare=await page.evaluate(async()=>{
     const canvas=document.querySelector('.scene canvas'),first=canvas.toDataURL()
     for(let i=0;i<7;i++){
      await new Promise(resolve=>setTimeout(resolve,210))
      if(first!==canvas.toDataURL())return true
     }
     return false
    })
    assert(compare,'no motion '+id)
    rec.motion=true
   }
   const result=await page.evaluate(test,{r,round,id,minutes,project:m.project})
   assert.deepEqual(errors,[])
   approved.push(r)
   rec.rounds.push({round,build,start,accepted:stamp(),width,question:r.task[1],upgrade:r.kind,source:r.source.url,insight:r.source.finding[1],...result,nextIssue:m.rounds[j+1]?.task[1]||m.project[1]})
   writeFileSync('.local/missions/'+id+'.progress.json',JSON.stringify(rec))
  }
  assert.equal(rec.rounds.at(-1).build,digest(m))
  await page.locator('#next-mission').click()
  assert.equal(await page.locator('.calibrate progress').first().getAttribute('value'),'90')
  await page.fill('#project','Project '+id+' · check the evidence')
  await page.locator('#submit-project').click()
  const downloadPromise=page.waitForEvent('download')
  await page.locator('#portfolio').click()
  const text=readFileSync(await (await downloadPromise).path(),'utf8')
  for(const check of ['Project '+id,'evidence 10',m.rounds[9].source.url])assert(text.includes(check))
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForSelector('#project')
  assert((await page.inputValue('#project')).includes('Project '+id))
  await page.locator('.course-home').click()
  await page.waitForSelector('.home-study')
  assert.match(await page.locator('.course-list').innerText(),new RegExp('Study '+id))
  assert.deepEqual(errors,[])
  rec.portfolio=rec.restored=true
  log.push(rec)
  writeFileSync(evidence,JSON.stringify(rec,null,2))
  console.log('PASS',id,'10/10',minutes,'min')
 }
 if(!draft){
  assert.equal(log.length,tracks.length)
  writeFileSync('docs/mission-acceptance.json',JSON.stringify(log,null,2)+'\n')
  console.log('PASS',log.length,'courses,',log.length*10,'missions')
 }
}finally{await browser.close()}

