import {readFileSync, writeFileSync} from 'node:fs'
import {paths, jobIds, topIds, projectURL} from '../public/job-paths.js'

const local = path => new URL(path, import.meta.url)

// Embed only the catalogue fields used here. The resulting file also works on file://.
export function writeGuide(courses,report) {
 const roles = Object.entries(paths).map(([key, p]) => ({
  key, title:p.role[1], en:p.role[0], aliases:p.aliases, from:p.from[1],
  sample:p.sample[1], check:p.check[1], gap:p.gap[1], source:p.source,
  project:projectURL(key), steps:p.steps.map(([id,,task]) => ({id,task}))
 }))
 const drills = new Map(report.courses.map(c=>[c.id,{
  name:c.titleZh,skill:c.skill,situation:c.situation,task:c.doIt,pass:c.evidence,score:c.after,steps:c.steps.map((s,i)=>[report.axes[i].label,s.zh,s.source.url])
 }]))
 const list = courses.map(({id,title,titleZh,trackZh,level,pilot,study,questionZh,job}) => ({
  id, title, titleZh, trackZh, level, pilot, minutes:study?.total, questionZh,
  role:job.profiles[0], fit:job.fit, need:job.needZh, ready:job.readyZh,
  output:job.outputZh, apply:job.applyZh, drill:drills.get(id)
 }))
 const data = JSON.stringify({roles,list,jobIds,topIds}).replaceAll('<','\\u003c')
 const html = readFileSync(local('jobx-guide.html'),'utf8')
  .replace('<!--MARK-->', () => readFileSync(local('../public/mark.svg'),'utf8'))
  .replace('HERO_BYTES', () => readFileSync(local('../public/art/hero.webp'),'base64'))
  .replace('/*GUIDE_DATA*/', () => data)
 writeFileSync(local('../docs/JobX-选课指南.html'),html)
}
