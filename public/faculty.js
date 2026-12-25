const $ = selector => document.querySelector(selector)
const query = new URLSearchParams(location.search)
const zh = query.get('lang') === 'zh'
const lang = zh ? 'zh' : 'en'
const t = (en, cn) => zh ? cn : en
const esc = value => String(value).replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[ch])
const local = pair => esc(t(...pair))
const number = id => 'EX' + String(id).padStart(3, '0')
const duration = n => esc(n) + t(' min', ' 分钟')
const title = t('Faculty review', '高校教师评审')
const outlinePath = (id, locale = lang) => location.pathname + '?lang=' + locale + '&course=' + Number(id)
const courseId = Number(query.get('course')) || 1
const statusLabel = {
  pending: t('Awaiting review', '待教师评审'),
  revise: t('Revision required', '待修订'),
  approved: t('Approved for pilot', '已通过，可试教')
}
const dimensions = [
  [t('Objectives & prerequisites', '目标与先修要求'), t('Can students with the stated skills reach the outcomes?', '具备所列基础的学生能否达成学习目标？')],
  [t('Accuracy & evidence', '专业准确性与证据'), t('Do the sources support the key claims in this field?', '关键判断是否准确且有专业依据？')],
  [t('Human and AI roles', 'AI 与人的分工'), t('Is it clear what the learner must verify and decide?', '学生必须核实和自主判断的环节是否明确？')],
  [t('Workload & interaction', '学习负荷与互动'), t('Is there enough time to practice and respond?', '时间分配能否支持练习、互动与反馈？')],
  [t('Assessment & transfer', '考核与迁移'), t('Will the final work show what students can do in a new context?', '作品能否体现学生在新情境中运用所学的能力？')]
]
const anchors = t('1–4 Redesign · 5–6 Major changes · 7–8 Refine · 9 Ready to teach · 10 Exemplary',
  '1–4 重新设计　5–6 重点修改　7–8 局部改进　9 可直接试教　10 可作示范')
const gate = t('Each verified reviewer must approve this version and give it a five-criterion average of at least 9/10. One revision request pauses new pilots.',
  '本版至少需一位身份核实的高校教师签审。每位评审的五项均分须达 9/10，并明确通过。任一人要求修订即暂停新试教。')
const roleLabel = {student: t('Students', '学生'), faculty: t('Faculty', '教师')}
const messages = {
  invalid: t('Check your entries and try again.', '请核对填写内容后重试。'),
  code: t('Check the faculty review code or request a new one.', '请核对教师评审码，或重新申请。'),
  locked: t('New pilots are closed. Refresh the panel to check the review status.', '当前不开放新试教，请刷新面板查看评审状态。'),
  stale: t('The outline has changed. Reload this page and read the new version.', '大纲已更新，请重新载入页面并阅读新版本。'),
  duplicate: t('Already received. Each review can be submitted only once.', '已收到提交，每次评审只能提交一次。'),
  rate: t('Too many requests. Please wait a minute and try again.', '请求过于频繁，请稍等一分钟再试。'),
  unavailable: t('Temporarily unavailable. Please try again.', '暂时无法连接，请稍后重试。')
}

document.documentElement.lang = lang
document.title = title + ' · Education X'
if (zh) for (const el of document.querySelectorAll('[data-zh]')) el.textContent = el.dataset.zh
$('.brand').href = '/?lang=' + lang
$('#library').href = '/?lang=' + lang + '#courses'
$('#previous').ariaLabel = t('Previous outline', '上一篇大纲')
$('#next').ariaLabel = t('Next outline', '下一篇大纲')
$('#language').href = outlinePath(courseId, t('zh', 'en'))
history.replaceState(null, '', outlinePath(courseId))

let courses = []
let course
let credential
let busy = false
let toastTimer
function notify(text) {
  clearTimeout(toastTimer)
  $('#notice').textContent = text
  toastTimer = setTimeout(() => $('#notice').textContent = '', 2800)
}

async function request(path, payload) {
  const response = await fetch('/api/pilot/' + path, {
    cache: 'no-store', mode: 'same-origin', redirect: 'error',
    signal: AbortSignal.timeout(20000),
    ...(payload && {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload)})
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'unavailable')
  return result
}
const problem = error => Object.hasOwn(messages, error.message) ? messages[error.message] : messages.unavailable
const privateData = () => ({course: course.id, revision: course.revision, code: credential})
function goTo(selector) {
  const target = $(selector)
  target.focus({preventScroll: true})
  target.scrollIntoView({block: 'start'})
}

async function copy(value) {
  try {
    await navigator.clipboard.writeText(value)
    notify(t('Copied', '已复制'))
  } catch {
    window.prompt(t('Select and copy this text', '请选择并复制以下内容'), value)
  }
}

function renderOutline(c) {
  const {evidence} = c
  const source = /^https:\/\//i.test(evidence.url)
    ? `<a class="source" target="_blank" rel="noopener noreferrer" href="${esc(evidence.url)}">${esc(evidence.title)} ↗</a>`
    : esc(evidence.title)
  $('#outline').innerHTML = `
    <div class="line mastline">
      <span class="eyebrow">Education X · ${number(c.id)}</span>
      <span>${t('Version', '版本')} ${esc(c.revision)}</span>
      <span id="status"></span>
    </div>
    <h1>${local(c.title)}</h1>
    <p class="workload">${t('Estimated study time', '预计自学')} <b>${duration(c.minutes)}</b>
      <span>·</span> ${c.steps.length} ${t('activities', '项活动')} + ${t('final project', '独立作品')} (${duration(c.projectMinutes)})</p>
    <a class="mobile-apply" href="#desk">${t('Teach this subject? Apply to review','教授相关课程？申请评审')} ↓</a>
    <section class="start">
      <h2>${t('Learning outcomes', '学习目标')}</h2>
      <p class="entry"><strong>${t('Prerequisite', '先修要求')}</strong> ${local(c.prerequisite)}</p>
      <ol class="outcomes">${c.outcomes.map(x => `<li>${local(x)}</li>`).join('')}</ol>
    </section>
    <div class="boundary"><h3>${t('Where AI fits', 'AI 与人的分工')}</h3><p>${local(c.boundary)}</p></div>
    <section id="sequence">
      <h2>${t('Learning sequence', '学习活动')}</h2>
      <ol class="steps">${c.steps.map((step, i) => `
        <li><span class="index">${String(i + 1).padStart(2, '0')}</span>
          <div><div class="line"><h3>${local(step.title)}</h3><span class="time">${duration(step.minutes)}</span></div>
            <p>${local(step.goal)}</p>
            <p class="task"><strong>${t('Task', '任务')}</strong> ${local(step.task)}</p>
          </div>
        </li>`).join('')}</ol>
    </section>
    <section id="assessment">
      <div class="line"><h2>${t('Final project', '独立作品')}</h2><span class="time">${duration(c.projectMinutes)}</span></div>
      <p>${local(c.project)}</p>
      <h3>${t('Assessment standard', '考核标准')}</h3><p>${local(c.standard)}</p>
      <h3>${t('Transfer question', '迁移问题')}</h3><p>${local(c.transfer)}</p>
    </section>
    <section class="reference">
      <h2>${t('Evidence', '教学依据')}</h2>
      <p>${local(evidence.finding)}</p>
      <p>${source}</p>
    </section>
    <div class="line end">
      <a class="button primary" id="review-jump" href="#desk">${t('Review this outline', '评审本篇大纲')}</a>
      <a href="#catalog">${t('Choose another ↑', '切换课程 ↑')}</a>
    </div>`
}

function renderDesk() {
  $('#desk').hidden = false
  $('#desk').innerHTML = `
    <div class="desk-body">
      <h2>${title}</h2>
      <p class="hint">${gate}</p>
      <strong id="gate"></strong>
      <div id="access">
        <details>
          <summary id="apply-toggle">${t('Apply to review an outline', '申请成为评审教师')}</summary>
          <p class="hint">${t('Choose a course in your field. Identify what you would change before teaching it. We check current appointments and work email before issuing access.','请选一门熟悉的课，指出开课前最需要改的地方。我们核实高校任职和工作邮箱后才发放评审权限。')}</p>
          <form id="apply" autocomplete="off" method="post">
            <label for="institution">${t('University or department', '高校或院系')}</label>
            <input name="institution" id="institution" required minlength="2" maxlength="100">
            <label for="email">${t('University work email', '高校工作邮箱')}</label>
            <input id="email" name="email" type="email" required maxlength="180">
            <label class="check"><input type="checkbox" name="consent" required>${t('I agree to have these details kept for 90 days for verification and follow-up only.', '我同意将以上信息保留 90 天，仅用于身份核实和后续联系。')}</label>
            <button class="button">${t('Submit application', '提交申请')}</button>
            <p class="error" role="alert"></p>
          </form>
        </details>
        <form autocomplete="off" id="unlock" method="post">
          <label for="review-code">${t('Faculty review code', '教师评审码')}</label>
          <input id="review-code" type="password" autocomplete="off" required pattern="[a-fA-F0-9]{32}" maxlength="32" placeholder="${t('32 characters', '32 位十六进制码')}" aria-describedby="code-hint">
          <p class="hint" id="code-hint">${t('One code covers all outlines in this tab. Keep it private. Reloading clears it.', '一枚评审码可评全部大纲，仅当前页面暂存。请勿转发，刷新即清除。')}</p>
          <button id="open-panel" class="primary">${t('Open faculty panel', '打开教师面板')}</button>
          <p class="error" role="alert"></p>
        </form>

      </div>
      <div hidden id="session">
        <div id="shortcuts"></div>
        <div class="line session-actions">
          <button type="button" id="refresh-panel">${t('Refresh panel', '刷新面板')}</button>
          <button type="button" id="logout">${t('Clear code & exit', '清除评审码并退出')}</button>
        </div>
        <p id="panel-error" role="alert" class="error"></p>
      </div>
    </div>
    <details class="rubric">
      <summary>${t('Review criteria', '评审标准')}</summary>
      <ol>${dimensions.map(([name]) => `<li>${name}</li>`).join('')}</ol>
      <p class="hint">${anchors}</p>
    </details>`
  $('#unlock').onsubmit = unlock
  $('#apply').onsubmit = apply
  $('#logout').onclick = () => {
    if (safeToLeave()) closePanel()
  }
  $('#refresh-panel').onclick = () => loadPanel()
}

function setStatus(status) {
  course.status = status
  $('#course').selectedOptions[0].textContent = optionText(course)
  $('#status').className = status
  $('#status').textContent = statusLabel[status]
  $('#gate').textContent = status === 'approved' ? t('Pilot enrollment open', '本版已开放试教')
    : t('Pilot enrollment closed', '本版暂不开放试教')
  $('#gate').className = status
}

function closePanel() {
  credential = undefined
  $('#workspace').replaceChildren()
  $('#workspace').hidden = true
  $('#review-jump').href = '#desk'
  $('#review-jump').textContent = t('Review this outline', '评审本篇大纲')
  renderDesk()
  setStatus(course.status)
}

// Keep the active version and credential fixed for the duration of a request.
function setBusy(value) {
  busy = value
  for (const el of document.querySelectorAll('#course, #desk input, #desk button, #workspace fieldset, #workspace button')) el.disabled = value
  const index = courses.indexOf(course)
  $('#previous').disabled = value || index === 0
  $('#next').disabled = value || index === courses.length - 1
}

async function apply(event) {
  event.preventDefault()
  if (busy) return
  const form = event.currentTarget
  const fields = new FormData(form)
  setBusy(true)
  form.querySelector('.error').textContent = ''
  try {
    await request('apply', {institution: fields.get('institution').trim(), email: fields.get('email').trim(), consent: fields.has('consent')})
    form.innerHTML = `<p role="status">${t('Application received. Access requires faculty verification.', '已收到申请。核实教师身份后方可获得评审权限。')}</p>`
  } catch (error) {
    form.querySelector('.error').textContent = problem(error)
  } finally { setBusy(false) }
}

async function unlock(event) {
  event.preventDefault()
  if (busy) return
  credential = $('#review-code').value.toLowerCase()
  await loadPanel(true)
}

async function loadPanel(first = false) {
  if (busy || !credential) return
  setBusy(true)
  const feedback = $(first ? '#unlock .error' : '#panel-error')
  feedback.textContent = ''
  try {
    const data = await request('panel', privateData())
    if (!credential) return
    if (first) {
      $('#review-code').value = ''
      $('#access').replaceChildren()
      $('#access').hidden = true
      $('#session').hidden = false
    }
    renderPanel(data)
    if (first) goTo('#workspace')
    else notify(t('Panel updated', '面板已更新'))
  } catch (error) {
    if (first) credential = undefined
    if (error.message === 'stale' || error.message === 'code') {
      if (!first) closePanel()
      $('#unlock .error').textContent = problem(error)
    } else feedback.textContent = problem(error)
  } finally { setBusy(false) }
}

function renderPanel({status, review, report}) {
  setStatus(status)
  $('#workspace').hidden = false
  $('#workspace').tabIndex = -1
  $('#review-jump').href = '#workspace'
  $('#review-jump').textContent = t('Faculty panel ↓', '教师面板 ↓')
  $('#shortcuts').innerHTML = `
    <a class="primary button" href="#workspace">${review ? t('View my review', '查看我的评审') : t('Score this outline', '为本篇大纲评分')}</a>
    ${status === 'approved' && review ? `<a href="#classroom">${t('Invite participants', '发放试教码')} ↓</a>` : ''}
    <a href="#report">${t('Pilot report', '试教汇总')} ↓</a>
    <a href="#outline">${t('Back to outline', '返回大纲')} ↑</a>`
  if (!$('#review-area')) {
    $('#workspace').innerHTML = `
      <p class="eyebrow">${number(course.id)} · ${local(course.title)} · ${esc(course.revision)}</p>
      <section id="review-area"></section>
      <section id="classroom"><div id="enroll"></div><div id="codes" hidden></div></section>
      <section id="report"></section>`
  }
  // Refresh in place so a report update never erases feedback or fresh codes.
  if (review) showReceipt(review)
  else if (!$('#review')) showReview()
  if(status==='approved'&&!review)$('#enroll').innerHTML='<p>'+t('Submit your independent review of this version before inviting participants.','请先完成对当前版本的独立评审，再发放试教码。')+'</p>'
  else showEnrollment(status)
  showReport(report)
}

const mean = scores => (scores.reduce((sum, item) => sum + item, 0) / scores.length).toFixed(1)
function showReceipt({scores, decision, note}) {
  $('#review-area').innerHTML = `
    <h2>${t('Your submitted review', '已提交的评审')}</h2>
    <p class="verdict" role="status">${decision === 'approve' ? t('You approved this version', '你的意见为通过') : t('You requested revision', '你的意见为修订')} · ${mean(scores)} / 10</p>
    <dl class="summary">${dimensions.map(([name], i) => `<div><dt>${name}</dt><dd>${esc(scores[i])}</dd></div>`).join('')}</dl>
    <p class="note">${esc(note)}</p>
    <p class="hint">${t('This review is final. Reviews are kept for 90 days.', '本次评审已锁定，保留 90 天。')}</p>`
}

function showReview() {
  $('#review-area').innerHTML = `
    <h2>${t('Review this outline', '评审本篇大纲')}</h2>
    <p class="hint">${gate}</p>
    <p class="scale">${anchors}</p>
    <form id="review" autocomplete="off" method="post">
      <fieldset>
        ${dimensions.map(([name, detail], i) => `
          <fieldset class="dimension">
            <legend>${i + 1}. ${name}</legend>
            <p class="hint">${detail}</p>
            <div class="scores">${Array.from({length: 10}, (_, k) => `
              <label><input type="radio" name="score${i + 1}" value="${k + 1}" required><span>${k + 1}</span></label>`).join('')}
            </div>
          </fieldset>`).join('')}
        <output id="mean" aria-live="polite"></output>
        <fieldset class="decision">
          <legend>${t('Your decision', '你的结论')}</legend>
          <label class="check"><input type="radio" name="decision" value="approve" required>${t('Approve for pilot', '通过，建议试教')}</label>
          <label class="check"><input type="radio" name="decision" value="revise" required>${t('Request revision', '要求修订')}</label>
        </fieldset>
        <label for="note">${t('Anonymous feedback', '匿名意见')} <span class="hint" id="length"></span></label>
        <p class="hint" id="note-hint">${t('20–600 characters. Cite a specific activity and explain your decision. Omit names, contact details and all personal information.',
          '20–600 字。请结合具体活动说明理由，勿填写姓名、联系方式或其他个人信息。')}</p>
        <textarea id="note" name="note" aria-describedby="note-hint" required minlength="20" maxlength="600" rows="4"></textarea>
        <label class="check"><input name="faculty" type="checkbox" required>${t('I teach at a university and personally reviewed this version. These are my own ratings.',
          '我是高校教师，已亲自审阅本版大纲，评分代表我的真实判断。')}</label>
        <label class="check"><input name="consent" type="checkbox" required>${t('I agree to keep my review for 90 days for course improvement and pilot approval. I understand that my submission is final.',
          '我同意将评审保留 90 天，用于课程改进和试教审核。我了解提交后不可修改。')}</label>
        <button id="submit-review" class="primary">${t('Submit final review', '确认提交评审')}</button>
      </fieldset>
      <p class="error" role="alert"></p>
    </form>`
  const form = $('#review')
  form.oninput = () => {
    const scores = scoresFrom(new FormData(form)).filter(Boolean)
    $('#mean').textContent = scores.length === dimensions.length
      ? t('Your average', '你的均分') + '  ' + mean(scores) + ' / 10'
      : t('Criteria scored', '已评分') + '  ' + scores.length + ' / ' + dimensions.length
    const length = $('#note').value.trim().length
    $('#length').textContent = length + ' / 600'
    const sensitive = /[a-f0-9]{32}|\S+@\S+\.\S+/i.test($('#note').value)
    $('#note').setCustomValidity(sensitive ? t('Remove codes and email addresses before submitting.', '请删除评审码、试教码及邮箱。')
      : length < 20 ? t('Enter at least 20 characters.', '请至少填写 20 字。') : '')
  }
  form.oninput()
  form.onsubmit = submitReview
}

const scoresFrom = data => dimensions.map((_, i) => Number(data.get('score' + (i + 1))))
async function submitReview(event) {
  event.preventDefault()
  if (busy || !credential) return
  const form = event.currentTarget
  const data = new FormData(form)
  const review = {scores: scoresFrom(data), decision: data.get('decision'), note: data.get('note').trim()}
  setBusy(true)
  form.querySelector('.error').textContent = ''
  try {
    const {status} = await request('review', {
      ...privateData(), ...review, faculty: data.has('faculty'), consent: data.has('consent')
    })
    if (!credential) return
    // Show the accepted response even if a subsequent panel refresh is offline.
    showReceipt(review)
    setStatus(status)
    showEnrollment(status)
    goTo('#workspace')
  } catch (error) {
    form.querySelector('.error').textContent = problem(error)
    if (error.message !== 'duplicate') return
  } finally { setBusy(false) }
  await loadPanel()
}

function showEnrollment(status) {
  if (status !== 'approved') {
    $('#enroll').innerHTML = `
      <h2>${t('Classroom pilot', '课堂试教')}</h2>
      <p>${statusLabel[status]} · ${t('No invitations available for this version.', '本版尚不能发放试教码。')}</p>`
    return
  }
  if ($('#invite')) return
  $('#enroll').innerHTML = `
    <h2>${t('Invite participants', '发放试教码')}</h2>
    <p class="hint">${t('Invite volunteers aged 18 or older. Each code is for one person and one course. Unused codes expire in 30 days. Participants have 90 days to study after joining. Faculty pilot codes only allow course participation.',
      '仅邀请年满 18 岁的自愿参与者。每码限一人一课，未领取的码在 30 天后失效。领取后可在 90 天内学习。教师试教码仅用于体验课程，不能用于评审。')}</p>
    <form id="invite" autocomplete="off" method="post">
      <fieldset class="invite-row">
        <label>${t('Participants', '试教对象')}<select name="role"><option value="student">${roleLabel.student}</option><option value="faculty">${roleLabel.faculty}</option></select></label>
        <label>${t('Codes (1–30)', '数量（1–30）')}<input type="number" name="count" value="1" min="1" max="30" step="1" required></label>
        <button id="issue-codes" class="primary">${t('Generate codes', '生成试教码')}</button>
      </fieldset>
      <p class="error" role="alert"></p>
    </form>`
  $('#invite').onsubmit = issue
  $('#invite').hidden = !$('#codes').hidden
}

async function issue(event) {
  event.preventDefault()
  if (busy || !credential || course.status !== 'approved' || !$('#codes').hidden) return
  const form = event.currentTarget
  const data = new FormData(form)
  const role = data.get('role')
  setBusy(true)
  form.querySelector('.error').textContent = ''
  try {
    const {codes} = await request('invite', {...privateData(), role, count: Number(data.get('count'))})
    if (!credential) return
    form.hidden = true
    showCodes(codes, role)
  } catch (error) {
    form.querySelector('.error').textContent = problem(error)
  } finally { setBusy(false) }
}

function showCodes(codes, role) {
  const link = location.origin + '/?lang=' + lang + '&pilot=1#learn-' + course.id + '-1'
  const instruction = t('Use this code yourself. Do not forward it to classmates.', '每人一码，仅限本人使用，请勿再发给同学。')
  const container = $('#codes')
  container.hidden = false
  container.innerHTML = `
    <h3>${roleLabel[role]} · ${codes.length} ${t(codes.length === 1 ? 'individual code' : 'individual codes', '枚单人码')}</h3>
    <p>${t('Save the list now. It appears only once. Send the link and one code privately to each participant. Include this reminder.',
      '仅本次展示，请立即保存。将链接和一枚专属码私下发给每位参与者，并提醒对方。')} “${instruction}”</p>
    <p class="line"><a class="source" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${esc(link)}</a>
      <button id="copy-link" type="button">${t('Copy link', '复制链接')}</button></p>
    <div class="line">
      <button class="button" id="download" type="button">${t('Download codes', '下载试教码')}</button>
      <button type="button" id="copy-all">${t('Copy all codes', '复制全部码')}</button>
    </div>
    <ol>${codes.map((code, i) => `<li><code>${esc(code)}</code><button type="button" data-copy="${i}">${t('Copy code', '复制码')}</button></li>`).join('')}</ol>
    <button class="button" id="dismiss-codes" type="button">${t('I saved the codes. Clear list', '已保存，清除列表')}</button>`
  $('#copy-link').onclick = () => copy(link)
  $('#copy-all').onclick = () => copy(codes.join('\n'))
  for (const button of container.querySelectorAll('[data-copy]')) {
    button.onclick = () => copy(codes[button.dataset.copy])
  }
  $('#download').onclick = () => {
    const file = [number(course.id), t(...course.title), roleLabel[role], link, instruction, '', ...codes].join('\r\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([file], {type: 'text/plain;charset=utf-8'}))
    a.download = number(course.id) + '-' + role + '-' + Date.now() + '.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
  $('#dismiss-codes').onclick = () => {
    container.replaceChildren()
    container.hidden = true
    if ($('#invite')) $('#invite').hidden = false
  }
}

const issues = {
  content: t('Content', '课程内容'), pace: t('Pace', '学习节奏'), interaction: t('Interaction', '交互操作'),
  ai: t('AI assistant', 'AI 助教'), feedback: t('Feedback', '练习反馈'), other: t('Other', '其他问题'), none: t('No issue', '无问题')
}
const unavailable = '—'
const metric = (value, format = String) => Number.isFinite(value) ? format(value) : unavailable
const pct = n => (100 * n).toFixed(1) + '%'
const clock = n => Math.floor(n / 60) + t('m ', ' 分 ') + Math.floor(n % 60) + t('s', ' 秒')
const score = n => n.toFixed(2)
function reportFor(role, data) {
  const heading = `<h3>${roleLabel[role]}</h3>`
  if (!data) return heading + `<p class="hint">${t('Too few participants to show this group.', '样本不足，暂不展示本组数据。')}</p>`
  const {rating, paired} = data
  const rows = [
    [t('Started', '已开始'), data.started], [t('Completed', '已完成'), data.completed],
    [t('Active', '在学'), data.active], [t('Inferred exits', '推断离开'), data.exited],
    [t('Closed', '已结束'), data.closed], [t('Completed / started', '完成率（全部开始者）'), data.completionRate, pct],
    [t('Completed / closed', '完成率（已结束者）'), data.closedCompletionRate, pct],
    [t('Total active time', '总有效学习时间'), data.totalSeconds, clock],
    [t('Mean active time', '人均有效学习时间'), data.meanSeconds, clock],
    [t('Paired assessments', '配对测验份数'), paired?.count],
    [t('Pre-test mean / 2', '前测均分 / 2'), paired?.pre, score],
    [t('Post-test mean / 2', '后测均分 / 2'), paired?.post, score],
    [t('Mean change', '平均分差'), paired?.gain, score],
    [t('Ratings', '评分份数'), rating?.count],
    [t('Response rate', '回应率'), rating?.responseRate, pct],
    [t('Average rating / 10', '平均评分 / 10'), rating?.mean, score]
  ]
  const list = (name, items, describe) => `<h4>${name}</h4>${items?.length
    ? `<dl class="summary">${items.map(item => `<div><dt>${esc(describe(item))}</dt><dd>${metric(item.count)}</dd></div>`).join('')}</dl>`
    : `<p>${unavailable}</p>`}`
  return heading + `
    <dl class="summary">${rows.map(([label, value, format]) => `<div><dt>${label}</dt><dd>${metric(value, format)}</dd></div>`).join('')}</dl>
    ${role === 'student' ? `<p class="verdict">${t('Student rating goal', '学生评分目标')} · ${rating?.targetMet == null ? unavailable :
      rating.targetMet ? t('Met', '已达标') : t('Not yet met', '尚未达标')}</p>` : ''}
    ${list(t('Last step before exit', '离开前最后一步'), data.exitSteps, x => x.step === 11 ? t('Final project', '独立作品') : t('Step ', '步骤 ') + x.step)}
    ${list(t('Reported issues', '反馈问题'), data.issues, x => issues[x.issue] || issues.other)}`
}

function showReport(report) {
  $('#report').innerHTML = `
    <h2>${t('Pilot report', '试教汇总')}</h2>
    <p>${t('This report combines all pilots of this course version. The goal is at least 20 real student ratings, a response from at least 50% of starters and a mean of 9/10 or higher.',
      '本报告汇总本课程当前版本的所有试教。每版目标为至少 20 份真实学生评分，回应率至少 50%，均分至少 9/10。回应率按所有已开始者计算。')}</p>
    <p class="hint">${t('Unfinished participants inactive for 7 days count as inferred exits. Closed includes completions and inferred exits. Records are deleted after 90 days.',
      '未完成且连续 7 天无活动视为推断离开。已结束人数包括完成者与推断离开者。记录将在 90 天后删除。')}</p>
    <p class="hint">${t('Groups under 5 and breakdowns that could identify small groups are hidden. A dash means hidden or unavailable.',
      '不足 5 人的组与可能暴露小样本的明细均隐藏。破折号表示受保护或暂无可用数据。')}</p>
    <div class="reports">${Object.keys(roleLabel).map(role => `<div data-role="${role}">${reportFor(role, report?.[role])}</div>`).join('')}</div>
    <button type="button" class="button" id="refresh-report">${t('Refresh report', '刷新汇总')}</button>`
  $('#refresh-report').onclick = () => loadPanel()
}

function needsWarning() {
  return busy || $('#codes:not([hidden])') || $('#review :checked') || $('#note')?.value.trim()
}
const leaveWarning = t('Leaving will clear unsent feedback and any codes currently shown. Continue?', '离开将清除未提交的意见和当前显示的试教码。确定继续？')
const safeToLeave = () => !busy && (!needsWarning() || confirm(leaveWarning))
const optionText = c => [number(c.id), t(...c.title), statusLabel[c.status]].join(' · ')

function selectCourse(index) {
  if (!courses[index]) return
  if (course && !safeToLeave()) {
    $('#course').value = course.id
    return
  }
  course = courses[index]
  $('#course').value = course.id
  $('#position').textContent = t('Outline ', '大纲 ') + (index + 1) + ' / ' + courses.length
  $('#language').href = outlinePath(course.id, t('zh', 'en'))
  history.replaceState(null, '', outlinePath(course.id))
  document.title = t(...course.title) + ' · ' + title + ' · Education X'
  $('#workspace').hidden = true
  $('#workspace').replaceChildren()
  renderOutline(course)
  setStatus(course.status)
  setBusy(false)
  if (credential) {
    $('#shortcuts').textContent = t('Loading panel…', '正在更新面板…')
    loadPanel()
  }
}

$('#course').onchange = e => selectCourse(e.target.selectedIndex)
$('#previous').onclick = () => selectCourse(courses.indexOf(course) - 1)
$('#next').onclick = () => selectCourse(courses.indexOf(course) + 1)
$('#copy-outline').onclick = () => copy(location.origin + outlinePath(course.id))
$('#print-outline').onclick = () => window.print()
window.addEventListener('beforeunload', event => {
  if (needsWarning()) {
    event.preventDefault()
    event.returnValue = true
  }
})
window.addEventListener('pagehide', () => {
  if (course) closePanel()
})

try {
  const result = await request('outlines')
  if (!result.courses?.length) throw new Error('unavailable')
  courses = result.courses
  $('#course').innerHTML = courses.map(c => `<option value="${Number(c.id)}">${esc(optionText(c))}</option>`).join('')
  renderDesk()
  const index = courses.findIndex(c => c.id === courseId)
  selectCourse(Math.max(0, index))
  $('#catalog').hidden = false
  $('#loading').hidden = true
  if (query.get('apply')==='1'){
    $('#apply-toggle').parentElement.open=true
    $('#apply-toggle').scrollIntoView({block:'start'})
  }
  if (index < 0) notify(t('Outline unavailable. Showing the first course.', '未找到该大纲，已打开第一门课。'))
} catch (error) {
  $('#loading').innerHTML = `<p>${problem(error)}</p><button class="button" type="button">${t('Retry', '重试')}</button>`
  $('#loading button').onclick = () => location.reload()
}
