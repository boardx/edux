const week = 7 * 86400
const minimumGroup = 5
const minimumRatings = 20
const minimumResponse = 0.5
const targetScore = 9
const steps = Array.from({length:11}, (_, i) => i + 1)
const reasons = {
  content:'课程内容', pace:'学习节奏', interaction:'交互操作', ai:'AI 助教',
  feedback:'练习反馈', other:'其他问题', none:'无问题'
}

// A single read keeps the denominators and all breakdowns on the same snapshot.
// Only the fixed step numbers and issue codes above are interpolated.
const query = `
WITH cohort AS (
  SELECT role, step, issue, pre, post,
    MAX(0, MIN(seconds, seen - started)) AS active_seconds,
    finished IS NOT NULL AS completed,
    finished IS NULL AND seen <= ? AS exited,
    finished IS NOT NULL AND pre IN (0,1,2) AND post IN (0,1,2) AS paired,
    CASE WHEN typeof(rating)='integer' AND rating BETWEEN 1 AND 10 THEN rating END AS score
  FROM pilot_learners
  WHERE course=? AND revision=? AND started<=? AND started>?
)
SELECT role, COUNT(*) AS started, SUM(completed) AS completed, SUM(exited) AS exited,
  SUM(active_seconds) AS totalSeconds,
  COUNT(*) FILTER (WHERE paired) AS pairs,
  AVG(pre) FILTER (WHERE paired) AS pre,
  AVG(post) FILTER (WHERE paired) AS post,
  AVG(post-pre) FILTER (WHERE paired) AS gain,
  COUNT(score) AS ratings, AVG(score) AS meanRating,
  ${steps.map(i => `COUNT(*) FILTER (WHERE exited AND step=${i}) AS step${i}`).join(',\n  ')},
  ${Object.keys(reasons).map(key => `COUNT(score) FILTER (WHERE issue='${key}') AS issue_${key}`).join(',\n  ')}
FROM cohort GROUP BY role`

const rate = (count, total) => total ? count / total : null
const byCount = (a, b) => b.count - a.count

function summarize(row = {}) {
  const {started=0, completed=0, exited=0, totalSeconds=0, ratings=0} = row
  const closed = completed + exited
  const responseRate = rate(ratings, started)
  const targetMet = ratings >= minimumRatings && responseRate >= minimumResponse && row.meanRating >= targetScore
  return {
    started, completed, active:started - closed, exited, closed,
    completionRate:rate(completed, started), closedCompletionRate:rate(completed, closed),
    totalSeconds, meanSeconds:rate(totalSeconds, started),
    exitSteps:steps.map(step => ({step, count:row['step' + step]})).filter(x => x.count).sort(byCount),
    paired:{count:row.pairs ?? 0, pre:row.pre ?? null, post:row.post ?? null, gain:row.gain ?? null},
    rating:{count:ratings, mean:row.meanRating ?? null, responseRate, targetMet:row.role === 'student' && started ? targetMet : null},
    issues:Object.keys(reasons).map(issue => ({issue, count:row['issue_' + issue]})).filter(x => x.count).sort(byCount)
  }
}

// started is the denominator even when a learner rated the course before finishing.
// An inferred exit can become active again. No state is written by this snapshot.
export async function metrics(db, course, revision, now = Math.floor(Date.now() / 1000)) {
  const {results} = await db.prepare(query).bind(now - week, course, revision, now, now - 90 * 86400).all()
  return {
    course, revision, asOf:now,
    student:summarize(results.find(row => row.role === 'student')),
    faculty:summarize(results.find(row => row.role === 'faculty'))
  }
}

// Hide another cell if subtracting visible counts from the parent discloses a
// residual of 1–4. This also covers missing answers in a response breakdown.
function visibleCells(rows, total) {
  const visible = rows.filter(row => row.count >= minimumGroup).sort(byCount)
  const hidden = total - visible.reduce((sum, row) => sum + row.count, 0)
  if (hidden > 0 && hidden < minimumGroup) visible.pop()
  return visible
}

function visibleSample(count, total) {
  return count >= minimumGroup && (total === count || total - count >= minimumGroup)
}

function redactRole(group) {
  if (group.started < minimumGroup) return null
  const {started, totalSeconds, meanSeconds, rating, paired} = group
  const states = ['completed', 'active', 'exited'].map(key => ({key, count:group[key]}))
  const visible = visibleCells(states, started)
  const safe = key => group[key] === 0 || visible.some(cell => cell.key === key)
  const closed = safe('active') && group.closed >= minimumGroup ? group.closed : null
  const showRating = visibleSample(rating.count, started)
  const showPairs = safe('completed') && visibleSample(paired.count, group.completed)
  return {
    started, totalSeconds, meanSeconds,
    completed:safe('completed') ? group.completed : null,
    active:safe('active') ? group.active : null,
    exited:safe('exited') ? group.exited : null,
    closed,
    completionRate:safe('completed') ? group.completionRate : null,
    closedCompletionRate:closed && safe('completed') && safe('exited') ? group.closedCompletionRate : null,
    exitSteps:safe('exited') ? visibleCells(group.exitSteps, group.exited) : [],
    paired:showPairs ? paired : null,
    rating:showRating ? rating : null,
    issues:showRating ? visibleCells(group.issues, rating.count) : []
  }
}

// Only the teacher view crosses the API boundary. Never attach internal diagnoses.
export function redact({course, revision, asOf, student, faculty}) {
  return {course, revision, asOf, student:redactRole(student), faculty:redactRole(faculty)}
}

// One daily review priority, based on students in this course revision only.
export function diagnose({student}) {
  const {rating, paired, exitSteps, issues} = student
  const needRatings = rating.count < minimumRatings
  const reminder = needRatings ? ' 自愿评分不足 20 份，继续收集。' : ''
  const exit = exitSteps[0]
  if (exit?.count >= minimumGroup) {
    return {code:'exit', step:exit.step,
      message:`有 ${exit.count} 人最后停在第 ${exit.step} 步，已至少 7 天未活动。先复测该步的题意、操作和反馈。${reminder}`}
  }
  if (paired.count >= minimumGroup && paired.gain <= 0) {
    return {code:'learning',
      message:`${paired.count} 份配对测验的后测均分未提高。检查试题难度与练习目标是否一致，再用新题复测。${reminder}`}
  }
  if (needRatings) {
    return {code:'collect', message:`已收集 ${rating.count} 份学生评分，未满 20 份。继续自愿收集，保留提前退出者的评价入口。`}
  }
  if (rating.responseRate < minimumResponse) {
    return {code:'response', message:'学生评分回应率不足 50%。复核中途评价入口是否可见，保持自愿填写。'}
  }
  if (!rating.targetMet) {
    const concern = issues.find(row => row.issue !== 'none' && row.count >= minimumGroup)
    if (concern) {
      return {code:'rating', issue:concern.issue,
        message:`学生均分低于 9 分。优先复查“${reasons[concern.issue]}”，有 ${concern.count} 人反馈此项。`}
    }
    return {code:'rating', message:'学生均分低于 9 分。尚无集中反馈，继续收集自愿意见并复测课程。'}
  }
  if (paired.count < minimumGroup) {
    return {code:'pairs', message:'学生评分达到暂定目标，配对测验不足 5 份。继续自愿收集前后测结果。'}
  }
  return {code:'monitor', message:'学生评分达到暂定目标。继续观察退出位置和配对测验变化，评分不能证明学习效果。'}
}
