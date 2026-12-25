// Classroom canvas, in virtual pixels.
export function draw(ctx, model) {
  const {round:r, time:t, values:v, kind:k, zh:z, error, complete, focus} = model
  const ink='#10244c', blue='#214ed4', gold='#ffbe48', teal='#0b8d77', coral='#ff7454', paper='#fffefa'
  const color = error ? coral : complete ? teal : blue
  const label=(a,b)=>z?b:a
  const titles=label(["Modal desk","Headline check","Quote audit","Deadline","Permission","Back-translation","Editorial routes","Review queue","Original records","Correction"],["语气审核","核对标题","引文核查","截稿时间","授权范围","回译","稿件分派","审稿队列","原始记录","公开更正"])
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
  // Rotary press, rollers and a variable paper feed
  const pos=k==='order'?v.filter((x,i)=>x!==i).length:k==='pair'?v.filter(x=>x>=0).length:k==='branch'?(v.length?n+1:0):v.length
  const amount=k==='tune'?(r===4?n+18:4*n+5):pos
  const cap=r===4?30:17
  const lift=k==='tune'?Math.min(52,amount*45/cap):pos*9
  rect(48,109,292,152,'#849fcf',22)
  rect(31,96,297,156,ink,20)
  rect(52,113,254,89,'#355aa8',13)
  rect(82,117,196,24,'#081936',6)
  rect(100,60,160,70,paper,3)
  for(let i=0;i<3;i++)line(115,74+i*14,243-i*12,74+i*14,'#d1dbed',5)
  tag('AI',233,54,45,blue)
  for(const x of [81,277]){
    dot(x,171,31,ink);dot(x,171,23,color)
    for(let i=0;i<5;i++){const a=t*(1+0.1*pos)+i*1.257;line(x,171,x+19*Math.cos(a),171+19*Math.sin(a),paper,3)}
    dot(x,171,8,gold)
  }
  tag(label('DESK 04','编辑台 04'),122,157,116,ink)
  rect(53,211,255,22,'#091a34')
  rect(67,222,227,32+lift,paper,4)
  for(let i=0;i<3;i++)line(76,230+i*(4+lift/3),277-i*24,230+i*(4+lift/3),'#ced9ec',3)
  dot(285,234+lift,6,amount>cap?coral:color)
  // Live proof card
  rect(364,64,251,230,'#c7d4e7')
  rect(358,57,251,230,paper)
  rect(358,57,251,9,color,3)
  say(label('WEEKEND','周末校报'),378,90,22,ink)
  line(378,111,591,111,ink)
  if(k==='tune'){
    say(label('Minutes used','已用分钟'),379,143)
    say(amount+' / '+cap,379,181,29,amount>cap?coral:teal)
    for(let i=0;i<cap;i++)rect(378+i*(210/cap),211,210/cap-2,23,i<amount?(i<(r===4?18:5)?gold:color):'#e6eaf1',2)
    say(r===4?'8 + 10 + '+n:'5 + 4 × '+n,379,261)
  }else{
    model.items.forEach((item,i)=>{
      const j=k==='order'?v[i]??i:i, Y=133+36*i
      if(chosen(j))rect(373,Y-13,223,28,'#fff0c5')
      tag(mark(j),377,Y-12,31,chosen(j)?color:'#dce8fa',chosen(j)?paper:ink)
      say(model.items[j],416,Y,13,ink,173)
      if(j===focus)line(415,Y+11,421+162*wave,Y+11,coral,3)
    })
  }
  ctx.restore()
}
