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
 head(...[['Intake lanes','收件流程'],['Source note','投稿原件'],['Date check','日期核实'],['Queue routes','队列分派'],['Duplicate keys','查重键'],['Evidence gaps','证据缺口'],['Review roles','审核角色'],['Corrections','更正记录'],['Named decisions','实名审批'],['Change history','变更历史']][r-1])
 const sheets=[
 [['A','Open Loom','04 May'],['B','Clay Night','05/06'],['C','Print Club','11 May'],['D','Open Loom','04 May']],
 [['A','Open Loom','04 May'],['A','Hall C','—'],['A','10:00 ?','—'],['A','Noor ?','—']],
 [['B','05/06/27','?'],['1','06 May','?'],['2','05 Jun','?'],['B','Studio B','—']],
 [['A','Open Loom','04 May'],['B','Clay Night','05/06'],['C','Print Club','11 May'],['D','Open Loom','04 May']],
 [['A','Open Loom','Hall C'],['D','Open Loom','Hall C'],['E','open loom','hall c'],['G','Open Loom','Hall D']],
 [['F','Paper Birds','07/08'],['F','Room 2','—'],['H','Map Lab','31 May'],['H',z('Room ?','场地？'),'—']],
 [['H','Map Lab','?'],['D','Open Loom','Hall C'],['G','Open Loom','Hall D'],['A',z('Unsigned','缺署名'),'—']],
 [['F','Paper Birds','07/08'],['I','Paper Birds','08 Jul'],['•','Ari','?'],['•','Noor','?']],
 [['A',z('Unsigned','缺署名'),'—'],['F','Noor','✓'],['I','F','↗'],['J','G','↗'],['G',z('Review','审核中'),'…']],
 [['F','Paper Birds','08 Jul'],['1','Noor','✓'],['2',z('Blank','空白'),'—'],['3',z('Release?','放行？'),'?']]
 ][r-1]
 const stride=sheets.length===5?32:40,step=1.7,phase=t/step,read=Math.floor(phase)%sheets.length
 box(21,51,599,211,'#dceaf8',16)
 box(32,64,268,183,white,12)
 for(let i=0;i<sheets.length;i++){let [id,title,date]=sheets[i],y=76+stride*i
 box(43,y,244,stride-4,read===i?paper:'#f0f4fc')
 dot(63,y+stride/2-2,11,tones[i])
 text(id,63,y+stride/2-2,12,white,'center')
 text(title,85,y+stride/2-2,14);text(date,274,y+stride/2-2,13,ink,'right')
 }
 const rowY=74+stride*(read+.5),x=300+115*(phase%1)
 line(299,rowY,351,rowY,'#94abc6');line(351,rowY,351,156,'#94abc6');line(351,156,419,156,'#94abc6')
 if(x<344){dot(x,rowY,5,blue)}else if(x>358){dot(x,156,5,green)}
 box(325,130,52,52,ink,13);text('AI',351,156,20,white,'center')
 const ay=111+Math.sin(t*3)*4;box(334,ay,34,12,gold,3)
 box(406,64,201,183,white,12)
 const labs=[
 [z('Verify','核查'),z('Receive','收件'),z('Review','审核'),z('Extract','提取')],
 ['Open Loom','10:00','Hall C','04 May','Noor'],
 ['06 May','05 Jun',z('Ask','追问')],
 ['A','B','C','D'],[],['08 Jul','Room 2 • H','Room 2 • F','07 Aug','31 May'],['H','D','G','A'],
 ['I → Ari','Noor','F','08 Jul'],[],[z('Clear','放行'),z('Block','拦截'),'AI']
 ][r-1]
 if(k==='tune'){
 text(r===5?z('Held rows','暂缓行数'):z('Approvals','批准数量'),507,95,14,ink,'center')
 text(v[0]+' / '+range[1],507,145,36,pen,'center')
 for(let i=0;i<range[1];i++)box(428+i*33,192,25,28,active(i)?pen:mist)
 }else{
 let dy=162/labs.length
 for(let i=0;i<labs.length;i++){let j=k==='order'?v[i]??i:i,y=76+dy*i
 box(420,y,173,dy-6,active(j)?mint:mist)
 dot(440,y+dy/2-3,6,active(j)?pen:tones[j]);text(labs[j],455,y+dy/2-3,13)
 text(k==='pair'&&v[i]>=0?'→ '+(v[i]+1):'ABCDE'[j],577,y+dy/2-3,12,ink,'right')
 }}
 rail();ctx.restore()
}
