// Turn one draft into a playable lesson at a time. No later draft enters this
// browser until its predecessor passes. Successful builds can be resumed.
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {courses} from './load.mjs'
import {material,digest} from './episodes.mjs'
import {roomFlow} from '../test/room-flow.mjs'

const base='http://127.0.0.1:24183'
const filename='docs/iterations.json'
const path='.local/iteration-stage'
mkdirSync(path,{recursive:true})
const previous=process.argv.includes('--resume')&&existsSync(filename)?JSON.parse(readFileSync(filename)):[]
const stamp=()=>new Date().toISOString()
function issue(c){
 if(!c)return '试教时，学生能否在一周后独立解释一道新题？请对照首次答对率、重试原因和延迟测验，不把点击量或积分当成学习成效。'
 const preview=JSON.parse(readFileSync('curriculum/episodes/'+c.id+'.json'))
 const trap=preview.cards.find(x=>!x.valid)
 return '在《'+c.titleZh+'》中，怎样让学生自己发现“'+trap.text[1].replace(/。$/,'')+'”缺少证据，并在改变条件后重新判断？'
}
function snapshots(){
 return digest(['index.html','style.css','play.css','play.js','classroom.js','qr.js','mark.svg','app.js','job-paths.js','localize.js','lab.js','scene-bundle.js'].map(f=>readFileSync('dist/site/'+f,'utf8')).concat(readFileSync('test/room-flow.mjs','utf8')))
}
const runtime=snapshots()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage()
const errors=[]
page.on('pageerror',err=>errors.push(err.message))
page.setDefaultTimeout(6000)
let current=0
const log=[]
try{
 await page.route(base+'/materials/*.json',route=>{
  const id=Number(new URL(route.request().url()).pathname.split('/').pop().split('.')[0])
  if(id>current||id<1)return route.abort()
  return route.fulfill({path:path+'/'+id+'.json',contentType:'application/json',headers:{'Cache-Control':'no-store'}})
 })
 for(const course of courses){
  current=course.id
  const start=stamp()
  const question=log.at(-1)?.nextIssue??issue(course)
  const c=material(course)
  const e=c.challenge
  const hash=digest(c)
  const trap=e.cards.find(x=>!x.valid)
  assert(question.includes(trap.text[1].replace(/。$/,'')),'Previous issue changed')
  writeFileSync(path+'/'+current+'.json',JSON.stringify(c))
  if(previous[current-1]?.hash===hash&&previous[current-1].runtime===runtime&&previous[current-1].nextIssue===issue(courses[current])){
   log.push(previous[current-1])
   continue
  }
  const metrics=await roomFlow(page,base,c,{shot:current%10===1?'round-'+current:null})
  await page.evaluate(id=>{location.hash='#teach-'+id},current)
  await page.waitForSelector('#createRoom')
  assert.equal(await page.inputValue('#lessonPicker'),String(current))
  assert.equal(await page.textContent('#subject'),e.hook[1])
  assert((await page.textContent('.briefing')).includes(e.claim[1]))
  assert(await page.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth))
  await page.locator('#close').evaluate(b=>b.click())
  assert.deepEqual(errors,[])
  assert.equal(readFileSync(path+'/'+current+'.json','utf8'),readFileSync('dist/site/materials/'+current+'.json','utf8'),'Staged material differs from the built release')
  const accepted=stamp()
  const entry={id:current,start,accepted,course:c.titleZh,hash,runtime,question,
   checks:[
    'AI 情境 · '+e.hook[1]+' 核对教师开课入口、中英题干及模拟 AI 主张，学生需识别的证据缺口为“'+trap.why[1]+'”',
    '3D 动画 · '+c.trackZh+'场景旋转、缩放、复位与暂停通过。初始图钉最小中心距 '+metrics.gap+' px。',
    '画布操作 · 标注和撤销通过，拖放、键盘和点击分拣三条线索（'+e.cards.map(x=>x.name[1]).join('、')+'）。',
    '游戏反馈 · 先错后改、两个错误变式及正确选择已测。复玩最高分保持 50 XP。迁移问题为“'+e.twist[1]+'”',
    '双语与移动端 · 1280 和 '+metrics.width+' px，切换语言保留进度，核对中文四节实验任务及提示词。带入实验室的追问为“'+e.next[1]+'”'
   ],metrics,verdict:'pass',nextIssue:issue(courses[current])}
  log.push(entry)
  writeFileSync(filename,JSON.stringify(log,null,2)+'\n')
  console.log(current,'PASS',metrics.width+'px',metrics.gap+'px',c.titleZh)
 }
 assert.equal(snapshots(),runtime,'Runtime changed during the run')
 const summary=['# Education X · 100 轮互动内容验收',
  '每轮将一门课程的双语草案编入互动课堂。使用本机 Chrome 检查单课，五项通过后纳入候选发布版，再提出下一门的改进问题。每轮记录的时间、内容摘要和图钉坐标见 [原始记录](iterations.json)。',
  '按课程划分的内容迭代共用 10 个 3D 场景和同一播放器。浏览器自动化验证渲染与行为，无法替代教师评审或真实学生试教。测试使用本地材料，无需调用线上模型。',
  ...log.flatMap(r=>['## 第 '+r.id+' 轮 · ['+r.course+'](https://edux.us/?lang=zh#play-'+r.id+')',
   r.question,r.checks.map((s,i)=>(i+1)+'. '+s).join('\n'),'**验收通过** · '+r.accepted,'下一轮 · '+r.nextIssue])]
 writeFileSync('docs/iterations.md',summary.join('\n\n')+'\n')
}catch(error){
 console.error('STOP before accepting',current,errors)
 await page.screenshot({path:'.local/iteration-failure.png'})
 throw error
}finally{await browser.close()}
