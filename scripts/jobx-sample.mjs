// Standalone research check. The Education X build never imports JobX.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

const repo = process.argv[2] ? pathToFileURL(resolve(process.argv[2]) + sep) : new URL('../../jobx.us/', import.meta.url)
const snapshot = readFileSync(new URL('.local/seed.sql', repo), 'utf8')
assert.equal(createHash('sha256').update(snapshot).digest('hex'),
  '38e27857d2d0f2c3c41239d89b3a6a599653c63dd6005601bd501634e6e7a2d4', 'Expected the JobX launch snapshot')
const { challenges } = await import(new URL('src/challenges.ts', repo))
const { inCollection } = await import(new URL('src/collections.ts', repo))

// Read only text literals from the fixed public export, without executing SQL.
const header = 'INSERT OR IGNORE INTO jobs (id,title,company,location,workplace,category,type,salary,description,skills,url,source,posted_at,updated_at,active) VALUES ('
const jobs = snapshot.trim().split('\n').map((line, i) => {
  const fields = line.match(/'(?:''|[^'])*'/g)
  assert(fields?.length === 14 && line === header + fields.join(',') + ',1);', 'Unexpected row ' + (i + 1))
  const [, title, company, location, , category, , , , skills, url, , , time] =
    fields.map(value => value.slice(1, -1).replaceAll("''", "'"))
  assert.equal(time, '2026-12-25T02:09:55.943Z')
  return { title, company, location, category, skills: skills.split(', '), url }
})
assert.equal(new Set(jobs.map(j => j.url)).size, jobs.length)
assert.deepEqual(new Set(challenges.map(c => c.category)), new Set(jobs.map(j => j.category)))

const companies = rows => new Set(rows.map(j => j.company)).size
const pairs = rows => new Set(rows.map(j => JSON.stringify([j.company, j.title]))).size
const aiTitle = j => /(?<![\w.])(?:ai|gen[ -]?ai|artificial intelligence|ml|machine[ -]learning|llms?|large language models?|agentic)\b/i.test(j.title)
const counts = rows => Object.values(Object.groupBy(rows, j => j.company)).map(a => a.length).sort((a,b) => b-a)
const sum = ns => ns.reduce((a,b) => a+b, 0)
const tableRows = []
const row = (...cells) => {
  const text = '| ' + cells.join(' | ') + ' |'
  tableRows.push(text)
  console.log(text)
}
function summary(name, rows) {
  const explicit = rows.filter(aiTitle)
  row(name, rows.length, companies(rows), pairs(rows), explicit.length,
    (100 * explicit.length / rows.length).toFixed(1) + '%', companies(explicit), pairs(explicit))
}

const categories = Object.groupBy(jobs, j => j.category)
console.log('前三家公司链接数合计', sum(counts(jobs).slice(0,3)))
for (const { category } of challenges) summary(category, categories[category])
summary('全样本', jobs)
const design = categories.Design.filter(aiTitle)
console.log('Design 标题命中词表后，含 chip 或 molecular、含 product designer',
  design.filter(j => /\b(chip|molecular)\b/i.test(j.title)).length,
  design.filter(j => /\bproduct designer\b/i.test(j.title)).length)

for (const { category, source } of challenges) {
  const [company, title] = source.label.split(' · ')
  const literal = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp('\\b' + literal + '\\b', 'i')
  const matches = categories[category].filter(j => pattern.test(j.title))
  assert(matches.some(j => j.company === company), 'Missing example company and title for ' + category)
  row(category, title, matches.length, companies(matches), pairs(matches), matches.filter(aiTitle).length)
}

for (const key of ['delivery', 'product']) {
  const hits = jobs.filter(j => inCollection(j, key))
  const perCompany = counts(hits)
  row(key, hits.length, companies(hits), pairs(hits), hits.filter(aiTitle).length,
    sum(perCompany.map(n => Math.min(n,3))), sum(perCompany.slice(2)))
  console.log('跨类别', Object.entries(Object.groupBy(hits, j => j.category))
    .map(([name, rows]) => [name, rows.length]).sort((a,b) => b[1]-a[1]))
  row(key, ...['Python', 'Evaluation', 'AI agents'].map(s => hits.filter(j => j.skills.includes(s)).length),
    hits.filter(j => !aiTitle(j) && j.skills.includes('AI agents')).length,
    hits.filter(j => j.skills.length === 6).length)
}

const report = readFileSync(new URL('../docs/selection/sample.md', import.meta.url), 'utf8')
for (const line of tableRows) assert(report.split('\n').includes(line), 'Check table in sample.md: ' + line)
