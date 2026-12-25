// Classroom canvas, in virtual pixels.
export function draw(ctx, model) {
  const {round:r, time:t, values:v, kind:k, zh:z, error, complete, focus} = model
  const ink='#10244c', blue='#214ed4', gold='#ffbe48', teal='#0b8d77', coral='#ff7454', paper='#fffefa'
  const color = error ? coral : complete ? teal : blue
  const label=(a,b)=>z?b:a
  const titles=label(["Notice audit","Incoming signals","What transfers?","Reading clock","Two packets","Recall after a week","Calendar cues","Pause and resume","Coverage meter","Field test"],["核对通知","收到新线索","迁移到哪里？","阅读计时","两组材料","一周后回忆","日历线索","暂停与恢复","覆盖仪表","实际测试"])
  const rect=(x,y,w,h,c,rad=8)=>{ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,rad);ctx.fill()}
  const dot=(x,y,d,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,d,0,2*Math.PI);ctx.fill()}
  const line=(x,y,X,Y,c,w=2)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()}
  const say=(s,x,y,size=15,c=ink,max=480,align='left')=>{ctx.font='600 '+size+'px system-ui, sans-serif';ctx.fillStyle=c;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(String(s),x,y,max)}
  const tag=(s,x,y,w,c=ink,txt=paper)=>{rect(x,y,w,26,c,13);say(s,x+w/2,y+13,13,txt,w-12,'center')}
  const chosen=i=>k==='pair'?v[i]>=0:k==='order'?v.indexOf(i)!==i:v.includes(i)
  const mark=i=>k==='pair'?v[i]>=0?String.fromCharCode(65+v[i]):'–':k==='order'?v.indexOf(i)+1:i+1
  const wave=(Math.sin(2*t)+1)/2
  const phase=(t*0.24)%1
  const n=v[0]??model.range?.[2]??0
  ctx.save()
  ctx.lineCap='round'
  rect(0,0,640,320,'#eef4ff',0)
  for(let x=8;x<640;x+=16)for(let y=8;y<320;y+=16)dot(x,y,1,'#dbe6f7')
  tag(String(r).padStart(2,'0')+' / 10',22,14,74,color)
  say(titles[r-1],110,28,19,ink,370)
  for(let i=1;i<=10;i++)rect(488+i*12,22,8,12,i===r?color:i<r?teal:'#c6d4ee',3)
  const rows=[
    ['Lab 4','Tue 12:00','Paper sketch','Thu 14:00'],
    ['Banner','Lab?','Source','Recall'],['Location','Deadline','Confidence'],[],
    ['AI / A','Text / A','Text / B','AI / B'],['Open text','Calendar','Speak','Day 0'],
    ['Sun 17:00','Packing','Tue 11:30','Tue 12:00'],['Verify','Call','Return','Save'],[],
    ['936 stories','Opinions','Two trials']
  ]
  const copy=label(rows,[['4 号实验室','周二 12:00','纸质草图','周四 14:00'],['横幅','地点？','原文','回忆'],['地点','期限','信心'],[],['提示 A','原文 A','原文 B','提示 B'],['看原文','日历','口述','当天'],['周日 17:00','打包','周二 11:30','周二 12:00'],['核实','电话','返回','保存'],[],['936 条自述','观点','两次测试']])[r-1]
  // Spiral-bound observation sheet
  rect(36,67,322,228,'#c2d3ec',14)
  rect(30,60,322,228,paper,14)
  rect(45,60,21,228,'#dceaff',0)
  for(let i=0;i<9;i++){dot(50,78+24*i,5,ink);line(22,78+i*24,50,78+i*24,'#9bacce',5)}
  const fields=k==='tune'?['01','02','03','04']:copy
  fields.forEach((txt,i)=>{
    const j=k==='order'?v[i]??i:i
    const y=81+i*47, active=k==='tune'?i<4*n/model.range[1]:chosen(j)
    rect(76,y,254,40,active?'#ceefe8':'#f0f4fa',7)
    rect(76,y,5,40,focus===j?gold:active?teal:'#bac8dc',3)
    if(k==='tune'){
      const f=Math.min(1,Math.max(0,n*4/model.range[1]-i))
      rect(128,y+14,180,12,'#d0daeb')
      if(f>0)rect(128,y+14,180*f,12,r===4?gold:color)
      say(txt,90,y+20)
    } else {
      say(fields[j],91,y+20,16,ink,150)
      tag(mark(j),270,y+7,44,active?color:'#c8d8ef',active?paper:ink)
    }
  })
  if(k==='branch'){line(92,251,304,251,'#d1dced',4);dot(92+212*(v.length?n/2:phase),251,7,gold)}
  // Stopwatch with a moving second hand and a translucent progress ring
  const x=489,y=162,R=91
  rect(x-21,54,42,18,ink,6)
  dot(x+5,y+7,R+5,'#bfceea');dot(x,y,R+5,ink);dot(x,y,R,paper)
  const pct=k==='tune'?n/(r===4?60:100):k==='order'?v.reduce((a,i,j)=>a+(i!==j?1:0),0)/4:k==='pair'?v.filter(i=>i>=0).length/4:v.length/fields.length
  for(let j=0;j<60;j++){
    const a=j*Math.PI/30,d=j%5===0?12:5
    line(x+83*Math.sin(a),y-83*Math.cos(a),x+(83-d)*Math.sin(a),y-(83-d)*Math.cos(a),j<60*pct?color:'#bfcee3',j%5===0?4:2)
  }
  ctx.beginPath();ctx.arc(x,y,62,-Math.PI/2,2*Math.PI*pct-Math.PI/2);ctx.strokeStyle=color;ctx.lineWidth=8;ctx.stroke()
  const angle=2*Math.PI*(k==='tune'?pct:phase)
  line(x,y,x+55*Math.sin(angle),y-55*Math.cos(angle),gold,4)
  dot(x,y,9,ink);dot(x,y,4+wave,gold)
  tag(k==='tune'?n+(r===4?label(' sec',' 秒'):'%'):label('Recall','回忆'),x-47,y+23,94,ink)
  tag(k==='tune'?(r===4?label('Total ','总计 ')+(45+n)+'s':label('Fields ','字段 ')+(n/25).toFixed(2)+'/4'):label('AI × reader','AI × 读者'),382,270,214,color)
  ctx.restore()
}
