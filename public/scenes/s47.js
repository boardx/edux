export function draw(ctx,model){
 const {round:r,time:t,zh,values:v,kind:k,focus:f,range}=model
 const blue='#214ed4',ink='#10244c',gold='#ffbe48',green='#0b8d77',red='#ff7454',white='#fff',mist='#dce8f8',mint='#d0f1e5',paper='#fff4d8',rose='#ffe4da'
 const pulse=Math.sin(t*2),z=(a,b)=>zh?b:a
 const active=i=>k==='pair'?v[i]>=0:k==='tune'?i<v[0]:k==='order'?model.complete||f===i:v.includes(i)
 const pen=model.complete?green:model.error?red:blue
 const box=(x,y,w,h,c,d=6)=>{ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,d);ctx.fill()}
 const dot=(x,y,q,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,q,0,Math.PI*2);ctx.fill()}
 const line=(a,b,x,y,c,w=2)=>{ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(x,y);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}
 const text=(s,x,y,size=14,c=ink,align='left')=>{ctx.fillStyle=c;ctx.font='600 '+size+'px system-ui,sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y)}
 const tones=[blue,green,red,'#7656be',ink]
 const head=(en,cn)=>{text(z(en,cn),24,26,16);for(let j=0;j<10;j++)box(404+j*21,21,j===r-1?18:13,8,j<r?pen:'#c7d7e7',4)}
 const rail=()=>{let n=k==='tune'?10:model.items.length;const w=556/n
 for(let i=0;i<n;i++){let on=k==='tune'?(v[0]-range[0])/(range[1]-range[0])*10>i:active(i)
 const x=41+i*w,y=280-(f===(k==='order'?v[i]:i)?3+2*pulse:0)
 if(k==='order'){const index=v[i]??i;on=active(index);box(x,y,w-5,24,on?pen:'#d4e2ef',9);const label=model.items[index]||'';let short=label.length>(zh?8:16)?label.slice(0,zh?7:15)+'…':label;text(short,x+w/2-3,y+12,12,on?white:ink,'center');continue}
 box(x,y,w-5,24,on?pen:'#d4e2ef',9)
 if(k!=='tune')text(String.fromCharCode(65+i)+(on&&k==='pair'?' → '+(1+v[i]):''),x+w/2-3,y+12,13,on?white:ink,'center')
 }}
 ctx.save();ctx.lineCap='round';box(0,0,640,320,'#f0f7ff',0)
 head(...[['Preferences','兴趣偏好'],['Visitors and staff','访客与工作人员'],['Independent trials','独立试做'],['Booth coverage','摊位覆盖'],['Reserve shift','替补值班'],['Sample evidence','样本证据'],['Peer retest','同伴复测'],['Career conversation','职业交流'],['Practice budget','练习时间'],['Four milestones','四个里程碑']][r-1])
 box(23,52,594,212,'#d4eaf9',18)
 box(24,155,592,107,'#c2ebce',16)
 const cloud=(a,b)=>{box(a,b,52,15,white,8);dot(a+26,b-2,12,white)}
 cloud(38+6*pulse,76);cloud(303-9*pulse,78)
 dot(226,78,16,gold)
 const person=(x,y,color,letter)=>{
 box(x-10,y-7,20,25,color,6)
 dot(x,y-13,10,'#f3b887');dot(x,y-18,8,ink)
 if(letter)text(letter,x,y+6,11,white,'center')
 }
 for(let i=0;i<3;i++){
 let x=39+i*122,a=[blue,red,green][i]
 box(x+4,115,102,70,'#fff8e8');box(x+9,122,7,66,ink);box(x+94,122,7,66,ink)
 for(let j=0;j<7;j++)box(x+16*j,96,16,33,j%2?white:a,5)
 box(x+4,161,102,35,a,7)
 text([z('Art','艺术'),z('Food','美食'),z('Books','图书')][i],x+55,178,14,white,'center')
 if(i===0){for(let j=0;j<3;j++){line(x+28+j*8,159,x+24+j*11,143,tones[j],3);dot(x+24+j*11,141,3,tones[j])}}
 if(i===1){for(let j=0;j<3;j++){dot(x+28+j*10,155,5,j===1?green:gold);dot(x+30+j*10,149,2,green)}}
 if(i===2)for(let j=0;j<3;j++)box(x+19,143+j*6,32,5,tones[j],2)
 let changed=r===5&&v[0]===0
 if(r!==4||v[0]>i+3)if(i!==2||r!==5||changed)person(x+78,143+pulse,tones[i],i===2&&changed?'G':'DEF'[i])
 }
 if(r===9||r===10){
 for(let i=0;i<4;i++){
 const x=36+i*92,on=r===9?Math.min(1,Math.max(0,(v[0]-24*i)/24)):active(v[i])?1:0
 box(x,207,85,42,white);text(z('W','第')+(i+1)+(zh?'周':'')+(r===10?' · '+('ABCD'[v[i]]||'–'):''),x+43,220,12,ink,'center')
 box(x+7,234,71,8,mist);box(x+7,234,Math.max(.1,71*on),8,pen)
 }}
 else{for(let i=0;i<4;i++){let x=51+82*i+18*Math.sin(t*.8+i),y=228+5*Math.sin(t*2+i);person(x,y,active(i)?gold:tones[i],'')}}
 box(416,62,189,190,white,12)
 if(r===4||r===5){
 text(z('Shift grid','排班表'),510,85,16,ink,'center')
 for(let j=0;j<2;j++){
 text((j+10)+':00',428,126+j*42,12)
 for(let i=0;i<3;i++){let n=3*j+i,staffed=r===4?v[0]>n:n!==5||v[0]===0
 box(470+42*i,109+42*j,37,34,staffed?green:rose)
 text(staffed?(r===5&&n===5?'G':'ABCDEF'[n]):'–',488+42*i,126+j*42,15,staffed?white:red,'center')
 }}
 text(r===4?v[0]+' × 1h':v[0]===0?'F → G':'F → ?',510,220,19,pen,'center')
 }else if(r===9||r===10){
 let n=r===9?v[0]:24*(Math.max(0,v.indexOf(f))+1)
 for(let i=0;i<12;i++){let a=Math.PI*i/6;dot(510+Math.sin(a)*55,139-Math.cos(a)*55,3,mist)}
 line(510,139,510+Math.sin(n*Math.PI/30)*43,139-Math.cos(n*Math.PI/30)*43,pen,4)
 dot(510,139,5,ink);text(r===9?n+' min':v.map(i=>'ABCD'[i]).join(' → '),510,224,16,pen,'center')
 }else{
 const arr={1:['Time','Repeat','Joy','Errors'],2:['Art','10:00','F','40'],3:['AI','Audit','Plan','Test'],6:['8 min','2','4 / 5','?'],7:['12 min','AI','Hint','Watch'],8:['7 min','11 min','AI','?']}[r]
 const cn={1:['用时','再做','愉悦','错误'],2:['艺术','10:00','F','40'],3:['AI','核查','预测','试做'],6:['8分钟','2','4 / 5','?'],7:['12分钟','AI','提示','观察'],8:['7分钟','11分钟','AI','?']}[r]
 for(let i=0;i<4;i++){let j=k==='order'?(v[i]??i):i,y=92+42*i;box(428,y-16,165,32,active(j)?mint:mist);dot(448,y,6,active(j)?green:tones[j]);text(z(arr[j],cn[j]),464,y,14,ink);if(active(j))line(567,y,577,y,pen,4)}
 }
 rail();ctx.restore()
}
