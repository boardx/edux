// Two bus stops act as the live legend for a research graphic.
export function draw(c,m){
 const {round:r,values:v,zh,time:t}=m,ink='#10244c',blue='#214ed4',gold='#ffbe48',teal='#0b8d77',red='#ff7454'
 const box=(x,y,w,h,k,d=6)=>{c.fillStyle=k;c.beginPath();c.roundRect(x,y,w,h,d);c.fill()}
 const txt=(s,x,y,n=17,k=ink)=>{c.font='bold '+n+'px system-ui';c.fillStyle=k;c.fillText(s,x,y)}
 const speeds=v.filter(x=>x>=0).length,base=r===3?v[0]??8:0
 c.save();c.textAlign='left'
 box(0,0,640,320,'#e6f3ff',0)
 for(let i=0;i<15;i++){const y=181-24*Math.cos(i*5);box(i*44,y,41,110,'#c9deef',3);for(let j=0;j<3;j++)box(i*44+7+j*10,y+8,5,10,'#f6fbff')}
 box(0,265,640,55,'#506582',0)
 for(let i=0;i<10;i++)box(72*i-t*28%72,295,38,4,'#dbeafe',2)
 const topics=['08:00','Δ %','%','A ⇄ B','08:00 × 5','A / B','[ min, max ]','ALT','Dock','DATA']
 box(18,14,604,184,'#ffffff',16)
 txt(topics[r-1],40,46,20)
 txt((zh?'站台':'BAY')+'   /   '+String(r).padStart(2,'0'),484,45,17,blue)
 const check=m.complete?teal:m.error?red:gold
 for(let i=0;i<10;i++)box(185+i*25,29,20,7,i===r-1?check:i<r?blue:'#e2eafd')
 const mono=r===6,colors=mono?['#5d6d80','#5d6d80']:[blue,teal]
 if(r===9){
  const all=v[0]===1
  for(const [i,n] of [13,15,17,26,19].entries()){
   const x=72+101*i,h=3*n
   box(x,155-h,53,h,i===3?teal:blue,4)
   txt(n,x+15,146-h)
   txt((zh?'第 ':'Day ')+(i+1)+(zh?' 天':''),x,177,15)
   if(all||i===3){
    const shade=all||v[0]===0?red:gold
    box(x+57,151-h,31,23,shade)
    for(let j=0;j<3;j++)box(x+64+7*j,155-h+Math.sin(t*4+j)*2,3,12,ink)
   }
  }
 }else for(let i=0;i<2;i++){
  const y=72+53*i,k=colors[i]
  if(!mono||v.includes(0)||v.includes(2))txt(i?'Dock':'Hill',39,y+19,18)
  else txt('?',55,y+19,18)
  if(r===7){
   const lo=i?13:9,hi=i?20:15,x=n=>131+(n-8)*31
   box(x(lo),y,31*(hi-lo),25,k)
   txt(lo,x(lo)-26,y+19);txt(hi,x(hi)+6,y+19)
   box(x(v[0]??18)-2,60,4,103,red)
  }else{
   const p=[2,3,8].includes(r),n=p?[10,25][i]:[50,90][i]
   const w=(n-base)/(p?30-base:110)*406
   box(124,y,406,25,'#f0f4fa')
   box(124,y,w,25,k)
   if(mono&&v.includes(2)&&i===1)for(let j=6;j<w-5;j+=13)box(124+j,y+3,5,19,'#fff',1)
   if(m.focus===i||m.complete)box(124,y+28,w,3,gold,1)
   txt(n+(p?'%':''),134+w,y+20,19)
   if(r===3&&i===0)txt(base+'%',111,182,15,red)
  }
 }
 if(r===7)txt((v[0]??18)+'',125+((v[0]??18)-8)*31,184,16,ink)
 else if(r!==3&&r!==9)txt(zh?([2,8].includes(r)?'失败率':'未上车人次'):([2,8].includes(r)?'Failure rate':'Failed attempts'),124,179,15)
 if(m.kind==='order'||m.kind==='pair'){
  const symbols={2:['−','Σ','≈','÷'],4:['↗','▤','▥'],8:['ALT','%','REF'],10:['✓','↑','A','90']}[r]
  v.forEach((item,i)=>{
   const x=320+62*i
   box(x,162,52,27,item<0?'#e2eafd':m.focus===item?gold:'#d6e3ff')
   txt(item<0?'?':symbols[item],x+9,181,15)
  })
 }
 if(r===1||r===5){
  m.items.forEach((_,i)=>{const x=375+i*43,on=v.includes(i);box(x,162,33,27,on?check:'#e2eafd');txt(String.fromCharCode(65+i),x+10,181,15)})
 }
 for(let i=0;i<2;i++){
  const x=20+i*310+Math.min(speeds,5)*5+Math.sin(t*1.6+i)*3,k=colors[i]
  box(x,219,151,52,k,10)
  for(let j=0;j<5;j++)box(x+7+j*28,224,23,19,'#e5fbff',3)
  box(x+6,248,125,5,gold,2);box(x+138,250,9,8,'#fff')
  for(const j of [22,113]){box(x+j,259,24,24,ink,12);box(x+j+7,266,10,10,'#fff',5)}
  for(let j=0;j<(i?6:4);j++){const u=x+174+j*16,b=232+Math.sin(t*3+j)*2;box(u,b,11,11,'#bf774d',6);box(u-1,b+12,13,18,j%2?red:gold)}
 }
 if(r===9)for(let j=0;j<28;j++)box(357+(j*53)%255,199+(j*31+t*68)%55,2,8,'#4688e4',1)
 c.restore()
}
