// Category keys are JobX project routes. Steps are Education X recommendations.
// The classroom evidence and the independent JobX exercise have different inputs.
export const paths = {
 Engineering: {
  role:['Forward Deployed Engineer','AI 客户交付工程师'],
  aliases:'FDE FDSWE Applied AI Engineer 驻场工程师 前线部署工程师 应用工程师 技术交付 实施工程师 RAG',
  from:['Developers and implementation engineers who can run a local demo','能运行本地原型的开发者或客户实施工程师'],
  steps:[[71,'Define what the assistant can do','限定助手权限'],[73,'Trace citations','追查引文来源'],[80,'Rehearse an outage','演练故障回退']],
  sample:['Build a help desk prototype with a replayable test report and a handoff guide.','交付可回放的帮助台原型、测试报告与交接说明。'],
  check:['Test eight answerable and four unsupported requests separately. Simulate a timeout and a false citation. A teammate must be able to disable drafting and keep search working.','分开统计 8 个可答问题的引文命中和 4 个无依据问题的转交。模拟超时和错误引用，让同事关停起草后继续检索。'],
  gap:['The classroom trials leave client integration and production monitoring untested.','课内试验未覆盖客户系统集成与生产监控。'],
  source:['Anthropic · Forward Deployed Engineer','https://job-boards.greenhouse.io/anthropic/jobs/5391016008']
 },
 Product: {
  role:['AI Product Manager','AI 产品经理'],
  aliases:'AI PM 产品管理 产品负责人 产品经理 product management',
  from:['Product managers, business analysts and support leads who own a pilot decision','需要为试点负责的产品经理、业务分析师或客服主管'],
  steps:[[22,'Check user needs','核实用户需求'],[4,'Compare routing rules','比较分流表现'],[30,'Set release criteria','决定是否发布']],
  sample:['Write a one-page decision on AI ticket routing with a test set and a rollback rule.','写一页工单分流试点建议，附测试集与退回人工的条件。'],
  check:['Score the same 16 tickets with rules and a model. Require at least 11/12 clear routes and all 4/4 uncertain handoffs. Explain why two scores of 15/16 can yield opposite decisions.','用同一批 16 单比较规则和模型。明确工单至少对 11/12，模糊工单必须转交 4/4。解释为什么同为 15/16，发布决定可能相反。'],
  gap:['A simulated decision still needs a live baseline and a monitored pilot.','模拟决策仍需补上真实业务基线和试点监测。'],
  source:['Scale AI · Product Manager, AI Applications','https://job-boards.greenhouse.io/scaleai/jobs/4751108005']
 },
 Business: {
  role:['Solutions Engineer','AI 解决方案工程师'],
  aliases:'售前 技术售前 销售工程师 客户成功 方案工程师 解决方案架构师 AI Adoption Consultant presales sales engineer solutions architect',
  from:['Technical presales, customer success or consulting staff preparing a buyer demo','准备向客户演示试点的技术售前、客户成功或咨询人员'],
  steps:[[31,'Time the manual baseline','计时对照人工流程'],[32,'Recalculate review costs','复算审核成本'],[36,'Agree on pilot scope','约定试点范围']],
  sample:['Prepare a three-minute demo, a time model and setup instructions a buyer can follow.','准备三分钟演示、工时表和买方可复做的设置说明。'],
  check:['Show one lookup and one dispute handoff. Compare 2, 5 and 6 disputes per ten calls against a 50-minute baseline, at 3 minutes per routine call and 7 per dispute. Mark all times as assumptions.','演示一次查询和一次争议转交。假设十通电话纯人工共 50 分钟，辅助后常规每通 3 分钟、争议 7 分钟。分别算有 2、5、6 通争议时是否省时。'],
  gap:['A cost model cannot establish customer savings or technical feasibility.','纸面工时不能证明客户能实际节省成本或完成接入。'],
  source:['ElevenLabs · Enterprise Solutions Engineer','https://elevenlabs.io/careers/4738893a-de4f-4a06-b104-315c6a4d366c/enterprise-solutions-engineer-sweden']
 },
 Operations: {
  role:['AI Quality Operations Lead','AI 质量运营负责人'],
  aliases:'AI 运营 质检 数据质量 质量管理 人工复核 AI治理 AI Operations Lead Data Quality & Operations AI Governance Analyst',
  from:['Support, quality control or compliance leads managing a human review queue','安排人工复核的客服、质检或合规负责人'],
  steps:[[72,'Build a review queue','建立复核队列'],[81,'Define a release hold','设置暂停条件'],[90,'Retest before reopening','复测后恢复']],
  sample:['Audit a queue of AI replies and leave a review sheet, escalation checklist and release decision.','审核 AI 回复队列，提交抽查表、升级清单和放行决定。'],
  check:['Spend eight reviews on four refund drafts and four of 16 routine drafts. Mark the 12 unchecked items. Trace one false promise to a fix, retest and named approver.','20 份草稿只有 8 个复核名额。全查 4 份退款，另从 16 份常规回复抽查 4 份。标明 12 份未查项，追踪一条错误承诺的修订、复测与批准人。'],
  gap:['The exercise does not measure defect prevalence or team management experience.','这次抽查无法推断整批缺陷率，也未验证带队经验。'],
  source:['Scale AI · Data Quality & Operations Lead, Gen AI','https://job-boards.greenhouse.io/scaleai/jobs/4750929005']
 },
 Data: {
  role:['AI Adoption Analyst','AI 应用数据分析师'],
  aliases:'AI 数据分析师 数据科学家 采纳率 数据质量分析师 Analytics Enablement Data Scientist Data Analyst AI Data Quality Analyst',
  from:['Analysts and spreadsheet users investigating contradictory metrics','需要解释指标矛盾的数据分析师或报表使用者'],
  steps:[[62,'Reconcile the raw rows','核对原始数据'],[61,'Defend the denominator','解释分母选择']],
  sample:['Deliver a workbook or SQL query, a two-week adoption chart and a short decision note.','提交表格或 SQL、两周采纳率图和简短决策说明。'],
  check:['Start with active/eligible seats of 18/20 and 12/30, then 19/20 and 27/60. Compare pooled rates and hold the original seat mix fixed. Flag zero denominators.','两组活跃席位占比分别从 18/20、12/30 变成 19/20、27/60。先算合并值，再固定首周权重复算，另测分母为零的行。'],
  gap:['This is a metric audit. Production data pipelines and causal attribution need separate evidence.','本练习核查指标口径，未验证生产数据管道或因果推断能力。'],
  source:['OpenAI · Data Scientist, Analytics Enablement','https://openai.com/careers/data-scientist-analytics-enablement-san-francisco/']
 },
 Design: {
  role:['AI Interaction Designer','AI 交互设计师'],
  aliases:'UX UI 产品设计 用户体验 自动化设计 product designer automation designer',
  from:['UX designers and researchers testing how users recover from errors','需要测试用户如何纠错的交互设计师或用户研究员'],
  steps:[[23,'Make errors reversible','让错误可撤回'],[25,'Test keyboard recovery','实测键盘纠错']],
  sample:['Prototype an automated summary with a walkthrough of a failed send and recovery.','制作自动摘要原型，附一次误发风险和恢复流程的走查记录。'],
  check:['Plant the wrong channel in the preview. Show edit, cancel and approval before sending, then a retry without duplicates. Separate keyboard annotations from observed test results.','在预览埋入错误频道。标明发送前的修改、取消和批准操作，演示失败重试且不重复发布。分开记录键盘路径标注和实际测试。'],
  gap:['A text walkthrough alone cannot demonstrate keyboard usability or real delivery behavior.','文字走查无法证明键盘可用性或实际投递行为。'],
  source:['GitLab · Staff Product Designer, AI Automations and Events','https://job-boards.greenhouse.io/gitlab/jobs/8995512002']
 },
 Research: {
  role:['AI Evaluation Researcher','AI 评测研究员'],
  aliases:'模型评测 模型评估 评测工程师 AI 评估研究员 回归测试 Research Engineer AI Evaluation Analyst model evals',
  from:['Researchers, test engineers and reviewers comparing model versions','比较模型版本的研究助理、测试工程师或评测人员'],
  steps:[[10,'Blind the comparison','设计盲评对照'],[77,'Investigate regressions','定位版本退步']],
  sample:['Build a reproducible evaluation sheet or notebook and a release recommendation.','提交可复跑的评测表或笔记本，附发布建议。'],
  check:['Fix IDs and answers for six direct and six exception questions. Move two simulated errors from direct to exception cases. Count improvements, regressions and ties and add a new test.','给 6 道常规题和 6 道例外题固定编号与答案。模拟两个错误从常规题移到例外题。数清改善、退步与不变的题目，补一道复测题。'],
  gap:['Simulated outputs cannot establish real model performance or training expertise.','模拟输出不能证明真实模型的表现或训练经验。'],
  source:['Anthropic · Research Engineer, Post-Training Model Evaluations','https://job-boards.greenhouse.io/anthropic/jobs/5198255008']
 },
 Marketing: {
  role:['AI Product Marketing Manager','AI 产品营销经理'],
  aliases:'内容策略 市场营销 品牌 增长 文案 编辑 产品市场经理 AI Content Strategist PMM copywriter',
  from:['Writers and marketers reviewing a partner launch','需要审核合作发布文案的编辑、内容策划或产品营销人员'],
  steps:[[2,'Write for two audiences','区分两类受众'],[11,'Verify public claims','核实发布主张']],
  sample:['Draft a launch page and a partner announcement with a claim-by-claim evidence table.','撰写发布页与伙伴公告，附逐条主张证据表。'],
  check:['Use fictional brands. Show that a draft task needs approval, remove promises of automatic delivery, name reviewers and define first-week activation with a denominator.','用虚构品牌演示任务草稿须人工批准。两份文案都要删去自动发送的承诺，标明复核人，并给出首周激活率的分母。'],
  gap:['A corrected draft does not demonstrate campaign lift or partner sign-off.','修订文案无法证明营销效果，也不代表伙伴已签字。'],
  source:['Anthropic · Product Marketing Manager, Integrations and Partners','https://job-boards.greenhouse.io/anthropic/jobs/5502425008']
 }
}
export const jobIds=Object.values(paths).flatMap(p=>p.steps.map(([id])=>id))
export const topIds=[...jobIds,7,74,5,67,1,51,64,98,76,78]
export const dimensions=[
 ['Decision owner','岗位决策与责任人'],['Human and AI roles','AI 实作与人机分工'],
 ['Inputs and baseline','输入样本与对照基线'],['Independent checks','独立证据核验'],
 ['Failures and recovery','失败边界与恢复'],['Acceptance criteria','验收指标与门槛'],
 ['Replay and handoff','可复现与交接'],['Data and permissions','数据最小化与权限'],
 ['Transfer test','新情境迁移'],['Portfolio defense','作品集与答辩']
]
export const projectURL=key=>'https://jobx.us/projects?track='+key

// Rank by the order of the evidence needed for the sample, then related skills.
// A secondary use never changes the role named in a course's practice brief.
const norm=text=>text.normalize('NFKC').toLowerCase().trim()
const roles=Object.entries(paths)
const labels=Object.fromEntries(roles.map(([key,p])=>[key,norm([key,...p.role,p.aliases].join(' '))]))
export function selectCourses(courses,{role='',featured=0,pilot=false,subject=-1,level='',query=''}={}){
 const ids=featured===30?topIds:jobIds
 const terms=norm(query).split(/\s+/).filter(Boolean)
 const words=terms.join('')
 const matchesRole=words.length>=3||/^[一-鿿]{2}$|^(pm|ux|ui)$/.test(words)
 const active=role||(matchesRole&&roles.find(([key])=>terms.every(s=>labels[key].includes(s)))?.[0])
 const results=courses.filter(c=>{
  const j=c.job,key=j.profiles[0]
  if((role&&key!==role)||(featured&&!ids.includes(c.id))||(pilot&&!c.pilot)||(subject>=0&&subject!==c.track)||(level&&level!==c.level))return false
  if(!terms.length)return true
  const text=norm(['EX'+String(c.id).padStart(3,'0'),c.title,c.titleZh,c.question,c.questionZh,c.trackName,c.trackZh,c.brief,c.briefZh,j.need,j.needZh,j.output,j.outputZh,j.apply,j.applyZh,labels[key]].join(' '))
  return terms.every(s=>text.includes(s))
 })
 if(featured)return results.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id))
 if(active){
  const rank=c=>{
   if(c.job.profiles[0]!==active)return 100
   const step=topIds.indexOf(c.id)
   return step>=0?step:(c.job.fit==='direct'?30:40)
  }
  results.sort((a,b)=>rank(a)-rank(b))
 }
 return results
}
