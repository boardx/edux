// Classroom canvas, in virtual pixels.
export function draw(ctx, model) {
  const {round:r, time:t, values:v, kind:k, zh:z, error, complete, focus} = model
  const ink='#10244c', blue='#214ed4', gold='#ffbe48', teal='#0b8d77', coral='#ff7454', paper='#fffefa'
  const color = error ? coral : complete ? teal : blue
  const label=(a,b)=>z?b:a
  const titles=label(["Speaker attribution","Conditional replies","Correction loop","Written channel","Room cutoff","Live captions","Error review","Access check","Recording consent","Open objections"],["发言归属","有条件回复","核对与更正","书面渠道","订房期限","实时字幕","错误复核","可用性测试","录制同意","未决异议"])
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
  // Audio and chat occupy separate tracks in the meeting console.
  rect(19,57,602,125,ink,15)
  const picked=k==='pair'?v.filter(i=>i>=0).length:k==='order'?v.reduce((a,b,i)=>a+(b!==i),0):v.length
  const cutoff=k==='tune'?n/model.range[1]:(k==='branch'&&v.length?(n+1)/3:picked/4)
  const cursor=135+450*cutoff
  say(label('Voice','语音'),39,91,16,paper)
  say(label('Chat','文字'),39,146,16,paper)
  for(let i=0;i<72;i++){
    const x=135+6.25*i
    const amp=3+Math.abs(Math.sin(i*.63+1.5*t)*Math.cos(i*.21-r*.9))*21
    line(x,91-amp,x,91+amp,x<=cursor?gold:'#7193ce',3)
  }
  for(let i=0;i<4;i++){
    const x=134+i*115
    const bright=k==='tune'?cutoff>i/4:chosen(i)
    rect(x,130,104,32,bright?teal:'#29477c')
    dot(x+13,146,6,i===focus?gold:paper)
    say(['Noor','Ben','Mei',label('Host','主持人')][i],x+25,146,14,paper)
    line(x+9,159,x+7,165,bright?teal:'#29477c',5)
  }
  line(cursor,67,cursor,170,paper,2)
  dot(cursor,69,4+wave,color)
  if(k==='tune'){
    const span=r===5?15:10
    const end=r===5?'12:00':'17:00',start=r===5?'11:45':'16:50'
    rect(23,197,594,102,paper,14)
    say(start,46,219);say(end,308,219)
    line(51,252,583,252,'#dbe3ef',9)
    line(51,252,51+266*n/span,252,n>span?coral:teal,9)
    line(317,235,317,276,ink,3)
    dot(51+266*n/span,252,8,gold)
    tag(n+label(' min',' 分钟'),493,206,93,ink)
    say(label('Available window','可用时间段'),54,279,13,ink)
  }else{
    const w=584/model.items.length
    model.items.forEach((text,i)=>{
      let j=k==='order'?v[i]??i:i
      const x=27+w*i,y=202-(focus===j?wave*5:0)
      rect(x+3,y+5,w-8,89,'#cad9f1',12);rect(x,y,w-8,89,paper,12)
      tag(mark(j),x+10,y+9,35,chosen(j)?color:ink)
      for(let l=0;l<3;l++)dot(x+59+l*10,y+22,3,chosen(j)?teal:'#d4dfed')
      say(model.items[j],x+10,y+54,14,ink,w-26)
      line(x+10,y+74,x+w-25,y+74,chosen(j)?gold:'#e2e8f6',4)
    })
  }
  ctx.restore()
}
