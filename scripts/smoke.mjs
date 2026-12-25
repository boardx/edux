import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const host=process.argv[2]||'https://edux.us'
const request=async(path,opts)=>{
 const res=await fetch(host+'/'+path,{signal:AbortSignal.timeout(25000),...opts})
 assert.equal(res.status,200,path+' '+res.status)
 return res
}
const health=await (await request('api/health')).json()
assert.deepEqual(health,{status:'ok',courses:100,pilots:20})
const data=await (await request('library.json')).json()
assert.equal(data.length,100)
assert.equal(data.filter(c=>c.pilot).length,20)
const approved=JSON.parse(readFileSync('dist/site/library.json'))
assert.deepEqual(data,approved,'Production library differs from approved course and time data')
const studios=data.filter(c=>c.study)
assert.equal(studios.length,28)
assert.equal(data.filter(c=>c.benchmark).length,100)
for(let at=0;at<studios.length;at+=3){
 await Promise.all(studios.slice(at,at+3).map(async ({id})=>{
  for(const path of ['missions/'+id+'.json','scenes/s'+id+'.js']){
   const bytes=Buffer.from(await (await request(path)).arrayBuffer())
   assert(bytes.equals(readFileSync('dist/site/'+path)),path+' has changed')
  }
 }))
}
console.log('100 benchmark records and 28 bilingual courses with matching animation modules verified')
for(const path of ['','faculty','faculty.js','faculty.css','pilot-learner.js','pilot-learner.css','learn.css','learn.js','worksheets.js','trial71.js','sketch.js','sketch.css',...[61,62,71,72].flatMap(id=>['practice'+id+'.css','practice'+id+'.js']),'art/hero.webp','app.js','job-paths.js','classroom.js','qr.js','lab.js','mark.svg','style.css','play.js','play.css','localize.js','scene-bundle.js','materials/1.json','materials/21.json','materials/100.json','materials/EX091-student.md','materials/EX091-teacher.md','materials/EX091-student-zh.md','materials/EX091-teacher-zh.md','Education-X.zip']){
 const file=await request(path)
 const bytes=Buffer.from(await file.arrayBuffer())
 if(!path)assert.match(bytes.toString(),/Education<img/)
 else if(path.endsWith('.zip'))assert(bytes[0]===80&&bytes[1]===75&&bytes.length>200000)
 else assert(bytes.equals(readFileSync('dist/site/'+(path==='faculty'?'faculty.html':path))),path)
 console.log(path||'/',bytes.length)
}
if(process.argv.includes('--plan')){
 const r=await request('api/plan',{method:'POST',headers:{Origin:host,'Content-Type':'application/json'},body:JSON.stringify({goal:'帮助大学老师重新设计考核，验证学生的独立判断',lang:'zh',audience:'faculty',weeks:4})})
 const response=await r.json()
 assert.equal(response.lessons.length,4)
 assert.equal(response.lessons[0].id,92)
 console.log(response.mode,response.suggestion.slice(0,410))
}
console.log('Live checks passed',host)
