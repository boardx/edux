// Each practicum produces a particular kind of record. A row represents
// one observation, run or decision. Cells carry text, never executable formulas.
const forms={
 1:[['Shift log|Request|AI reply|Correction & evidence|Reviewer','交班记录|咨询|AI 原答|修正与出处|复核岗位','Room|Plain language|Waitlist|Access','地点|简版|候补|通行']],
 2:[['Blind comparison|Trial|Evidence kept|Action & gaps|Words & decision','盲评记录|测试|保留事实|行动与未知项|词数及判断','F · A|F · B|G · A|G · B|H · A|H · B']],
 11:[['Claim audit|Check|Original words|Location & value|Keep or revise','主张核查|核查项|原文|位置及数值|保留或改写','Claim|Sample|Outcome|Correction','主张|样本|结果|更正']],
 12:[['Search log|Record|Query & date|Matched page|Eligibility & reason','检索记录|编号|检索式及日期|命中页|纳入与理由',13]],
 21:[['Walkthrough|Visitor|Order & route|What happened|Change or stop','走查记录|参与者|顺序与路线|现场表现|修改或停止',4]],
 22:[['Interview coding|Excerpt|Exact words|Code & evidence|AI interpretation to check','访谈编码|编号|原话|编码与证据|待核 AI 解读','A|B|C']],
 31:[['Pilot comparison|Week|Manual time|Assisted + checks|Result & approval','试点比较|周次|纯人工耗时|辅助及核验耗时|结果与批准',2]],
 32:[['Price model|Review time|Cost per clip|Contribution|Break-even & cap','报价推算|复核时长|单位成本|单位贡献|保本量与限额','Base|6 min|7 min','基线|6 分钟|7 分钟']],
 41:[['Recall sheet|Notice|Order & cue|Four recalled fields|Missed deadline?','回忆评分|通知|顺序与提示|四项回忆结果|有无漏掉期限','A · 1|B · 1|B · 2|A · 2']],
 42:[['Venue decision|Attendance|Initial choice|Price & access evidence|Reversal rule','场地决策|人数|初步选择|价格与通行证据|改判条件','56|69']],
 51:[['Release log|Version|Time & authority|What changed|Owner & status','发布台账|版本|时间与依据|变更字段|负责人及状态','P1|P2|Email|Web','P1|P2|邮件|网页']],
 52:[['Listening log|Speaker|Original words|Draft vs chat|Confirmation & action','倾听复核|发言人|原话|草稿与聊天差异|确认与行动',3]],
 61:[['Route comparison|Route|Numerator / denominator|Rate & uncertainty|Dispatch advice','线路比较|线路|分子与分母|比率与不确定性|调车建议','Hill|Dock']],
 62:[['Raw import|Row|Ticket|Reading as recorded|Source unit','原始导入|行|票号|原始读数|原始单位',7],
     ['Conversion|Ticket|Checked grams|Included?|Reason','逐票换算|票号|核准克数|是否纳入|依据','A|B|C|D|E|F'],
     ['Change log|Change|Old → new|Evidence & operator|Replay result','变更日志|变更|原值与新值|证据与操作者|重放结果',5]],
 71:[['Agent test|Run|Request & stock|First vs final action|Human handoff','智能体试验|轮次|请求与库存|首次与最终动作|人工交接','1|2|3|4|5|6|Retest','1|2|3|4|5|6|复测']],
 72:[['Editorial queue|Entry|Original & AI draft|Match or correction|Status & approver','编辑队列|投稿|原文与 AI 草稿|匹配或更正|状态与审核人','A|B|C|D|E|F|G|H|I|J']],
 81:[['Launch review|Test|Failures / attempts|Response & owner|Stop or restart','上线审查|测试|失败数与尝试数|答复与责任人|暂停或重启','Conflicts|Indirect times|Deadline','来源冲突|间接时间|截止提醒']],
 82:[['Selection audit|Campus|Original counts|Reclassified counts|Rate & review time','录取核查|校区|原始人数|重分类人数|比率与复核时间','North|South','北校区|南校区']],
 91:[['Microteaching plan|Stage|Minutes|Evidence to show|Student response','微课方案|阶段|分钟数|展示证据|学生回应','Prediction|AI claim|Comparison|Revision|Exit','预测|AI 主张|比较|修改|离堂题']],
 92:[['Scoring plan|Response|Expected evidence|Scoring rule|Time & calibration','评分方案|作答类型|预期证据|评分规则|用时与校准','Memo|Individual test|Moderation','建议书|个人测验|评分复核']]
}
export function sheetSpecs(id,t){
 let offset=0
 return (forms[id]||[]).map(([en,zh,a,b=a])=>{
  const [name,row,...columns]=t(en,zh).split('|')
  const rows=typeof a==='number'?Array.from({length:a},(_,k)=>String(k+1)):t(a,b).split('|')
  const index=offset
  offset+=rows.length*columns.length
  return {name,row,columns,rows,index}
 })
}
export const normalizeSheet=values=>Array.from({length:60},(_,k)=>typeof values?.[k]==='string'?values[k].slice(0,320):'')
export function sheetMarkup(id,values,{t,esc,icon}){
 const specs=sheetSpecs(id,t)
 if(!specs.length)return ''
 return `<section class="worksheets">${specs.map(({name,row,columns,rows,index},n)=>`<details>
 <summary>${icon('pencil')} ${esc(name)} <small>${rows.length} ${t('rows','行')}</small></summary>
 <p class="tip">${t('Optional. Entries stay on this device and appear in the portfolio. Label any simulated observations.','选填。记录在本机保存并随作品集导出。请注明哪些观察是模拟的。')}</p>
 <table><thead><tr>${[row,...columns].map(col=>`<th scope="col">${esc(col)}</th>`).join('')}</tr></thead>
 <tbody>${rows.map((key,j)=>`<tr><th scope="row">${esc(key)}</th>${columns.map((col,k)=>{
  const ptr=index+j*columns.length+k
  return `<td><label><span>${esc(col)}</span><textarea aria-label="${esc(name+' '+key+' · '+col)}" rows="2" data-cell="${ptr}" maxlength="320">${esc(values[ptr])}</textarea></label></td>`
 }).join('')}</tr>`).join('')}</tbody></table>
 <button class="btn" data-sheet="${n}">${icon('download')} ${t('Download table','导出表格')} · CSV</button></details>`).join('')}</section>`
}
export function sheetRows(spec,values){
 return [[spec.row,...spec.columns],...spec.rows.map((key,j)=>[key,...spec.columns.map((_,k)=>values[spec.index+j*spec.columns.length+k])])]
}
export function sheetCSV(spec,values){
 const cell=v=>'"'+(/^[\s\u0000-\u001f]*[=+\-@＝＋－＠]/u.test(v)?"'":'')+v.replaceAll('"','""')+'"'
 return '\uFEFF'+sheetRows(spec,values).map(row=>row.map(cell).join(',')).join('\r\n')
}

