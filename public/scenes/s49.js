// Classroom canvas, in virtual pixels.
export function draw(ctx, model) {
  const {round:r, time:t, values:v, kind:k, zh:z, error, complete, focus} = model
  const ink='#10244c', blue='#214ed4', gold='#ffbe48', teal='#0b8d77', coral='#ff7454', paper='#fffefa'
  const color = error ? coral : complete ? teal : blue
  const label=(a,b)=>z?b:a
  const titles=label(["Agency","Degrees of certainty","Word budget","Unknown cause","Reverse outline","Fact repair","Reader tests","Numerical audit","Draft trail","Final byline"],["行动者","确定程度","词数预算","未知原因","反向提纲","修复事实","读者测试","数字核查","稿件轨迹","最终署名"])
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
  // Drafting table with an articulated prototype and annotated field book
  rect(18,56,282,244,'#dceafb',12)
  for(let x=32;x<287;x+=18)line(x,61,x,295,'#bcd4ef',1)
  for(let y=69;y<300;y+=18)line(25,y,292,y,'#bcd4ef',1)
  const selected=k==='pair'?v.filter(x=>x>=0).length:k==='order'?v.reduce((a,x,i)=>a+(x!==i),0):k==='branch'?(v.length?v[0]+1:0):v.length
  const shift=(complete?0:wave*4+10)+(k==='tune'?n:2*selected)
  const pts=[[69,229],[244,229],[221-shift,118],[95-shift,118]]
  line(48,241,259,241,ink,8)
  for(let i=0;i<4;i++){
    const p=pts[i],q=pts[(i+1)%4]
    line(...p,...q,ink,17);line(...p,...q,i===2?gold:'#8bafd7',10)
  }
  pts.forEach(([x,y],i)=>{
    const loose=i>=2
    const q=loose?coral:teal
    if(loose)dot(x,y,17+wave*3,'#ffcebc')
    dot(x,y,13,ink);dot(x,y,9,q)
    line(x-3,y+3,x+3,y-3,paper,2)
    if(loose){line(x,y-19,x+12,y-33,ink,1.5);say(i===2?'02':'01',x+14,y-36,13)}
  })
  tag(label('Cause unknown','原因未明'),75,261,162,ink)
  // Each action moves a proofreader’s marker across the active line.
  rect(321,62,299,238,'#b3c8e3',14)
  rect(316,56,299,238,paper,14)
  line(339,59,339,290,'#ffc5b8',2)
  for(let j=0;j<8;j++)line(347,91+26*j,597,91+26*j,'#dce6f4',1)
  say(label('JO  /  FIELD NOTE','JO  /  现场记录'),353,78,15,color)
  if(k==='tune'){
    const cap=r===3?14:10
    const taken=r===3?7:0
    const total=taken+n
    for(let i=0;i<(r===3?19:10);i++){
      const x=352+(i%7)*34,y=113+Math.floor(i/7)*37
      rect(x,y,28,26,i<taken?ink:i<total?i>=cap?coral:color:'#e6ecf5')
      say(i+1,x+14,y+13,11,i<total?paper:ink,24,'center')
    }
    say(r===3?label('Total words ','总词数 ')+total:label('Audit entries ','核查条目 ')+n,354,252,19,ink,225)
  }else{
    model.items.forEach((_,i)=>{
      const j=k==='order'?v[i]??i:i
      const y=119+45*i, active=chosen(j)
      if(active)rect(348,y-12,247,24,'#ffebac',4)
      tag(mark(j),349,y-13,31,active?color:ink)
      say(model.items[j],390,y,14,ink,206)
      if(j===focus){const end=409+167*wave;line(387,y+16,end,y+16,coral,3);line(end,y+16,end+18,y-8,gold,6);dot(end,y+16,3,ink)}
    })
  }
  ctx.restore()
}
