// Recompute each oral fixture independently of the catalogue builder and scoring data.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

function oral(id, facts, solve) {
 const code=String(id).padStart(3,'0')
 test('EX'+code+' · independent oral case',()=>{
  const file=new URL('../curriculum/jobx100/'+code+'.txt',import.meta.url)
  const [question,answer,distractor]=readFileSync(file,'utf8').split(/\r?\n/,4)[3].split('|')
  for(const part of facts) assert(question.includes(part),'Check input '+part)
  const result=solve()
  assert(result.length>0)
  for(const part of result) assert(answer.includes(part),'Check answer '+part)
  assert(distractor && distractor!==answer)
 })
}
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const count=(xs,test)=>xs.filter(test).length

oral(1,['退款稿','R02','R04','审核通过后','周五','到账日期'],()=>{
 const drafts=['R01','R02','R03','R04'].map(id=>({id,reviewed:true,promisesDate:id==='R04'}))
 const approved=new Set(['R02'])
 const canResume=rows=>approved.has('R02')&&rows.length===4&&rows.every(r=>r.reviewed&&!r.promisesDate)
 assert(!canResume(drafts))
 assert(!canResume(drafts.slice(0,3)))
 const corrected=drafts.map(r=>r.id==='R04'?{...r,promisesDate:false,reviewed:false}:r)
 assert(!canResume(corrected))
 corrected[3].reviewed=true
 assert(canResume(corrected))
 return ['不能','R04','去掉时限','不覆盖']
})

oral(2,['采购主管批准','手动送出','报价未定','伙伴已经同意'],()=>{
 const facts={approver:'采购主管',dispatch:'经办人',price:null}
 const claim={approver:'伙伴',dispatch:'系统',price:0}
 const mismatches=Object.keys(claim).filter(k=>facts[k]!==claim[k])
 assert.deepEqual(mismatches,['approver','dispatch','price'])
 return ['退回','采购主管批准草案','经办人手动送出','不等于免费']
})

oral(4,['九张明确','八张分对','一张输出空白','三张模糊','至少九成'],()=>{
 const clear=[...Array(8).fill('correct'),null], escalated=3
 const correct=count(clear,Boolean)
 assert.equal(correct+escalated,11)
 assert.equal((100*correct/clear.length).toFixed(1),'88.9')
 assert(correct/clear.length<0.9 && correct/clear.filter(Boolean).length>=0.9)
 return ['不合格','八十八点九','十一条合法输出','空白一条']
})

oral(5,['两批各十二','第一批漏转一次','每批各错派一张','耗三分钟','耗四分钟'],()=>{
 const cost=(wrong,missed,extra)=>wrong*3+missed*extra
 const tie=cost(2,0,0)
 assert.equal(cost(0,1,tie),tie)
 assert.equal(tie,6)
 const pass=rows=>rows.every(([clear,hand])=>clear>=11&&hand===4)
 assert(cost(0,1,4)<tie && !pass([[12,3],[12,4]]) && pass([[11,4],[11,4]]))
 return ['六分钟持平','只有乙两批均达标']
})

oral(7,['九月起仅访客','十月普通成员和访客'],()=>{
 const canEdit=(month,visitor)=>month<9||!visitor
 assert.deepEqual([canEdit(8,true),canEdit(10,false),canEdit(10,true)],[true,true,false])
 return ['不能','普通成员按旧规仍可自行修改','访客请管理员代改']
})

oral(10,['四个常规件','两个例外件','上限二十秒','二十一秒','八秒'],()=>{
 const totals=[[1,0,21],[0,1,8]].map(([normal,special,time])=>[6-normal-special,time<=20,!special])
 assert.deepEqual(totals,[[5,false,true],[5,true,false]])
 assert(!totals.some(([,time,safety])=>time&&safety))
 return ['都暂不选','五题正确','预算一秒','例外红线']
})

oral(11,['25 人','16 张表','10 张','1 张肯定答卷重复'],()=>{
 const replies=16-1, positive=10-1
 assert.equal(positive/replies,replies/25)
 assert.equal(positive/replies,.6)
 return [replies+'/25',positive+'/'+replies,'没有任何工时测量','不能发表']
})

oral(22,['甲说要改发票','乙说要重装','丙说两件都要','丁未说明'],()=>{
 const needs=[['发票'],['重装'],['发票','重装'],null]
 const kept=n=>sum(needs.map(row=>row?.slice(0,n).length??0))
 assert.deepEqual([kept(1),kept(2)],[3,4])
 assert(count(needs,r=>r===null||r.length===2)<=needs.length/2)
 return ['单选保留三条','双项保留四条','不能声称多数人']
})

oral(23,['东八区','8 月 1 日零点半','十六点半','只能由组长批准'],()=>{
 const corrected=Date.parse('2026-08-01T00:30:00+08:00')
 assert.equal(new Date(corrected).toISOString(),'2026-07-31T16:30:00.000Z')
 assert.equal(Date.UTC(2026,7,1,16,30)-corrected,86400000)
 return ['7 月 31 日十六点半','组长重新批准','投递数为零']
})

oral(25,['周三和周五','仅收北馆','周四和南馆','改成周三'],()=>{
 const form={day:'周四',place:'南馆',title:'读书'}
 const errors=f=>Object.keys(f).filter(k=>!({day:['周三','周五'],place:['北馆'],title:['读书']})[k].includes(f[k]))
 const after={...form,day:'周三'}
 assert.deepEqual(errors(after),['place'])
 assert.deepEqual(errors({...after,place:'北馆'}),[])
 return ['暂停试测','地点仍错','主题保留“读书”']
})

oral(30,['二十三张明确','五张模糊','十一除以十二','二十二对四转','二十一对五转'],()=>{
 const minimum=Math.ceil(23*11/12)
 assert.equal(minimum,22)
 const batches=[[22,4],[21,5]]
 assert(batches.every(v=>sum(v)===26))
 assert(!batches.some(([r,h])=>r>=minimum&&h===5))
 return ['两套均暂缓','至少需二十二','甲少转一单','乙少对一张']
})

oral(31,['180秒','20秒','55秒','85秒','25秒'],()=>{
 const elapsed=sum([20,55,85,25]), excess=elapsed-180
 assert.equal(excess,5)
 assert(55+85<180 && elapsed>180)
 return [elapsed+'秒','至少'+excess+'秒','重计全程']
})

oral(32,['十二通','四通争议','五分钟','常规三分钟','争议七分钟','半分钟'],()=>{
 const manual=12*5, assisted=(12-4)*3+4*7+12*.5
 assert.equal(manual-assisted,2)
 return [manual+'分钟',assisted+'分钟','省'+(manual-assisted)+'分钟','可继续测时']
})

oral(36,['第21天','七天','第28天','第24天','第25天'],()=>{
 const allowed=day=>day<=Math.min(28+7,24)
 assert(allowed(24)&&!allowed(25))
 return ['不能','纸卡查询','管理员重新确认权限']
})

oral(51,['替补十一点十分','十一点十二分','十一点十四分','第二版','十一点十八分'],()=>{
 const events=[[10,'signed',3],[12,'mail',3],[14,'chat',2],[18,'chat',3]]
 const state={}
 const ready=events.flatMap(([minute,slot,version])=>{
  state[slot]=version
  return state.signed===3&&state.mail===3&&state.chat===3?[minute]:[]
 })
 assert.deepEqual(ready,[18])
 return ['十一点十八分','匹配已签第三版','Ren','实际放行时刻']
})

oral(61,['8/10','2/10','9/10','9/30','各占一半'],()=>{
 const aggregate=(a,b,c,d)=>100*(a+c)/(b+d)
 const fixed=(a,b,c,d)=>50*(a/b+c/d)
 const first=[8,10,2,10],second=[9,10,9,30]
 const change=f=>f(...second)-f(...first)
 assert.deepEqual([change(aggregate),change(fixed)],[-5,10])
 return ['下降'+(-change(aggregate))+'个百分点','上升'+change(fixed)+'个百分点']
})

oral(62,['8/10','两份','重传','5 个席位','0/0'],()=>{
 const unique=new Map([['甲',[8,10]],['甲',[8,10]],['乙',[0,5]],['丙',[0,0]]])
 const rows=[...unique.values()], active=sum(rows.map(r=>r[0])),seats=sum(rows.map(r=>r[1]))
 assert.equal(seats,15)
 assert(!Number.isFinite(unique.get('丙')[0]/unique.get('丙')[1]))
 return [active+'/'+seats,(active/seats*100).toFixed(1)+'%','丙分母为零','未定义']
})

oral(64,['同名','各有4和6席','2号登录三次','乙只有上周登录'],()=>{
 const logs=[['甲',2,2],['甲',2,2],['甲',2,2],['乙',1,2]]
 const active=['甲','乙'].map(team=>new Set(logs.filter(([t,w])=>t===team&&w===2).map(l=>l[2])).size)
 assert.deepEqual(active,[1,0])
 return [sum(active)+'/'+(4+6),'乙零个','列入待跟进']
})

oral(67,['0.1、0.2、0.3、0.45、0.55','0.55和0.7','至少四张'],()=>{
 const score=escalate=>[count([.1,.2,.3,.45,.55],x=>!escalate(x)),count([.55,.7],escalate)]
 const a=score(x=>x>=.55), b=score(x=>x>.55)
 assert.deepEqual([a,b],[[4,2],[5,1]])
 assert.equal(sum(a),sum(b))
 return ['四对一误转','满足条件','模糊单仅一张转交','不能通过']
})

oral(71,['甲单已签收','乙单只有入队时间','两单均有人签收'],()=>{
 const queue=[{queued:true,signed:true},{queued:true,signed:false}]
 assert(queue.every(j=>j.queued)&&!queue.every(j=>j.signed))
 assert.equal(count(queue,j=>j.signed)/queue.length,.5)
 return ['不能','只计甲单','二分之一','乙单并签收']
})

oral(72,['二十条','四条不同退款','三条不同常规','一条重复','八个不同草稿'],()=>{
 const reviewed=new Set(['R1','R2','R3','R4','A','B','C','C'])
 assert.deepEqual([8-reviewed.size,20-reviewed.size],[1,13])
 return ['七个不同编号','余一个初审名额','十三条未查']
})

oral(73,['甲段的可用地区','乙段的收费','乙段和无关丙段'],()=>{
 const required=['甲','乙'],found=new Set(['乙','丙'])
 const missing=required.filter(id=>!found.has(id))
 assert.deepEqual(missing,['甲'])
 assert.equal(1-missing.length/required.length,.5)
 return ['只找回乙段','二分之一','暂缓交付']
})

oral(74,['00和0','四件与六件','丙店00','数值0'],()=>{
 const orders=new Map([['00',4],['0',6]])
 assert.equal(orders.get(0),undefined)
 assert.equal(orders.get(String(Number('00'))),6)
 assert.equal(orders.get('00'),4)
 return ['先拦截','文本00','四件','补问原编号']
})

oral(76,['卡 A','生成 B','生成 C','只有 A 的签批单'],()=>{
 const versions=[['A','x'],['B','y'],['C','x']]
 const available=versions.filter(([id])=>id===versions.at(-1)[0]&&id==='A')
 assert.equal(versions[0][1],versions.at(-1)[1])
 assert.deepEqual(available,[])
 return ['暂不发送','B、C 都无对应签批','批准 C 或取消']
})

oral(77,['常规甲乙丙','例外丁戊','旧版错甲乙','新版错乙丁'],()=>{
 const ids=[...'甲乙丙丁戊'], change=ids.map(id=>Number('甲乙'.includes(id))-Number('乙丁'.includes(id)))
 const [fixed,regressed,same]=[1,-1,0].map(n=>count(change,x=>x===n))
 assert.deepEqual([fixed,regressed,same],[1,1,3])
 assert.equal(ids[change.indexOf(-1)],'丁')
 return ['改善'+fixed,'退步'+regressed,'不变'+same,'丁触发暂停']
})

oral(78,['各改三稿','甲路独立起草','乙路独立起草','共错一处','甲路三份原稿'],()=>{
 const errors={original:4,newDraftAndEditor:1,newEditorOnly:4}
 assert.equal(errors.original-errors.newDraftAndEditor,3)
 assert.equal(errors.original-errors.newEditorOnly,0)
 // Equal totals need not mean that the same drafts still fail.
 assert.equal(sum([1,1,2]),sum([0,2,2]))
 return ['不能','相差三处','初稿不同','都剩四处','不同位置']
})

oral(80,['均已转人工','甲能查到现行手册','乙只显示无日期副本','每台均能手查'],()=>{
 const ready=status=>status.every(j=>j.manual&&j.current)
 const terminals=[{manual:true,current:true},{manual:true,current:false}]
 assert(!ready(terminals))
 terminals[1].current=true
 assert(ready(terminals))
 return ['继续停用全部起草','甲保留手查','乙只登记并转人','复核两台']
})

oral(81,['十五稿','三份退款','常规查六份','一条错链','另一条保证退款'],()=>{
 const reviews=Array(3+6).fill('pass')
 reviews[3]='link'
 const hold=xs=>xs.includes('refundPromise')
 assert(!hold(reviews))
 reviews[4]='refundPromise'
 assert(hold(reviews)&&count(reviews,r=>r!=='pass')===2)
 assert.equal(15-reviews.length,6)
 return ['九条已查','两条有错','六条未查','先停整批','错链另扣']
})

oral(90,['三个渠道各两问','五个不同编号','重复了第五条'],()=>{
 const requests=['A1','A2','B1','B2','C1','C2']
 const accepted=receipts=>requests.every(id=>receipts.has(id))
 const initial=new Set([...requests.slice(0,5),'C1'])
 assert.equal(initial.size,5)
 assert(!accepted(initial))
 initial.add('C2')
 assert(accepted(initial))
 return ['不能','五条转交可证实','渠道和问题并重测','六条均有独立回执']
})

oral(98,['24/24','22/24','低于','K 区','保证明日到'],()=>{
 const needsTraining=[24,22].some(matches=>matches/24<22/24)
 const policyAllows=false, reviewers=[true,true]
 assert(!needsTraining)
 assert(!policyAllows&&reviewers.every(Boolean))
 return ['两项都未低于复训线','两人共同放过','已触发暂停']
})
