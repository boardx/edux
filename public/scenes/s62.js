// A ticket scanner feeds a mass ledger. The scale reacts to the submitted gram reading.
export function draw(c,m){
 const {round:r,time:t,zh,values:v,kind:k,focus:f,items}=m
 const ink='#10244c',teal='#0b8d77',blue='#214ed4',red='#ff7454',gold='#ffbe48'
 const box=(x,y,w,h,a,b=6)=>{c.fillStyle=a;c.beginPath();c.roundRect(x,y,w,h,b);c.fill()}
 const txt=(s,x,y,n=17,a=ink,w=165)=>{c.fillStyle=a;c.font='bold '+n+'px system-ui';c.fillText(s,x,y,w)}
 const head=zh?['收票','查重','校秤','缺失值','换算','复核','抽检','小计','交接','重放']:['Intake','Retries','Scale','Missing','Split','Review','Inspect','Subtotal','Export','Replay']
 const active=m.complete?teal:m.error?red:blue
 const tape=['A–F','B × 2','A · 1.2 kg','0 / NaN','F · 0.5 kg','8OO g','500–800 g','A–F','7 / 2','D · 450 g'][r-1]
 const tune=k==='tune',read=tune?v[0]??m.range[2]:v.filter(i=>i>=0).length
 const frac=read/(tune?m.range[1]:items.length)
 c.save();c.textAlign='center';box(0,0,640,320,'#e2f3f4',0)
 for(let j=0;j<8;j++)for(let i=0;i<18;i++)box(i*39,j*43,2,2,'#bbdbde')
 box(18,14,604,44,'#fff',15)
 txt('EX 62  /  '+String(r).padStart(2,'0'),91,43,17,blue)
 txt(head[r-1],310,43,20)
 txt(tape,527,43,20,teal)
 box(0,264,640,56,ink,0)
 for(let j=0;j<21;j++)box(j*36+t*42%36-36,281,28,13,'#577896')
 const steps=r===5?(zh?['倍率','核对','复制','相乘','拆分']:['Unit','Check','Copy','×','Split']):(zh?['签核','重放','重算','复制','补 D']:['Sign','Replay','Sum','Copy','Fix D'])
 const data=tune?(r===3?['A · 1.2 kg']:['A · 1200','B · 800','C · 0','D · 450','E · ?','F · 500']):k==='order'?v.map(i=>steps[i]):items
 const stride=344/data.length
 data.forEach((s,i)=>{
  const chosen=k==='pair'?v[i]>=0:!tune&&v.includes(i),number=k==='pair'?v[i]+1:i+1
  const x=14+i*stride,y=149-(f===i?25:chosen?12:0),w=stride-7
  box(x,y,w,250-y,'#a1c5ca',8)
  box(x,y-4,w,250-y,'#fff',8)
  box(x,y-4,w,12,chosen?active:gold)
  txt(k==='branch'?String.fromCharCode(65+i):s,x+w/2,y+34,18,ink,w-6)
  if(!tune)txt(chosen?(k==='pair'||k==='order'?number:'✓'):'–',x+w/2,y+68,23,active)
  for(let j=0;j<8;j++)box(x+w/2-17+j*4,228,1+(i+j)%3,10,ink,0)
 })
 box(7,89,358,8,blue,5)
 const scan=16+334*(1+Math.sin(1.3*t))/2
 box(scan-9,82,22,23,ink,6);box(scan,103,3,149,'#ff745488',1)
 box(383,82,227,184,'#396074',19);box(390,76,213,178,'#fff',17)
 for(let i=0;i<=16;i++){
  const a=Math.PI*i/16
  box(494-81*Math.cos(a),167-68*Math.sin(a),5,i%4?5:10,i/16<=frac?active:'#c0d7df',2)
 }
 c.save();c.translate(497,171);c.rotate(frac*Math.PI);box(-65,-3,66,6,red,3);c.restore()
 box(487,161,20,20,ink,10);box(410,191,174,45,ink,10)
 txt(tune?read*50+' g':read+' / '+items.length,497,222,24,'#fff')
 if(tune){
  txt(read+' × 50 g',497,140,16,ink)
  for(let i=0;i<read;i++)box(22+(i%20)*16,300-Math.floor(i/20)*8,13,6,gold,2)
 }
 c.restore()
}
