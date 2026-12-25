// Run after the normal site build. Ship a whitelist of assets, no home-directory files or models.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFileSync, chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync,
  readdirSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { tracks } from '../scripts/missions.mjs'

const base = dirname(fileURLToPath(import.meta.url))
const root = dirname(base)
const site = join(root,'dist/site')
const dist = join(base,'dist')
const run = (bin,args,cwd = base) => execFileSync(bin,args,{cwd,stdio:'inherit',env:{...process.env,TZ:'UTC',COPYFILE_DISABLE:'1'}})
const mkdir = dir => mkdirSync(dir,{recursive:true})
const put = (name, data, mode = 0o644) => {
  mkdir(dirname(name))
  writeFileSync(name, data, {mode})
}
const copy = (from, name) => {
  assert.ok(lstatSync(from).isFile(), 'File required: ' + from)
  mkdir(dirname(name))
  copyFileSync(from, name)
}

assert.ok(Number(process.versions.node.split('.')[0]) >= 22,'Build with Node.js 22+')
assert.ok(existsSync(join(site,'index.html')) && existsSync(join(site,'learn.js')),
  'Build the current site first: npm run build')
const files = readdirSync(site,{recursive:true}).sort()
const allowed = new Set(['.html','.js','.css','.svg','.webp','.png','.jpg','.woff2','.json','.txt','.md'])
const assets = files.filter(name => {
  const info = lstatSync(join(site,name))
  if (info.isDirectory() || name.split('/').some(piece => piece.startsWith('.'))) return false
  assert.ok(info.isFile(), 'Refuse symlinks: ' + name)
  if (name.includes('/') && !/^(art|missions|materials|scenes)\//.test(name)) return false
  if (name !== 'Education-X.zip' && !allowed.has(extname(name))) return false
  assert.ok(info.size < 32 * 1024 * 1024, 'Unexpectedly large asset: ' + name)
  return true
})
const library = JSON.parse(readFileSync(join(site,'library.json'),'utf8'))
assert.equal(library.length,100,'Expected 100 courses')
for (let i = 1; i <= 100; i++) {
  assert.ok(assets.includes('materials/' + i + '.json'), 'Missing course ' + i)
  const published = library.find(c => c.id === i)?.study
  if (published || tracks.includes(i) && !process.argv.includes('--preview')) {
    assert.ok(published,'Rebuild missing mission ' + i + ' before packaging.')
    assert.ok(assets.includes('missions/' + i + '.json') && assets.includes('scenes/s' + i + '.js'),
      'Missing mission ' + i + '. Use --preview only during development.')
  }
}
mkdir(dist)
const dir = mkdtempSync(join(dist,'.build-'))
const stamp = process.argv.includes('--preview') ? '-preview' : ''
const bundles = []
const mac = process.platform === 'darwin' && process.arch === 'arm64' && !process.argv.includes('--portable')

function resources(path) {
  for (const name of assets) copy(join(site,name),join(path,'dist/site',name))
  for (const name of ['src/agent.mjs','public/localize.js','offline/server.mjs','offline/install.mjs',
    'offline/smoke.mjs','offline/launch.mjs']) copy(join(root,name),join(path,name))
  put(join(path,'package.json'),JSON.stringify({name:'education-x-local',type:'module',private:true}))
}
function archive(folder, name) {
  const archive = name + stamp + '.zip'
  const files = readdirSync(folder,{recursive:true}).sort().filter(f => lstatSync(join(folder,f)).isFile())
  for (const file of files) utimesSync(join(folder,file),1704067200,1704067200)
  run('zip',['-q','-X',join(dir,archive),...files],folder)
  run('unzip',['-tqq',join(dir,archive)])
  renameSync(join(dir,archive),join(dist,archive))
  const sha = createHash('sha256').update(readFileSync(join(dist,archive))).digest('hex')
  bundles.push(sha + '  ' + archive)
  console.log(archive, (statSync(join(dist,archive)).size/1e6).toFixed(1), 'MB', sha)
}
function launchers(path,mac) {
  const root = mac ? 'Education X.app/Contents/Resources/edux/' : ''
  const node = mac ? '"./Education X.app/Contents/MacOS/node"' : 'node'
  const command = '#!/bin/sh\ncd "$(dirname "$0")" || exit 1\nexport PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"\n'
  const install = command + node + ' "./' + root + 'offline/install.mjs"\nprintf "\\nPress Return to close. "\nread -r wait_for_return\n'
  put(join(path,'Install Models.command'),install,0o755)
  copy(join(base,'README.md'),join(path,'README.md'))
  if (!mac) {
    put(join(path,'Start.command'),command + 'exec node offline/launch.mjs\n',0o755)
    for (const [name,script] of [['Start','launch'],['Install Models','install']]) {
      put(join(path,name+'.cmd'),'@echo off\r\ncd /d "%~dp0"\r\nnode "offline\\'+script+'.mjs"\r\npause\r\n')
    }
  }
}

// Convert the existing brand SVG to Apple's multi-resolution .icns container.
async function icon(destination) {
  const {default:sharp} = await import('sharp')
  const elements = []
  const chunk = (type,body) => {
    const header = Buffer.alloc(8)
    header.write(type)
    header.writeUInt32BE(8 + body.length,4)
    return Buffer.concat([header,body])
  }
  for (const [type,size] of Object.entries({icp4:16,icp5:32,icp6:64,ic07:128,ic08:256,ic09:512,ic10:1024})) {
    const png = await sharp(join(site,'mark.svg'),{density:980})
      .resize(size,size,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).png().toBuffer()
    elements.push(chunk(type,png))
  }
  put(destination,chunk('icns',Buffer.concat(elements)))
}

try {
  const portable = join(dir,'portable')
  const portRoot = join(portable,'Education X')
  resources(portRoot)
  launchers(portRoot,false)
  archive(portable,'Education-X-portable')
  if (mac) {
    const macFolder = join(dir,'mac')
    const macRoot = join(macFolder,'Education X')
    const app = join(macRoot,'Education X.app')
    const contents = join(app,'Contents')
    const resourcesDir = join(contents,'Resources')
    const macOS = join(contents,'MacOS')
    const license = resolve(dirname(process.execPath),'../LICENSE')
    assert.ok(existsSync(license) && readFileSync(license,'utf8').includes('Node.js'),
      'Use an official standalone Node.js distribution with its LICENSE.')
    const deps = execFileSync('otool',['-L',process.execPath],{encoding:'utf8'}).trim().split('\n').slice(1)
    assert.ok(deps.every(s => /^\/(usr\/lib|System\/Library)\//.test(s.trim())),
      'Use an official standalone Node.js distribution without third-party dynamic libraries.')
    launchers(macRoot,true)
    resources(join(resourcesDir,'edux'))
    copy(license,join(resourcesDir,'NODE-LICENSE.txt'))
    copy(process.execPath,join(macOS,'node'))
    chmodSync(join(macOS,'node'),0o755)
    await icon(join(resourcesDir,'EducationX.icns'))
    put(join(contents,'Info.plist'),[
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<plist version="1.0"><dict>',
      '<key>CFBundleIdentifier</key><string>us.edux.offline</string>',
      '<key>CFBundleDisplayName</key><string>Education X</string>',
      '<key>CFBundleName</key><string>Education X</string>',
      '<key>CFBundleExecutable</key><string>EducationX</string>',
      '<key>CFBundleIconFile</key><string>EducationX</string>',
      '<key>CFBundlePackageType</key><string>APPL</string>',
      '<key>CFBundleShortVersionString</key><string>1.0.0</string>',
      '<key>CFBundleVersion</key><string>1</string>',
      '<key>NSHighResolutionCapable</key><true/>',
      '<key>LSMinimumSystemVersion</key><string>13.0</string>',
      '<key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>',
      '</dict></plist>'
    ].join('\n'))
    run('plutil',['-lint',join(contents,'Info.plist')])
    run('swiftc',['-swift-version','5','-target','arm64-apple-macos13','-O',
      '-module-cache-path',join(dist,'swift-cache'),'-o',join(macOS,'EducationX'),join(base,'Client.swift')])
    // Local test signature only. Public distribution needs a Developer ID and notarization.
    run('codesign',['--force','--sign','-','--timestamp=none',join(macOS,'node')])
    run('codesign',['--force','--sign','-','--timestamp=none',app])
    run('codesign',['--verify','--strict','--deep',app])
    run(join(macOS,'node'),['--check',join(resourcesDir,'edux/offline/server.mjs')])
    archive(macFolder,'Education-X-macOS-arm64')
  }
  put(join(dist,'SHA256SUMS' + stamp + '.txt'),bundles.join('\n')+'\n')
} finally {
  rmSync(dir,{recursive:true,force:true})
}
