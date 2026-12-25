// Classroom canvas, in virtual pixels.
export function draw(ctx, model) {
  const {round:r, time:t, values:v, kind:k, zh:z, error, complete, focus} = model
  const ink='#10244c', blue='#214ed4', gold='#ffbe48', teal='#0b8d77', coral='#ff7454', paper='#fffefa'
  const color = error ? coral : complete ? teal : blue
  const label=(a,b)=>z?b:a
  const titles=label(["Eligibility gate","First price","Private ballot","Decision errors","Access route","Seats left","Deposit","Price limit","Thresholds","Evidence log"],["资格门槛","首个报价","独立表决","判断偏差","通行路线","剩余座位","订金","价格上限","变化门槛","证据日志"])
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
  const cap=r>=6&&r<=9?70:60
  const people=r===6?68+n:r===7?68:r===9?69:56
  const price=r===8?n+5:170
  // Tiered room, center aisle, stage, wheelchair route and lobby
  rect(21,62,360,236,'#c0d1e9',16);rect(16,56,360,236,paper,16)
  rect(30,66,332,32,ink,8)
  say(cap===70?'SKY':'CEDAR',196,82,15,paper,240,'center')
  const rows=cap/10
  for(let i=0;i<cap;i++){
    let col=i%10,row=Math.floor(i/10),x=52+26*col+(col>4?28:0),y=111+row*20
    let filled=i<people
    const c=filled?(i>=56?teal:blue):'#e4eaf5'
    rect(x,y+4,19,12,c,4);rect(x+2,y,15,10,filled?'#7e9fed':'#c7d5eb',4)
    if(filled)dot(x+9.5,y+4.5,3,paper)
  }
  line(196,108,196,256,'#b3ded6',7)
  line(196,256,350,256,'#b3ded6',7)
  const path=305*phase
  dot(350-Math.min(path,154),256-Math.max(0,path-154),6,r===5?color:gold)
  tag(people+' / '+cap,40,253,92,people>cap?coral:ink)
  rect(397,56,222,236,paper,14)
  if(k==='tune'){
    const qty=r===6?people:price,limit=r===6?70:180
    say(r===6?label('Headcount','总人数'):label('Total cost','总费用'),413,86,17)
    say((r===6?'':'$')+qty,413,136,38,qty>limit?coral:color)
    rect(414,177,184,12,'#e4ebfb')
    rect(414,177,Math.min(184,qty/limit*184),12,qty>limit?coral:teal)
    say(r===6?'68 + '+n:'$'+n+' + $5',414,214,18,ink)
    tag(label('Limit ','上限 ')+limit,414,241,176,ink)
  }else{
    const names=label(['Rules','Offers','Review','Error audit','Route','Seats','Options','Quote','Margins','Records'],['规则','提议','核验','错误核查','路线','座位','选项','报价','余量','记录'])
    say(names[r-1],414,80,16)
    const h=168/model.items.length
    model.items.forEach((raw,i)=>{
      const j=k==='order'?v[i]??i:i
      const y=105+i*h
      rect(409,y,198,h-6,chosen(j)?'#dbebe8':'#ebf1fb')
      tag(mark(j),414,y+(h-32)/2,31,chosen(j)?color:ink)
      say(model.items[j],452,y+(h-6)/2,13,ink,147)
      if(focus===j)dot(602,y+5,3+wave,gold)
    })
  }
  ctx.restore()
}
