export function draw(ctx, model) {
  const { time:t, round:r, zh, values:v, focus, kind:k, complete, error, items } = model
  const c=ctx, ink='#10244c', blue='#214ed4', gold='#ffbe48', green='#0b8d77', red='#ff7454', white='#ffffff'
  const choose=(en,cn)=>zh?cn:en
  const box=(x,y,w,h,color,radius=8)=>{ c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,radius);c.fill() }
  const dot=(x,y,d,color)=>{ c.fillStyle=color;c.beginPath();c.arc(x,y,d,0,Math.PI*2);c.fill() }
  const line=(x,y,X,Y,color,w=2)=>{ c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke() }
  const label=(s,x,y,size=16,color=ink,max=250)=>{ c.fillStyle=color;c.font='600 '+size+'px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y,max) }
  const pick=i=>k==='pair'?v[i]>=0:k==='order'?v.includes(i):v.includes(i)
  const active=error?red:complete?green:blue
  const value=v[0]??model.range?.[2]??0
  const bob=Math.sin(t*2.7)*3
  c.save()
  c.lineCap='round'
  // A press stamps a different event proof at each stage.
  box(0,0,640,320,'#f6eddf',0)
  const tags=['35','A','B','C','35','D / E','D · E','G / H','X / Y','F G H']
  const accents=[blue,green,red,blue,green,red,blue,green,red,blue]
  const x=87
  box(0,272,640,48,'#eccdaa',0)
  box(30,31,257,237,'#f9b751',23)
  box(38,22,240,235,ink,20)
  box(59,50,199,130,'#d8eeff',9)
  label(tags[r-1],158,88,31,ink)
  const n=k==='tune'?value:items.length
  for(let i=0;i<6;i++)box(75+29*i,119,24,30,i<(k==='tune'?Math.round(value/model.range[1]*6):v.filter(j=>j>=0).length)?active:white,4)
  box(x,210,143,14,'#344969')
  for(let i=0;i<3;i++)dot(92+35*i,195,6,[red,gold,green][i])
  for(let i=0;i<4;i++){
    const shift=(i+t*.6)%4
    dot(278+shift*13,166+Math.sin(shift*2)*4,4,accents[r-1])
  }
  box(322,22,284,267,'#d2b797',10)
  box(316,17,284,267,white,10)
  box(334,33,248,39,accents[r-1])
  label(choose('EVENT PROOF','活动校样')+'  '+tags[r-1],458,53,16,white)
  if(k==='tune'){
    const budget=r===5?35:30,used=r===5?23+value:6*value
    const cells=r===5?49:60,cols=r===5?7:10
    for(let i=0;i<cells;i++){
      const color=i>=used?'#e1e8f0':i>=budget?red:r===5&&i<23?blue:green
      box(337+(i%cols)*240/cols,86+Math.floor(i/cols)*20,235/cols-3,14,color,3)
    }
    label(used+' / '+budget,458,252,22,used>budget?red:green)
  }else{
    const m=items.length
    for(let i=0;i<m;i++){
      const id=k==='order'?(v[i]??i):i,y=89+i*151/m
      const on=k==='order'?i<v.length:pick(id)
      box(333,y,245,145/m-4,on?'#d6f4ec':'#eef1f5',5)
      dot(349,y+66/m,8,on?active:'#9aaac1')
      label(k==='pair'&&on?String.fromCharCode(65+v[i]):id+1,349,y+66/m,11,white)
      label(items[id],470,y+66/m,14,ink,204)
      if(focus===id)line(337,y+132/m,567,y+132/m,gold,3)
    }
    const cx=focus>=0?354+focus*37:529
    box(cx-14,242+bob,36,20,active,5);dot(cx+4,239+bob,8,ink)
    label(complete?choose('Checked','已复核'):choose('Draft','草稿'),385,260,14,ink)
  }
  c.restore()
}

