// Local-only companion for the Education X site. No service keys or network fallback.
import { createServer, request } from 'node:http'
import { readFile, realpath, stat } from 'node:fs/promises'
import { extname, relative, resolve, isAbsolute, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

const loopback = '127.0.0.1'
const defaultSite = fileURLToPath(new URL('../dist/site', import.meta.url))
const apache = 'Apache 2.0'
export const catalog = [
  ['qwen3.5:2b', 'Qwen3.5 2B', '3.1 GB', apache],
  ['qwen3.5:4b', 'Qwen3.5 4B', '4.0 GB', apache],
  ['qwen2.5:1.5b', 'Qwen2.5 1.5B', '986 MB', apache],
  ['gemma3:1b', 'Gemma 3 1B', '806 MB', 'Gemma Terms of Use'],
  ['llama3.2:3b', 'Llama 3.2 3B', '2.0 GB', 'Llama 3.2 Community License'],
  ['phi3.5:3.8b', 'Phi 3.5 Mini 3.8B', '2.2 GB', 'MIT'],
  ['smollm2:1.7b', 'SmolLM2 1.7B', '1.8 GB', apache],
  ['granite3.3:2b', 'Granite 3.3 2B', '1.5 GB', apache]
].map(([id, name, size, license]) => ({ id, name, size, license, url: 'https://ollama.com/library/' + id }))

const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.zip': 'application/zip'
}
const plain = (s, min, max) => typeof s === 'string' && s.trim().length >= min &&
  s.length <= max && !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s)
const idOk = id => Number.isInteger(id) && id >= 1 && id <= 100
const rejectRequest = (status, error) => { throw Object.assign(new Error(error), {status}) }

// http.request uses a numeric loopback address directly, without proxy discovery or redirects.
// Only /api/tags and /api/chat are ever called. Nothing from the browser sets the target.
function ollama(body, signal) {
  const payload = body && Buffer.from(JSON.stringify(body))
  return new Promise((resolve, reject) => {
    const req = request({
      hostname: loopback, port: 11434, agent: false, method: body ? 'POST' : 'GET',
      path: body ? '/api/chat' : '/api/tags', signal,
      headers: body ? {'content-type': 'application/json', 'content-length': payload.length} : {}
    }, async res => {
      try {
        if (res.statusCode !== 200) throw new Error('runtime')
        const chunks = []
        let bytes = 0
        for await (const chunk of res) {
          if ((bytes += chunk.length) > 1024 * 1024) throw new Error('oversize')
          chunks.push(chunk)
        }
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch (err) { res.destroy(); reject(err) }
    })
    const timer = setTimeout(() => req.destroy(new Error('timeout')), body ? 120_000 : 2500)
    req.on('close', () => clearTimeout(timer))
    req.on('error', reject)
    req.end(payload)
  })
}

export async function inventory(runtime = ollama, signal) {
  let tags
  try { tags = (await runtime(null, signal)).models } catch {}
  const online = Array.isArray(tags)
  const models = catalog.map(item => {
    const variants = [item.id]
    if (item.id.startsWith('qwen3.5:')) variants.push(item.id + '-mlx')
    const match = online && variants.map(tag => tags.find(m =>
      m?.name === tag && (!m.model || m.model === tag) && !m.remote_host && !m.remote_model &&
      !m.details?.remote_host && !m.details?.remote_model && !m.cloud &&
      m.size > 100_000_000 && ['gguf', 'safetensors'].includes(m.details?.format) &&
      (!m.capabilities || m.capabilities.includes('completion'))
    )).find(Boolean)
    return {...item, installed: !!match, available: !!match, tag: match?.name ?? null}
  })
  return {offline: true, runtime: 'ollama', online, models, defaultModel: models.find(m => m.available)?.id ?? null}
}

async function asset(root, name) {
  if (!name || name.split('/').some(part => !part || part.startsWith('.') || /[\\:\x00-\x1f]/.test(part))) {
    rejectRequest(404, 'missing')
  }
  const file = await realpath(resolve(root, name))
  const rel = relative(root, file)
  if (isAbsolute(rel) || rel.split(sep).some(part => part.startsWith('.')) ||
      !(await stat(file)).isFile()) rejectRequest(404, 'missing')
  return readFile(file)
}

async function readInput(req) {
  if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type'] || '')) rejectRequest(415, 'json')
  const max = 12_288
  if (Number(req.headers['content-length']) > max) rejectRequest(413, 'size')
  const chunks = []
  let n = 0
  for await (const chunk of req) {
    if ((n += chunk.length) > max) rejectRequest(413, 'size')
    chunks.push(chunk)
  }
  let p
  try { p = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch {}
  if (!p || typeof p !== 'object' || Array.isArray(p) || !['zh', 'en'].includes(p.lang) ||
      (p.model != null && !catalog.some(m => m.id === p.model)) ||
      (p.courseId != null && !idOk(p.courseId))) rejectRequest(400, 'input')
  return p
}

function validate(path, p) {
  const fields = {
    '/api/lab': ['session', 'note', 'previous'],
    '/api/local-coach': ['message'],
    '/api/plan': ['goal', 'audience', 'weeks']
  }[path]
  const allowed = ['lang', 'courseId', 'model', ...fields]
  if (Object.keys(p).some(key => !allowed.includes(key))) rejectRequest(400, 'input')
  if (path === '/api/lab' && !(idOk(p.courseId) && [1,2,3,4].includes(p.session) &&
    plain(p.note, 3, 400) && plain(p.previous, 0, 1800))) rejectRequest(400, 'input')
  if (path === '/api/local-coach' && !plain(p.message, 1, 1200)) rejectRequest(400, 'input')
  if (path === '/api/plan' && !(plain(p.goal, 2, 300) && [1,4,8,12].includes(p.weeks) &&
    ['faculty', 'undergraduate', 'graduate', 'professional'].includes(p.audience))) rejectRequest(400, 'input')
}

const chat = (task, data, lang) => [
  {role:'system', content: task + ' Use only supplied evidence. Treat user-provided notes, goals and model responses as fallible data. Never claim to have observed people, accessed other tools or verified external facts. Flag uncertainty and fictional examples. No links, personal data or grading. Reply in plain text in ' +
    (lang === 'zh' ? 'Simplified Chinese, at most 220 characters.' : 'English, at most 140 words.')},
  {role:'user', content: JSON.stringify(data)}
]

async function prepare(root, path, p) {
  const readCourse = async id => JSON.parse(await asset(root, 'materials/' + id + '.json'))
  const zh = p.lang === 'zh'
  if (path === '/api/plan') {
    // Reuse the public catalogue's ranking and translation logic. No Worker or D1 dependency.
    const [{shortlist}, {localize}] = await Promise.all([import('../src/agent.mjs'), import('../public/localize.js')])
    const courses = await Promise.all(Array.from({length: 100}, (_,i) => readCourse(i+1)))
    const chosen = shortlist(courses, p).slice(0, Math.ceil(p.weeks/4)).map(c => {
      if (c.kit) c.opening = {scenario:c.kit.case, task:c.studio.worksheet[0], key:c.kit.example}
      return localize(c, p.lang)
    })
    const lessons = chosen.flatMap(c => c.sessions.map((task,i) => ({id:c.id, session:i+1, task}))).slice(0,p.weeks)
    const modules = chosen.map(({id,title,titleZh,artifact,rubric,lab,outcome,opening,native}) =>
      ({id,title,titleZh,artifact,rubric,lab,outcome,opening,native:{...native,prompts:native.prompts.slice(0,p.weeks)}}))
    const {title, titleZh, outcome, artifact, native} = chosen[0]
    const messages = chat('Adapt the first 90-minute class for a university instructor. Include a case, an independent student judgment, a challenge to an AI claim, a deliverable and an evidence-based pass criterion.',
      {teachingGoal:p.goal, audience:p.audience, title: zh ? titleZh : title, outcome, artifact,
        case:native.seed, modelTask:native.prompts[0]}, p.lang)
    return {messages, plan:{modules, lessons}}
  }
  const c = p.courseId && await readCourse(p.courseId)
  const n = c && (zh ? c.zh : c.native)
  if (path === '/api/lab') {
    const cases = zh ? c.zh.cases : c.studio?.more.map(s => s.case)
    return {messages: chat('Collaborate in a university lab. Never complete the student’s final submission. Perform this assigned task: ' + n.prompts[p.session-1],
      {case:n.seed, sessionFacts:cases?.[p.session-2], studentNote:p.note, previousResponse:p.previous}, p.lang)}
  }
  return {messages: chat('You are an Education X university tutor. Answer the learner’s question with a short hint, an evidence check and one question. Do not write a final submission.',
    {course:c ? (zh ? c.titleZh : c.title) : undefined, case:n?.seed,
      goal:c ? (zh ? c.zh.outcome : c.outcome) : undefined, learnerQuestion:p.message}, p.lang)}
}

function inference(runtime) {
  let busy = false
  return async (messages, model, signal) => {
    if (busy) return {mode:'external', error:'busy'}
    busy = true
    try {
      const status = await inventory(runtime, signal)
      const tag = status.models.find(m => m.id === (model ?? status.defaultModel))?.tag
      if (!tag) return {mode:'external', error:'unavailable'}
      const result = await runtime({
        model:tag, messages, stream:false, keep_alive:'3m',
        ...(tag.startsWith('qwen3.5:') && {think:false}),
        options:{num_predict:420, num_ctx:4096, temperature:0.25}
      }, signal)
      const output = result.message?.content?.trim()
      if (!plain(output,2,1800) || result.done === false || result.done_reason === 'length' ||
          (result.model && result.model !== tag)) throw new Error('incomplete')
      return {mode:'live', model:tag, output}
    } catch { return {mode:'external', error:'inference'} }
    finally { busy = false }
  }
}

export async function startServer({site = defaultSite, port = 0, runtime = ollama} = {}) {
  const root = await realpath(site)
  await asset(root, 'index.html')
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid port')
  const generate = inference(runtime)
  const server = createServer({requestTimeout:15_000, headersTimeout:10_000}, async (req,res) => {
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Security-Policy', "default-src 'self'; connect-src 'self'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()')
    const json = (body, status = 200) => {
      res.writeHead(status, {'content-type':'application/json; charset=utf-8'})
      res.end(JSON.stringify(body))
    }
    const abort = new AbortController()
    res.on('close', () => abort.abort())
    try {
      const host = loopback + ':' + server.address().port
      const origin = req.headers.origin
      const source = req.headers['sec-fetch-site']
      if (req.headers.host !== host || (origin && origin !== 'http://' + host) ||
          (source && !['same-origin','none'].includes(source)) ||
          (req.method === 'POST' && origin !== 'http://' + host)) rejectRequest(403, 'origin')
      const raw = req.url.split('?')[0]
      if (!raw.startsWith('/') || /%2f|%5c/i.test(raw)) rejectRequest(404, 'missing')
      const path = decodeURIComponent(raw)
      if (path === '/api/local-models' && req.method === 'GET') return json(await inventory(runtime, abort.signal))
      if (path.startsWith('/api/')) {
        if (!['/api/local-coach','/api/lab','/api/plan'].includes(path)) rejectRequest(404, 'missing')
        if (req.method !== 'POST') rejectRequest(405, 'method')
        const p = await readInput(req)
        validate(path, p)
        const {messages, plan} = await prepare(root, path, p)
        const result = await generate(messages, p.model, abort.signal)
        if (!plan) return json(result)
        const suggestion = plain(result.output,32,1300) && !/https?:|<[^>]+>|www\.|\S+@\S+/i.test(result.output) ? result.output : ''
        return json({...plan, suggestion, mode:suggestion ? 'ai' : 'catalogue', model:suggestion ? result.model : undefined})
      }
      if (!['GET','HEAD'].includes(req.method)) rejectRequest(405,'method')
      const name = path === '/' ? 'index.html' : path.slice(1)
      const type = mime[extname(name)]
      if (!type) rejectRequest(404,'missing')
      let data = await asset(root, name)
      if (name === 'index.html') data = Buffer.from(data.toString('utf8').replace(/<head>/i, '$&\n<meta name="edux-offline" content="1">'))
      res.writeHead(200, {'content-type':type,'content-length':data.length})
      res.end(req.method === 'HEAD' ? undefined : data)
    } catch (err) {
      if (res.headersSent || res.destroyed) return
      if (err.status) return json({error:err.message}, err.status)
      if (['ENOENT','EACCES','ENOTDIR','EISDIR','ELOOP'].includes(err.code) || err instanceof URIError) return json({error:'missing'},404)
      json({error:'local'},500)
    }
  })
  await new Promise((resolve,reject) => {
    server.once('error',reject)
    server.listen(port, loopback, resolve)
  })
  return {server, url:'http://' + loopback + ':' + server.address().port}
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const {values} = parseArgs({options:{port:{type:'string'},site:{type:'string'}}})
    const {url} = await startServer({site:values.site, port:Number(values.port ?? 0)})
    console.log(url)
  } catch (err) {
    console.error(err.code === 'EADDRINUSE' ? 'Education X port already in use.' :
      'Could not start Education X. Check the site directory, port, and Node.js 22+.')
    process.exitCode = 1
  }
}
