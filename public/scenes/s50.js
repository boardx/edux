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
 // Four rehearsal rooms in plan view, with each usable chair shown individually.
 box(0,0,640,320,'#eef6eb',0)
 const caps=[2,3,4,6],closed=r===8
 // Trace one room at a time and count its available seats in the floor plan.
 const inspected=[0,1,2,3].filter(i=>!closed||i!==1)
 const offset=t*1.15
 const inspecting=inspected[Math.floor(offset)%inspected.length]
 const names=[['Criteria','评分标准'],['Room allocation','分配房间'],['Seats used','实际入座'],['Priority check','优先核查'],['Evidence log','证据日志'],['Portfolio','作品集'],['Blind marking','盲评'],['Closure','房间关闭'],['Transfer','迁移测试'],['Review','复核']]
 label(tr(...names[r-1]),320,24,17)
 let remaining=kind==='tune'?v[0]:0
 const assigned=[]
 for(const i of [3,2,0,1]){
  const seats=i===3?5:i===1&&closed?0:caps[i]
  assigned[i]=Math.min(remaining,seats)
  remaining-=assigned[i]
 }
 caps.forEach((n,i)=>{
  const x=20+151*i,blocked=closed&&i===1
  box(x,48,144,166,'#d0dfd1',13)
  box(x,43,144,164,blocked?'#dcdfe3':paper,13)
  line(x+8,57,x+8,196,ink,4)
  line(x+8,196,x+50,196,ink,4)
  line(x+93,196,x+136,196,ink,4)
  line(x+50,196,x+72,212,'#7895a8',3)
  const group=r===2?v.findIndex(a=>a===[3,0,2,1][i]):-1
  const highlight=kind==='pair'&&r===2?group>=0:lit(i)
  const color=blocked?red:highlight?accent:blue
  const txt=blocked?tr('Closed','已关闭'):n+tr(' seats',' 座')
  label(txt,x+72,66,14,blocked?red:ink)
  box(x+47,89,51,86,blocked?'#aaaeb7':'#edc994',11)
  if(group>=0)label(['B','C','D','A'][group],x+72,131,26,ink)
  if(kind==='tune'&&!blocked)label(assigned[i],x+72,131,24,ink)
  for(let j=0;j<n;j++){
   const cx=x+(j%2?115:30),cy=102+Math.floor(j/2)*29
   const active=kind==='tune'?j<assigned[i]:r===2?group>=0&&j<[4,3,5,2][group]:highlight
   box(cx-11,cy-10,22,20,active?color:'#c6d7e7',7)
   if(active){dot(cx,cy-1+pulse,7,gold);dot(cx,cy-4+pulse,5,ink)}
   if(inspecting===i&&j<=Math.floor((offset%1)*n)){
    line(cx-8,cy+12,cx+8,cy+12,green,3)
    if(!active)label(j+1,cx,cy,12)
   }
  }
  if(blocked){line(x+20,83,x+125,180,red,6);line(x+125,83,x+20,180,red,6)}
 })
 if(kind==='tune'){
  box(36,242,568,53,paper,12)
  label(tr('Requested','拟安排')+' '+v[0]+'    '+tr('Seated','已入座')+' '+(v[0]-remaining)+'    '+tr('Overflow','超额')+' '+remaining,320,268,20,remaining?red:accent)
 }else{
  const w=608/items.length
  items.forEach((s,i)=>{
   const x=18+i*w,y=240-(focus===i?6+2*pulse:0)
   box(x,y,w-8,57,lit(i)?accent:paper,7)
   box(x+13,y-5,36,9,gold,2)
   label(kind==='pair'&&lit(i)?String.fromCharCode(65+v[i]):kind==='order'&&lit(i)?v.indexOf(i)+1:i+1,x+w/2-4,y+16,13,lit(i)?paper:ink)
   label(s,x+w/2-4,y+37,13,lit(i)?paper:ink,w-19)
  })
 }
 ctx.restore()
}

