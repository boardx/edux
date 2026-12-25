// Classroom canvas, in virtual pixels.
export function draw(ctx, model) {
  const {round:r, time:t, values:v, kind:k, zh:z, error, complete, focus} = model
  const ink='#10244c', blue='#214ed4', gold='#ffbe48', teal='#0b8d77', coral='#ff7454', paper='#fffefa'
  const color = error ? coral : complete ? teal : blue
  const label=(a,b)=>z?b:a
  const titles=label(["Claim tracing","Assignments","Independent review","Approved inputs","Sign-off chain","Version B","Read-back","Queued copies","Staff capacity","Incident replay"],["核查陈述","团队分工","独立复核","授权输入","签核顺序","B 稿","复述确认","队列预览","人员容量","复盘演练"])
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
  // Conference control desk. Documents travel between staffed stations.
  const positions=[80,240,400,560]
  const names=r===7?['A','P2','B','✓']:r===8?['P2','B','WEB','MAIL']:['Sam','Lou','Inez','Ren']
  const active=k==='branch'?[1,2,3][v[0]??-1]??-1:focus
  const status=k==='tune'?(r===6?n<=5:n<=2):complete
  const count=k==='tune'?(r===6?Math.min(4,n*4/5):Math.min(4,n)):k==='branch'?v.length?n+1:0:k==='pair'?v.filter(x=>x>=0).length:k==='order'?v.reduce((s,x,i)=>s+(x!==i),0):v.length
  rect(21,63,598,131,paper,16)
  line(80,129,560,129,'#c5d4ed',9)
  if(count)line(80,129,80+120*count,129,color,6)
  const u=90+phase*450
  rect(u-14,119,29,20,gold,4);line(u-12,121,u,131,ink,1);line(u,131,u+12,121,ink,1)
  positions.forEach((x,i)=>{
    const j=k==='order'?v[i]??i:i,up=active===j?4+3*wave:0
    const hue=[blue,teal,coral,'#7150bb'][j]
    const y=108-up
    dot(x,y,28,active===j?gold:'#e2eaff')
    rect(x-17,y+4,34,20,hue,9)
    dot(x,y-6,15,ink);dot(x+1,y-2,12,['#e7af8b','#a6664b','#f6d1b3','#d08e66'][j])
    dot(x-4,y-3,1.6,ink);dot(x+5,y-3,1.6,ink)
    line(x-3,y+4,x+3,y+4,ink,1.4)
    rect(x-22,y+14,44,17,ink,3);dot(x,y+22,3,chosen(j)?gold:paper)
    tag(names[j],x-35,151,70,chosen(j)&&k!=='tune'?color:hue)
  })
  if(k==='tune'){
    rect(33,211,574,86,paper)
    const slots=r===6?12:5
    for(let i=0;i<slots;i++){
      const limit=r===6?5:2
      rect(50+i*290/slots,224,290/slots-5,31,i<n?i>=limit?coral:teal:'#d7e5fe',5)
    }
    say(r===6?'11:07 + '+n+' min':n+' × 3',55,275,17)
    tag(r===6?'11:'+String(7+n).padStart(2,'0'):(3*n)+' / 6',385,238,192,status?teal:coral)
  } else {
    model.items.forEach((txt,i)=>{
      const j=k==='order'?v[i]??i:i
      const w=580/model.items.length,x=30+w*i,y=215-(active===j?wave*6:0)
      rect(x,y,w-9,77,chosen(j)?'#ccf4e9':paper,10)
      tag(mark(j),x+8,y+9,34,chosen(j)?color:ink)
      line(x+51,y+21,x+w-19,y+21,chosen(j)?teal:'#b8c7e3',4)
      say(model.items[j],x+9,y+54,14,ink,w-26)
    })
  }
  ctx.restore()
}
