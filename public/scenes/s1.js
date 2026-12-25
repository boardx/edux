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
  box(0,0,640,320,'#fff4d7',0)
  // North Quay dispatch office, with a changing venue and queue.
  const signs=['STUDIO B','WHO DECIDES?','W1','EDIT','PHONE','PRIVACY','B → C','Δ ENROLLMENT','ACCESS','Q8']
  const signsZh=['B 工作室','谁来决定？','W1','编辑','电话','隐私','B → C','入学差异','参与','Q8']
  box(24,17,592,227,'#bcdfee',19)
  for(const [x,y] of [[76,68],[300,44],[515,94]]){
    const dx=8*Math.sin(t*.4+x)
    dot(x+dx,y,15,white);dot(x+19+dx,y+2,10,white);box(x-17+dx,y,49,11,white)
  }
  for(let i=0;i<6;i++){
    const x=25+i*99, y=118+(i%3)*10
    box(x,y,96,90,['#86bbc9','#73a8bf'][i%2],2)
    for(let j=0;j<4;j++)box(x+8+j*23,y+9,12,23,'#d8eff3',2)
  }
  box(0,189,640,131,'#ffbd72',0);box(0,225,640,95,'#ffe4bd',0)
  box(441,26,155,44,ink);label(choose(signs[r-1],signsZh[r-1]),518,48,16,white,140)
  // Headset and desk agent
  box(95,123,103,79,blue,36);dot(144,93+bob,41,ink);dot(150,102+bob,33,'#eea978')
  box(115,64+bob,63,21,ink,10);dot(159,102+bob,3,ink);dot(175,102+bob,3,ink)
  dot(123,104+bob,13,gold);line(125,111+bob,149,121+bob,ink,3);dot(150,121+bob,4,ink)
  box(39,154,102,59,ink);box(47,162,86,42,'#c8f0ec')
  label(r===10?'Q8':r===7?'14:40':'AI',90,183,19)
  box(130,206,55,7,ink)
  if(k==='tune'){
    const slots=r===5?28:60, cols=r===5?4:10
    const n=r===5?4*value:value
    const X=r===5?300:251, step=r===5?45:30
    box(215,76,378,138,white,14)
    for(let i=0;i<slots;i++){
      const x=X+(i%cols)*step,y=89+Math.floor(i/cols)*(r===5?18:21)
      dot(x,y,i<n?6:4,i<n?(i>=14&&r===5?gold:green):'#ccdcea')
    }
    label(r===5?choose(n+' call slots',n+' 个电话名额'):choose(n+' of 1,000', '1,000 人中的 '+n+' 人'),397,248,22)
    box(100,280,440,10,white);if(value>0)box(100,280,440*value/model.range[1],10,active)
  }else{
    const ordered=k==='order'?v:[]
    const slots=items.length
    for(let i=0;i<slots;i++){
      const id=k==='order'?(ordered[i]??i):i
      const on=k==='order'?ordered[i]!=null:pick(i)
      const x=235+91*i, y=110+(focus===id?bob-11:0)
      box(x,y+5,69,91,'#acc1d1');box(x,y,69,91,white)
      box(x+6,y+7,57,24,on?active:ink)
      label((r===10?'Q':'')+(id+1),x+34,y+19,15,white)
      for(let j=0;j<3;j++)box(x+10,y+40+9*j,47-6*j,r===6?5:3,r===6?ink:'#b7c8d9')
      if(on){dot(x+34,y+74,10,active);label(k==='pair'?String.fromCharCode(65+v[i]):complete?'✓':'•',x+34,y+73,14,white)}
      if(focus===id){line(188,169,x+31,y+71,gold,3);const u=t%1;dot(188+(x-157)*u,169+(y-98)*u,5,blue)}
    }
    const chosen=focus>=0?items[focus]:null
    box(46,241,548,51,white,13)
    label(chosen||choose('Student services · North Quay','北码头学院 · 学生服务台'),320,267,19,active,515)
  }
  c.restore()
}

