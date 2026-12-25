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
 const titles=[['Observation desk','现场观察'],['Reservation policy','预留规则'],['Divided table','隔板桌'],['Prototype bench','标牌原型'],['Sound trial','声音测试'],['Library signs','馆内标牌'],['Test script','测试话术'],['Trial order','展示顺序'],['Lunch blocks','午间区组'],['Exit report','离场报告']]
 head(...titles[r-1])
 box(22,52,417,211,'#f5dfbd',14)
 for(let i=0;i<11;i++)line(34+35*i,53,34+35*i,262,'#ead0a7',1)
 const person=(x,y,c)=>{dot(x,y,13,c);dot(x,y-6,9,'#ffcd98');dot(x,y-9,7,ink)}
 const table=(x,y,n,seated,divider=false)=>{
 box(x+2,y+6,n*52+14,67,'#cdac89');box(x,y,n*52+14,67,white,9)
 for(let i=0;i<n*2;i++){
 if(n===5&&i===9)continue
 let a=x+33+(i%n)*52,b=y+(i<n?-13:80)
 box(a-17,b-12,34,24,'#b2c6de',8)
 if(i<seated)person(a,b,tones[i%4])
 else if(r!==3&&x<200&&i<9){box(a-8,b-11,16,17,ink,3);box(a-11,b-6,22,14,i%2?blue:green,4);line(a-6,b,a+6,b,white,1)}
 if(i<n){box(a-13,y+12,24,16,mist,3);line(a-9,y+17,a+4,y+17,blue);box(a-12,y+43,24,14,i%2?rose:paper,3);if(divider&&i>0)box(a-27,y+4,4,59,blue,2)}
 }}
 if(r===3){table(36,120,4,3);box(263,76,165,154,paper);for(let i=0;i<8;i++){let x=294+i%4*35,y=110+Math.floor(i/4)*58;box(x-14,y-16,28,31,mist);if(i<v[0])person(x,y+pulse,blue);if(i%4)line(x-18,y-22,x-18,y+22,ink)}text(v[0]+' / 8',344,213,15,ink,'center')}
 else if(r===9){for(let i=0;i<2;i++){let y=100+i*100;box(38,y-32,382,68,white);text(i?z('Tue','周二'):z('Mon','周一'),53,y,14,ink);for(let j=0;j<2;j++){let sign=v[0]===2?i===j:i===0,x=111+j*150;box(x,y-23,135,32,sign?blue:green);text(sign?z('Sign','有标牌'):z('No sign','无标牌'),x+67,y-7,14,white,'center');for(let m=0;m<(i?v[0]===1?11:8:4);m++)dot(x+11+m*11,y+21+2*pulse,4,ink)}}}
 else if(r===8){for(let i=0;i<4;i++){let y=82+i*49;person(56,y,tones[i]);let sign=i<v[0];for(let j=0;j<2;j++){let x=94+j*157,here=j?!sign:sign;box(x,y-16,140,32,here?blue:green);text(here?z('Sign','标牌'):z('Table','桌子'),x+70,y,14,white,'center');if(!j)dot(x+148,y+pulse*8,3,ink)}}}
 else{
 table(34,125,5,0)
 let dy=r===5&&v[0]===0?10:0
 box(336,113+dy,67,103,white);for(let i=0;i<3;i++)box(316,122+i*33+dy,18,24,'#9ab2ce')
 box(343,69,52,32,ink);box(351,60,36,19,white);box(350,88,37,12+4*pulse,mist)
 if(r===5&&v[0]!==1)for(let i=0;i<3;i++)dot(323-15*i,84,3+pulse,red)
 for(let i=0;i<8;i++)box(50+i*14,64,11,27+(i%3)*3,tones[i%4],2)
 if([2,4,6,7].includes(r)){box(202,61,118,37,pen);text(r===6?[z('ALCOVE','阅读角'),'←','2F','B1–9'][Math.max(0,f)]:'B1–B9',261,80,15,white,'center')}
 let n=r===10?9:6;for(let i=0;i<n;i++)dot(55+30*i+3*pulse,248,5,red)
 person(402-35*(t%2),241,green)
 }
 box(455,52,164,211,white,15)
 let captions=[['Noon','午间'],['Held','预留'],['Occupied','就座'],['Trial','试验'],['Printer','打印机'],['Signs','标牌'],['Prompts','引导语'],['Sign first','标牌优先'],['Days','天数'],['Left','离开']]
 text(z(...captions[r-1]),537,84,15,ink,'center')
 const label=['12 / 40','9 / 12',v[0]+' / 8',model.complete?'✓':'1 → 4',v[0]===1?'A ↔ B':'A + B',v.filter(i=>i>=0).length+' / 4',v.length+' / 4',v[0]+' / 4','2','9 / 20'][r-1]
 text(label,537,126,27,pen,'center')
 for(let i=0;i<4;i++){let y=162+20*i;dot(481,y,5,active(i)?pen:mist);box(497,y-4,50+15*i,8,active(i)?green:mist,4)}
 rail();ctx.restore()
}
