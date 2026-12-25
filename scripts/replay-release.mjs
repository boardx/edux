import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {pilots,input,published,json} from './whole-course.mjs'
import {digest} from './episodes.mjs'
import {walk} from './walk-course.mjs'
const folder='docs/course-cycles/',cache='.local/replay/'
mkdirSync(folder,{recursive:true})
mkdirSync(cache,{recursive:true})
const read=file=>readFileSync('dist/site/'+file,'utf8')
const files=['learn.js','learn.css','sketch.js','sketch.css','worksheets.js','app.js','job-paths.js','index.html','style.css','play.css','localize.js','library.json']
const ui=digest(files.map(read))
const release=[]
const check=process.argv.includes('--check')
const browser=check?null:await chromium.launch({channel:'chrome'})
try{
 const saved=check?json(folder+'release.json'):[]
 const order=[62,72,61,71,...pilots.filter(id=>![61,62,71,72].includes(id))]
 for(const id of order){
  const mission=json('dist/site/missions/'+id+'.json')
  assert.deepEqual(mission,published(id))
  const {notes,artifact}=json(input(id,'student'))
  const lab=[61,62,71,72].includes(id)
  const hash=digest([ui,mission,...id===71?[read('trial71.js')]:[],read('scenes/s'+id+'.js'),...lab?['js','css'].map(ext=>read('practice'+id+'.'+ext)):[]])
  for(const [lang,width] of [['zh',320],['en',1280]]){
   const path=cache+id+'-'+lang+'.json'
   let row=check?saved.find(c=>c.id===id&&c.lang===lang):existsSync(path)&&json(path)
   if(!check&&(!row||row.hash!==hash||process.argv.includes('--fresh'))){
    const v=await walk(browser,{id,lang,width,mission,notes,artifact,phase:'release',cycle:10})
    row={id,lang,width,hash,started:v.started,durationMs:v.durationMs,steps:v.steps.length,
      help:v.supportChecked,restored:v.restored,filed:v.filed,work:v.exportSha256,errors:v.errors,review:v.review.length}
    writeFileSync(path,JSON.stringify(row))
    console.log('PASS',id,lang,width)
   }
   assert(row&&row.hash===hash&&row.width===width&&row.steps===10&&row.restored&&row.filed&&row.errors.length===0&&row.work.length===64,'recheck '+id+' '+lang)
   release.push(row)
  }
 }
 if(!check)writeFileSync(folder+'release.json',JSON.stringify(release,null,2)+'\n')
 console.log('Verified final UI, bilingual journeys',release.length)
}finally{await browser?.close()}
