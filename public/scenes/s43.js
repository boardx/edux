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
  // Flow branches show nested sets. The active gate changes as each hint is tried.
  box(0,0,640,320,'#f8f3e1',0)
  const total=r<4?80:r<9?120:150
  const gate=focus<0?0:focus
  const population=[total,Math.round(total*(r<4?.5:r<9?.6:.4))]
  const centers=[[86,148],[265,89],[265,214],[486,56],[486,156]]
  const branches=[[0,1],[0,2],[1,3],[1,4]]
  const colors=[blue,gold,green,red]
  for(let i=0;i<branches.length;i++){
    const [a,b]=branches[i], [x,y]=centers[a],[x2,y2]=centers[b]
    const activePath=k==='tune'||pick(i)
    const col=activePath?colors[i]:'#c3c9c1'
    line(x,y,x2,y2,col,i===gate?10:6)
    for(let j=0;j<3;j++){
      const v0=(t*.25+j/3)%1
      dot(x+(x2-x)*v0,y+(y2-y)*v0,activePath?5:3,activePath?white:gold)
    }
  }
  const titles=[choose('Invited','受邀'),choose('Registered','报名'),choose('No sign-up','未报名'),choose('Attended','出席'),choose('Absent','缺席')]
  for(const [i,[x,y]] of centers.entries()){
    const fill=i===0?ink:colors[i-1]
    box(x-57,y-26,114,56,fill,13)
    label(titles[i],x,y-12,13,i===0||i===1||i===3?white:ink,106)
    const level=k==='pair'&&v[i-1]>=0?String.fromCharCode(65+v[i-1]):'?'
    const str=i===0?population[0]:i===1&&r===6?'60%':k==='tune'&&i===3?(r===3?value:value+'%'):level
    label(str,x,y+12,19,i===0||i===1||i===3?white:ink)
  }
  if(k==='tune'){
    const cap=r===3?80:100
    box(366,207,245,49,white)
    for(let j=0;j<cap;j++) {
      const col=j%20,row=Math.floor(j/20)
      dot(378+col*11.6,216+row*8,3,j<value?active:'#d1d7d0')
    }
    label(choose(r===3?'Trial headcount':'Share of all invitations',r===3?'试算到场人数':'占全部受邀者比例'),483,281,16)
  }else{
    const hints=['A','A · 1','A · 2','B · 1','B · 2','B · 3','B · 4','B · 5','C','+ 7']
    box(31,26,119,40,white);label(hints[r-1],90,46,20,ink)
    const n=items.length
    for(let j=0;j<n;j++){
      const id=k==='order'?(v[j]??j):j
      const on=k==='order'?j<v.length:pick(j)
      const X=376+j*46,Y=216+(focus===id?bob-5:0)
      box(X,Y,39,33,on?active:white,6)
      label(k==='pair'&&on?String.fromCharCode(65+v[id]):id+1,X+20,Y+17,14,on?white:ink)
    }
    box(26,266,588,42,white)
    label(items[focus]||choose('Think before opening a hint','先独立思考，再打开提示'),320,287,16,active,551)
  }
  c.restore()
}

