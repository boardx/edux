import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const read=p=>fs.readFileSync(p,'utf8'), write=(p,v)=>fs.writeFileSync(p,v)
const prefix='curriculum/studio45/',lines=p=>read(prefix+p+'.txt').trim().split('\n').map(s=>s.split('|'))
const lessons=lines('lessons'),questions=lines('questions')
const native=JSON.parse(read('public/native-data.js').split(' = ')[1])
const report=JSON.parse(read('dist/site/skills.js').split('const report=')[1].split('\n')[0])
const courses={},ledger=[]
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0,16)
const old=report.courses
for(let i=0;i<75;i++){
 const [title,goal,task,out,a,b,tag]=native[i],id=(i<30?'H':i<40?'B':i<70?'P':'X')+String(i-[0,30,40,70][i<30?0:i<40?1:i<70?2:3]+1).padStart(2,'0')
 let c=courses[id]={id,title,goal,task,out,a,b,tag}
 if(i<30){
 const o=old[i];assert.equal(o.skill,title)
 Object.assign(c,{case:o.situation,old:o.id,intro:o.doIt,lab:o.work,change:o.later,answer:o.evidence,job:o.titleZh,prompt:o.prompt,exam:o.exam,notes:o.steps.map(x=>x.start),source:o.lifeSource})
 if(id==='H02')Object.assign(c,{case:'你负责回复社团消息。小林问「报名截止了，是不是 12 个名额都满了？」',notice:'周五下午 3 点，B 工作室。请带一件坏掉的物品。最多 12 人，报名已截止。',intro:'只看这张通知，你会怎样回复小林？',lab:'请给小林写两句话。第一句告诉他已经知道什么，第二句告诉他还要问谁。只有活动负责人能同意截止后加入。',change:'游泳课限 20 人，报名网页已关闭。朋友说肯定有 20 个人来上课，你同意吗？',answer:'限额、实际报名人数和最终到场人数是三个不同的数。先问负责人有没有公布人数。',a:'说清报名已经截止，不把12人上限当成实际人数',b:'提出1个向负责人核实的问题，不替对方承诺名额',out:'一条能直接发给小林的回复',scenes:[['读原话','报名已经截止','已报满12人','截止只说明现在不能按原方式报名，可能是到了规定时间。','通知明确说了什么？'],['找反例','两种情况都有可能','只有12人时才会截止','如果周四晚上截止，8人报名也会关闭，12人报名同样会关闭。通知没有公布实报人数。','假设只有8人报名和已经有12人报名，哪种情况符合通知？'],['帮同学','问活动负责人能否再加入','让小林直接过去旁听','没有写可以旁听。可以帮忙问，不能替负责人答应。','只有负责人能批准加人。小林还想参加，你会怎么做？']]})
 continue
 }
 const j=i-30,[key,story,...rest]=lessons[j]
 assert.equal(key,id);assert.equal(rest.length,7);assert.equal(questions[j].length,3)
 const scenes=rest.slice(0,3).map((x,k)=>{let parts=x.split('/');assert.equal(parts.length,4);return [...parts,questions[j][k]]})
 const [lab,change,answer,unit]=rest.slice(3)
 Object.assign(c,{case:story,scenes,lab,change,answer,unit})
}
assert.equal(lessons.length,45)
assert.equal(questions.length,45)
// Refine ten open-ended drills in ten passes. Preserve changes and recheck the
// entire deck after each edit. All cases are simulated until a project is authorized.
const roles=['刚接手的同学','同伴','复核者','同一个小组的另一位同学','本次试验的记录员','有不同意见的同学','第一次使用作品的人','负责确认结果的伙伴','准备交班的同学','一周后的自己']
const stages=['场景','要做的事','常见误解','提示','参考思路','实际操作','条件变化','自查','给同伴的问题','独立重做']
function content(c,k){
 const [u,v,w]=c.scenes, [name,yes,no,why,ask]=c.scenes[k%3]
 const item=[
 [c.case,'把原文能确认的事和还需询问的事各写一条。',u[2],u[3],'如果去掉题目里的一个数字或条件，哪句话就不能确定？','给确定的事画线，给不确定的事加问号。'],
 ...c.scenes.map((s,i)=>[c.case,s[4],s[2],s[1]+'。'+s[3],'如果有人坚持「'+s[2]+'」，请举一个会让这个做法失效的例子。','先写你的决定，再引用原话或计算。']),
 [c.case,'把一位同学的两个建议逐个改正。',u[2]+'；'+v[2],u[3]+v[3],'如果只改了第一处，第二处会留下什么问题？','并排写出原建议和你的改法。'],
 [c.task,'先做一份最小样例，再故意做一份会失败的样例。','只展示顺利完成的那一份',c.lab,'拿掉一项你依赖的材料，写清哪一步需要停下。','给每份样例标明输入、预期和实际结果。'],
 [c.lab,'请另一位同学照着你的记录操作，不要口头补充。','在对方卡住前直接告诉他下一步',c.out+'。保留第一次求助的位置，改写对应说明。','把说明交给没见过第一版的人，能否独立完成？','写下卡住时看到的内容和改动后的指引。'],
 [c.task,'拿出真实记录，检查自己的作品是否达到第一条要求。','只交最成功的一次',c.a,'如果删掉一次失败记录，结果会改变吗？','给每次尝试编号，列出分子、分母或实际次数。'],
 [c.task,'检查第二条要求，写出一个需要返工的具体例子。','只要第一条过了就忽略第二条',c.b,'假设这次没有足够证据，你会请谁再做哪一步？','记下未通过的原因、修订和复测结果。'],
 [c.change,'不照搬课堂里的名词，给新场景中的人写一句回复。','把课堂里的数字和条件直接套用',c.answer,'如果当事人补充了一条新证据，你愿意改掉哪句话？','分两行写下可以沿用的原则和需要重查的条件。']
 ][k]
 const [s,t,e,a,x,h]=item
 return [s,t,'有人建议「'+e+'」。指出其中的问题。',h,a,k<5?'把结论「'+yes+'」改写成一句给'+roles[k]+'听得懂的话。':c.lab,x,k===9?c.answer:k===8?c.b:k===7?c.a:k<5?why:'请保留'+c.out+'，标明哪一步失败以及如何重做。',k<5?'请'+roles[k]+'追问「'+ask+'」并比较两人的理由。':'请'+roles[k]+'指出「'+t+'」中还缺哪一份材料。',k===9?'另选一个自己熟悉的情境，写下新规则再回答。':'合上提示，换成这道题再试。'+c.change]
}
for(const c of Object.values(courses).slice(30)){
 let previous=hash(c),deck=Array.from({length:10},()=>[]),checks=0
 for(let phase=0;phase<10;phase++){
 for(let k=0;k<10;k++){
 const round=phase*10+k+1,drill=deck[k],update=content(c,k)[phase]
 assert.equal(drill.length,phase)
 drill.push(update)
 for(const [i,d] of deck.entries()){
 if(!d.length)continue
 assert.equal(d.length,phase+(i<=k?1:0))
 assert(d.every(t=>typeof t==='string'&&t.trim().length>3&&!/undefined|NaN/.test(t)))
 if(d.length>4&&i>=1&&i<=3){assert(d[4].includes(c.scenes[i-1][1]));assert(d[2].includes(c.scenes[i-1][2]))}
 if(d.length>7&&[7,8].includes(i))assert.equal(d[7],i===7?c.a:c.b)
 checks++
 }
 const after=hash([c.id,deck]);assert.notEqual(previous,after)
 ledger.push([c.id,round,previous,after,k+1,stages[phase],update,checks]);previous=after
 }}
 assert.equal(new Set(deck.map(x=>x[1])).size,10)
 c.deck=deck
}
assert.equal(ledger.length,4500)
write('dist/site/studio-data.js','const catalog='+JSON.stringify(courses))
write('docs/studio45-rounds.tsv','course\tround\tbefore\tafter\tdrill\tfield\tadded\tcumulativeChecks\n'+ledger.map(r=>r.join('\t')).join('\n')+'\n')
console.log('Studio',Object.keys(courses).length,ledger.length)
write('dist/studio-rubrics.json',JSON.stringify(Object.fromEntries(Object.values(courses).map(c=>[c.id,{title:c.title,goal:c.goal,task:c.id==='H02'?c.case+c.notice:c.task,output:c.out,first:c.a,second:c.b}]))))
const entry=read('dist/site/skills.js')
write('dist/site/skills.js',entry.replace('function openSkill(c,v){',`function openSkill(c,v){
 if(v==='life'&&!new URLSearchParams(location.search).has('classic')){location.href='/studio#H'+String(c.num).padStart(2,'0');return}`))
const {clearFirst}=await import('../src/clear-first.mjs')
const file='dist/site/missions/1.json'
write(file,JSON.stringify(clearFirst(JSON.parse(read(file)))))
