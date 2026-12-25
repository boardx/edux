// Test extracted archives with their real runtimes and an isolated browser profile.
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { chromium } from 'playwright-core'

const dist = fileURLToPath(new URL('./dist/',import.meta.url))
const dir = mkdtempSync(join(dist,'.verify-'))
const stamp = process.argv.includes('--preview') ? '-preview' : ''
const live = process.argv.includes('--live')
const types = process.platform === 'darwin' && process.arch === 'arm64' && !process.argv.includes('--portable')
  ? ['portable','macOS-arm64'] : ['portable']
let server, browser

function auditArchive(folder) {
  const check = (name,content) => {
    assert.doesNotMatch(name,/(?:^|\/)(?:\.|credentials|localstorage|browser-profile)|\.(?:onnx|gguf|safetensors|bin|pt|ckpt|db|sqlite|pem|key)$/i)
    for (const needle of [homedir(),'/Documents/ChatGPT/','/.codex/','/.nvm/','/.workspacex/','CLOUDFLARE_API_TOKEN']) {
      if (needle.length > 1) assert.ok(!content.includes(needle), 'Local configuration or path in ' + name)
    }
    // Official Node binaries include upstream compiler diagnostics such as /Users/admin/build/...
    if (!name.endsWith('/MacOS/node')) assert.ok(!content.includes('/Users/'), 'Unexpected home path in ' + name)
  }
  for (const entry of readdirSync(folder,{recursive:true,withFileTypes:true})) {
    assert.ok(!entry.isSymbolicLink())
    if (!entry.isFile()) continue
    const path = join(entry.parentPath,entry.name)
    check(path.slice(folder.length),readFileSync(path))
    if (entry.name === 'Education-X.zip') {
      check('nested teaching materials',execFileSync('unzip',['-p',path],{maxBuffer:32*1024*1024}))
    }
  }
}

async function start(node, root, port) {
  const child = server = spawn(node,[join(root,'offline/server.mjs'),'--port',port],{stdio:['ignore','pipe','inherit']})
  const url = await new Promise((resolve,reject) => {
    child.on('error',reject)
    child.once('exit',() => reject(new Error('server stopped')))
    child.stdout.once('data', chunk => resolve(chunk.toString().trim()))
  })
  assert.match(url,/^http:\/\/127\.0\.0\.1:\d+$/)
  return url
}
async function stop() {
  if (server && server.exitCode == null && !server.signalCode) {
    const done = once(server,'exit')
    server.kill()
    await done
  }
  server = undefined
}

async function verify(type) {
  const mac = type === 'macOS-arm64'
  const target = join(dir,type)
  const zip = join(dist,'Education-X-'+type+stamp+'.zip')
  assert.ok(existsSync(zip),'Run node offline/package.mjs first')
  execFileSync('unzip',['-qq',zip,'-d',target])
  const folder = join(target,'Education X')
  const app = join(folder,'Education X.app')
  const node = mac ? join(app,'Contents/MacOS/node') : process.execPath
  const root = mac ? join(app,'Contents/Resources/edux') : folder
  if (mac) {
    execFileSync('codesign',['--verify','--deep','--strict',app])
    execFileSync(join(app,'Contents/MacOS/EducationX'), ['--verify-local'], {stdio:'inherit',timeout:35_000})
  }
  auditArchive(folder)
  const library = JSON.parse(readFileSync(join(root,'dist/site/library.json'),'utf8'))
  assert.equal(library.length,100)
  const id = library.find(c => c.study).id
  const origin = await start(node,root,'0')
  const ctx = await browser.newContext({reducedMotion:'reduce',serviceWorkers:'block'})
  const errors = []
  await ctx.route('**/*',route => {
    if (route.request().url().startsWith(origin+'/')) return route.continue()
    errors.push('Off-origin request: '+route.request().url())
    return route.abort()
  })
  const page = await ctx.newPage()
  page.setDefaultTimeout(8500)
  page.on('pageerror',error => errors.push(error.message))
  page.on('response',res => {if (res.status() >= 400) errors.push(res.status()+' '+res.url())})
  const navigate = async () => {
    await page.goto(origin+'/?lang=zh#learn-'+id)
    await page.locator('.coach > summary').waitFor()
    assert.equal(await page.getAttribute('meta[name=edux-offline]','content'),'1')
  }
  await navigate()
  await page.locator('.study-goal > summary').click()
  await page.fill('#personal-goal','本地进度测试')
  await page.locator('.coach > summary').click()
  await page.waitForFunction(() => document.querySelectorAll('.coach select option').length === 8)
  const enabled = await page.locator('.coach select option:enabled').count()
  if (live) {
    assert.ok(enabled > 0,'No supported local model')
    await page.fill('.coach textarea','请给一个核验证据的方法。')
    await page.click('#ask-local')
    await page.waitForFunction(() => document.querySelector('.coach-output').innerText.includes(':'), null, {timeout:125000})
  }
  const plan = await page.evaluate(async () => (await fetch('/api/plan',{
    method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({lang:'en',goal:'teach AI literacy',weeks:4,audience:'faculty',courseId:1})
  })).json())
  assert.equal(plan.lessons.length,4)
  assert.equal(plan.modules[0].id,1)
  await page.goto('about:blank')
  await stop()
  assert.equal(await start(node,root,new URL(origin).port),origin)
  await navigate()
  assert.equal(await page.inputValue('#personal-goal'),'本地进度测试')
  assert.deepEqual(errors,[])
  await ctx.close()
  await stop()
  console.log(type,'OK ·',library.length,'courses ·',library.filter(c=>c.study).length,'missions ·',enabled,'local tags · plan',plan.mode,'· restored study goal')
}
try {
  browser = await chromium.launch({channel:'chrome',headless:true})
  for (const type of types) await verify(type)
} finally {
  await stop()
  await browser?.close()
  rmSync(dir,{recursive:true,force:true})
}
