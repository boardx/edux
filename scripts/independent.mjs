// Produce a learner-only packet. Do not export answers, worked reasoning,
// hints, observed attempts, or instructor annotations to the reviewer.
import {writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {pilots,courseAt,json} from './whole-course.mjs'
import {digest} from './episodes.mjs'
const dir='.local/unkeyed/'
mkdirSync(dir,{recursive:true})
const failures=[]
let checked=0
for(const id of pilots){
 const out=dir+id+'.json',attempt='curriculum/reviews/'+id+'-unseen.json'
 if(!existsSync('.local/course-cycles/'+id+'-10-post.json'))continue
 const m=courseAt(id)
 const l=v=>v?.[1]
 const questions=m.rounds.map(({title,kind,goal,task,items,targets,unit,range,source},j)=>({n:j+1,title:l(title),kind,goal:l(goal),task:l(task),items:items?.map(l),targets:targets?.map(l),unit:l(unit),bounds:range?.slice(0,2),evidence:l(source.finding)}))
 const packet={id,brief:l(m.support?.brief),resources:l(m.support?.resources),questions,project:l(m.project)}
 writeFileSync(out,JSON.stringify(packet,null,1)+'\n')
 if(existsSync(attempt)){
  const {answers,notes}=json(attempt)
  for(const [j,r] of m.rounds.entries()){
   checked++
   const picked=answers[j]
   if(digest(picked)!==digest(r.answer))failures.push({id,n:j+1,picked,key:r.answer,comment:notes,task:questions[j].task})
  }
 }
}
console.log(checked,'independent first attempts',failures.length,'differences')
for(const item of failures)console.log(item.id,item.n,JSON.stringify(item.picked),JSON.stringify(item.key),item.task)
writeFileSync(dir+'../discrepancies.json',JSON.stringify(failures,null,2))

