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
 const names=[['Absent voices','缺少的声音'],['Three accounts','三份陈述'],['Neutral prompts','中性问题'],['Travel probe','出行追问'],['Permission log','许可记录'],['Field notes','访谈笔记'],['Meaning probe','含义追问'],['Theme overlap','主题重合'],['Correction','当事人更正'],['Review desk','复审台']]
 head(...names[r-1])
 const person=(x,y,hair,skin,shirt,lean)=>{
 ctx.save();ctx.translate(x,y+lean);box(-36,15,72,59,shirt,24);box(-9,5,18,27,skin,5)
 dot(0,0,26,hair);box(-20,-16,40,42,skin,16)
 dot(-8,-19,12,hair);dot(5,-20,11,hair);dot(16,-14,9,hair)
 for(let a of [-7,7])dot(a,4,2,ink);line(-3,14,4,14,ink,1.5)
 ctx.restore()}
 box(22,52,596,161,'#dfeaf4',16)
 for(let i=0;i<4;i++){box(32+146*i,61,137,119,i%2?paper:mint,9);box(92+146*i,61,5,119,white)}
 for(let i=0;i<3;i++){const x=91+i*146,lit=active(i)
 person(x,136+2*Math.sin(t*2+i),i===1?'#754a32':ink,['#efba8c','#af744c','#f5cbab'][i],tones[i],lit?3*pulse:0)
 box(x-52,68,104,30,lit?pen:white,12)
 if(Math.floor(t/2)%3===i){for(let b=0;b<3;b++)box(x+34+5*b,119,3,5+Math.abs(11*Math.sin(t*6+b)),pen,2)}
 const label=[[z('Draft','初稿'),z('Bus','班车'),z('Cancel','取消')],[z('Rule?','规定？'),z('Time','时间'),z('Slot','预约')],[z('How?','如何？'),z('Why?','为何？'),z('What?','什么？')]][r===2?1:r===3?2:0][i]
 text(label,x,83,14,lit?white:ink,'center')
 }
 box(22,191,596,72,'#c3a084',12);box(22,187,596,69,'#f7d9b6',12)
 box(458,57,152,188,white,12);box(493,51,82,16,ink,7)
 const val=r===1||r===8?v[0]:k==='pair'?v.filter(i=>i>=0).length:v.length
 text(r===1?z('Unknown','未知'):r===8?z('Unmatched','未匹配'):k==='branch'?z('Choice','选择'):k==='order'?z('Order','次序'):z('Recorded','已记录'),534,89,14,ink,'center')
 text(k==='branch'?(v.length?'ABC'[v[0]]:'?'):k==='order'?v.map(i=>'ABCD'[i]).join(' · '):val+' / '+(r===1?8:r===8?7:model.items.length),534,119,23,pen,'center')
 let count=r===1?8:r===8?7:model.items.length
 for(let i=0;i<count;i++){
 const a=k==='tune'?i<val:active(i),x=476+i%5*24,y=145+Math.floor(i/5)*21
 box(x,y,18,14,a?i>=8&&r===1?red:pen:mist,4)
 if(a)line(x+5,y+7,x+13,y+7,white)
 }
 if(count<8)for(let j=0;j<3;j++)box(476,191+j*13,104-j*14,5,j===f?gold:mist)
 for(let j=0;j<4;j++){let x=44+j*98,idx=k==='order'?(v[j]??j):j,y=195+(f===idx?3*pulse:0);box(x,y,84,49,white,5);box(x,y,8,49,active(idx)?green:tones[idx],4)
 text(r===1?['A','B','C','?'][j]:r===8?'T'+(j+1):['A','B','C','D'][idx],x+16,y+14,12)
 for(let i=0;i<2;i++)box(x+15,y+25+i*9,i?39:56,4,active(idx)?pen:mist)
 }
 if(r===4){const x=144+12*pulse;box(x,207,57,23,gold);for(let a=0;a<3;a++)box(x+5+16*a,210,12,8,ink,1);for(let a of [12,44])dot(x+a,231,5,ink)}
 if(r===5||r===10){const x=57+Math.max(0,v.indexOf(f))*98;line(x+10,232,x+33,198+pulse*3,ink,7);dot(x+10,232,3,gold)}
 if(r===7||r===9)box(164,157,152,29,white,9)
 if(r===7||r===9)text(r===7?z('“any”','“任何”'):z('“I assumed”','“我以为”'),240,172,17,ink,'center')
 rail();ctx.restore()
}
