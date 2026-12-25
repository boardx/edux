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
 // Twin campus dot arrays and a reviewer’s movable audit strip.
 box(0,0,640,320,'#f1f6fa',0)
 const slots=kind==='tune'?v[0]:0
 // Scan the same fraction of each denominator and underline matching form fields.
 const scan=(t%4)/4
 const data=[[60,100,60,100],[54,60,48,80],[54,60,48,80],[100,100,0,100],[1,2,1,2],[1,2,1,2],[6,60,34,82],[29,90,66,90],[12,24,12,24],[2,8,2,8]][r-1]
 const heading=[['Offers','录取'],['Qualified offers','合格录取'],['Qualified offers','合格录取'],['Pilot share','试测占比'],['Two terms','两个叫法'],['Same task','同一任务'],['Missed','漏选'],['Pooled offers','合计录取'],['Review budget','审核预算'],['Sample only','仅限样本']]
 label(tr(...heading[r-1]),320,22,17)
 for(let j=0;j<2;j++){
  const x=55+j*286,color=j?green:blue
  box(x,50,244,153,'#d8e4ed',16)
  box(x,44,244,153,paper,16)
  const names=r===9?[tr('First reads','初审'),tr('Remaining slots','剩余名额')]:r===10?[tr('Disputed sample','争议样本'),tr('Estimate?','能外推吗？')]:[tr('North','北校区'),tr('South','南校区')]
  label(names[j],x+122,63)
  if(r===5||r===6){
   box(x+44,88,155,87,color)
   label(j?tr('RETURN TICKET','退回单'):tr('BLUE SLIP','蓝单'),x+121,111,16,paper)
   for(let l=0;l<3;l++){
    const y=131+l*12
    line(x+66,y,x+177-l*12,y,paper)
    if(Math.floor(scan*3)===l)line(x+66,y,x+66+(111-l*12)*(scan*3-l),y,gold,4)
   }
  }else if(r===10&&j)label('?',x+122,128,56+2*pulse,gold)
  else{
   const a=r===9?(j?24-slots:slots):data[j*2],n=r===9?24:data[j*2+1]
   const cols=n>24?10:n===24?8:4,rows=Math.ceil(n/cols)
   const index=Math.floor(scan*n)
   dot(x+37+index%cols*170/(cols-1),86+Math.floor(index/cols)*78/(rows-1),n>24?6:12,gold)
   for(let i=0;i<n;i++){
    dot(x+37+i%cols*170/(cols-1),86+Math.floor(i/cols)*78/(rows-1),n>24?3.7:8,i<a?(r===9&&j&&a<3?red:color):'#dfe7f2')
   }
   label(a+' / '+n,x+122,183,13,ink)
  }
 }
 if(r===3){
  line(144,239,496,239,'#d0dbea',10)
  line(144,239,144+slots*352/60,239,accent,10)
  dot(144+slots*352/60,239,10,gold)
  label(slots+tr(' points',' 个百分点'),320,280,22)
 }else if(r===9){
  for(let j=0;j<24;j++)box(81+j*20,232,16,30,j<slots?blue:gold,3)
  label(slots*5+' + '+(24-slots)*5+' min',320,287,18)
 }else{
  const n=items.length,w=588/n
  items.forEach((s,i)=>{
   const x=26+w*i,y=231-(focus===i?6+pulse*3:0)
   box(x,y,w-7,61,lit(i)?accent:'#dbe6f8',9)
   dot(x+w/2-4,y+16,10,focus===i?gold:paper)
   label(kind==='pair'&&lit(i)?String.fromCharCode(65+v[i]):kind==='order'&&lit(i)?v.indexOf(i)+1:i+1,x+w/2-4,y+16,12)
   label(s,x+w/2-4,y+42,13,lit(i)?paper:ink,w-20)
  })
 }
 ctx.restore()
}

