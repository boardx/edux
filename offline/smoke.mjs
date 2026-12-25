// Explicit opt-in check. Uses two short public course prompts, no photos or student records.
import assert from 'node:assert/strict'
import { startServer } from './server.mjs'

const {server, url} = await startServer()
try {
  const {online,models,defaultModel} = await (await fetch(url + '/api/local-models')).json()
  console.log({online, installed: models.filter(m => m.available).map(m => m.tag)})
  assert.ok(defaultModel, 'Start Ollama and install a supported model first.')
  for (const [route, payload] of [
    ['local-coach', {lang:'zh', courseId:1, message:'报名已经截止，一名同学仍想参加。应先查哪条证据？'}],
    ['lab', {lang:'en', courseId:1, session:1, note:'Separate notice details from permissions.', previous:''}]
  ]) {
    const model = process.argv[2] || defaultModel
    const response = await fetch(url + '/api/' + route, {method:'POST',
      headers:{origin:url,'content-type':'application/json'}, body:JSON.stringify({...payload, model})})
    const result = await response.json()
    assert.equal(response.status, 200)
    assert.equal(result.mode, 'live', JSON.stringify(result))
    assert.equal(result.model, models.find(m => m.id === model)?.tag)
    assert.ok(result.output.length > 2)
    console.log(route, result.model, result.output.slice(0, 250))
  }
} finally {
  server.close()
}
