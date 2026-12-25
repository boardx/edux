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
 // Two lanes of the campus shuttle route, plus the instructor's marking ledger.
 box(0,0,640,320,'#e2f4fa',0)
 for(let i=0;i<16;i++){
  const x=i*42-10,h=44+(i*33)%81
  box(x,147-h,35,h,'#bfdee9',3)
  for(let j=0;j<h-22;j+=21)box(x+6,155-h+j,24,10,'#f3fbff',2)
 }
 box(0,136,640,109,ink,0)
 for(let i=0;i<16;i++)box(i*44-(t*15)%44,190,23,3,'#91a7be',1)
 const a=r===9?30:r===7?24:40,b=r===9?32:30
 function bus(j,n,c){
  const track=j?196:144
  const amount=kind==='tune'?v[0]/model.range[1]:v.filter(x=>x>=0).length/items.length
  const x=26+amount*300+6*Math.sin(t*(j?1.1:1.6)),y=track+Math.sin(t*4)*.9
  box(x,y,123,36,c,10)
  for(let i=0;i<6;i++)box(x+6+i*19,y+4,16,14,i===5?gold:'#d5ecff',3)
  box(x+6,y+22,111,6,paper,1)
  for(let i of [22,99]){
   dot(x+i,y+35,9,'#243654');dot(x+i,y+35,5,paper);dot(x+i+Math.cos(t*3)*2,y+35+Math.sin(t*3)*2,2,ink)
  }
  label((j?'B   ':'A   ')+n+tr(' trips',' 趟'),535,track+18,18,paper)
 }
 bus(0,a,blue);bus(1,b,green)
 box(34,16,572,106,paper,15)
 if(r===8){
  const spent=120+60*v[0]
  label(tr('Marking + review','评分与复核')+'   '+(spent+60)+' / 300 min',320,43,19)
  box(72,68,496,26,'#e5ebfa')
  box(72,68,110,26,blue)
  box(182,68,55*v[0],26,accent)
  box(182+55*v[0],68,55,26,gold)
  line(347,59,347,103,ink,3)
 }else{
  label('A    $240 ÷ '+a,173,50,21,blue)
  label('B    '+(r===9?'($210 + $30)':'$210')+' ÷ '+b,454,50,21,green)
  if(r===3)label('$'+v[0]+' × 40 = $'+v[0]*40,320,89,22,accent)
  else label(tr('Campus shuttle','校园班车')+'   '+String(r).padStart(2,'0'),320,91,16)
 }
 box(0,245,640,75,'#eaf1ff',0)
 if(kind==='tune'){
  label((r===8?tr('Minutes per test','每份测验分钟数'):tr('Unit cost','单趟成本'))+'   '+v[0],320,282,21,accent)
 }else{
  const w=608/items.length
  items.forEach((s,i)=>{
   const x=16+i*w,y=258-(focus===i?3+pulse:0)
   box(x,y,w-7,49,lit(i)?accent:paper)
   const mark=kind==='order'&&lit(i)?v.indexOf(i)+1:kind==='pair'&&lit(i)?String.fromCharCode(65+v[i]):i+1
   label(mark,x+w/2-4,y+12,12,lit(i)?gold:blue)
   label(s,x+w/2-4,y+32,13,lit(i)?paper:ink,w-16)
  })
 }
 ctx.restore()
}

