import test from 'node:test'
import assert from 'node:assert/strict'
import { request } from 'node:http'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { catalog, inventory, startServer } from './server.mjs'

const base = fileURLToPath(new URL('./', import.meta.url))
const tag = name => ({name, size:900_000_000, details:{format:'gguf'}, capabilities:['completion']})
const reply = model => ({model, message:{content:'A local test token. Check the workshop notice for late admission rules.'}, done:true})
const fake = async body => body ? reply(body.model) : {models:catalog.map(m => tag(m.id))}
const coach = {courseId:1, message:'Which fact is missing?', lang:'en'}
const lab = {courseId:1, session:2, note:'Read the rule', previous:'Check', lang:'en'}
const plan = {lang:'zh', courseId:21, goal:'如何设计校园服务', weeks:12, audience:'faculty'}
async function setup(t, runtime = fake, site) {
  const {server, url} = await startServer({runtime, site})
  assert.equal(server.address().address,'127.0.0.1')
  assert.ok(server.address().port > 0)
  t.after(() => {server.close(); server.closeAllConnections()})
  function send(path, input, headers = {}) {
    return new Promise((resolve,reject) => {
      const body = typeof input === 'string' ? input : JSON.stringify(input)
      const req = request(url,{path, method:body == null ? 'GET' : 'POST',
        headers:{...(body != null && {'content-type':'application/json', 'content-length':Buffer.byteLength(body), origin:url}),...headers}
      }, async res => {
        let text = ''
        for await (const part of res) text += part
        resolve({status:res.statusCode, headers:res.headers, text,
          data:res.headers['content-type']?.includes('application/json') ? JSON.parse(text) : undefined})
      })
      req.on('error',reject)
      req.end(body)
    })
  }
  return send
}

test('only complete local chat tags are eligible and MLX variants count once', async () => {
  assert.equal(new Set(catalog.map(m => m.id)).size,8)
  const empty = await inventory(() => { throw new Error('runtime absent') })
  assert.equal(empty.online,false)
  assert.equal(empty.defaultModel,null)
  assert.equal(empty.models.length,8)
  const status = await inventory(async () => ({models:[
    tag('qwen3.5:4b-mlx'), tag('qwen3-embedding:0.6b'), tag('qwen3.5:2b-cloud'),
    {...tag('qwen2.5:1.5b'), remote_host:'cloud'},
    {...tag('gemma3:1b'), remote_model:'gemma3:1b'},
    {...tag('llama3.2:3b'), details:{format:'remote'}},
    {...tag('phi3.5:3.8b'), size:1600},
    {...tag('smollm2:1.7b'), capabilities:['embedding']},
    {...tag('granite3.3:2b'), model:'alternate:model'}
  ]}))
  assert.equal(status.defaultModel,'qwen3.5:4b')
  assert.deepEqual(status.models.filter(m => m.available).map(m => m.tag),['qwen3.5:4b-mlx'])
})

test('serves an isolated site and rejects paths outside it', async t => {
  const dir = await mkdtemp(join(base,'.test-'))
  t.after(() => rm(dir,{recursive:true,force:true}))
  const site = join(dir,'public')
  await mkdir(site)
  await writeFile(join(dir,'private.txt'),'never serve this')
  await writeFile(join(site,'index.html'),'<head><title>Local</title></head>')
  await symlink(join(dir,'private.txt'),join(site,'hidden.txt'))
  const send = await setup(t,fake,site)
  const root = await send('/?lang=zh')
  assert.equal(root.status,200)
  assert.match(root.text,/<meta name="edux-offline" content="1">/)
  assert.match(root.headers['content-security-policy'],/connect-src 'self'/)
  assert.equal(root.headers['access-control-allow-origin'],undefined)
  for (const path of ['/../private.txt','/%2e%2e/private.txt','/..%2fprivate.txt','/..%5cprivate.txt','//private.txt',
    '/hidden.txt','/.env.txt','/%00.txt','/%ff','/api/pull','/api/chat','/api/rooms','/api/inquiry','/api/feedback']) {
    const result = await send(path)
    assert.equal(result.status,404,path)
    assert.doesNotMatch(result.text,/never serve/)
  }
})

test('strictly same-origin, JSON only, bounded bodies and no URL or tag forwarding', async t => {
  let calls = 0
  const send = await setup(t,async () => { calls++; return {} })
  for (const headers of [{host:'attacker.invalid'},{origin:'https://edux.us'},{'sec-fetch-site':'same-site'}]) {
    assert.equal((await send('/api/local-models',undefined,headers)).status,403)
  }
  for (const origin of ['null','https://edux.us','']) assert.equal((await send('/api/local-coach',coach,{origin})).status,403)
  assert.equal((await send('/api/local-coach',coach,{'content-type':'text/plain'})).status,415)
  assert.equal((await send('/api/local-coach',' '.repeat(16000))).status,413)
  for (const bad of ['null','{','[]',{...coach,message:' '},{...coach,message:'x'.repeat(1201)},
    {...coach,lang:'xx'},{...coach,courseId:'1'},{...coach,model:'other:cloud'},
    {...coach,url:'https://edux.us'},{...coach,tools:[]},{...coach,model:'qwen3.5:2b\n'}]) {
    assert.equal((await send('/api/local-coach',bad)).status,400)
  }
  for (const bad of [{...lab,session:0},{...lab,session:5},{...lab,note:'ok'},{...lab,previous:null}]) {
    assert.equal((await send('/api/lab',bad)).status,400)
  }
  assert.equal((await send('/api/plan',{...plan,weeks:11})).status,400)
  assert.equal(calls,0)
})

test('all eight selectable chat models route to the exact requested tag', async t => {
  const calls = []
  const send = await setup(t,async body => {if (body) calls.push(body); return fake(body)})
  const {data} = await send('/api/local-models')
  assert.equal(data.offline,true)
  assert.equal(data.runtime,'ollama')
  assert.equal(data.models.length,8)
  for (const entry of data.models) {
    assert.equal(entry.available,true)
    const {data:result} = await send('/api/local-coach',{...coach,model:entry.id})
    assert.equal(result.mode,'live')
    assert.equal(result.model,entry.id)
    assert.ok(result.output.length)
    const actual = calls.at(-1)
    assert.equal(actual.model,entry.id)
    assert.equal(actual.stream,false)
    assert.equal(actual.messages.length,2)
    assert.match(actual.messages[1].content,/North Quay College/)
    assert.equal(actual.messages[1].role,'user')
  }
  assert.equal(calls.length,8)
})

test('bilingual lab selects authentic session prompts, cases and previous response', async t => {
  const course = JSON.parse(await readFile(join(base,'../dist/site/materials/1.json')))
  let last
  const send = await setup(t,async body => { last = body; return fake(body) })
  for (const lang of ['zh','en']) {
    for (let session=1; session<=4; session++) {
      const {data} = await send('/api/lab',{...lab,lang,session})
      assert.equal(data.mode,'live')
      const localized = lang === 'zh' ? course.zh : course.native
      assert.ok(last.messages[0].content.includes(localized.prompts[session-1]))
      const message = JSON.parse(last.messages[1].content)
      assert.equal(message.case,localized.seed)
      assert.equal(message.sessionFacts,lang === 'zh' ? course.zh.cases[session-2] : course.studio.more[session-2]?.case)
      assert.equal(message.previousResponse,lab.previous)
      assert.equal(message.studentNote,lab.note)
    }
  }
})

test('no model, missing selected tag and truncated output cannot be labeled live', async t => {
  let calls = 0
  const send = await setup(t,async body => {
    if (body) {calls++; return {...reply(body.model),done_reason:'length'}}
    return {models:[tag('qwen3.5:4b')]}
  })
  const missing = (await send('/api/local-coach',{...coach,model:'qwen3.5:2b'})).data
  assert.deepEqual(missing,{mode:'external',error:'unavailable'})
  assert.equal(calls,0)
  assert.deepEqual((await send('/api/lab',lab)).data,{mode:'external',error:'inference'})
  const absent = await setup(t,async () => {throw new Error('offline')})
  assert.equal((await absent('/api/local-models')).data.online,false)
  assert.deepEqual((await absent('/api/lab',lab)).data,{mode:'external',error:'unavailable'})
})

test('the local planner ranks courses and returns a catalogue even without an LLM', async t => {
  const offline = await setup(t,async () => ({models:[]}))
  const {data} = await offline('/api/plan',plan)
  assert.equal(data.mode,'catalogue')
  assert.equal(data.modules.length,3)
  assert.equal(data.modules[0].id,21)
  assert.equal(data.lessons.length,12)
  assert.match(data.lessons[0].task,/[\u4e00-\u9fff]/)
  assert.equal(data.suggestion,'')
  const live = await setup(t)
  assert.equal((await live('/api/plan',plan)).data.mode,'ai')
})

test('uses only one inference slot at a time', async t => {
  const entered = Promise.withResolvers()
  const finish = Promise.withResolvers()
  const send = await setup(t,async body => {
    if (!body) return fake(body)
    entered.resolve()
    await finish.promise
    return fake(body)
  })
  const pending = send('/api/local-coach',coach)
  await entered.promise
  try {
    assert.deepEqual((await send('/api/local-coach',coach)).data,{mode:'external',error:'busy'})
  } finally { finish.resolve() }
  assert.equal((await pending).data.mode,'live')
})
