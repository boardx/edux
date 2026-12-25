// Classroom canvas, in virtual pixels.
export function draw(ctx, model) {
  const {round:r, time:t, values:v, kind:k, zh:z, error, complete, focus} = model
  const ink='#10244c', blue='#214ed4', gold='#ffbe48', teal='#0b8d77', coral='#ff7454', paper='#fffefa'
  const color = error ? coral : complete ? teal : blue
  const label=(a,b)=>z?b:a
  const titles=label(["Read the timetable","Delay experiment","Lock confidence","Two bins","Classify predictions","True among positives","A small sample","Thin evidence","Blind trust","New route"],["核对时刻表","延误实验","锁定信心","两个分档","预测分类","阳性预测","小样本","有限证据","盲目信任","新路线"])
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
  // Two independent timetables share an elapsed-time axis, starting at 08:10.
  const base=r===2?n:0,elapsed=phase*65
  const active=k==='tune'?n/model.range[1]:k==='pair'?v.filter(i=>i>=0).length/model.items.length:k==='order'?v.filter((x,i)=>i!==x).length/model.items.length:k==='branch'?(v.length?(n+1)/3:0):v.length/model.items.length
  rect(19,56,603,171,'#dceaff',14)
  const clock=m=>'08:'+String(m).padStart(2,'0')
  for(let i=0;i<2;i++){
    const start=i?25:base,duration=i?20:35,y=109+i*77
    const a=119+Math.min(1,Math.max(0,(elapsed-start)/duration))*325
    const arrival=10+start+duration
    tag((i?'B ':'A ')+clock(10+start),28,y-29,82,i?teal:blue)
    line(117,y+5,492,y+5,ink,3);line(117,y+12,492,y+12,ink,3)
    for(let u=120;u<495;u+=11)line(u,y+3,u,y+14,ink,2)
    const c=i?teal:blue
    rect(a,y-22,52,25,c,7)
    rect(a+30,y-17,15,8,paper,3)
    rect(a+6,y-17,18,8,paper,3)
    dot(a+50,y-5,3,gold)
    for(let x of [11,40]){dot(a+x,y+1,5,ink);dot(a+x,y+1,2,paper)}
    tag(clock(arrival),506,y-22,98,elapsed>=start+duration?color:ink)
  }
  rect(28,210,578,6,paper,3)
  if(active>0)rect(28,210,578*Math.min(active,1),6,color,3)
  if(k==='tune'){
    tag(r===2?label('Delay','延迟'):label('Probability','概率'),30,252,108,ink)
    say(r===2?'+'+n+' min':n+'%',155,265,22,color)
    say(r===2?label('Arrival gap ','到达间隔 ')+Math.abs(10-base)+' min':label('Estimate / 100','估计值 / 100'),341,265,16,ink)
  }else{
    const w=590/model.items.length
    model.items.forEach((s,i)=>{
      const j=k==='order'?v[i]??i:i,x=26+w*i
      rect(x,240,w-8,61,chosen(j)?'#c4eee3':paper,8)
      tag(mark(j),x+5,246,33,chosen(j)?color:ink)
      say(model.items[j],x+6,286,13,ink,w-19)
      if(j===focus)dot(x+w-22,258,4+wave,gold)
    })
  }
  ctx.restore()
}
