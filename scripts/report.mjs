import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'

// The first seven counters belong to the UTC day of the event. The last three
// are written back to the room's creation day when its third receipt arrives.
const events={
  created:'room_create',activated:'room_active',receipts:'room_complete',
  repeat:'room_repeat',repeat_active:'room_repeat_active',
  referral:'room_referral',referral_active:'room_referral_active',
  cohort_active:'room_cohort_active',cohort_repeat:'room_cohort_repeat_active',
  cohort_referral:'room_cohort_referral_active'
}
const activityFields=['created','activated','receipts','repeat','repeat_active','referral','referral_active']

// Show today's partial UTC day separately. Windows 1 and 2 have had the full
// seven-day lifetime for every room, including those created just before midnight.
export const roomSQL=`
WITH windows (slot, first_day, last_day) AS (VALUES
  (-1, date('now'), date('now')),
  (0, date('now','-7 days'), date('now','-1 day')),
  (1, date('now','-14 days'), date('now','-8 days')),
  (2, date('now','-21 days'), date('now','-15 days'))
)
SELECT slot, first_day, last_day, course,
${Object.entries(events).map(([key,event])=>
  `  SUM(CASE WHEN event='${event}' THEN n ELSE 0 END) AS ${key}`).join(',\n')}
FROM windows LEFT JOIN counts ON day BETWEEN first_day AND last_day
  AND event IN (${Object.values(events).map(event=>`'${event}'`).join(',')})
GROUP BY slot, first_day, last_day, course
ORDER BY slot,course;
`

export function roomReport(rows){
  const [today,...weeks]=[-1,0,1,2].map(slot=>{
    const bucket=rows.filter(row=>row.slot===slot)
    const label=slot===-1?bucket[0].first_day+' (partial)':bucket[0].first_day+' … '+bucket[0].last_day
    const total={week:label}
    for(const key of Object.keys(events)) total[key]=bucket.reduce((sum,row)=>sum+row[key],0)
    return total
  })
  const activity=[today,...weeks.slice(0,2)].map(w=>({
    week:w.week,...Object.fromEntries(activityFields.map(k=>[k,w[k]]))
  }))
  activity.push({week:'Change in volume',...Object.fromEntries(
    activityFields.map(k=>[k,weeks[0][k]-weeks[1][k]]))})
  const cohorts=weeks.slice(1).flatMap(w=>[
    ['All',w.created,w.cohort_active],
    ['No source',w.created-w.repeat-w.referral,w.cohort_active-w.cohort_repeat-w.cohort_referral],
    ['Repeat',w.repeat,w.cohort_repeat],
    ['Referral',w.referral,w.cohort_referral]
  ].map(([source,created,activated])=>({
    created_utc:w.week,source,created,activated_7d:activated,
    rate:activated<0||activated>created?'Check counts':created?(100*activated/created).toFixed(1)+'%':'—'
  })))
  const courses=rows.filter(row=>row.slot===0&&row.course>0&&(row.created||row.activated||row.receipts))
    .sort((a,b)=>b.activated-a.activated||b.receipts-a.receipts||b.created-a.created||a.course-b.course)
    .slice(0,10)
    .map(({course,created,activated,receipts,repeat_active,referral_active})=>
      ({course,created,activated,receipts,repeat_active,referral_active}))
  return {activity,cohorts,courses}
}

function report(){
  const query=readFileSync(new URL('./report.sql',import.meta.url),'utf8')+roomSQL
  const local=process.argv.includes('--local')
  const cmd=['d1','execute','education-x-ops',local?'--local':'--remote',
    ...local?['--config','wrangler.dev.jsonc']:[], '--command',query,'--json']
  const out=execFileSync('node_modules/.bin/wrangler',cmd,{
    encoding:'utf8',maxBuffer:8*1024*1024,
    env:{...process.env,WRANGLER_HIDE_BANNER:'true',WRANGLER_SEND_METRICS:'false'}
  })
  const groups=['Current inquiry stages','Other events · last 7 UTC days including today','Course feedback and plan starts','Last 7 daily rollups']
  const results=JSON.parse(out)
  const {activity,cohorts,courses}=roomReport(results[groups.length].results)
  console.log('Raw counts include launch QA on 2026-12-25 UTC (EX021). Exclude 2 direct classes and 1 receipt in windows containing that day. No QA activations. See docs/operations.md.')
  console.log('Room activity · today so far and two complete UTC weeks · activation = third voluntary receipt per room')
  console.table(activity)
  console.log('Activation by room creation window · full 7-day follow-up · — means no rooms')
  console.table(cohorts)
  console.log('Top courses by room activations · latest completed week')
  console.table(courses)
  console.log('These counts measure rooms and receipts. They cannot identify people, retention or learning gains.')
  groups.forEach((title,i)=>{
    console.log(title)
    const rows=results[i].results
    console.table(i===1?rows.filter(row=>!row.event.startsWith('room_')):rows)
  })
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) report()
