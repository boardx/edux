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
 head(...[['Tool permissions','工具权限'],['Intake desk','访客咨询'],['Operator reply','操作员回复'],['Microphone capacity','麦克风容量'],['Staff handoff','人工接待'],['Output check','输出检查'],['Daily inventory','每日库存'],['Six trials','六次测试'],['Trial trace','试验记录'],['Stock update','库存更新']][r-1])
 box(20,52,600,210,'#d5e7fb',16);box(34,66,340,181,ink,12)
 const mic=(x,y,c)=>{
 box(x-10,y-30,20,37,c,10);for(let i=0;i<4;i++)line(x-6,y-24+i*6,x+6,y-24+i*6,ink,1.5)
 ctx.strokeStyle=c;ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y-2,16,0,Math.PI);ctx.stroke();line(x,y+14,x,y+27,c,4);line(x-12,y+27,x+12,y+27,c,4)
 }
 const off=r===10||r===7&&f===1,empty=r===7&&f===3
 const kit=(x,w,name,n,c,away,chosen)=>{
 box(x,105,w,123,chosen?gold:'#526888',12);box(x+4,109,w-8,115,'#20375e',9)
 box(x+w/2-21,96,42,12,'#526888');box(x+w/2-13,100,26,7,ink)
 text(name,x+w/2,127,15,white,'center')
 if(away)text(z('Out','已借出'),x+w/2,174,14,red,'center')
 else for(let j=0;j<n;j++)mic(x+w/2+(j-(n-1)/2)*57,173+pulse*1.5,c)
 for(let i=0;i<18;i++){let a=away?2:3+Math.abs(Math.sin(i*.48+t*3))*8;box(x+w/2-44+i*5,214-a/2,3,a,away?'#526888':c,2)}
 }
 text(r===7?[z('Tue','周二'),z('Wed','周三'),z('Tue','周二'),z('Thu','周四')][Math.max(0,f)]:r===10?z('Live • Tuesday','实时 · 周二'):z('Field kits','外录套装'),51,83,13,white)
 kit(49,126,'Reed',1,gold,empty,r===4?v[0]===1:r===6?active(2):r===7?f===0:active(0))
 kit(188,170,'Wave',2,'#68dec8',off||empty,r===4?v[0]===2:r===6?active(0):r===7?f===2:active(1))
 box(389,65,218,182,white,14)
 if(r===4||r===8){
  let n=r===4?5:6
  text(r===4?z('Speakers','说话人数'):z('First moves','首次动作'),499,91,14,ink,'center')
  for(let i=0;i<n;i++){let x=429+i%3*66,y=131+Math.floor(i/3)*46
   let on=i<v[0],color=on?(r===4&&i>=2?red:pen):mist
   if(r===4){box(x-14,y,28,17,color,9);dot(x,y-7,10,color)}
   else{box(x-21,y-16,42,31,color);text('ABCDEF'[i],x,y,13,on?white:ink,'center')}
  }
  text(r===4?v[0]+' / 2':v[0]+' / 6',499,220,22,pen,'center')
 }else if(r===10||r===5){
  text(r===10?z('Print → Live','纸单 → 实时'):z('Three voices','三位说话者'),498,94,15,ink,'center')
  for(let i=0;i<3;i++){let x=438+i*62;dot(x,146,21,active(i)?pen:mist);text('ABC'[i],x,146,14,active(i)?white:ink,'center')}
  box(411,187,175,37,r===5&&active(2)||r===10&&active(1)?mint:paper)
  text(r===10?active(1)?z('Same stock','同步库存'):z('Wave → 0','Wave → 0'):active(2)?z('Staff','转人工'):z('3 > 2','3 > 2'),498,206,15,ink,'center')
 }else{
 const labels={1:[['Hold','锁定'],['Stock','库存'],['Move','变更'],['Mics','话筒']],2:[['Wed','周三'],['Tue • 2','周二 · 2'],['Solo','单人'],['Thu • 3','周四 · 3']],3:[['Row','库存行'],['Advise','推荐'],['Request','查询'],['Check','核对']],6:[['Wave','Wave'],['Two kits','两套'],['Reed','Reed'],['Confirm','确认']],7:[['Tue • 1','周二 · 1'],['Wed • 2','周三 · 2'],['Tue • 2','周二 · 2'],['Thu • 1','周四 · 1']],9:[['Supply','补充'],['Save','保存'],['Audit','审查'],['Ask','追问']]}[r]
 for(let i=0;i<4;i++){let j=k==='order'?v[i]??i:i,y=90+44*i;box(402,y-16,192,32,active(j)?mint:mist);dot(420,y,6,active(j)?pen:tones[j]);text(z(...labels[j]),436,y,13);text(k==='pair'&&v[i]>=0?'→ '+(v[i]+1):'ABCD'[j],569,y,13,ink,'center')}
 }
 rail();ctx.restore()
}
