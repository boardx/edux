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
  // A movable inspection loupe traces each claim to its record.
  box(0,0,640,320,'#dce9f0',0)
  const names=['A + B','A1 / B2','DOI','12 / 20','P. 8','TABLE 9','Δ ?','C → B','18 / 40','SLIDE']
  box(48,33,351,268,'#90a6bb',9);box(43,27,351,268,white,9)
  box(72,16,84,34,green,7);label(names[r-1],114,33,14,white)
  for(let i=0;i<6;i++){
    const y=81+32*i
    label(String(i+1).padStart(2,'0'),71,y,12,'#687b8f')
    box(96,y-9,247,18,i===focus?'#ffde85':'#e2eaf1',4)
    box(98,y-6,132+(i*41+r*13)%94,12,i===focus?gold:'#c4d5e3',4)
  }
  if(k==='tune'){
    if(r===4){
      box(67,58,307,219,white)
      for(let i=0;i<20;i++){
        const x=100+56*(i%5),y=110+42*Math.floor(i/5)
        dot(x,y,Math.floor(t*4)%20===i?19:14,i<12?green:'#d2dce9');dot(x,y,6,white)
      }
      label(choose('20 replies','20 份回复'),222,73,18)
      box(442,214,152,12,white);if(value)box(442,214,152*value/100,12,active)
      label(value+'%',518,136,42,active)
      label(choose('Selected share','所选占比'),518,183)
    }else{
      // The interval is enlarged to make the difference readable. Positions
      // carry the values, with no nonzero-baseline bars to imply a ratio.
      box(59,60,370,218,white)
      const scoreX=score=>165+(score-70)*28
      for(let score=70;score<=78;score+=2){
        const x=scoreX(score)
        line(x,72,x,235,'#dce4ee',2)
        label(String(score),x,253,17)
      }
      const series=zh?['对照组','干预组','复算']:['Control','Tutoring','Recheck']
      for(const [i,score] of [71.92,75.16,71.92+value/100].entries()){
        const y=100+60*i,x=scoreX(score),tone=[ink,green,active][i]
        line(165,y,389,y,'#bac9dd',1.3)
        label(series[i],111,y,16,tone,88)
        if(i===2)dot(x,y,13+2*Math.sin(t*4),'#fee9b5')
        dot(x,y,8,tone)
        label(score.toFixed(3),x,y-20,17,tone)
      }
      label('+'+(value/100).toFixed(2),514,125,40,active)
      label(choose('score points','分'),514,172,17)
    }
  }else{
    const idx=focus>=0?focus:Math.floor(t*.5)%items.length
    const x=220+25*Math.sin(t*1.5),y=81+idx*32+bob
    line(x+28,y+28,x+78,y+71,ink,18)
    dot(x,y,47,active);dot(x,y,40,'#eefaff')
    label(k==='pair'&&pick(idx)?String.fromCharCode(65+v[idx]):names[r-1],x,y,16,ink,74)
    for(let i=0;i<items.length;i++){
      const id=k==='order'?(v[i]??i):i
      const yy=32+i*51
      box(408,yy,209,42,(k==='order'?i<v.length:pick(i))?active:white,10)
      label(items[id],512,yy+21,15,(k==='order'?i<v.length:pick(i))?white:ink,185)
    }
  }
  dot(605,293,9,complete?green:error?red:gold)
  c.restore()
}

