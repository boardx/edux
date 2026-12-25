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
 const labels=[['Pilot shortlist','试点候选'],['Approved inputs','许可输入'],['Weekly visits','每周人次'],['Growth check','增长核验'],['Review clock','复核计时'],['Discovery call','需求访谈'],['Workflow floor','工时下限'],['Compare trials','对照试验'],['Quality gates','质量门槛'],['Purchase order','采购订单']]
 head(...labels[r-1])
 box(21,53,599,212,'#dbe6f3',16)
 const chart=(x,y,w,names,amounts,scale,unit)=>{
 for(let i=0;i<names.length;i++){
 let off=y+i*40,lit=active(i)
 text(names[i],x,off,13,ink);box(x+103,off-8,w,17,mist)
 let length=Math.max(3,w*amounts[i]/scale)
 box(x+103,off-8,length*(.4+.6*Math.min(1,t/1.25)),17,lit?pen:tones[i],6);dot(x+101+length*(.4+.6*Math.min(1,t/1.25)),off,lit?5+pulse:3,white);text(amounts[i]+unit,x+116+w,off,13,ink)
 }}
 box(32,63,387,191,white,12)
 if(r===3||r===4){
 let points=r===3?[40,55,60,65]:[120,132,120*(1+v[0]/100)]
 for(let i=0;i<points.length;i++){let x=84+82*i,h=points[i]*(r===3?1.75:.8)*(.4+.6*Math.min(1,t/1.25));box(x,217-h,51,h,tones[i],7);text(Math.round(points[i]*10)/10,x+26,202-h,14,ink,'center');text((r===3?[z('Talks 1','讲座1'),z('Talks 2','讲座2'),z('Workshop 1','工坊1'),z('Workshop 2','工坊2')]:[z('Before','之前'),z('After','之后'),z('Model','模型')])[i],x+25,234,12,ink,'center')}
 if(r===4)line(58,111.4,392,111.4,green,2)}
 else if(r===1)chart(47,110,191,[z('Mentors','导师'),z('Events','活动'),z('Chess','棋社')],[150,90,20],150,'m')
 else if(r===6||r===7){
 chart(47,90,191,[z('Reconcile','核对'),z('Layout','排版'),z('Draft','起草'),z('Approval','审批')],[45,20,r===7?0:10,15],45,'m')
 if(r===7){box(48,234,350,8,mist);box(48,234,Math.max(1,350*v[0]/90),8,pen);line(359,230,359,246,red)}}
 else if(r===9){for(let i=0;i<4;i++){let y=92+39*i;if(Math.floor(t*1.5)%4===i)box(41,y-16,355,32,paper);text('ABCD'[i],56,y,15,ink);for(let j=0;j<2;j++){let a=[[74,72],[67,69],[75,76],[80,60]][i][j];box(92+j*127,y-12,115,24,a>75?rose:mint);text(a+' min',147+j*127,y,14,ink,'center')}dot(371,y,active(i)?10+pulse:6,i%2?red:green)}}
 else{const words=({2:[z('Talks','讲座'),'ID',z('Labs','工作坊'),z('Names','姓名')],5:[z('Check','核对'),z('Approve','审批'),z('Start','开始'),z('Repair','纠错')],8:[z('Old','旧版'),z('Template','模板'),z('Both','两者'),'AI'],10:[z('Order','订单'),z('Passed','通过'),z('Review','审阅'),z('Quote','报价')]})[r]
 for(let i=0;i<4;i++){let j=k==='order'?(v[i]??i):i,x=45+i*93,y=90+(active(j)?-5+pulse*2:3);box(x,y,80,130,active(j)?mint:mist);box(x+9,y+15,62,10,active(j)?pen:tones[j]);for(let j=0;j<4;j++)box(x+9,y+37+j*11,53-(j%2)*16,5,white);text(words[j],x+40,y+103,12,ink,'center');if(active(j))dot(x+66,y+9,8,gold);if(i===Math.floor(t)%4)box(x+6,y+34+51*(t%1),68,3,blue,2)}
 }
 box(432,63,177,191,ink,13)
 let value=k==='order'?v.map(i=>'ABCD'[i]).join(' '):r===4?v[0]+'%':r===7?v[0]+'m':k==='branch'?v.length?'ABC'[v[0]]:'?':v.filter(x=>x>=0).length+' / '+model.items.length
 let ratio=k==='tune'?v[0]/range[1]:v.filter(x=>x>=0).length/model.items.length
 for(let j=0;j<32;j++){let a=Math.PI*(.75+1.5*j/31);dot(520+Math.cos(a)*60,151+Math.sin(a)*60,3.7,j<ratio*32?gold:'#445a80')}
 const a=Math.PI*(.75+1.5*ratio*Math.min(1,t/1.4));dot(520+Math.cos(a)*60,151+Math.sin(a)*60,6,white)
 text(value,520,157,24,white,'center')
 text(r===7?z('Proposed time','提议耗时'):r===4?z('Your estimate','你的估算'):z('Your review','当前审核'),520,227,13,white,'center')
 rail();ctx.restore()
}
