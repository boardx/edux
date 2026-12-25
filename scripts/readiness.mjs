import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {courses} from './load.mjs'
import {material,digest} from './episodes.mjs'
const records=JSON.parse(readFileSync('docs/iterations.json','utf8'))
assert.equal(records.length,courses.length,'Run npm run iterate with the dev server active to finish acceptance.')
const runtime=digest(['index.html','style.css','play.css','play.js','classroom.js','qr.js','mark.svg','app.js','job-paths.js','localize.js','lab.js','scene-bundle.js'].map(f=>readFileSync('dist/site/'+f,'utf8')).concat(readFileSync('test/room-flow.mjs','utf8')))
for(const course of courses){
 const {id}=course
 const record=records[id-1]
 const why='EX'+id+' needs a new browser test. Run npm run iterate.'
 const c=material(course)
 assert.equal(record.id,id,why)
 assert.equal(record.runtime,runtime,why)
 assert.equal(record.hash,digest(c),why)
 assert.equal(record.hash,digest(JSON.parse(readFileSync('dist/site/materials/'+id+'.json'))),why)
 assert.equal(record.checks.length,5,why)
 assert.equal(record.verdict,'pass',why)
 assert(record.accepted>=record.start&&record.nextIssue,why)
 assert.equal(record.metrics.positions.length,3,why)
 if(id>1)assert.equal(records[id-2].nextIssue,record.question,why)
}
console.log('All 100 course revisions match the five-part browser acceptance log.')
