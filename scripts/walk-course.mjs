// A scripted usability regression, run against the complete course with no
// shortcuts in storage. A reviewer supplies field notes and a project. The
// answer key is for testing control paths, never evidence of student ability.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {raw,input,json} from './whole-course.mjs'
import {existsSync} from 'node:fs'

function completeLessons({rounds,id,lang,start,end,cycle,notes,hintChanges,support={}}){
 const ix=lang==='zh'?1:0,loc=p=>p[ix]
 const $=s=>document.querySelector(s)
 const all=s=>Array.from(document.querySelectorAll(s))
 const state=()=>JSON.parse(localStorage.getItem('edux:learning:v2:'+id))
 const clean=s=>s.replace(/\s+/g,' ').trim()
 let current=start
 const check=(v,why)=>{if(!v)throw Error('EX'+id+' activity '+(current+1)+' '+why)}
 const need=sel=>{
  const node=$(sel)
  check(node&&node.getClientRects().length&&getComputedStyle(node).visibility!=='hidden','inaccessible '+sel)
  return node
 }
 const tap=sel=>{
  const node=need(sel)
  check(!node.matches(':disabled'),'disabled '+sel)
  node.click()
 }
 const fill=(sel,value)=>{
  const node=need(sel)
  node.value=value
  node.dispatchEvent(new Event('input',{bubbles:true}))
 }
 const shown=(sel,expected)=>{
  const value=clean(need(sel).innerText)
  check(value.includes(clean(expected)),'wrong copy in '+sel+' ('+value.slice(0,90)+')')
  return value
 }
 const fit=()=>{
  for(const node of all('dialog,#body,#playbar,.study-grid,.choices,.result,.reflect,.steps-nav,.connections,.project-view')){
   check(!node.clientWidth||node.scrollWidth<=node.clientWidth+2,'horizontal overflow '+(node.className||node.id))
  }
 }
 const supportChecked=[]
 const inspect=(name,copy)=>{
  const node=$('[data-help="'+name+'"]')
  check(node,'missing '+name)
  for(const pair of copy)check(clean(node.textContent).includes(clean(loc(pair))),'incorrect '+name+' support')
  if(node.matches('details.kit-doc')&&(current===0||current===10)){
   const wasOpen=node.open
   if(!wasOpen)node.querySelector('summary').click()
   const nested=node.querySelector('details')
   if(nested&&!nested.open)nested.querySelector('summary').click()
   for(const pair of copy)check(clean(node.innerText).includes(clean(loc(pair))),'unreadable '+name+' support')
   fit()
   if(nested?.open)nested.querySelector('summary').click()
   if(!wasOpen)node.querySelector('summary').click()
  }
  supportChecked.push(name)
  return node
 }
 const decision=name=>{
  const model=support[name]
  const details=inspect(name,[model.claim,...model.choices])
  const selector='details[data-help="'+name+'"]'
  if(!details.open)tap(selector+' summary')
  tap(selector+' [data-option="'+(1-model.correct)+'"]')
  const wrong=clean(need(selector+' .decision-result').innerText)
  check(wrong.length,'no feedback on '+name+' error')
  tap(selector+' [data-option="'+model.correct+'"]')
  const right=shown(selector+' .decision-result',loc(model.reason))
  check(right!==wrong,'same response on '+name+' correction')
  fit()
  if(details.open)tap(selector+' summary')
 }
 if(start===10){
  const sheets=all('.worksheets details')
  check(sheets.length===(id===62?3:1),'wrong number of worksheets')
  for(const [n,sheet] of sheets.entries()){
   sheet.querySelector('summary').click()
   fit()
   const fields=[...sheet.querySelectorAll('[data-cell]')]
   check(fields.length>=6&&fields.every(f=>f.getClientRects().length&&f.getAttribute('aria-label')),'worksheet not accessible')
   const first=fields[0].dataset.cell
   fill('.worksheets [data-cell="'+first+'"]',notes[n].slice(0,100))
   check(state().cells[+first]===notes[n].slice(0,100),'lost worksheet')
   sheet.querySelector('summary').click()
  }
  const evidence=$('.project-evidence')
  if(evidence){
   tap('.project-evidence summary')
   for(const note of notes)check(clean(evidence.innerText).includes(clean(note)),'missing project evidence')
   fit()
   tap('.project-evidence summary')
  }
  if(support.recall)decision('recall')
  if(support.exemplar)inspect('exemplar',support.exemplar)
  if(support.template){
   tap('button[data-help="template"]')
   check(clean(need('#project').value).includes(clean(loc(support.template))),'template not inserted')
   supportChecked.push('template')
  }
  return {supportChecked}
 }
 if(start===11){
  if(support.criteria){
   const box=inspect('criteria',support.criteria)
   const outer=box.closest('details')
   if(outer&&!outer.open)outer.querySelector('summary').click()
   const inputs=Array.from(box.querySelectorAll('input[type="checkbox"]'))
   check(inputs.length===3,'incomplete criteria')
   const progress=()=>need('[data-help="criteria"] output').innerText.replace(/\s+/g,'')
   check(progress().includes('0/3'),'unexpected initial criteria progress')
   for(const input of inputs){
    check(input.getClientRects().length&&!input.disabled,'criterion not actionable')
    if(!input.checked)input.click()
   }
   check([...box.querySelectorAll(':checked')].length===3,'criteria incomplete')
   check(progress().includes('3/3'),'criteria counter did not advance')
   fit()
  }
  return {supportChecked}
 }
 const raster=document.createElement('canvas')
 raster.width=160;raster.height=80
 const ctx=raster.getContext('2d',{willReadFrequently:true})
 const pixels=()=>{
  ctx.clearRect(0,0,raster.width,raster.height)
  ctx.drawImage(need('.scene canvas'),0,0,raster.width,raster.height)
  const pixels=new Uint32Array(ctx.getImageData(0,0,raster.width,raster.height).data.buffer)
  check(new Set(pixels).size>18,'empty animation')
  return pixels.reduce((h,p)=>Math.imul(h^p,16777619),2166136261)>>>0
 }
 const choose=(r,right)=>{
  const a=r.answer
  if(r.kind==='select'||r.kind==='branch'){
   const wrong=r.items.map((_,k)=>k).filter(k=>!a.includes(k))
   const picked=right?a:[wrong[cycle%wrong.length]]
   for(const k of picked)tap('[data-pick="'+k+'"]')
   if(r.kind==='branch')shown('.effect',loc(r.effects[picked[0]]))
  }else if(r.kind==='pair'){
   for(const [left,target] of a.entries()){
    tap('[data-left="'+left+'"]')
    tap('[data-right="'+(right?target:(target+1)%a.length)+'"]')
   }
  }else if(r.kind==='order'){
   const permutation=r.items.map((_,k)=>k)
   if(right)for(let k=0;k<a.length;k++){
    let pos=permutation.indexOf(a[k])
    while(pos>k){
     tap('[data-pos="'+pos+'"] [data-move="-1"]')
     ;[permutation[pos-1],permutation[pos]]=[permutation[pos],permutation[pos-1]]
     pos--
    }
   }
  }else if(r.kind==='tune'){
   const x=right?a[0]:r.range[2]
   fill('#amount',x)
   shown('.choices output',String(x))
  }else check(false,'unknown control '+r.kind)
 }
 const records=[]
 for(;current<end;current++){
  const j=current,r=rounds[j]
  check(need('.steps-nav [aria-current]').dataset.goto===String(j),'wrong activity')
  check(all('.steps-nav button').length===11,'partial course')
  check(document.documentElement.lang===lang,'wrong language')
  const title=shown('.task-side h3',loc(r.title))
  const task=shown('.task-side h3 + p',loc(r.task))
  const goal=shown('.scenario',loc(r.goal))
  const finding=shown('.research',loc(r.source.finding))&&loc(r.source.finding)
  const link=need('.research a').getAttribute('href')
  check(link===r.source.url,'wrong research reference')
  if(!j&&support.brief)inspect('brief',[support.brief])
  if(!j&&support.challenge)decision('challenge')
  if(support.worked)inspect('worked',support.worked)
  if(support.resources)inspect('resources',[support.resources])
  if(support.lens&&r.kind==='tune'){
   const lensIndex=rounds.slice(0,j).filter(t=>t.kind==='tune').length
   inspect('lens',[support.lens[lensIndex]])
  }
  const choices=need('.choices').innerText
  for(const item of [...(r.items||[]),...(r.targets||[])])check(clean(choices).includes(clean(loc(item))),'option missing '+loc(item))
  const controls=r.kind==='tune'?[...r.range,loc(r.unit)]:[...r.items,...(r.targets||[])].map(loc)
  const checkDepth=Math.round(need('#check-work').getBoundingClientRect().bottom/innerHeight*100)/100
  fit()
  if(!j){
   tap('.lesson-plan summary')
   check(all('.plan-table button').length===10,'missing activity breakdown')
   tap('.lesson-plan summary')
   tap('#keep')
   tap('#switch')
   shown('.task-side h3',r.title[1-ix])
   fit()
   tap('#switch')
   shown('.task-side h3',title)
   check(need('#keep').getAttribute('aria-pressed')==='true','lost bookmark on switch')
  }
  const before=pixels()
  const deliberateMiss=(j+cycle)%2===0||hintChanges[j]
  const confidence=[30,60,90][(j+cycle)%3]
  tap('[data-certainty="'+confidence+'"]')
  let hint=''
  if(deliberateMiss){
   choose(r,false)
   tap('#check-work')
   hint=shown('.try',loc(r.hint))
   if(support.rescue)inspect('rescue',[support.rescue[j<5?0:1]])
   shown('#studyXP',j*10+' XP')
   fit()
   tap('#reset-work')
  }
  choose(r,true)
  const action=pixels()
  tap('#check-work')
  const feedback=shown('.good',loc(r.why))
  const transfer=shown('.reflect label',loc(r.transfer))
  if(support.bridge&&(j===4||j===9))inspect('bridge',[support.bridge[j===4?0:1]])
  shown('#studyXP',(j+1)*10+' XP')
  const after=pixels()
  check(before!==action||before!==after,'no visible response on canvas')
  fit()
  fill('#note',notes[j])
  const entry=state().steps[j]
  check(entry.solved&&entry.firstCorrect===!deliberateMiss&&entry.confidence===confidence&&entry.note===notes[j]&&entry.tries===(deliberateMiss?2:1),'incorrect saved result')
  records.push({title,task,goal,kind:r.kind,controls,finding,source:link,attempts:entry.tries,first:entry.first,confidence,hint,feedback,transfer,checkDepth,frames:[before,action,after]})
  tap('#next-mission')
 }
 fit()
 return {records,supportChecked}
}

export async function walk(browser,{base='http://127.0.0.1:24183',id,lang='zh',width=1280,mission,notes,artifact,phase,cycle=1}){
 assert(['127.0.0.1','localhost'].includes(new URL(base).hostname),'local test only')
 assert(mission.id===id&&mission.rounds.length===10)
 assert(notes?.length===10&&notes.every(x=>typeof x==='string'&&x.trim()))
 assert(typeof artifact==='string'&&artifact.trim())
 const sampleFile=input(id,'sample'),prior='.local/course-cycles/'+id+'-'+cycle+'-pre.json'
 const updated=cycle>=6&&existsSync(sampleFile)&&(phase!=='post'||!existsSync(prior)||!!json(prior).updated)
 if(updated){
  const sample=json(sampleFile)
  artifact=sample.artifact
  if(sample.notes)notes=sample.notes
 }
 const started=Date.now(),height=width<400?740:900
 const context=await browser.newContext({viewport:{width,height},acceptDownloads:true,hasTouch:width<768})
 try{
  const page=await context.newPage(),errors=[]
  if(phase!=='release')await page.route('**/missions/'+id+'.json',route=>route.fulfill({json:mission}))
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(8000)
  const key='edux:learning:v2:'+id
  const wait=selector=>page.waitForSelector(selector,{state:'visible'})
  const hit=selector=>page.evaluate(sel=>document.querySelector(sel).click(),selector)
  const course='.course-list a[href="#learn-'+id+'"]'
  await page.goto(base+'/?lang='+lang+'#study',{waitUntil:'domcontentloaded'})
  await wait(course)
  const card=await page.locator(course).innerText()
  await hit(course)
  await wait('.studio canvas')
  const hintChanges=raw(id).rounds.map((r,j)=>r.hint.some((label,k)=>label!==mission.rounds[j].hint[k]))
  const args={rounds:mission.rounds,id,lang,cycle,notes,hintChanges,support:mission.support}
  const steps=[],supportChecked=[]
  const runPart=async(start,end)=>{
   const result=await page.evaluate(completeLessons,{...args,start,end})
   steps.push(...(result.records||[]))
   supportChecked.push(...result.supportChecked)
  }
  if(phase==='release'&&mission.support?.resources){
   await hit('#case-toggle')
   const caseFile=page.locator('#quick-file')
   assert(await caseFile.isVisible())
   assert((await caseFile.textContent()).includes(mission.support.resources[lang==='zh'?1:0]))
   await hit('[data-hidefile]')
   assert(!(await caseFile.isVisible()))
  }
  await runPart(0,5)
  await page.reload({waitUntil:'domcontentloaded'})
  await wait('.studio canvas')
  assert.equal(await page.locator('#studyXP').innerText(),'50 XP')
  await runPart(5,10)
  await wait('#project')
  const project=await page.locator('.project-heading').innerText()
  assert(project.includes(mission.project[lang==='zh'?1:0]))
  await runPart(10)
  await page.fill('#project',artifact)
  await runPart(11)
  if(phase==='release'){
   await hit('.worksheets summary')
   const download=page.waitForEvent('download')
   await hit('[data-sheet="0"]')
   const csv=await readFile(await (await download).path(),'utf8')
   assert(csv.includes(notes[0].slice(0,100).replaceAll('"','""')))
   await hit('.worksheets summary')
   if([21,61].includes(id)){
    await hit('.sx-studio summary')
    assert(await page.locator('.sx-studio canvas').isVisible())
    await hit('.sx-studio summary')
   }
  }
  await hit('#submit-project')
  await wait('#filed:not(:empty)')
  const downloading=page.waitForEvent('download')
  await hit('#portfolio')
  const output=await readFile(await (await downloading).path(),'utf8')
  assert(output.includes(' | '+notes[0].slice(0,100)),'missing worksheet in portfolio')
  for(const item of [artifact,...notes,...mission.rounds.map(r=>r.source.url)])assert(output.includes(item),'incomplete portfolio EX'+id)
  await hit('.course-home')
  await wait(course)
  const result=await page.evaluate(({id,key,course})=>{
   const state=JSON.parse(localStorage.getItem(key))
   const link=document.querySelector(course)
   const review=document.querySelector('.study-review')
   review?.closest('details').querySelector('summary').click()
   return {filed:state.submitted,project:state.project,progress:link.querySelector('progress').value,
    reviews:[...(review?.querySelectorAll('a')||[])].filter(a=>a.hash.startsWith('#learn-'+id+'-')&&a.getClientRects().length).map(a=>a.hash)}
  },{id,key,course})
  assert(result.filed&&result.project===artifact&&result.progress===10)
  for(const [j,step] of steps.entries())if(step.attempts>1)assert(result.reviews.includes('#learn-'+id+'-'+(j+1)))
  await hit(course)
  await wait('#project')
  assert.equal(await page.inputValue('#project'),artifact)
  if(phase==='release'){
   assert.equal(await page.locator('.worksheets [data-cell="0"]').inputValue(),notes[0].slice(0,100))
   if(mission.support?.criteria)assert.equal(await page.locator('[data-help="criteria"] input:checked').count(),3)
  }
  assert.deepEqual(errors,[])
  return {id,phase,cycle,lang,width,height,updated,worksheet:true,started:new Date(started).toISOString(),durationMs:Date.now()-started,card,steps,project,
   supportChecked:[...new Set(supportChecked)],
   portfolio:true,exportSha256:createHash('sha256').update(output).digest('hex'),restored:true,filed:true,review:result.reviews,errors}
 }finally{await context.close()}
}
