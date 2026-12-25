import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {tracks,validate} from './missions.mjs'
import {digest} from './episodes.mjs'
const records=JSON.parse(readFileSync('docs/mission-acceptance.json'))
const read=f=>readFileSync('dist/site/'+f,'utf8')
const runtime=digest(['learn.js','learn.css','index.html','app.js','job-paths.js','play.css','style.css'].map(read).concat(readFileSync('scripts/review.mjs','utf8')))
const data=JSON.parse(read('library.json'))
assert.equal(data.filter(c=>c.study).length,28)
assert.equal(data.filter(c=>c.study&&c.pilot).length,20)
assert.equal(data.filter(c=>c.benchmark).length,100)
assert.deepEqual(records.map(c=>c.id),tracks)
const intro=[
 '# Education X · 自学课逐门验收',
 '覆盖 20 门试教课与“内在发展”筛选的全部 10 门，交集 2 门。共 28 门，280 项活动回归。另见 [20 门整课体验与 200 轮评审](course-cycles/index.html)。',
 '每门先完成十个研究任务的设计。浏览器从第一项开始，每次在已通过版本上增加一项，验收后保存该版摘要、证据和下轮问题。每门第十版须与发布内容一致。单项未通过就中止该次构建。过程见[逐轮 JSON](mission-acceptance.json)和[来源与任务表](workload-research.md)。这些是可复现的内容构建与回归，不代表十轮学生试教或十次整课重写。',
 '## 五个检查维度',
 '1. 研究与时间。检查双语研究摘记、链接展示、平台课时与本站各项估时的加总。链接对应性由资料研究完成，自动化只核结构与展示。',
 '2. 画面与操作。固定时间比较答题前后，固定状态比较不同时刻，并在浏览器检查非空画面与动画播放。',
 '3. 判断与反馈。故意做错、读提示、重新操作、核对解释。首关另测查看解法与重复通关。自动判断依据各课答案表，不能替代学科专家。',
 '4. 语言与设备。每关都切换中英文并检查版面。每课按关轮换 320 至 1440 像素视口，另有独立触控流程。',
 '5. 进度与成果。保存首次把握、重试、复盘与积分，完成作品导出，再刷新检查恢复和目标。',
 '## 9 分目标的判定',
 '验收报告区分功能质量和学生评分。九项产品门槛为逐关来源、学时分解、动画、五种交互、错误反馈、重复计分保护、双语排版、本机恢复、作品导出。逐门记录门槛是否全过，不能转换成学生评分。',
 '建议试教时每门至少邀请 10 名独立学生，在学习前、后和一周后各做同难度新题。取得同意后只收集匿名任务得分、实际时间和 1–10 分有用性评价。首发目标为每门平均有用性至少 9 分，同时检查退出人数与延迟测验表现。此样本量是试点建议。尚无学生样本，每门均为待验证。请勿将自动化测试时长当成学习时长。',
 '| 课程 | 内容增量 | 任务 + 作品 | 9 项产品门槛 | 学生评分 |','|---|---:|---:|---|---|']
const rows=[]
for(const row of records){
 const {id,rounds}=row,c=data[id-1],scene=read('scenes/s'+id+'.js'),m=JSON.parse(read('missions/'+id+'.json'))
 validate(m,id)
 assert.equal(row.runtime,runtime,'Run npm run review with the local server')
 assert.equal(row.input,digest([m,scene,c,runtime]),'Recheck EX'+id)
 assert.equal(rounds.length,10)
 assert(row.portfolio&&row.restored&&row.motion)
 assert.equal(c.study.total,row.minutes)
 for(const [j,r] of rounds.entries()){
  assert.equal(r.round,j+1)
  assert.equal(r.build,digest({...m,rounds:m.rounds.slice(0,j+1)}))
  assert(r.attempts>=2&&r.source===m.rounds[j].source.url&&r.accepted>=r.start&&r.nextIssue)
  assert(r.before!==r.after||r.before!==r.manipulated)
  if(j)assert(rounds[j-1].accepted<=r.start&&rounds[j-1].nextIssue===r.question)
 }
 intro.push(`| [${id} · ${c.titleZh}](https://edux.us/?lang=zh#learn-${id}) | 10/10 | ${c.study.minutes} + ${m.projectMinutes} 分钟 | 全部通过 | 待验证 |`)
 rows.push('','## '+id+' · '+c.titleZh,'','| 增量与方法 | 依据 | 下一步问题 |','|---|---|---|')
 for(const [j,r] of rounds.entries()){
  const clean=v=>v.replaceAll('|','·').replaceAll('\n',' ')
  rows.push(`| [${j+1} · ${clean(m.rounds[j].title[1])}](https://edux.us/?lang=zh#learn-${id}-${j+1}) · ${r.upgrade} | [${clean(m.rounds[j].source.name)}](${r.source}) | ${clean(r.nextIssue)} |`)
 }
}
writeFileSync('docs/mission-acceptance.md',[...intro,...rows,''].join('\n'))
console.log('PASS · 28 verified course builds, 280 validated activity revisions')

