import {compileOutlines} from './pilot-content.mjs'
import {attachBenchmarks} from './benchmarks.mjs'
import {attachSelection,jobIndex,courseGuide} from './selection.mjs'
import {writeGuide} from './jobx-guide.mjs'
import {writeProjects} from './jobx-review.mjs'
import {copyFileSync,cpSync,mkdirSync,writeFileSync,mkdtempSync,rmSync,utimesSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {courses as originals} from './load.mjs'
import {material} from './episodes.mjs'
import {packet,zhPacket} from './packets.mjs'
import {localize} from '../public/localize.js'
import {buildSync} from 'esbuild'
import {makeMissions} from './missions.mjs'
const draft=process.argv.includes('--draft')
const courses=originals.map(c=>material(c,draft))
const site='dist/site'
mkdirSync(site+'/materials',{recursive:true})
cpSync('public',site,{recursive:true})
const missions=makeMissions(site,courses,draft)
copyFileSync('node_modules/qrcode-generator/dist/qrcode.mjs',site+'/qr.js')
buildSync({entryPoints:['src/stage.js'],bundle:true,format:'esm',minify:true,outfile:site+'/scene-bundle.js',legalComments:'eof'})
copyFileSync('node_modules/three/LICENSE',site+'/three-license.txt')
for(const [name,base,face] of [
 ['dm','@fontsource-variable/dm-sans','dm-sans-latin-wght-normal'],
 ['serif','@fontsource/instrument-serif','instrument-serif-latin-400-normal'],
 ['italic','@fontsource/instrument-serif','instrument-serif-latin-400-italic']
]){
 copyFileSync('node_modules/'+base+'/files/'+face+'.woff2',site+'/'+name+'.woff2')
 copyFileSync('node_modules/'+base+'/LICENSE',site+'/'+name+'-license.txt')
}
const lite=courses.map(({id,title,titleZh,question,questionZh,track,trackName,trackZh,level,studio,native})=>({id,title,titleZh,question,questionZh,track,trackName,trackZh,level,brief:native.brief,briefZh:native.briefZh,pilot:!!studio}))
for(const c of lite)c.study=missions.get(c.id)
attachBenchmarks(lite,draft)
attachSelection(lite)
const {outlines:projects,report}=writeProjects(lite,site)
if(!draft)writeGuide(lite,report)
writeFileSync(site+'/library.json',JSON.stringify(lite))
if(!draft)compileOutlines()
writeFileSync('dist/courses.json',JSON.stringify(courses.map(({refs,studio,kit,challenge,...c})=>({...c,kit:!!kit,cases:studio?.more.map(s=>s.case),opening:kit&&{scenario:kit.case,task:studio.worksheet[0],key:kit.example}}))))
const box=mkdtempSync(join(tmpdir(),'edux-'))
const summary=jobIndex(lite)
for(const c of courses){
 const slug='EX'+String(c.id).padStart(3,'0')
 if(c.id%10===1)summary.push('### '+c.trackZh+' / '+c.trackName)
 const cn=localize(c,'zh')
 summary.push('#### '+slug+' · '+c.titleZh+' / '+c.title+(c.studio?' · 试教包':' · 课程设计'),
  courseGuide(lite[c.id-1]),'**课堂问题**　'+c.questionZh+'\n\n'+c.native.briefZh+'\n\n[互动挑战](https://edux.us/?lang=zh#play-'+c.id+') · [进入 AI 实验室](https://edux.us/?lang=zh#lab-'+c.id+')\n\n'+cn.outcome+'\n\n提交物 · '+cn.artifact)
 if(missions.has(c.id))summary.push('[十项互动自学](https://edux.us/?lang=zh#learn-'+c.id+') · 预计 '+missions.get(c.id).total+' 分钟（含作品）。')
 if(projects.has(c.id))summary.push(projects.get(c.id))
 writeFileSync(site+'/materials/'+c.id+'.json',JSON.stringify(c))
 for(const role of ['teacher','student']){
  const file=slug+'-'+role+'.md'
  const dir=c.studio?'01-Pilot/':'02-Designs/'
  mkdirSync(box+'/'+dir+role,{recursive:true})
  const text=packet(c,role==='student')
  writeFileSync(site+'/materials/'+file,text)
  writeFileSync(box+'/'+dir+role+'/'+file,text)
  if(c.zh){
   const zhFile=slug+'-'+role+'-zh.md'
   const zhText=zhPacket(cn,role==='student')
   writeFileSync(site+'/materials/'+zhFile,zhText)
   writeFileSync(box+'/'+dir+role+'/'+zhFile,zhText)
  }
 }
}
const urls=new Set(courses.flatMap(c=>c.refs.map(r=>r.url)))
writeFileSync('docs/courses-zh.md',summary.join('\n\n')+'\n')
copyFileSync('docs/courses-zh.md',box+'/Index.md')
const files=readdirSync(box,{recursive:true}).filter(f=>f.endsWith('.md')).sort()
for(const path of files)utimesSync(join(box,path),1704067200,1704067200)
execFileSync('zip',['-q','-X',join(box,'kit.zip'),...files],{cwd:box,env:{...process.env,TZ:'UTC'}})
copyFileSync(box+'/kit.zip',resolve(site,'Education-X.zip'))
rmSync(box,{recursive:true,force:true})
console.log(courses.length+' courses, '+lite.filter(c=>c.pilot).length+' teaching kits, '+urls.size+' distinct sources')
await import('./studio45.mjs')
