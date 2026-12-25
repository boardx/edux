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
 head(...[['Caption desk','字幕工作台'],['Quality check','质量检查'],['Price sheet','报价单'],['Audio meter','音频计量'],['Unit margin','单位贡献'],['Break-even','保本点'],['Billable extras','超额计费'],['Negative margin','负贡献'],['Safety margin','安全边际'],['Buyer ceiling','预算上限']][r-1])
 box(21,52,598,208,'#dfe7fa',13)
 box(33,64,355,182,ink,12)
 const progress=(t*.12)%1
 if(r===1||r===2||r===4){
 box(47,77,327,95,'#253c67');for(let i=0;i<62;i++){
 let a=5+Math.abs(Math.sin(i*.36)*Math.cos(i*.16))*50
 box(55+5*i,121-a/2,3,a,i<progress*62?gold:'#698fcc',2)
 }
 line(55+progress*310,78,55+progress*310,171,white,2)
 for(let i=0;i<4;i++)box(53+i*79,184,68,9,active(i)?green:'#5375a9',3)
 if(r===4){box(54,216,305,8,'#698fcc');box(54,216,Math.max(1,305*v[0]/720),8,gold);line(206,208,206,231,white)}
 else text(r===1?(active(0)?z('[alarm]','[警报声]'):z('… missing cue','… 缺少声音提示')):z('Order','次序')+'  '+v.map(i=>'ABCD'[i]).join('  '),208,218,16,white,'center')
 }else if(r===6||r===8||r===9){
 const margin=r===6?2.1:r===8?-.3:3.3
 const q=r===6?v[0]:r===8?Math.floor((1+Math.sin(t*.8))*100):120
 const h=x=>191-x*(r===9?.165:.26)
 for(let i=0;i<=4;i++)line(61,94+i*30,357,94+i*30,'#405780',1)
 line(62,h(330),356,h(330),gold)
 text(z('Overhead','固定成本')+' $330',65,91,12,gold)
 line(62,h(0),62+294*Math.min(1,.15+t*.7),h(200*margin*Math.min(1,.15+t*.7)),margin<0?red:'#42d5ae',3)
 dot(62+q*1.47,h(q*margin),6+pulse,white)
 text(q+' × $'+margin.toFixed(2),64,230,13,white)
 }else{
 const amounts=r===3?[330,5,.5,24]:r===5?[5,.5,1.2,3.3]:r===7?[520,524,600,840]:[678,690,700,726]
 const axis=r===3?[z('Fixed','固定费'),z('Price','售价'),z('Audio','转写'),z('Hourly','时薪')]:r===5?[z('Price','售价'),z('Audio','转写'),z('Labor','人工'),z('Left','剩余')]:r===7?['99','101','120','180']:['6 min',z('Quote','报价'),z('Cap','上限'),'7 min']
 let max=Math.max(...amounts)
 for(let i=0;i<4;i++){const x=60+81*i,hi=Math.max(6,103*amounts[i]/max)*(.4+.6*Math.min(1,t/1.25));box(x,211-hi,48,hi,active(i)?gold:['#7597ff','#35bea4','#ff8357','#beb1ff'][i])
 text('$'+amounts[i],x+24,195-hi,14,white,'center');text(axis[i],x+24,228,13,white,'center')}
 }
 box(403,63,199,186,white,7)
 text(z('Echo Desk','字幕复核'),424,86,15,ink)
 for(let i=0;i<13;i++)dot(414+14.6*i,246,4,'#dfe7fa')
 for(let i=0;i<4;i++){let y=110+i*13;box(423,y,91-i*9,5,active(i)?pen:mist);box(542,y,38,5,active(i)?green:mist)}
 line(423,169,579,169,mist,2)
 if([3,5,7,10].includes(r))box(420,104+(Math.floor(t)%4)*13,160*(t%1)+1,3,gold,2)
 let amount=r===4?v[0]+' min':r===6?'$'+(v[0]*2.1-330).toFixed(2):r===8?'−$0.30':r===9?v.map(i=>'ABCD'[i]).join(' '):r===10?'$690':r===5?['$4.50','$3.80','$3.30'][v[0]]||'$ ?':v.filter(x=>x>=0).length+' / '+model.items.length
 text(amount,502,195,23,r===6&&v[0]*2.1<330||r===8?red:pen,'center')
 text(r===6?z('Monthly net','每月净额'):r===4?z('Audio duration','音频时长'):z('Review','复核'),502,223,12,ink,'center')
 rail();ctx.restore()
}
