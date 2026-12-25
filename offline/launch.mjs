// Portable build. Stable origin keeps this browser profile's progress available after restart.
import { spawn } from 'node:child_process'
import { startServer } from './server.mjs'
try {
  const {url} = await startServer({port:24186})
  console.log(url + '\nKeep this window open. Ctrl+C to stop. 请保留此窗口，按 Ctrl+C 退出。')
  const open = process.platform === 'darwin' ? '/usr/bin/open' :
    process.platform === 'win32' ? 'explorer.exe' : 'xdg-open'
  spawn(open,[url],{stdio:'ignore'}).on('error',() => console.log('Open in browser · 请在浏览器打开 ' + url))
} catch {
  console.error('Cannot start. Check Node.js 22+, site files and port 24186. 请检查 Node.js 22+、文件及端口 24186。')
  process.exitCode = 1
}
