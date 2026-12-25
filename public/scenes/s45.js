export function draw(ctx, model) {
 const {round:r,zh,time:t,values:v,focus,kind,complete,error,items}=model
 const ink='#10244c',blue='#214ed4',gold='#ffbe48',green='#0b8d77',red='#ff7454',paper='#fffefa'
 const accent=error?red:complete?green:blue
 const tr=(en,cn)=>zh?cn:en
 const pulse=Math.sin(t*2)
 const lit=i=>kind==='pair'?v[i]>=0:v.includes(i)
 const box=(x,y,w,h,c,d=7)=>{
  ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,d);ctx.fill()
 }
 const dot=(x,y,a,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,a,0,Math.PI*2);ctx.fill()}
 const line=(x,y,a,b,c,w=2)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}
 const label=(s,x,y,size=15,c=ink,max=620)=>{
  ctx.fillStyle=c;ctx.font='bold '+size+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s,x,y,max)
 }
 ctx.save()
 ctx.lineCap='round'
 // Portable projector and a printed notice at the campus lending desk.
 const moved=r>=6
 box(0,0,640,320,'#faedd9',0)
 for(let i=0;i<9;i++)box(i*80-20,0,76,222,'#fff6e8',0)
 box(0,218,640,102,'#c58c6a',0)
 box(0,218,640,12,'#e8b990',0)
 for(let i=0;i<9;i++)line(i*96,232,i*96-28,320,'#b67a59',2)
 box(28,22,232,53,moved?green:blue,12)
 label(moved?tr('SOUTH DESK','南服务台'):tr('NORTH DESK','北服务台'),144,49,20,paper)
 line(66,76,66,147,ink,5);line(221,76,221,147,ink,5)
 box(38,147,220,89,ink,20)
 box(40,140,216,86,'#d5e1fb',20)
 box(52,152,193,58,paper,12)
 for(let i=0;i<6;i++)box(64,164+6*i,55,3,'#92a8c6',1)
 dot(198,181,35,ink);dot(198,181,26,blue);dot(198,181,18,'#7cc5f5')
 dot(202+3*pulse,173,7,paper);dot(145,172,6,accent)
 box(305,22,302,275,'#ad7655',14)
 box(315,31,282,255,paper,5)
 box(395,13,121,30,ink,7);box(431,19,49,12,'#ccd9ea')
 const titles=[['Confirmed details','已确认细节'],['Reader notes','读者意见'],['Blind task','盲读任务'],['Loan sequence','借用顺序'],['Walking time','步行用时'],['Desk update','服务台更新'],['Notice headings','通知标题'],['Completion rate','完成率'],['Test sequence','测试顺序'],['Revision plan','修订计划']]
 label(tr(...titles[r-1]),455,68,17)
 if(r===5){
  const mins=14*60+45+v[0]
  label(Math.floor(mins/60)+':'+String(mins%60).padStart(2,'0'),456,121,31,accent)
  line(344,185,568,185,'#bbc9e3',6)
  line(512,163,512,202,red,3)
  const x=344+v[0]*11.2
  dot(x,180,10,ink);dot(x,169,6,gold)
  line(x,187,x-6-pulse*4,198,ink,4);line(x,187,x+6+pulse*4,198,ink,4)
  label('14:45',354,222,14);label('15:00',512,222,14)
 }else if(r===8){
  dot(455,164,73,'#d7e3fa')
  ctx.beginPath();ctx.moveTo(455,164);ctx.arc(455,164,73,-Math.PI/2,-Math.PI/2+Math.PI*2*v[0]/100);ctx.fillStyle=accent;ctx.fill()
  dot(455,164,57,paper);label(v[0]+'%',455,164,29)
 }else{
  items.forEach((s,i)=>{
   const y=100+43*i
   if(lit(i))box(325,y-13,262,29,accent,6)
   dot(345,y,11,focus===i?gold:'#dce8fd')
   const a=kind==='pair'&&lit(i)?String.fromCharCode(65+v[i]):kind==='order'&&lit(i)?v.indexOf(i)+1:i+1
   label(a,345,y,12)
   label(s,468,y,14,lit(i)?paper:ink,207)
   line(335,y+20,574,y+20,'#dfe8f4',1)
  })
  if(focus>=0&&focus<items.length){
   const y=101+focus*43
   line(582,y,615,y-16+pulse*3,gold,8);dot(582,y,3,ink)
  }
 }
 box(37,256,221,32,ink,8)
 label(r===8?'6 + 1 + 1':tr('Before 3 PM • By 5 PM','15点前取 · 最迟17点还'),147,272,15,paper)
 ctx.restore()
}

