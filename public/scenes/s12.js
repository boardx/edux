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
  // Search conveyor, paging rack and live result fiches
  box(0,0,640,320,'#e2f3ed',0)
  box(12,15,616,285,white,15)
  box(29,31,580,51,ink)
  const tags=['TITLE','OR','AND','A + C','REVIEW','12 ↔ 01','01 – 12','A + B','LOG','Δ ID']
  const zhTags=['标题','或','且','A + C','筛选','12 ↔ 01','01 – 12','A + B','日志','编号变化']
  dot(56,52,13,white);dot(56,52,9,ink);line(66,62,75,71,white,4)
  const beam=36+((t*98)%542)
  box(beam,77,20,4,gold,2)
  label(choose(tags[r-1],zhTags[r-1]),136,57,16,gold,100)
  label(items[focus]||choose('Research index','研究索引'),391,57,17,white,375)
  if(k==='tune'){
    if(r===4){
      for(let i=0;i<100;i++){
        const x=55+(i%20)*18,y=115+Math.floor(i/20)*26
        dot(x,y,7,i<value?active:'#dfe9f4')
      }
      label(value+'%',499,175,37,ink)
      label(choose('Eligible hits','合格命中'),222,257,16)
    }else{
      for(let i=0;i<12;i++){
        const x=49+(i%6)*92,y=108+Math.floor(i/6)*82
        box(x,y,81,66,i<value?active:'#e3edee')
        label(i+1,x+40,y+32,22,i<value?white:ink)
      }
      label(choose('Selected count','所选数量')+'  '+value,318,275,15)
    }
  }else{
    const n=items.length
    for(let j=0;j<n;j++){
      const id=k==='order'?(v[j]??j):j
      const on=k==='order'?j<v.length:pick(j)
      const x=37+j*(567/n),width=548/n,y=116+(focus===id?bob-9:0)
      const col=on?active:'#b4d7df'
      box(x+4,y+6,width,111,'#d7e0e5',6)
      box(x,y,width,111,col,6)
      box(x+7,y+8,width-14,95,'#fff9e9',4)
      label(r===6?(j===0?'12':j===1?'03':'01'):String(id+1).padStart(2,'0'),x+width/2,y+32,22,ink)
      for(let a=0;a<3;a++)box(x+16,y+54+12*a,width-33-(a%2)*12,5,col,2)
      const mid=x+width/2
      if(k==='pair'&&on){
        const tx=68+v[j]*152
        line(mid,y+105,tx,270,active,2);dot(tx,270,12,active);label(String.fromCharCode(65+v[j]),tx,270,13,white)
      }else {
        line(mid,234,mid,266,on?active:'#c7dade',3)
        dot(mid,234+(on?(t*23)%31:2),5,on?green:gold)
      }
    }
    if(k!=='pair')box(45,269,552,9,complete?green:ink,4)
  }
  c.restore()
}

