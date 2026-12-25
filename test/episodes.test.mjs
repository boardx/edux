import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {courses} from '../scripts/load.mjs'
import {material} from '../scripts/episodes.mjs'
import {localize} from '../public/localize.js'
import {zhPacket} from '../scripts/packets.mjs'

const data=courses.map(c=>material(c))
test('100 original challenges in both languages have three evidence decisions and a transfer task',()=>{
 for(const name of ['hook','scene','claim','twist','next']){
  for(const lang of [0,1])assert.equal(new Set(data.map(c=>c.challenge[name][lang])).size,100)
 }
 assert.equal(data.flatMap(c=>c.challenge.cards).length,300)
 assert.equal(data.flatMap(c=>c.challenge.options).length,300)
 assert.equal(new Set(data.flatMap(c=>c.zh.prompts)).size,400)
 for(const c of data){
  const cn=localize(c,'zh')
  assert.deepEqual(localize(c,'en'),c)
  assert.equal(cn.native.seed,c.zh.seed)
  assert.deepEqual(cn.sessions,c.zh.sessions)
  assert.equal(cn.outcome,c.zh.outcome)
  if(c.studio){
   assert.deepEqual(cn.studio.more.map(l=>l.case),c.zh.cases)
   assert.equal(cn.kit.case,c.zh.seed)
   assert.equal(cn.kit.example,c.zh.teaching.lessons[0].example)
  }
 }
})
test('Chinese downloads keep teacher answers separate from student workbooks',()=>{
 for(const c of data){
  const cn=localize(c,'zh')
  const slug='EX'+String(c.id).padStart(3,'0')
  for(const role of ['teacher','student']){
   const student=role==='student'
   const packet=readFileSync('dist/site/materials/'+slug+'-'+role+'-zh.md','utf8')
   assert.equal(packet,zhPacket(cn,student))
   assert(packet.includes('?lang=zh#play-'+c.id)&&packet.includes('?lang=zh#lab-'+c.id))
   assert.equal(packet.includes('### 挑战复盘'),!student)
   assert.equal(packet.split('### 示范答案').length-1,(!student&&c.studio)?4:0)
   assert.equal(packet.split('### 模型任务').length-1,4)
   assert(!packet.includes('[object Object]'))
  }
 }
})
test('selected transfer calculations stay consistent after changing the case conditions',()=>{
 const poll=data[10].challenge
 const percent=((12-2)/(20-2)*100).toFixed(1)
 for(const answer of poll.options[poll.answer].text)assert(answer.includes(percent))
 const seats=data[20].challenge
 assert.equal(seats.cards[0].valid,true)
 assert.match(seats.cards[0].text[1],new RegExp(''+(12-9)))
 assert.equal(seats.cards[2].valid,false)
 assert.match(seats.options[seats.answer].text[1],/布局不变/)
})
