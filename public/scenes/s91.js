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
 // A projector and movable comparison lines on a seminar board.
 box(0,0,640,320,'#ffeed4',0)
 for(let i=0;i<640;i+=42)line(i,0,i,320,'#f8ddba',1)
 box(27,20,586,218,'#cebfae',12)
 box(27,14,586,215,ink,12)
 box(36,22,568,195,paper,8)
 const usage=r===6
 // Move the pointer across lesson minutes or the two simultaneous comparisons.
 const progress=Math.min(1,(t%3.5)/3)
 const app=[3,7,9].includes(r)
 const scores=app?[62,76,58,66]:[78,84,68,74]
 if(usage){
  label(tr('15-minute lesson','15 分钟课堂'),320,57,20)
  const number=v[0],plan=[2,2,number,4,2],colors=[green,gold,accent,red,ink]
  let x=70
  for(let i=0;i<5;i++){
   const w=plan[i]*22
   box(x,90,w-2,52,colors[i],5)
   label(plan[i],x+w/2-1,117,17,i===1?ink:paper)
   x+=w
  }
  line(400,78,400,155,red,3)
  const cursor=70+(10+number)*22*progress
  line(cursor,82,cursor,148,ink,2)
  dot(cursor,150,5,gold)
  label((10+number)+' / 15 min',320,180,21)
 }else{
  if(r===8||r===10){
   const values=r===8?[8,3]:[9,5]
   const names=r===8?[tr('Confident','自信人数'),tr('Correct','正确人数')]:[tr('Tutored','辅导组涨幅'),tr('Others','其余人涨幅')]
   values.forEach((n,j)=>{
    const y=68+j*82,c=j?green:blue
    label(names[j],133,y,16,c)
    box(79,y+14,30*n,22,c,4)
    for(let k=1;k<n;k++)line(79+k*30,y+14,79+k*30,y+36,paper,2)
    dot(79+15+30*Math.min(n-1,Math.floor(progress*10)),y+25,6,gold)
    label(n+(r===8?tr(' students',' 人'):tr(' points',' 分')),334,y,16,c)
   })
  }else{
   const y=n=>190-(n-55)*4
   const marks=kind==='tune'?v[0]/16:v.filter(x=>x>=0).length/items.length
   for(let i=0;i<5;i++)line(92,40+i*37,394,40+i*37,'#dce6ea')
   for(let j=0;j<2;j++){
    const c=j?green:blue,from=scores[j*2],to=scores[j*2+1]
    const y0=y(from),y1=y(to)
    line(118,y0,358,y1,'#dfebf3',5)
    line(118,y0,118+240*marks,y0+(y1-y0)*marks,c,4)
    dot(118,y0,6,c);dot(358,y1,6,c)
    dot(118+240*progress,y0+(y1-y0)*progress,6,gold)
    label(from,91,y0,14,c);label(to,386,y1,14,c)
   }
   label(tr('Start','起点'),118,205,12)
   label(tr('End','终点'),358,205,12)
  }
  if(r===3){
   box(428,44,143,145,'#e0edfb')
   label(tr('Gain contrast','涨幅之差'),499,69)
   label(v[0],499,108,28,accent)
   box(444,152,109,14,paper)
   if(v[0]>0)box(444,152,109*v[0]/16,14,accent)
  }else{
   const notes=[['Vote first','先投票'],['Workshop','工作坊'],[],['Tutor cue','导师问题'],['Foldout','折页'],[],['Transfer','迁移'],['Confidence','信心'],['Next hint','下条提示'],['Exit ticket','离堂题']]
   box(432,47,144,133,'#fff1ac')
   box(471,39,60,16,gold,3)
   label(tr(...notes[r-1]),505,86,15)
   for(let i=0;i<items.length;i++){
    const x=453+i*31
    dot(x,132,focus===i?11+pulse:9,lit(i)?accent:paper)
    label(kind==='order'&&lit(i)?v.indexOf(i)+1:kind==='pair'&&lit(i)?String.fromCharCode(65+v[i]):i+1,x,132,11,lit(i)?paper:ink)
   }
  }
 }
 box(48,231,544,7,'#ad714d',2)
 for(let j=0;j<5;j++){
  const x=92+j*113,y=265+(j%2)*6
  box(x-33,y+23,66,54,[blue,red,gold,green,blue][j],18)
  dot(x,y,23,ink);dot(x,y+7,20,['#ba7851','#ffcea0','#7e4b37','#ecaf87','#9f573d'][j])
  dot(x,y-5,17,ink)
  if(j===focus||complete){
   line(x+25,y+36,x+40,y-6+pulse*4,ink,10)
   dot(x+40,y-9+pulse*4,8,gold)
  }
 }
 ctx.restore()
}

