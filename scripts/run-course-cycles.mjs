import {createServer} from 'node:http'
import {resolve,extname} from 'node:path'
import {existsSync,readFileSync,writeFileSync,mkdirSync,renameSync,statSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {digest} from './episodes.mjs'
import {setTimeout as pause} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {pilots,courseAt,input,json} from './whole-course.mjs'
const home='.local/course-cycles/',stamp=()=>new Date().toISOString()
mkdirSync(home,{recursive:true})
const server=createServer((req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
 const rel=pathname==='/'?'index.html':pathname.slice(1)
 const path=['public','dist/site'].map(root=>[resolve(root)+'/',resolve(root,rel)]).find(([r,f])=>f.startsWith(r)&&existsSync(f)&&statSync(f).isFile())?.[1]
 if(!path){res.writeHead(404);return res.end()}
 const mime={'.js':'text/javascript','.json':'application/json','.css':'text/css','.html':'text/html','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'}
 res.writeHead(200,{'Content-Type':mime[extname(path)]??'application/octet-stream','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; base-uri 'none'; object-src 'none'; connect-src 'self'"})
 res.end(readFileSync(path))
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({channel:'chrome',args:['--disable-background-timer-throttling']})
const where=(id,n,phase)=>home+id+'-'+n+'-'+phase+'.json'
const recent=new Map(),busy=new Set()
function save(f,o){writeFileSync(f+'.tmp',JSON.stringify(o));renameSync(f+'.tmp',f)}
function work(id){
 if(busy.has(id)||Date.now()-(recent.get(id)||0)<8000||!existsSync(input(id,'student')))return
 for(let n=1;n<=10;n++){
  if(existsSync(where(id,n,'post')))continue
  if(!existsSync(where(id,n,'pre')))return {id,n,phase:'pre'}
  if(!existsSync(input(id,n))||!existsSync(home+'ui.ready'))return
  return {id,n,phase:'post'}
 }
}
async function run({id,n,phase}){
 busy.add(id)
 try{
  const after=phase==='post'
  const {walk}=await import('./walk-course.mjs?rev='+statSync('scripts/walk-course.mjs').mtimeMs)
  const {notes,artifact}=json(input(id,'student'))
  const mission=courseAt(id,n-(after?0:1))
  const hash=digest(mission)
  if(n>1&&!after)assert.equal(hash,json(where(id,n-1,'post')).hash,'previous course changed')
  if(after){
   assert.equal(json(where(id,n,'pre')).hash,digest(courseAt(id,n-1)))
   assert(statSync(input(id,n)).mtimeMs>=statSync(where(id,n,'pre')).mtimeMs,'review predates full walk')
  }
  const width=[390,1280,320,1024,375,1440,412,1140,360,900][n-1],lang=[2,4,7,9].includes(n)?'en':'zh'
  const ui=digest(['app.js','learn.js','style.css','learn.css','scenes/s'+id+'.js'].map(f=>readFileSync('public/'+f,'utf8')))
  const record=await walk(browser,{base,id,lang,width,mission,notes,artifact,phase,cycle:n})
  assert(record.steps.length===10&&record.portfolio&&record.restored&&record.filed&&!record.errors.length)
  assert(record.steps.filter(x=>x.attempts>1).length>=5)
  if(after&&mission.support)for(const k of Object.keys(mission.support))assert(record.supportChecked.includes(k),'untested '+k)
  const proof={...record,hash,ui,finished:stamp(),review:record.review,reviewHash:after?digest(json(input(id,n))):null}
  save(where(id,n,phase),proof)
  console.log(proof.finished,phase,id,n,lang,width,record.durationMs,hash.slice(0,9))
 }catch(e){
  console.error('FAIL',id,n,phase,e.stack?.slice(0,650))
  recent.set(id,Date.now())
 }finally{busy.delete(id)}
}
try{
 while(!pilots.every(id=>existsSync(where(id,10,'post')))){
  for(const id of pilots){
   if(busy.size>=4)break
   const task=work(id)
   if(task)run(task)
  }
  await pause(300)
 }
 console.log('200 complete cycles')
}finally{await browser.close();server.close()}
