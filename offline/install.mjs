// The only entry point allowed to request a download. Not reachable from the local server.
import { createInterface } from 'node:readline/promises'
import { spawn } from 'node:child_process'
import { catalog, inventory } from './server.mjs'

async function install(reader) {
  const status = await inventory()
  if (!status.online) throw new Error('Start Ollama first. 请先启动 Ollama。 https://ollama.com/download')
  console.log('Optional download · 可选下载（需联网）\n')
  status.models.forEach((m,i) => console.log(
    (i + 1) + '. ' + m.id + ' · ' + m.size + ' · ' + m.license +
    (m.installed ? ' · Installed 已安装' : '') + '\n   ' + m.url
  ))
  const choice = process.argv[2] ?? (await reader.question('\nOne number, or Return to cancel · 选择一个编号，回车退出 > ')).trim()
  if (!choice) return
  const entry = /^[1-8]$/.test(choice) ? catalog[Number(choice)-1] : catalog.find(m => m.id === choice)
  if (!entry || process.argv.length > 3) throw new Error('Select one listed model. 仅支持选择一个列表中的模型。')
  if (status.models.find(m => m.id === entry.id).available) {
    console.log('Already installed. 该模型已安装。')
    return
  }
  console.log('\n' + entry.url + '\n' + entry.license + ' · about 约 ' + entry.size)
  console.log('Review the model terms and disk space first. 请先查看模型条款并确认剩余空间。')
  const confirm = await reader.question('Download ' + entry.id + ' from Ollama? 输入 y 确认下载 [y/N] ')
  if (confirm.trim().toLowerCase() !== 'y') return
  const pull = spawn('ollama', ['pull', entry.id], {
    env:{...process.env, OLLAMA_HOST:'127.0.0.1:11434'}, stdio:'inherit', shell:false
  })
  const code = await new Promise((resolve,reject) => {
    pull.once('exit',resolve)
    pull.once('error',reject)
  })
  if (code !== 0 || !(await inventory()).models.find(m => m.id === entry.id)?.available) {
    throw new Error('Model not ready. 检查 Ollama、网络和磁盘空间。')
  }
  console.log('Ready. 重新打开本地 AI 导师即可。')
}
const reader = createInterface({input:process.stdin, output:process.stdout})
try { await install(reader) }
catch (err) { console.error(err.message); process.exitCode = 1 }
finally { reader.close() }
