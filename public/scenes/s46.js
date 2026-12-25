// One gate counts entries, the other station counts loans.
export function draw(g,m){
 const {zh,time:t,round:r,values:v,count:n}=m
 const ink='#10244c',blue='#214ed4',green='#0b8d77',yellow='#ffbe48',red='#ff7454',white='#fffdf5'
 const box=(x,y,w,h,c,r=0)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 const label=(text,x,y,size=18,c=ink)=>{g.font='bold '+size+'px system-ui';g.fillStyle=c;g.fillText(text,x,y)}
 const tune=m.kind==='tune',first=r<3,corrected=r>=6
 const loans=first?40:30,entries=first||corrected?60:90,rate=tune?v[0]:Math.round(30*loans/entries)
 box(0,0,640,320,'#dcecf7')
 dot(259,77,49,'#ffcf70')
 for(let i=0;i<6;i++)box(8+i*61,130-i%3*22,54,100,'#c2d9ef',7)
 box(0,217,640,103,'#f4e8cd')
 box(31,90,323,130,white)
 box(21,78,343,17,ink,4)
 g.fillStyle=blue;g.beginPath();g.moveTo(11,78);g.lineTo(193,19);g.lineTo(374,78);g.fill()
 label(zh?'中央图书馆':'LIBRARY',138,68,20,white)
 for(let i=0;i<4;i++){
  const x=45+i*74
  if(v.includes(i)&&!tune)box(x-4,100,69,118,yellow,5)
  box(x,105,61,109,ink,4)
  for(let j=0;j<24;j++){
   const h=11+((j*13+i*3)%9)
   box(x+4+j%6*9,131+24*Math.floor(j/6)-h,7,h,[yellow,green,red,white,blue][(j+i)%5],1)
  }
 }
 for(let i=0;i<7;i++){
  const x=((i*66+t*(tune?20+rate:32+n*4)+(m.focus+1)*6)%456)-61
  const y=204+Math.sin(t*6+i)*3-(i===m.focus?13:0)
  box(x,239,12,31,ink,3);box(x+19,239,12,31,ink,3)
  box(x-6,y-7,41,52,[red,green,blue][i%3],14)
  dot(x+14,y-17,17,'#e3a46d');box(x-5,y-36,38,16,ink,7)
  if(i%3===0)box(x+15,y+10,27,17,white,3)
 }
 for(const x of [89,258]){
  box(x,230,31,52,ink,5);box(x+5,235,21,8,Math.sin(t*5)>0?green:yellow,3)
  box(x-20,281,70,6,blue,3)
 }
 label(zh?'门禁记录':'Gate',64,309,17);label(zh?'借书台':'Desk',242,309,17)
 box(382,12,246,295,white,18)
 label((zh?'第 '+(first?1:2)+' 周':'Week '+(first?1:2))+(corrected?(zh?' · 已去重':' · corrected'):''),402,47,20)
 ;[[zh?'进馆':'Visits',entries,blue],[zh?'借阅':'Loans',loans,green],[zh?'每 30 次':'Per 30',rate,m.error?red:yellow]].forEach(([name,value,color],i)=>{
  const y=86+i*70
  label(name,402,y);label(String(value),571,y,21)
  box(402,y+12,205,15,'#e4ebfa',8)
  box(402,y+12,205*value/(i===2?40:90),15,color,8)
 })
 for(let i=0;i<10;i++)box(402+21*i,277,15,7,i<r?(m.complete?green:blue):'#dbe2fa',4)
}
