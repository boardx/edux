import assert from 'node:assert/strict'

const click=(page,selector)=>page.locator(selector).first().evaluate(el=>el.click())
const at=(page,selector)=>page.locator(selector).first()
async function stroke(page,from,to){
 const mouse=page.mouse
 await mouse.move(...from);await mouse.down()
 await mouse.move(...to,{steps:3});await mouse.up()
}
async function drag(page,bin){
 await page.locator('.bins').scrollIntoViewIfNeeded()
 const mid=async selector=>{
  const b=await page.locator(selector).boundingBox()
  return [b.x+b.width/2,b.y+b.height/2]
 }
 await stroke(page,await mid('.slip'),await mid('[data-bin="'+bin+'"]'))
}
async function fits(page,label){
 const dims=await page.evaluate(()=>{
  const d=document.querySelector('dialog')
  const nodes=[d,...d.querySelectorAll('.casehead,.work,.bins,.slip,.aiquote,.picks,.bar')]
  return nodes.filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.scrollWidth,el.clientWidth])
 })
 assert.deepEqual(dims,[],label)
}
export async function roomFlow(page,base,c,options={}){
 const id=c.id,e=c.challenge
 const width=[320,375,390,412,430][(id-1)%5]
 const js=(s)=>click(page,s)
 const text=async(s,expected)=>{
  const content=await at(page,s).textContent()
  assert(content.includes(expected),'EX'+id+' '+s+' missing '+expected+' in '+content)
 }
 const view=async()=>page.locator('.model').getAttribute('data-view')
 await page.setViewportSize({width:1280,height:850})
 await page.goto(base+'/?lang=en#play-'+id,{waitUntil:'domcontentloaded'})
 await page.waitForSelector('.model:is([data-view="3d"],[data-view="flat"])')
 assert.equal(await view(),options.flat?'flat':'3d')
 await text('#subject',e.hook[0]);await text('.aiquote',e.claim[0]);await text('.story',e.scene[0])
 await fits(page,'desktop')
 const positions=await page.locator('.pin').evaluateAll(els=>els.map(el=>{const b=el.getBoundingClientRect();return [Math.round(b.x),Math.round(b.y)]}))
 assert.equal(positions.length,3)
 const gap=Math.floor(Math.min(...positions.flatMap(([x,y],i)=>positions.slice(i+1).map(([u,v])=>Math.hypot(x-u,y-v)))))
 assert(gap>=44,'Overlapping hotspots '+gap)
 if(options.shot)await page.screenshot({path:'.local/'+options.shot+'-en.png'})
 if(!options.flat){
  const angle=()=>page.locator('.model').getAttribute('data-angle')
  const before=await angle()
  await js('[data-tool=orbit]')
  assert.notEqual(await angle(),before)
  await js('[data-tool=in]')
  assert(Number(await page.locator('.model').getAttribute('data-zoom'))>1)
  await js('[data-tool=reset]')
  assert.equal(await angle(),before)
  await js('[data-tool=pause]')
  assert(await page.locator('.room.still').count()===1)
 }
 await js('[data-tool=pen]')
 const box=await page.locator('.ink').boundingBox()
 await stroke(page,[box.x+44,box.y+35],[box.x+130,box.y+80])
 const ink=()=>page.locator('.ink').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v))
 assert(await ink(),'canvas must show a stroke')
 await js('[data-tool=undo]');assert(!(await ink()),'undo must clear the stroke')
 await js('[data-tool=pen]')
 const order=[0,1,2].map(i=>(i+id)%3)
 for(const i of order){
  await js('[data-pin="'+i+'"]')
  await text('.slip',e.cards[i].text[0]);await text('.slip b',e.cards[i].name[0])
 }
 // Each room must support retry, grading by drag, keyboard and tap, and an in-place language change.
 const first=e.cards[order[0]]
 await js('[data-pin="'+order[0]+'"]')
 await js('[data-bin="'+Number(!first.valid)+'"]')
 await text('.retry',first.why[0]);await text('.points','0 XP')
 await drag(page,Number(first.valid))
 await text('.good',first.why[0]);await text('.points','10 XP')
 await js('#switch')
 await text('#subject',e.hook[1]);await text('.aiquote',e.claim[1]);await text('.story',e.scene[1])
 await text('.good',first.why[1]);await text('.points','10 XP')
 await page.setViewportSize({width,height:818})
 await fits(page,'Chinese mobile')
 await js('[data-action=next]')
 for(const [j,i] of order.slice(1).entries()){
  const card=e.cards[i]
  await js('[data-pin="'+i+'"]')
  await text('.slip b',card.name[1]);await text('.slip',card.text[1])
  await fits(page,'card '+i)
  if(j===0&&options.shot)await page.screenshot({path:'.local/'+options.shot+'-zh.png'})
  const answer='[data-bin="'+Number(card.valid)+'"]'
  if(j===0)await page.locator(answer).press('Enter')
  else await page.locator(answer).click()
  await text('.good',card.why[1])
 }
 await text('.points','30 XP')
 await js('[data-action=choose]')
 await text('.story',e.twist[1]);await fits(page,'transfer')
 await js('#switch')
 await text('.story',e.twist[0])
 await fits(page,'English mobile')
 for(let i=0;i<3;i++){
  const pick='[data-pick="'+i+'"]'
  await text(pick,e.options[i].text[0])
  if(i!==e.answer){await js(pick);await text('.retry',e.options[i].why[0]);await text('.points','30 XP')}
 }
 await js('#switch')
 await text('.retry',e.options[[0,1,2].filter(i=>i!==e.answer).at(-1)].why[1])
 await js('[data-pick="'+e.answer+'"]')
 await text('.points','50 XP');await text('.outcome',e.options[e.answer].why[1])
 await text('.pursue',e.next[1]);await fits(page,'result')
 assert.equal(await page.locator('.pin.checked').count(),3)
 assert.equal(await page.evaluate(id=>JSON.parse(localStorage.getItem('edux:play:v1:'+id)).record,id),50)
 await js('.finishlinks a')
 await page.waitForSelector('.lab')
 await text('.carry',e.next[1])
 await text('.case',c.zh.seed)
 for(let i=0;i<4;i++){
  await js('[data-stage="'+i+'"]')
  await text('.instruction',c.zh.prompts[i])
  await text('.case',c.zh.teaching?.worksheet[i]??c.zh.sessions[i])
  if(i&&c.studio)await text('.case',c.zh.cases[i-1])
 }
 await fits(page,'lab')
 await js('#back')
 await page.waitForSelector('.trophy')
 await text('.points','50 XP')
 await js('[data-action=replay]')
 await text('.points','50 XP')
 assert.equal(await page.locator('.pin.checked').count(),0)
 await js('#close')
 await text('#mastery','XP')
 return {width,gap,positions}
}
