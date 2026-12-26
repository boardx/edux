import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {assess} from '../src/studio-eval.mjs'
import {validate} from '../scripts/missions.mjs'
const json=p=>JSON.parse(read(p,'utf8'))
const data=JSON.parse(read('dist/site/studio-data.js','utf8').slice('const catalog='.length))
const rubrics=json('dist/studio-rubrics.json')
const logs=read('docs/studio45-rounds.tsv','utf8').trim().split('\n').slice(1).map(l=>l.split('\t'))
const origin='https://edux.us'
const req=(id,work='练习中，我先记录了全部任务，再检查了两份失败记录，修改后重新测试。',site=origin)=>new Request(origin+'/api/studio-review',{method:'POST',body:JSON.stringify({id,work}),headers:{Origin:site,'Content-Type':'application/json'}})
const db={prepare:()=>({first:async()=>({n:1})})}
test('campus notice has no unrelated example and preserves the ten rounds',()=>{
 const m=json('dist/site/missions/1.json');validate(m,1);assert.match(m.support.worked[0][1],/8 个?人/);assert.deepEqual(m.rounds[0].answer,[0,2]);assert.equal(m.rounds.length,10)
 assert.equal(Object.keys(data).length,75);assert.equal(logs.length,4500)
})
for(const c of Object.values(data).slice(30))test(c.id+' content, revision chain and mocked review contract',async()=>{
 assert.equal(c.scenes.length,3);assert(c.lab.length>35&&c.change&&c.answer)
 for(const [name,yes,no,why,q] of c.scenes){assert(name&&yes&&no&&why&&q);assert.notEqual(yes,no);assert(q.endsWith('？'))}
 assert.equal(c.deck.flat().length,100)
 const series=logs.filter(l=>l[0]===c.id);assert.equal(series.length,100)
 series.forEach((r,i)=>{assert.equal(Number(r[1]),i+1);assert.notEqual(r[2],r[3]);if(i)assert.equal(r[2],series[i-1][3]);assert.equal(r[6],c.deck[i%10][Math.floor(i/10)])})
 const res=await assess(req(c.id),{DB:db,AI:{run:async(m,o)=>{assert(o.messages[0].content.includes(c.a)&&o.messages[0].content.includes(c.b));return {response:'测试反馈'}}}},rubrics)
 assert.deepEqual(await res.json(),{feedback:'测试反馈'})
})
test('refuse invalid input, never invent feedback when unavailable',async()=>{
 for(const [r,code] of [[req('B01','短'),400],[req('B01','一个已去掉姓名但带有电话号码的课堂记录13800138000'),400],[req('B01',undefined,'https://example.org'),403],[req('foo'),400],[req('B01'),503]])assert.equal((await assess(r,{},rubrics)).status,code)
})
