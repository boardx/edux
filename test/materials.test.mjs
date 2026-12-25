import assert from 'node:assert/strict'
import test from 'node:test'
import {courses} from '../scripts/load.mjs'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {packet} from '../scripts/packets.mjs'
test('all downloadable teacher and student materials match their course and separate teaching notes',()=>{
 for(const c of courses){
  for(const student of [true,false]){
   const slug='EX'+String(c.id).padStart(3,'0')+'-'+(student?'student':'teacher')+'.md'
   const text=readFileSync('dist/site/materials/'+slug,'utf8')
   assert.equal(text,packet(c,student))
   assert.doesNotMatch(text,/^undefined$|\[object Object\]/m)
   assert(text.includes(c.title))
   assert.equal(text.split('## Session ').length-1,4)
   assert.equal(text.split('### Teaching plan').length-1,c.studio&&!student?4:0)
   assert.equal(text.split('### Worked example').length-1,c.studio&&!student?4:0)
  }
 }
})
test('offline archive contains an index and 400 English and Chinese handouts split into 20 pilots and 80 designs',()=>{
 const path='dist/site/Education-X.zip'
 execFileSync('unzip',['-tq',path])
 const files=execFileSync('unzip',['-Z1',path],{encoding:'utf8'}).trim().split('\n')
 assert.equal(files.length,401)
 assert(files.includes('Index.md'))
 assert.equal(files.filter(name=>name.startsWith('01-Pilot/')).length,80)
 assert.equal(files.filter(name=>name.startsWith('02-Designs/')).length,320)
 assert.equal(files.filter(name=>name.endsWith('-zh.md')).length,200)
})

test('the four prompts and assessed AI decisions appear in both editions and online',()=>{
 for(const c of courses){
  const published=JSON.parse(readFileSync('dist/site/materials/'+c.id+'.json'))
  assert.deepEqual(published.native,c.native)
  for(const isStudent of [true,false]){
   const text=packet(c,isStudent)
   assert.equal(text.split('### Model instruction').length-1,4)
   assert(text.includes('https://edux.us/#lab-'+c.id))
   assert(!text.includes('If you worked without AI'))
  }
  if(c.studio){
   for(const lesson of [c.kit,...c.studio.more]){
    assert.match(lesson.agenda.join(' '),/\b(AI|models?|agents?|classifiers?|LLMs?)\b/i,'EX'+c.id)
   }
  }
 }
})
