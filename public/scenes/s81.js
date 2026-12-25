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
 // The night shift. The clock measures the start of the handoff in round three.
 const start=r===3?v[0]:0
 const minutes=r===3?420+start:[0,1380,430,0,545,1320,450,540,480,540,600][r]
 const hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
 box(0,0,640,320,'#e2ecfb',0)
 box(0,236,640,84,'#b6cef0',0)
 for(let i=0;i<18;i++){
  const x=8+i*36,h=35+(i*47)%96
  box(x,236-h,34,h,'#c7daf2',2)
  for(let j=0;j<h-20;j+=17)box(x+8,246-h+j,17,8,'#e8f1fb',1)
 }
 box(38,62,214,194,'#b1c9e0',22)
 box(38,55,214,194,paper,22)
 dot(145,135,67,ink);dot(145,135,61,'#f8fbff')
 for(let j=0;j<60;j++){
  const a=Math.PI*j/30
  dot(145+54*Math.sin(a),135-54*Math.cos(a),j%5?1:2.6,j%5?'#acc5ed':ink)
 }
 const hand=(a,len,color,w)=>line(145,135,145+Math.sin(a)*len,135-Math.cos(a)*len,color,w)
 hand(minutes*Math.PI/360,32,ink,6)
 hand(minutes*Math.PI/30,46,blue,4)
 hand(t,50,red,1.5)
 dot(145,135,6,gold)
 label(hm(minutes),145,222,22)
 box(285,30,324,215,ink,18)
 box(296,41,302,181,'#eff7ff',12)
 box(402,245,90,25,blue)
 box(370,262,154,11,ink)
 const titles=[['Trial log','试答记录'],['Applicant files','申请档案'],['Finish by 08:00','最迟 08:00 完成'],['Incident trail','事件记录'],['Portal closes 08:00','系统 08:00 关闭'],['Test prompts','测试提问'],['Desk routing','分派岗位'],['Review slots','复核名额'],['Staff survey','员工问卷'],['Release checklist','重启清单']]
 label(tr(...titles[r-1]),447,65,17)
 if(r===3){
  const x=319+start*2.8
  box(319,103,252,28,'#dce5ff')
  box(x,103,56,28,blue)
  box(x+56,103,28,28,start>30?red:green)
  line(487,88,487,145,ink)
  label('07:00',335,156,13);label('08:00',487,156,13)
  label(hm(minutes)+' → '+hm(minutes+30),447,190,20,accent)
 }else if(r===8){
  for(let i=0;i<10;i++){
   const x=345+i%5*51,y=105+Math.floor(i/5)*42
   dot(x,y,16,i<v[0]?blue:gold)
   label(i+1,x,y,13,i<v[0]?paper:ink)
  }
  label(v[0]+' + '+(10-v[0])+' = 10',446,193,19)
 }else{
  const n=items.length,h=124/n
  for(let i=0;i<n;i++){
   const y=82+i*h
   box(310,y,274,h-4,lit(i)?accent:paper,6)
   const token=kind==='order'&&lit(i)?v.indexOf(i)+1:kind==='pair'&&lit(i)?String.fromCharCode(65+v[i]):i+1
   dot(327,y+h/2-2,focus===i?10+pulse:9,focus===i?gold:'#c4d6ff')
   label(token,327,y+h/2-2,11)
   label(items[i],463,y+h/2-2,14,lit(i)?paper:ink,231)
  }
 }
 for(let i=0;i<10;i++)box(47+i*55,291,48,7,i===r-1?accent:i<r?green:paper,3)
 ctx.restore()
}

