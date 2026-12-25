// Synthetic users only. Run once against a freshly migrated, isolated local D1
// seeded with the two test reviewers. No production host or browser profile.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'

const base = process.argv[2]
assert.equal(base, 'http://127.0.0.1:24383', 'Use the isolated local pilot Worker only')
const api = base + '/api/pilot/'
const read = path => JSON.parse(readFileSync(path, 'utf8'))
const library = read('dist/site/library.json')
const lesson = id => read('dist/site/missions/' + id + '.json')
const errors = []
const browser = await chromium.launch({channel:'chrome', args:['--disable-background-networking']})

async function openPage(mobile = false) {
  const context = await browser.newContext({
    viewport:mobile ? {width:375,height:812} : {width:1366,height:900},
    hasTouch:mobile, reducedMotion:'reduce', serviceWorkers:'block'
  })
  await context.route('**/*', route => new URL(route.request().url()).origin === base
    ? route.continue() : route.abort())
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', error => errors.push(error.message))
  return page
}

async function fits(page) {
  const overflow = await page.evaluate(async () => {
    await document.fonts.ready
    return [document.documentElement, ...document.querySelectorAll('#panel[open],.pilot-content,#workspace')]
      .filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
      .map(el => [el.id || el.className, el.clientWidth, el.scrollWidth])
  })
  assert.deepEqual(overflow, [], 'Horizontal overflow')
}

// Observe the real Worker response to the UI action, including follow-up reads.
async function response(page, path, match = () => true) {
  const res = await page.waitForResponse(r => r.url() === api + path && match(r.request().postDataJSON()))
  assert(res.ok(), path + ' returned ' + res.status())
  return res.json()
}

async function denied(page, path, body, error) {
  const rejection = await page.evaluate(async ({path, body}) => {
    const result = await fetch('/api/pilot/' + path, {
      method:'POST', redirect:'error', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)
    })
    return [result.status, (await result.json()).error]
  }, {path, body})
  assert.deepEqual(rejection, [403, error], 'Unexpected response on ' + path)
}

async function outline(page, id, lang) {
  await page.waitForSelector('html[lang=' + lang + '] #outline h1')
  assert.equal(await page.inputValue('#course'), String(id))
  const c = library.find(item => item.id === id)
  assert.equal(await page.innerText('#outline h1'), lang === 'zh' ? c.titleZh : c.title)
  const m = lesson(id), i = Number(lang === 'zh')
  assert.deepEqual(await page.locator('.steps h3').allTextContents(), m.rounds.map(r => r.title[i]))
  assert.equal(await page.locator('.outcomes li').count(), 3)
  assert((await page.innerText('#assessment')).includes(m.project[i]))
  assert.equal(await page.locator('.reference a[href^="https://"]').count(), 1)
  assert.equal(await page.locator('#review,#invite').count(), 0)
  await fits(page)
}

async function submit(page, code, scores, decision, note) {
  await page.fill('#review-code', code)
  await page.click('#open-panel')
  await page.waitForSelector('#review')
  assert.equal(await page.locator('#invite').count(), 0)
  assert.equal(await page.locator('#review .dimension').count(), scores.length)
  for (const [i, score] of scores.entries()) {
    await page.check('[name=score' + (i+1) + '][value="' + score + '"]')
  }
  const mean = (scores.reduce((a,b) => a+b) / scores.length).toFixed(1) + ' / 10'
  assert((await page.innerText('#mean')).includes(mean))
  await page.fill('#note', note)
  await page.check('#review [name=faculty]')
  await page.check('#review [name=consent]')
  assert.equal(await page.locator('#review').evaluate(form => form.checkValidity()), false)
  await page.check('[name=decision][value=' + decision + ']')
  await fits(page)
  const [receipt, panel] = await Promise.all([
    response(page, 'review'), response(page, 'panel'), page.click('#submit-review')
  ])
  const status = decision === 'approve' ? 'approved' : 'revise'
  assert.equal(receipt.status, status)
  assert.equal(panel.status, status)
  assert.deepEqual(panel.review.scores, scores)
  assert.equal(panel.review.decision, decision)
  assert.equal(panel.review.note, note)
  await page.waitForSelector('#refresh-panel:enabled')
  assert((await page.innerText('#review-area .verdict')).includes(mean))
  assert.equal(await page.locator('#review').count(), 0)
  assert.equal(await page.getAttribute('#gate','class'), status)
}

async function learner(page, link, code, revision) {
  const act = action => page.tap('[data-pilot=' + action + ']')
  const learn = async (action, click = () => act(action)) => {
    const [data] = await Promise.all([
      response(page, 'learn', body => body.action === action && body.course === 1 &&
        body.code === code && (action !== 'progress' || body.mask === 1)),
      click()
    ])
    return data
  }
  await page.goto(link)
  await page.waitForSelector('.pilot-host details[open] [name=code]')
  await denied(page, 'learn', {course:2, code, action:'inspect'}, 'code')
  await page.fill('.pilot-host [name=code]', code)
  await page.check('.pilot-host [name=adult]')
  assert.equal(await page.locator('.pilot-host form').evaluate(form => form.checkValidity()), false)
  await page.check('.pilot-host [name=consent]')
  const quiz = await learn('inspect')
  assert.equal(quiz.revision, revision)
  assert.equal(quiz.role, 'student')
  assert.equal(quiz.questions.length, 2)
  assert(quiz.questions.every(q => !('correct' in q) && !('why' in q)))
  await page.waitForSelector('[data-pilot=start]:enabled')
  assert.equal(await page.locator('.pilot-host legend').count(), 2)
  assert.match(await page.innerText('.pilot-content'), /课前测验/)
  await fits(page)
  for (const i of [0,1]) await page.check('.pilot-host [name=q' + i + '][value="0"]')
  const started = await learn('start')
  assert([0,1,2].includes(started.state.pre))
  assert.equal(started.state.mask, 0)
  await page.waitForSelector('.pilot-host details:not([open])')
  const round = lesson(1).rounds[0]
  assert((await page.innerText('.task-side h3')).includes(round.title[1]))
  for (const k of round.answer) await page.tap('[data-pick="' + k + '"]')
  const progress = await learn('progress', () => page.tap('#check-work'))
  assert.equal(progress.state.mask, 1)
  assert.equal(progress.state.step, 1)
  await page.waitForSelector('.good')
  assert.equal(await page.innerText('#studyXP'), '10 XP')
  await page.tap('.pilot-host summary')
  await page.selectOption('.pilot-host [name=rating]', '7')
  await page.selectOption('.pilot-host [name=issue]', 'pace')
  const rated = await learn('rate')
  assert.equal(rated.state.rating, 7)
  assert.equal(rated.state.issue, 'pace')
  assert(!rated.state.finished && rated.state.post == null)
  await page.waitForSelector('[data-pilot=resume]:enabled')
  await fits(page)
  await page.reload()
  await page.waitForSelector('[data-pilot=resume]', {state:'attached'})
  if (!await page.isVisible('[data-pilot=resume]')) await page.tap('.pilot-host summary')
  assert.match(await page.innerText('.pilot-hint'), /7\/10/)
  return async () => {
    await act('confirm')
    assert((await learn('withdraw')).deleted)
    await page.waitForSelector('[data-pilot=inspect]', {state:'attached'})
    assert.equal(await page.evaluate(() => localStorage.getItem('edux:pilot:v1:1')), null)
    await denied(page, 'learn', {course:1, code, action:'inspect'}, 'code')
    assert.equal(await page.innerText('#studyXP'), '10 XP')
    await page.reload()
    await page.waitForSelector('[data-pilot=inspect]', {state:'attached'})
    assert.equal(await page.innerText('#studyXP'), '10 XP')
  }
}

try {
  const teacher = await openPage()
  await teacher.goto(base + '/?lang=en')
  const [catalog] = await Promise.all([
    response(teacher, 'outlines'), teacher.click('.faculty-call')
  ])
  assert.equal(catalog.courses.length, library.filter(c => c.pilot).length)
  assert(catalog.courses.every(c => !('tests' in c) && !('review' in c)))
  const first = catalog.courses.find(c => c.id === 1)
  assert.equal(first.status, 'pending')
  await outline(teacher, 1, 'en')
  await teacher.selectOption('#course', '2')
  await outline(teacher, 2, 'en')
  await teacher.click('#language')
  await outline(teacher, 2, 'zh')
  await teacher.click('#previous')
  await outline(teacher, 1, 'zh')

  const scores = [9,9,9,9,9]
  const note = '本地合成测试。服务台开班活动要求核实通知中的人数上限，反馈能区分容量与到场人数。'
  await denied(teacher, 'review', {
    course:1, revision:first.revision, scores, decision:'approve', note, faculty:true, consent:true
  }, 'code')
  await submit(teacher, 'e'.repeat(32), scores, 'approve', note)
  await teacher.selectOption('#invite [name=role]', 'student')
  await teacher.fill('#invite [name=count]', '1')
  await teacher.click('#issue-codes')
  const code = await teacher.innerText('#codes code')
  assert.match(code, /^[a-f0-9]{32}$/)
  assert.equal(await teacher.locator('#codes code').count(), 1)
  const link = await teacher.getAttribute('#codes a', 'href')
  assert.equal(link, base + '/?lang=zh&pilot=1#learn-1-1')
  await teacher.click('#dismiss-codes')
  assert.equal(await teacher.locator('#codes code').count(), 0)

  const second = await openPage(true)
  await second.goto(base + '/faculty?lang=zh&course=1')
  await outline(second, 1, 'zh')
  assert.equal(await second.getAttribute('#status','class'), 'approved')
  assert(!(await second.innerText('body')).includes(note))
  await second.tap('#next')
  await second.tap('#language')
  await outline(second, 2, 'en')
  assert.equal(await second.getAttribute('#status','class'), 'pending')
  await submit(second, 'd'.repeat(32), [9,7,9,6,9], 'revise',
    'Synthetic local test. Add time for readers to compare blind scores and resolve disagreements.')
  assert.equal(await second.locator('#issue-codes,#invite').count(), 0)
  assert.match(await second.innerText('#enroll'), /No invitations available/)
  await denied(second, 'invite', {
    course:2, revision:catalog.courses.find(c => c.id === 2).revision, code:'d'.repeat(32),
    role:'student', count:1
  }, 'locked')
  await second.tap('#logout')
  assert.equal(await second.inputValue('#review-code'), '')
  assert.equal(await second.isVisible('#workspace'), false)

  const withdraw = await learner(await openPage(true), link, code, first.revision)
  const [panel] = await Promise.all([response(teacher, 'panel'), teacher.click('#refresh-report')])
  assert.equal(panel.report.student, null)
  assert.equal(panel.report.faculty, null)
  await teacher.waitForSelector('#refresh-report:enabled')
  assert.match(await teacher.innerText('#report [data-role=student]'), /样本不足/)
  assert.equal(await teacher.locator('#report dl').count(), 0)
  await withdraw()
  await teacher.click('#logout')
  assert.equal(await teacher.inputValue('#review-code'), '')
  assert.deepEqual(errors, [])
  console.log('PASS isolated Chrome + D1, synthetic only · bilingual outlines, faculty approval and revision, single invitation, entry quiz, first activity, early rating, redaction and withdrawal')
} finally {
  await browser.close()
}
