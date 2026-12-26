import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const data=JSON.parse(read('dist/site/native-data.js','utf8').split(' = ')[1])
test('75 courses with unique goals, outputs and measurable criteria',()=>{
 assert.equal(data.length,75)
 for(let i=0;i<6;i++)assert.equal(new Set(data.map(r=>r[i])).size,75)
 for(const r of data){assert.ok(r.slice(0,6).every(Boolean));for(const x of r.slice(4,6))assert.match(x,/\d/)}
 const old=read('dist/site/skills.js','utf8')
 for(const r of data.slice(0,30)){assert.ok(old.includes('"id":'+r[7]+',"num":'));assert.ok(old.includes(r[0]))}
 assert.deepEqual(['核心必修','融合练习','方向选修'].map(t=>data.filter(r=>r[6]===t).length),[12,10,8])
 const jobs=data.slice(40,70)
 assert.equal(new Set(jobs.map(r=>r[6])).size,10)
 for(const j of jobs)assert.equal(jobs.filter(r=>r[6]===j[6]).length,3)
})
