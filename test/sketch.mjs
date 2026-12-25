// Offline browser fixtures, with only local JS and CSS and no server.
import {chromium} from 'playwright-core'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {sketchMarkup} from '../public/sketch.js'
const browser=await chromium.launch({channel:'chrome'})
const base='http://127.0.0.1:24183'
const css=['style.css','play.css','learn.css','sketch.css']
const pageHtml=`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${css.map(s=>' <link href="/'+s+'" rel="stylesheet">').join('')}
</head><body><main class="playing"><section id="body"><div class="learn studio"><section class="project-view"></section></div></section></main>
<script type="module" src="/fixture.js"></script></body></html>`
const fixture=`import {sketchMarkup,bindSketch} from './sketch.js'
const root=document.querySelector('.project-view')
const p=new URL(location.href).searchParams,id=Number(p.get('id')),lang=p.get('lang')
document.documentElement.lang=lang
const t=(en,zh)=>lang==='zh'?zh:en
const esc=s=>s.replace(/[&<>]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[char]))
root.innerHTML=sketchMarkup({id,t,esc})
bindSketch(root,{id,t,esc})
bindSketch(root,{id,t,esc})`

async function verify(width,lang){
 const context=await browser.newContext({viewport:{width,height:800},hasTouch:true,acceptDownloads:true})
 try{
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  page.setDefaultTimeout(5000)
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url())
   assert.equal(u.origin,base)
   const asset=u.pathname.slice(1)
   if(asset==='fixture.js')return route.fulfill({contentType:'text/javascript',body:fixture})
   if(asset==='')return route.fulfill({contentType:'text/html',body:pageHtml,headers:{'Content-Security-Policy':"default-src 'self'; connect-src 'none'; base-uri 'none'"}})
   if(['dm.woff2','serif.woff2','italic.woff2'].includes(asset))return route.fulfill({path:'dist/site/'+asset})
   if(['sketch.js',...css,...[61,62,71,72].map(id=>'practice'+id+'.css')].includes(asset))return route.fulfill({path:'public/'+asset})
   return route.fulfill({status:404,body:''})
  })
  const $=selector=>page.locator(selector)
  const action=name=>$('[data-sketch-action="'+name+'"]')
  const field=name=>$('[data-field="'+name+'"]')
  const cell=n=>$('[data-cell="'+n+'"]')
  const board=$('canvas')
  const tap=async name=>action(name).tap()
  const other=lang==='zh'?'en':'zh'
  const state=id=>page.evaluate(n=>JSON.parse(localStorage.getItem('edux:sketch:v1:'+n)),id)
  const view=async(id,language=lang)=>{
   await page.goto(base+'/?id='+id+'&lang='+language,{waitUntil:'load'})
   assert.equal(await $('details').getAttribute('open'),null)
   await $('summary').tap()
   await board.waitFor()
   assert.equal(await $('button:not([type=button]),form,[style]').count(),0)
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'viewport overflow '+width)
  }
  const point=async(x,y)=>{
   await board.scrollIntoViewIfNeeded()
   const rect=await board.boundingBox()
   return [Math.round(rect.x+x*rect.width/640),Math.round(rect.y+y*rect.height/380)]
  }
  const exportPNG=async id=>{
   const downloading=page.waitForEvent('download')
   await tap('download')
   const file=await downloading
   assert.equal(file.suggestedFilename(),'Education-X-EX0'+id+'-AB.png')
   const bytes=await readFile(await file.path())
   const {width,height,format}=await sharp(bytes).metadata()
   assert.equal(format,'png')
   assert(width===1400&&height>1710)
   for(const top of [300,height-700]){
    const rgb=await sharp(bytes).extract({left:100,top,width:1140,height:310}).removeAlpha().raw().toBuffer()
    assert(new Set(rgb).size>20,'missing content in exported view')
   }
  }

  await view(21)
  await field('title').fill('Plan A')
  await field('note').fill('Expect a quieter table. Compare visitor actions.')
  await board.focus()
  await page.keyboard.press('ArrowRight')
  assert.equal((await state(21)).pages[0].shapes[0].x,262)
  await tap('undo')
  assert.equal((await state(21)).pages[0].shapes[0].x,252)
  const origin=await point(252,162),end=await point(520,160)
  const cdp=await context.newCDPSession(page)
  const dispatch=(type,xy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:xy?[{x:xy[0],y:xy[1]}]:[]})
  await dispatch('touchStart',origin)
  await dispatch('touchMove',end)
  await dispatch('touchEnd')
  assert(Math.abs((await state(21)).pages[0].shapes[0].x-520)<5)
  await tap('page-1')
  assert.equal((await state(21)).pages[1].shapes[0].x,252)
  await tap('add-label')
  const note='<b>Reserved</b> 预留说明'
  await field('annotation').fill(note)
  assert.equal(await $('option b').count(),0)
  await page.touchscreen.tap(...await point(130,260))
  assert(Math.abs((await state(21)).pages[1].shapes.at(-1).x-130)<5)
  await field('object').selectOption('1')
  await tap('up')
  assert.equal((await state(21)).pages[1].shapes[1].y,87)
  await field('object').selectOption('5')
  await tap('right')
  assert.equal((await state(21)).pages[1].shapes[5].x,100)
  for(const name of ['table','door','seat']){
   await tap('add-'+name)
   assert.equal((await state(21)).pages[1].shapes.at(-1).type,name)
   await tap('delete')
   assert.equal((await state(21)).pages[1].shapes.length,7)
  }
  await tap('pen')
  await dispatch('touchStart',await point(80,300))
  await dispatch('touchMove',await point(420,255))
  await dispatch('touchEnd')
  assert((await state(21)).pages[1].lines[0].length>=2)
  await board.focus()
  for(const key of ['Space','ArrowUp','ArrowRight','Space'])await page.keyboard.press(key)
  assert.equal((await state(21)).pages[1].lines.length,2)
  await tap('undo')
  await view(21,other)
  assert.equal(await action('page-1').getAttribute('aria-pressed'),'true')
  assert.equal((await state(21)).pages[1].lines.length,1)
  assert.equal((await state(21)).pages[1].shapes.at(-1).text,note)
  await tap('page-0')
  assert.equal(await field('title').inputValue(),'Plan A')
  await exportPNG(21)

  await view(61)
  assert.match(await $('.sx-description').innerText(),/Hill 50.+Dock 90/)
  assert.match(await $('.sx-check').innerText(),/40.+15/)
  assert.equal(await board.getAttribute('aria-describedby'),'sx-desc-61')
  await field('title').fill('Missed boardings')
  await field('note').fill('Five mornings. 50 Hill and 90 Dock missed attempts.')
  await tap('page-1')
  assert.match(await $('.sx-description').innerText(),/Hill 10%.*50\/500.*Dock 25%.*90\/360/)
  await field('title').fill('Missed shares')
  assert.equal(await $('.sx-figure-title').innerText(),'Missed shares')
  await field('metric').selectOption('count')
  assert.match(await $('.sx-check').innerText(),/same measure|相同/)
  await field('metric').selectOption('rate')
  await cell(0).fill('0')
  await cell(1).fill('0')
  assert.match(await $('.sx-description').innerText(),/no attempts|无尝试/)
  assert.doesNotMatch(await $('.sx-description').innerText(),/Infinity|NaN/)
  await cell(2).fill('-1')
  assert(await action('download').isDisabled())
  await tap('restore-data')
  assert(await action('download').isEnabled())
  await view(61,other)
  assert.equal(await field('title').inputValue(),'Missed shares')
  await tap('page-0')
  assert.equal(await field('title').inputValue(),'Missed boardings')
  assert.match(await $('.sx-description').innerText(),/Five mornings\. 50 Hill/)
  await exportPNG(61)
  assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).sort()),['edux:sketch:v1:21','edux:sketch:v1:61'])
  assert.deepEqual(errors,[])
  console.log('PASS',lang,width,'dual maps, touch, keyboard, chart denominators, local recovery, PNG outputs')
 }finally{await context.close()}
}
try{
 assert.equal(sketchMarkup({id:1}),'')
 for(const [w,lang] of [[320,'zh'],[390,'en'],[1280,'zh']])await verify(w,lang)
}finally{await browser.close()}

