// Private CLI. Never bundle with the site. Default output contains no applicant contacts.
import {execFileSync} from 'node:child_process'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {createHash,randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
const [op='report',...args]=process.argv.slice(2)
const remote=args.includes('--remote')
const arg=k=>args.includes(k)?args[args.indexOf(k)+1]:null
const hex=k=>{const id=arg(k);assert(/^[a-f0-9]{32}$/.test(id),'Pass '+k+' with a valid UUID without dashes');return id}
const cli=['node_modules/wrangler/bin/wrangler.js','d1','execute','education-x-ops',...remote?['--remote']:['--local','--config','wrangler.dev.jsonc'],'--json']
function sql(query){
 const res=JSON.parse(execFileSync(process.execPath,[...cli,'--command',query],{
  encoding:'utf8',maxBuffer:4e6,env:{...process.env,WRANGLER_SEND_METRICS:'false',WRANGLER_HIDE_BANNER:'true'}
 }))
 assert(res.every(v=>v.success))
 return res.map(v=>v.results)
}
if(op==='report'){
 const [stage,reviews,rollup]=sql(`SELECT COUNT(*) AS applicants,
  SUM(CASE WHEN f.reviewer IS NULL THEN 1 ELSE 0 END) AS awaiting,
  (SELECT COUNT(*) FROM pilot_faculty WHERE revoked=0 AND expires>unixepoch()) AS verified
  FROM pilot_applications a LEFT JOIN pilot_faculty f ON a.id=f.reviewer WHERE a.created>unixepoch()-7776000;
 SELECT course,revision,COUNT(*) AS reviews, MIN(total)/5.0 AS low, AVG(total)/5.0 AS mean,
 MIN(CASE WHEN decision='approve' THEN 1 ELSE 0 END) AS approved
 FROM pilot_reviews JOIN pilot_faculty USING(reviewer) WHERE revoked=0 AND expires>unixepoch() AND recorded>unixepoch()-7776000 GROUP BY course,revision;
 SELECT course,revision,checked,status,summary,action FROM pilot_priorities ORDER BY course;`)
 const list=remote?(await (await fetch('https://edux.us/api/pilot/outlines',{signal:AbortSignal.timeout(15000)})).json()).courses:JSON.parse(readFileSync('dist/pilot-private.json'))
 assert.equal(list.length,20)
 const courses=list.map(c=>{
  const same=r=>r.course===c.id&&r.revision===c.revision
  const r=reviews.find(same),a=rollup.find(same)
  const status=!r?'pending':r.low>=9&&r.approved?'approved':'revise'
  const usable=a&&a.status===status&&a.checked>=Date.now()/1000-36*3600
  const summary=usable?JSON.parse(a.summary):null
  const action=status==='pending'?'招募核实在职教师，等待本版签审':status==='revise'?'修改后提交新版本重审':usable?JSON.parse(a.action).message:'等待更新日结，勿推断成绩'
  return {id:c.id,title:c.title[1],revision:c.revision,status,reviews:r?.reviews??0,facultyMin:r?.low??null,facultyMean:r?.mean??null,
   asOf:summary?new Date(a.checked*1000).toISOString():null,student:summary?.student??null,faculty:summary?.faculty??null,action}
 })
 const target=courses.filter(c=>c.status==='approved'&&c.student?.rating.targetMet).length
 const output={source:remote?'production':'local',...stage[0],awaiting:stage[0].awaiting??0,target,courses}
 if(args.includes('--json'))console.log(JSON.stringify(output,null,2))
 else{
  console.log(output.source,'· faculty applications',output.applicants,'pending verification',output.awaiting,'verified',output.verified,'· target',target+'/20')
  console.table(courses.map(c=>({id:c.id,course:c.title,gate:c.status,teacher:c.facultyMin??'—',starts:c.student?.started??'—',ratings:c.student?.rating.count??'—',score:c.student?.rating.mean??'—',next:c.action})))
 }
}else if(op==='applications'){
 assert(args.includes('--private'),'Only for a private verification session')
 console.table(sql("SELECT id,institution,email,datetime(created,'unixepoch') AS received FROM pilot_applications WHERE created>unixepoch()-7776000 AND NOT EXISTS(SELECT 1 FROM pilot_faculty WHERE reviewer=id)")[0])
}else if(op==='feedback'){
 const id=Number(arg('--course'))
 assert(Number.isSafeInteger(id)&&id>0&&id<=100)
 console.table(sql('SELECT course,revision,scores,decision,note FROM pilot_reviews JOIN pilot_faculty USING(reviewer) WHERE revoked=0 AND recorded>unixepoch()-7776000 AND course='+id+' ORDER BY recorded DESC')[0])
}else if(op==='issue'){
 const id=hex('--application')
 assert(args.includes('--faculty-directory-confirmed')&&args.includes('--mailbox-confirmed'),'Confirm the current faculty appointment against the university directory AND verify control of the matching work address')
 const access=randomBytes(16).toString('hex')
 const digest=createHash('sha256').update(access).digest('hex')
 const file='.local/pilot-keys/'+(remote?'prod-':'local-')+id+'.txt'
 mkdirSync('.local/pilot-keys',{recursive:true,mode:0o700})
 const [rec]=sql(`INSERT OR IGNORE INTO pilot_faculty(reviewer,access_digest,verified,expires,method)
  SELECT id,'${digest}',unixepoch(),unixepoch()+7776000,'directory+mailbox'
  FROM pilot_applications WHERE id='${id}' AND created>unixepoch()-7776000 RETURNING reviewer`)
 assert.equal(rec.length,1,'Application expired, unknown or already processed')
 writeFileSync(file,access+'\n',{mode:0o600,flag:'wx'})
 console.log('Private delivery required. Do not use a public link. Remove the local file after authorized handoff:',file)
}else if(op==='revoke'){
 const id=hex('--application')
 const [result]=sql(`UPDATE pilot_faculty SET revoked=1 WHERE reviewer='${id}' RETURNING reviewer`)
 assert.equal(result.length,1)
 console.log('Access revoked')
}else throw Error('Use report, applications, feedback, issue or revoke')
