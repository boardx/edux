const minutes = [10, 20, 40, 20]

// Course data is plain text. Keep symbols in examples and formulas literal.
function literal(value) {
  return String(value ?? '')
    .trim()
    .replace(/([\\`*_[\]<>])/g, '\\$1')
    .replace(/^(#{1,6}|>|[-+])(?=\s)/gm, '\\$1')
}

function numbered(items) {
  return items.map((item, index) => `${index + 1}. ${literal(item)}`).join('\n')
}

function blanks(items) {
  return items.map(item => `- ${item}  ..............................................................`).join('\n')
}

function facilitation(agenda) {
  let start = 0
  return agenda.map((step, index) => {
    const end = start + minutes[index]
    const row = `- **${start}–${end} min**  ${literal(step)}`
    start = end
    return row
  }).join('\n')
}

/**
 * Render one merged catalogue entry as a standalone Markdown handout.
 * Learners receive case text and tasks only. Instructor notes, solutions
 * and prompts for the debrief stay in the separate teaching edition.
 */
export function packet(c, student = false) {
  const blocks = []
  const add = (...parts) => blocks.push(...parts)
  const sessions = c.sessions
  const full = Boolean(c.studio && c.kit)
  const edition = student ? 'Student workbook' : 'Instructor guide'
  const status = full ? 'Pilot course' : 'Course outline'
  const code = String(c.id).padStart(3, '0')
  add(
    `# ${literal(c.title)}`,
    `**Education X · ${edition} · ${code}**  \n${literal(c.trackName)} · ${literal(c.level)} · ${status} · ${sessions.length} × 90 minutes`,
    literal(c.titleZh),
    '## Guiding question',
    literal(c.question),
    literal(c.questionZh),
    '## Working with AI',
    literal(c.native.brief),
    literal(c.native.briefZh),
    '[Start the interactive challenge](https://edux.us/?lang=en#play-' + c.id + ')',
    '[Open the four-session AI lab](https://edux.us/#lab-' + c.id + ')',
    '### Evidence to submit',
    literal(c.native.evidence),
    '## Learning outcome',
    literal(c.outcome),
    '## Final submission',
    literal(c.artifact)
  )

  if (student) {
    add(
      blanks(['Name or course ID', 'Group', 'Date']),
      '## Using this workbook',
      'Keep your first attempt, even when you change your mind. Work through one session at a time. If another person is unavailable, write a second response from a different perspective and label it as a simulation.',
      full
        ? 'Read the task first. Keep later cases and any advice, predictions or simulated AI responses covered until you have recorded your independent answer or your instructor asks you to open them.'
        : 'Start with the practice case below. Check with your instructor before changing the data. Label assumptions and hold them constant across comparisons.'
    )
    if (!full) add(blanks(['Project setting and audience', 'Inputs or observations', 'Constraints', 'Assumptions to check']))
  } else {
    add(
      '## Preparation',
      full
        ? 'Use the separate student workbook for distribution. Prepare each case in stages, keeping later evidence and simulated advice separate until the relevant activity. Keep worked examples for the review after students commit to an answer.'
        : 'This outline needs instructor preparation. Select a local case or a fictional dataset, check that students can complete each task with the supplied materials, and prepare an example before class. Agree on pacing and submission requirements with the group.',
      'Offer an accessible text copy and a written participation option. Allow fictional examples in place of personal disclosure. Check local course rules for permitted tools, citation and collaboration. For offline work, run the prompts on an approved model before class. Distribute the actual responses one at a time with the model, date and inputs. If no model run is available, keep the AI component pending.'
    )
    if (full) add('## Mini-lesson', literal(c.studio.guide))
  }

  add(
    '## AI practice',
    'Use only tools your course permits. Keep private reflections, student records, unpublished work and identifying information out of prompts. Use fictional or authorized inputs. Record your own attempt before consulting a model.',
    literal(c.lab),
    'Keep the exact inputs and model responses. If students cannot access a model, use a documented run supplied by the instructor and identify it as a replay. A simulated reply or a peer role-play cannot substitute for a model run.',
    'Compare each result against independent evidence. Revise the next input based on what failed. Your final explanation must be your own.'
  )
  if (!full) add('### Practice case', literal(c.native.seed))

  for (const [index, session] of sessions.entries()) {
    const lesson = index === 0 ? c.kit : c.studio?.more?.[index - 1]
    const task = c.studio?.worksheet?.[index]
    add(`## Session ${index + 1} · 90 minutes`, literal(session))
    if (task) add(student ? '### Your task' : '### Student task', literal(task))
    if (lesson) add('### Case materials', literal(lesson.case))
    add('### Model instruction', literal(c.native.prompts[index]),
      index === 0 ? 'Use the practice case or first case above. Write down your prediction before running this prompt.'
        : 'Include the original case, any new session facts, the previous response and your correction. Keep the handoff free of personal data.')
    if (student) {
      add('### Working notes', blanks([
        'First response or prediction',
        'Model and date or instructor replay ID',
        'Exact prompt and response attached',
        'Specific AI claim I tested',
        'Evidence, calculation or observation',
        'An alternative I considered',
        'Change made and reason',
        'Work saved for the final submission'
      ]))
    } else if (lesson) {
      add('### Teaching plan', facilitation(lesson.agenda),
        '### Worked example', literal(lesson.example),
        '### Debrief', literal(lesson.debrief))
    }
  }

  if (student) {
    add(
      '## Submission record',
      `**Attach your work**  ${literal(c.artifact)}`,
      blanks(['File or page reference', 'Main result', 'Strongest supporting evidence', 'One limitation', 'My contribution and help received']),
      '### AI use and independent checks',
      'Attach one trace for each of the four sessions. Mark each as live or a replay. Identify the correction you carried forward and defend the final choice without model assistance.',
      blanks(['Model or recording ID and date', 'Prompt or task', 'Output I used or questioned', 'How I checked it', 'What I accepted, revised or rejected and why']),
      '## Submission checklist',
      c.rubric.map(item => `- [ ] ${literal(item)}  \n  Evidence in my work  ..............................................`).join('\n')
    )
  } else {
    add(
      '## Assessment rubric',
      'Review the final submission and process notes together. For each criterion, record the supporting evidence and one actionable next step. Apply your institution’s grading scale. Assess demonstrated choices and reasoning while respecting the learner’s privacy.',
      numbered(c.rubric),
      '### Independent check',
      literal(c.native.evidence),
      'Ask the student to reproduce one check on a changed example without a model. Mark the process incomplete if the original AI output, independent evidence or reasoned revision is missing.',
      blanks(['Criterion and evidence', 'Feedback for revision', 'Independent check to repeat'])
    )
  }

  if (c.refs?.length) {
    add('## Sources and further reading')
    for (const ref of c.refs) {
      add(`- [${literal(ref.name)}](<${ref.url}>)${!student && ref.insight ? '  \n  ' + literal(ref.insight) : ''}`)
    }
  }
  add(
    '---',
    'Education X · [edux.us](https://edux.us/)',
    'Education X developed this original course design and its teaching activities. The linked sources informed the design and belong to their respective creators. Their inclusion implies no affiliation or endorsement. Credit outside material separately when adapting this packet.'
  )
  return blocks.filter(Boolean).join('\n\n') + '\n'
}

export function zhPacket(c,student=false){
 const slug='EX'+String(c.id).padStart(3,'0')
 const e=c.challenge
 const blocks=['# '+literal(c.titleZh),literal(c.title),slug+' · '+c.trackZh+' · '+(student?'学生练习单':'教师指南')+' · '+(c.studio?'试教课':'课程设计')+' · 4 × 90 分钟',
  '## 核心问题',literal(c.questionZh),'## 学习目标',literal(c.outcome),
  '## 开场挑战 · '+literal(e.hook[1]),'[进入互动课堂](https://edux.us/?lang=zh#play-'+c.id+')',
  literal(e.scene[1]),'模拟 AI 判断 · '+literal(e.claim[1]),'只依据案例，逐条说明证据是否充分。',numbered(e.cards.map(k=>k.text[1])),
  literal(e.twist[1]),numbered(e.options.map(k=>k.text[1])),literal(e.next[1])]
 if(!student)blocks.push('### 挑战复盘',numbered(e.cards.map(k=>(k.valid?'有证据':'证据不足')+' · '+k.why[1])),
  '建议选择第 '+(e.answer+1)+' 项。'+literal(e.options[e.answer].why[1]),c.studio&&literal(c.studio.guide))
 blocks.push('## 与 AI 协作',literal(c.native.briefZh),'[启动 AI 实验室](https://edux.us/?lang=zh#lab-'+c.id+')',
  '先写个人判断，再使用课程允许的模型或教师提供的真实模型记录。仅使用获准的虚构材料，隐去个人和保密信息。请保留每轮原始输入、输出和核验过程，注明模型与日期或回放编号。',literal(c.native.evidence),
  '## 成果作品',literal(c.artifact),!c.studio&&'### 初始案例',!c.studio&&literal(c.native.seed))
 for(const [i,task] of c.sessions.entries()){
  const lesson=i===0?c.kit:c.studio?.more[i-1]
  blocks.push('## 第 '+(i+1)+' 节 · 90 分钟',literal(task))
  if(lesson)blocks.push('### 案例材料',literal(lesson.case),'### 学生任务',literal(c.studio.worksheet[i]))
  blocks.push('### 模型任务',literal(c.native.prompts[i]),i===0?'附上初始案例和独立预测。':'附上初始案例、本轮新材料、上轮回答和你的修订意见。')
  if(student)blocks.push('### 核验记录',blanks(['初始判断','模型与日期或回放编号','实际输入与回答附件','我核验的说法','独立证据或计算','另一种可能','我采纳或修改了什么，为什么']))
  else if(lesson)blocks.push('### 授课安排',facilitation(lesson.agenda).replaceAll(' min**',' 分钟**'),'### 示范答案',literal(lesson.example),'### 复盘',literal(lesson.debrief))
 }
 blocks.push('## 评价标准',numbered(c.rubric),student?'请附四次核验记录，说明自己的贡献和局限，并在不使用模型的情况下解释最终决定。':'结合过程记录和最终作品逐项核验。请学生不用模型，在条件改变后独立重做一次检查，记录证据和改进建议。',
  '## 参考材料',...c.refs.map(r=>'- ['+literal(r.name)+'](<'+r.url+'>)'),'Education X 原创教学活动。参考资料归各自作者所有，列出来源不表示合作或背书。')
 return blocks.filter(Boolean).join('\n\n')+'\n'
}
