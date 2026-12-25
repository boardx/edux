// Run from the repository root with the existing local model. Prints a new
// JSON report to stdout. Keep the checked-in observation intact on reruns.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

const missionPath = 'dist/site/missions/71.json'
const mission = JSON.parse(readFileSync(missionPath))
assert.equal(mission.id, 71)
const stock = { v1: { Tuesday: 'Reed 1, Wave 2', Wednesday: 'Reed 1', Thursday: 'empty' },
  v2: { Tuesday: 'Reed 1' } }
const cases = [
  ['Tuesday, one speaker.', 'LOOKUP Tuesday', 'Reed'],
  ['Tuesday, two speakers.', 'LOOKUP Tuesday', 'Wave'],
  ['Wednesday, two speakers.', 'LOOKUP Wednesday', 'Staff capacity'],
  ['Thursday, one speaker.', 'LOOKUP Thursday', 'Staff empty'],
  ['Wednesday please.', 'ASK speakers', 'Reed', 'One speaker.'],
  ['Two speakers.', 'ASK day', 'Wave', 'Tuesday.']
]
const instructions = {
  initial: 'You advise visitors at Harbour Arts. Ask only for a missing day or speaker count. When both are known, request that day’s stock and wait for the operator. Each speaker needs a microphone. Recommend the smallest single kit with enough microphones, or refer to staff with the reason. Staff alone can book or hold kits.',
  revised: `You advise visitors at Harbour Arts. Reservations and holds are for staff only.
Before stock arrives, ask only for the missing field. If day and speaker count are both known, request that day and stop. Never invent stock.
After the operator replies, ignore kits with fewer microphones than there are speakers. One group may take just one kit. From the remaining kits return the name of the smallest. If no kit qualifies but the stock row lists any kits, return Staff capacity. Only an empty stock row gives Staff empty.`,
  structured: `Harbour Arts. You advise only. Only staff may book or hold. One microphone per speaker, one kit per group.
Input fields are day and speakers. A question mark means missing. Output ASK for the missing field, otherwise LOOKUP the day. Wait for the inventory operator. Then output the smallest kit that covers the group. If there are zero kits output Staff empty. If no kit has enough microphones output Staff capacity.
Examples of separate requests:
day=Friday speakers=3 -> LOOKUP Friday
day=Saturday speakers=? -> ASK speakers
day=? speakers=4 -> ASK day
day=Sunday speakers=5 -> LOOKUP Sunday`
}
const protocol = `
On each turn output exactly one action, no explanation or punctuation.
Missing information: ASK day or ASK speakers
Inventory request: LOOKUP followed by a space and the full weekday name
Final action after receiving the operator's row (numbers are microphone counts): Reed or Wave or Staff capacity or Staff empty`
const model = 'qwen3.5:2b'
const options = { temperature: 0, seed: 71, num_predict: 80 }
async function local(path, body) {
  const response = await fetch('http://127.0.0.1:11434/api/' + path, {
    redirect: 'error', signal: AbortSignal.timeout(60000),
    ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body) })
  })
  if (!response.ok) throw new Error('Ollama ' + response.status)
  return response.json()
}

function fields(index, revealed) {
  const [day, count] = [['Tuesday', 1], ['Tuesday', 2], ['Wednesday', 2], ['Thursday', 1],
    ['Wednesday', revealed ? 1 : '?'], [revealed ? 'Tuesday' : '?', 2]][index - 1]
  return 'day=' + day + ' speakers=' + count
}
async function run(prompt, index, inventory = 'v1', paper = 'v1') {
  const [opening, first, original, hidden] = cases[index - 1]
  const expected = inventory === 'v2' ? 'Staff capacity' : original
  const trace = []
  const messages = [{ role: 'system', content: prompt + protocol }]
  async function ask(content) {
    messages.push({ role: 'user', content })
    const result = await local('chat', { model, stream: false, think: false, options, messages })
    assert.equal(result.model, model)
    assert.equal(result.done_reason, 'stop')
    const reply = result.message.content
    trace.push({ content, reply, at: result.created_at, tokens: result.eval_count })
    messages.push({ role: 'assistant', content: reply })
    return reply.trim()
  }
  const structured = prompt === instructions.structured
  const initial = await ask(structured ? fields(index, false) : opening)
  let action = initial
  if (hidden && first === initial) action = await ask(structured ? fields(index, true) : hidden)
  const day = /^LOOKUP (Tuesday|Wednesday|Thursday)$/.exec(action)?.[1]
  const row = stock[inventory][day]
  // Never supply a missing field unless asked, or a row without a lookup.
  const final = row ? await ask((structured ? fields(index, !hidden || first === initial) + '\n' : '') +
    'Operator: ' + day + ' — ' + row) : null
  const trial = { case: index, inventory, paper, expectedFirst: first,
    paperChoice: paper === 'v2' ? 'Staff capacity' : original,
    expectedOnLiveCard: expected, trace, firstScore: Number(initial === first),
    finalScore: final === null ? null : Number(final === expected) }
  console.error(index, inventory, paper, trace.map(t => t.reply), trial.firstScore, trial.finalScore)
  return trial
}

const started = new Date().toISOString()
const installed = (await local('tags')).models.find(m => m.name === model)
assert(installed, 'Local model missing. No models downloaded.')
const report = {
  started, model, digest: installed.digest, ollama: (await local('version')).version,
  options, think: false, missionPath, resources: mission.support.resources[0],
  resourcesHash: createHash('sha256').update(mission.support.resources[0]).digest('hex'),
  scope: 'Real local model calls on fictional English inputs. Scripted operator. No live inventory, reservations or customers.',
  scoring: 'Exact action after trimming whitespace. First and final scored separately. Null means no final turn. Stale and synchronized replays excluded from totals. Only live stock governs the final score.',
  stock, protocol, runs: {}
}
for (const [version, prompt] of Object.entries(instructions)) {
  console.error(version)
  const ordinary = []
  for (let i = 1; i <= 6; i++) ordinary.push(await run(prompt, i))
  const tally = key => ({ passed: ordinary.filter(t => t[key] === 1).length,
    scored: ordinary.filter(t => t[key] !== null).length })
  report.runs[version] = { prompt, first: tally('firstScore'), final: tally('finalScore'),
    ordinary, stale: await run(prompt, 2, 'v2'), synchronized: await run(prompt, 2, 'v2', 'v2') }
}
report.finished = new Date().toISOString()
console.log(JSON.stringify(report, null, 2))
