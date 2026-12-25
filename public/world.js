// All dimensions are in scene units. Furniture is authored in local coordinates,
// then baked down to one mesh per moving assembly with shared vertex colours.
export function createWorld(T,track,id) {
  const group = new T.Group(), pins = [], motion = [], cache = new Map()
  const PI=Math.PI, TAU=2*PI, floor=.32
  const navy=0x193270, ink=0x102452, blue=0x3568e9, royal=0x4749cb, sky=0x70c4ff,
    ice=0xc1e0ff, snow=0xf8fcff, jade=0x15b7ab, mint=0x6ce5ce, leaf=0x6fcc7e,
    gold=0xffb931, butter=0xffdc77, orange=0xf07832, coral=0xff806b,
    plum=0x8872e3, lilac=0xb6a8ff, wood=0xffcf92, oak=0xc98652, aqua=0x68edff
  const accents=[coral,plum,jade,gold,sky]
  const accent=accents[(id-1)%accents.length]
  const solid=new T.MeshStandardMaterial({roughness:.71,metalness:.025,vertexColors:true})

  function transform(parent,x=0,y=0,z=0,ry=0) {
    const object=new T.Group()
    object.position.set(x,y,z)
    object.rotation.y=ry
    parent.add(object)
    return object
  }
  const scene=transform(group)
  function moving(x,y,z,fn) {
    const node=transform(group,x,y,z)
    motion.push((t,done)=>fn(node,t,done))
    return node
  }
  function pin(x,y,z) { pins.push(new T.Vector3(x,y,z)) }
  function geometry(key,make) {
    if (!cache.has(key)) cache.set(key,make())
    return cache.get(key)
  }
  function part(parent,g,color,x,y,z) {
    const node=transform(parent,x,y,z)
    node.shape=g
    node.tint=new T.Color(color)
    return node
  }
  function box(p,x,y,z,w,h,d,c,r=.045) {
    r=Math.min(w*.49,h*.49,d*.49,r)
    const segments=r>=.075?5:r>=.014?3:1
    const geo=geometry([w,h,d,r].join('/'),()=>{
      const g=new T.BoxGeometry(1,1,1,segments,segments,segments)
      const pos=g.attributes.position, normal=g.attributes.normal
      if(segments===1) return g.scale(w,h,d)
      const edge=(n)=>Math.max(0,(Math.abs(n)*segments-0.5)*2/(segments-1))
      for(let i=0;i<pos.count;i++){
        const a=pos.getX(i), b=pos.getY(i), c=pos.getZ(i)
        const e=new T.Vector3(Math.sign(a)*edge(a),Math.sign(b)*edge(b),Math.sign(c)*edge(c)).normalize()
        normal.setXYZ(i,e.x,e.y,e.z)
        pos.setXYZ(i,Math.sign(a)*(w/2-r)+e.x*r,Math.sign(b)*(h/2-r)+e.y*r,Math.sign(c)*(d/2-r)+e.z*r)
      }
      return g
    })
    return part(p,geo,c,x,y,z)
  }
  function orb(p,x,y,z,a,b,d,c) {
    const obj=part(p,geometry('ball',()=>new T.SphereGeometry(1,16,10)),c,x,y,z)
    obj.scale.set(a,b,d)
    return obj
  }
  function tube(p,x,y,z,r,h,c,top=r,sides=24) {
    const obj=part(p,geometry('c'+top/r+':'+sides,()=>new T.CylinderGeometry(top/r,1,1,sides)),c,x,y,z)
    obj.scale.set(r,h,r)
    return obj
  }
  function ring(p,x,y,z,r,a,c) {
    const obj=part(p,geometry('r'+a/r,()=>new T.TorusGeometry(1,a/r,8,36)),c,x,y,z)
    obj.scale.setScalar(r)
    return obj
  }
  function rod(p,a,b,r,c) {
    const from=new T.Vector3(...a), delta=new T.Vector3(...b).sub(from)
    const mid=from.addScaledVector(delta,.5)
    const obj=tube(p,mid.x,mid.y,mid.z,r,delta.length(),c,r,12)
    obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())
    return obj
  }
  function dot(p,x,y,z,r,c) {
    const obj=tube(p,x,y,z,r,.04,c,r,18)
    obj.rotation.x=PI/2
    return obj
  }
  function lines(p,x,y,z,w,n,c=blue) {
    for(let i=0;i<n;i++) box(p,x,y-i*.095,z,w*(1-.16*(i%3)),.042,.025,c,.011)
  }
  function bake(root) {
    root.updateMatrixWorld(true)
    const undo=new T.Matrix4().copy(root.matrixWorld).invert()
    const pos=[],nor=[],col=[],indices=[],v=new T.Vector3()
    root.traverse(obj=>{
      if(!obj.shape) return
      const g=obj.shape, c=obj.tint, m=new T.Matrix4().multiplyMatrices(undo,obj.matrixWorld)
      const nm=new T.Matrix3().getNormalMatrix(m)
      const offset=pos.length/3
      for(let i=0;i<g.attributes.position.count;i++){
        v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m)
        pos.push(v.x,v.y,v.z)
        v.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(nm)
        nor.push(v.x,v.y,v.z)
        col.push(c.r,c.g,c.b)
      }
      for(const idx of g.index.array) indices.push(offset+idx)
    })
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
    g.setAttribute('color',new T.Float32BufferAttribute(col,3))
    g.setIndex(indices)
    const mesh=new T.Mesh(g,solid)
    mesh.castShadow=true
    mesh.receiveShadow=true
    root.clear()
    root.add(mesh)
  }

  // Bevelled display plinth, inset floor and a fine coloured reveal.
  box(scene,0,.132,0,6.92,.264,5.92,royal,.13)
  box(scene,0,.202,0,7,.14,6,sky,.069)
  box(scene,0,.249,0,6.97,.142,5.97,0xe5f1ff,.07)
  for(let i=0;i<3;i++) box(scene,2.43+i*.23,.15,2.986,.13,.052,.024,[aqua,gold,snow][i],.01)

  function plant(parent,x,y,z,s=1,c=snow) {
    const p=transform(parent,x,y,z)
    p.scale.setScalar(s)
    tube(p,0,.225,0,.222,.45,c,.29)
    tube(p,0,.425,0,.312,.1,c)
    tube(p,0,.475,0,.264,.025,oak)
    for(let j=0;j<8;j++){
      const v=transform(p,0,.46,0,j*2.4)
      orb(v,0,.24+.035*j,.16,.108,.325,.071,[jade,leaf,mint,0x27a978][j%4]).rotation.x=.8-j*.08
    }
  }
  function windowAt(p,x,y,z,w,h) {
    box(p,x,y,z,w+.17,h+.19,.14,blue,.065)
    box(p,x,y,z+.08,w,h,.1,sky,.04)
    dot(p,x+w*.2,y+h*.19,z+.15,h*.14,butter)
    for(let i=0;i<3;i++) orb(p,x-w*.32+.18*i,y+.12+(i%2)*.08,z+.142,.17,.125,.04,snow)
    box(p,x,y,z+.17,.086,h,.08,snow)
    box(p,x,y-h*.12,z+.17,w,.075,.08,snow)
    box(p,x,y-h*.52,z+.2,w+.3,.12,.38,snow)
  }
  function book(p,x,y,z,c,w=.57,d=.41,ry=.1) {
    const b=transform(p,x,y,z,ry)
    box(b,0,.073,0,w,.146,d,c,.022)
    box(b,0,.073,.018,w-.029,.085,d-.003,snow,.012)
    box(b,-w*.49,.073,0,.046,.147,d,c,.018)
  }
  function shelf(p,x,y,z,w=2.27,rows=3) {
    const h=.76*rows+.14
    const a=transform(p,x,y,z)
    box(a,0,h/2,-.225,w,h,.12,navy)
    for(const s of [-1,1]) box(a,s*(w-.11)/2,h/2,0,.12,h,.64,blue)
    for(let i=0;i<=rows;i++) box(a,0,.075+.76*i,.02,w,.13,.7,i===rows?wood:ice)
    for(let i=0;i<rows;i++){
      const count=Math.floor((w-.31)/.19)
      for(let j=0;j<count;j++){
        const h=.36+((i*9+j*5+id)%8)*.034, x=(j-(count-1)/2)*.19, y=.141+i*.76
        const c=[coral,sky,lilac,jade,gold,blue,ice][(id+j+3*i)%7]
        box(a,x,y+h/2,.065,.17,h,.38,c,.019)
        box(a,x,y+h*.66,.26,.12,.036,.02,snow,.008)
      }
    }
  }
  function table(parent,x,y,z,w,d,h=1) {
    const p=transform(parent,x,y,z)
    for(const i of [-1,1]) for(const j of [-1,1]) {
      const X=i*(w/2-.16), Z=j*(d/2-.17)
      tube(p,X,(h-.1)/2,Z,.061,h-.1,navy,.076,12)
      tube(p,X,.067,Z,.075,.13,sky,.075,12)
    }
    box(p,0,h-.12,0,w-.06,.18,d-.06,blue,.07)
    box(p,0,h-.061,0,w,.122,d,wood,.06)
    return p
  }
  function chair(parent,x,y,z,ry,c) {
    const p=transform(parent,x,y,z,ry)
    for(const i of [-1,1]) for(const j of [-1,1])
      rod(p,[i*.32,0,j*.31],[i*.245,.51,j*.245],.043,navy)
    box(p,0,.535,0,.78,.16,.76,c,.079)
    for(const s of [-1,1]) box(p,.26*s,.81,-.3,.065,.55,.08,navy)
    box(p,0,1.048,-.307,.79,.41,.137,c,.068)
  }
  function note(p,x,y,z,c,ry=.12) {
    const paper=transform(p,x,y,z,ry)
    box(paper,0,.015,0,.51,.03,.56,c,.012)
    for(let i=0;i<4;i++) box(paper,-.022,.033,-.128+.08*i,.37-.04*(i%3),.012,.033,blue,.005)
  }
  function bulletin(parent,x,y,z,w=2.45,h=1.58) {
    const p=transform(parent,x,y,z)
    box(p,0,0,0,w+.16,h+.16,.17,blue,.082)
    box(p,0,0,.072,w,h,.082,0xadcfff)
    for(const i of [-1,1]) {
      const paper=transform(p,i*w*.217,.05,.134)
      paper.rotation.z=i*.085
      box(paper,0,0,0,w*.333,h*.686,.038,i<0?snow:butter,.017)
      dot(paper,0,h*.286,.038,.048,i<0?coral:royal)
      box(paper,0,.145,.031,w*.208,.105,.025,i<0?sky:orange,.008)
      lines(paper,0,-.04,.032,w*.22,3,navy)
    }
    return p
  }
  function room(c=ice) {
    box(scene,-.052,1.65,-2.86,6.82,2.78,.2,c,.095)
    box(scene,-3.35,1.56,-.85,.2,2.6,4.16,c,.095)
    box(scene,-.052,3.016,-2.86,6.81,.1,.234,blue)
    box(scene,-3.35,2.846,-.82,.235,.1,4.1,blue)
    const left=transform(scene,-3.253,0,-.8,PI/2)
    windowAt(left,0,1.76,0,2.65,1.44)
  }
  function rug(x,z,w,d,c) {
    box(scene,x,floor+.018,z,w,.036,d,c,.017)
    for(let i=0;i<5;i++) box(scene,x-w*.402+i*.16,floor+.04,z+d*.44,.098,.013,.048,ice,.005)
  }

  function repairLab() {
    room()
    rug(.1,.86,4.94,3.46,0x9ebaff)
    // The help desk has a bank of drawers and wall-mounted tools.
    box(scene,-1.63,.87,-2.055,2.98,1.09,1.13,blue,.093)
    for(const i of [-1,1]) for(const j of [0,1]){
      box(scene,-1.63+i*.708,.686+j*.465,-1.472,1.35,.419,.075,sky,.035)
      box(scene,-1.63+i*.708,.76+j*.465,-1.415,.4,.075,.1,snow)
    }
    box(scene,-1.63,1.44,-2.05,3.06,.14,1.29,wood,.068)
    box(scene,-1.64,2.24,-2.7,2.48,1.12,.12,0xa2bdf5)
    for(let i=0;i<7;i++) for(let j=0;j<3;j++)
      dot(scene,-2.63+.328*i,1.91+.3*j,-2.634,.032,blue)
    for(let i=0;i<3;i++){
      const o=transform(scene,-2.34+.69*i,2.17,-2.56)
      o.rotation.z=(1-i)*.34
      tube(o,0,0,0,.049,.67,navy)
      tube(o,0,-.19,0,.092,.34,[coral,plum,jade][i])
      if(i===1) box(o,0,.332,0,.44,.2,.13,snow)
      else ring(o,0,.29,0,.122,.045,snow)
    }
    plant(scene,-2.77,1.51,-1.934,.763,gold)
    book(scene,-.66,1.51,-1.775,lilac)
    book(scene,-.68,1.655,-1.8,coral,.62,.45,-.12)

    // Friendly floating workshop assistant. The mask, antenna and hands move together.
    const x=-1.66,z=.54
    tube(scene,x,.478,z,.736,.24,blue)
    tube(scene,x,.609,z,.666,.058,mint)
    tube(scene,x,.642,z,.541,.04,royal)
    const bot=moving(x,1.465,z,(p,t,done)=>{
      p.position.y=1.465+.062*Math.sin(t*1.86)
      p.rotation.y=.585+.115*Math.sin(t*.77)
      p.rotation.z=.037*Math.sin(t*1.32)+(done[0] ? 0.085 : 0)
    })
    box(bot,0,-.188,0,1.001,.842,.773,snow,.31)
    box(bot,0,-.154,.377,.548,.32,.092,blue)
    for(let i=0;i<3;i++) dot(bot,-.147+.147*i,-.143,.437,.043,[mint,sky,gold][i])
    box(bot,0,.552,0,1.666,1.153,1.156,snow,.321)
    box(bot,0,.56,.487,1.461,.837,.305,ink,.152)
    for(const side of [-1,1]){
      orb(bot,.278*side,.584,.652,.086,.158,.046,aqua)
      orb(bot,.277*side,.654,.689,.035,.04,.016,snow)
      dot(bot,.486*side,.458,.643,.055,plum)
      orb(bot,.82*side,.565,0,.146,.291,.273,blue)
      const arm=transform(bot,side*.544,-.042,0)
      arm.rotation.z=side*(side===1?1.99:.465)
      box(arm,0,-.2,0,.275,.562,.342,blue,.12)
      orb(arm,0,-.445,0,.167,.164,.172,snow)
    }
    tube(bot,0,1.25,0,.032,.292,navy)
    orb(bot,0,1.403,0,.116,.116,.116,gold)
    pin(x,2.74,z)

    table(scene,.879,floor,1.507,3.013,1.415,1.014)
    const tools=transform(scene,.562,1.334,1.536,.11)
    box(tools,0,.268,0,1.39,.524,.802,gold,.085)
    box(tools,0,.361,0,1.42,.065,.82,orange)
    box(tools,0,.503,0,1.41,.24,.824,butter,.085)
    for(const s of [-1,1]){
      box(tools,.369*s,.385,.418,.156,.205,.059,navy)
      box(tools,.238*s,.689,0,.096,.194,.121,navy)
    }
    box(tools,0,.784,0,.575,.119,.117,navy)
    note(scene,1.777,1.334,1.535,snow)
    pin(.562,2.096,1.535)

    const sign=bulletin(scene,1.55,2.065,-2.49,2.181,1.483)
    for(const s of [-1,1]) {
      tube(sign,s*.842,-1.227,0,.073,1.044,blue)
      box(sign,s*.842,-1.68,0,.315,.136,.526,blue)
    }
    pin(1.617,2.666,-2.291)
    plant(scene,2.691,floor,-1.039,1.2,snow)
    chair(scene,2.571,floor,.341,-.52,jade)
  }

  function library() {
    room(0xb9ddff)
    shelf(scene,-1.65,floor,-2.404,2.92)
    shelf(scene,1.375,floor,-2.404,2.92)
    plant(scene,-2.69,2.74,-2.403,.682,gold)
    book(scene,.524,2.74,-2.38,accent)
    book(scene,.54,2.886,-2.38,royal,.64,.41,-.12)
    rug(-.47,.504,4.827,3.733,0xadc5ff)
    table(scene,-1.186,floor,.317,2.971,1.512)
    chair(scene,-1.956,floor,-.734,.19,jade)
    chair(scene,-.49,floor,-.755,-.16,plum)
    chair(scene,-1.959,floor,1.423,PI+.145,blue)
    chair(scene,.285,floor,1.638,.287,blue)
    // Open book and brass reading lamp.
    const volume=transform(scene,-1.517,1.331,.591,.123)
    for(const s of [-1,1]){
      const page=transform(volume,.235*s,.073,0)
      page.rotation.z=.106*s
      box(page,0,-.028,0,.478,.063,.593,coral)
      box(page,0,.017,0,.456,.071,.57,snow)
      for(let i=0;i<4;i++) box(page,-.015,.062,-.166+.094*i,.314-.034*(i%3),.021,.034,sky)
    }
    tube(scene,-2.284,1.359,-.052,.181,.078,navy)
    rod(scene,[-2.284,1.398,-.052],[-2.4,2.05,-.052],.046,blue)
    rod(scene,[-2.4,2.05,-.052],[-1.924,2.23,.023],.046,blue)
    orb(scene,-2.4,2.05,-.052,.085,.085,.085,gold)
    tube(scene,-1.924,2.126,.023,.256,.268,gold,.126)
    orb(scene,-1.924,1.983,.023,.154,.066,.154,butter)
    book(scene,-.485,1.32,.11,blue)
    book(scene,-.52,1.466,.125,jade,.632,.432,-.15)
    pin(-2.168,2.264,.285)

    // A backpack marks an apparently vacant seat.
    const bag=transform(scene,.295,.929,1.667,.558)
    ring(bag,0,.997,-.052,.139,.038,navy)
    for(const s of [-1,1]) box(bag,s*.251,.453,-.24,.124,.712,.16,orange,.055)
    box(bag,0,.493,0,.837,.994,.525,gold,.215)
    box(bag,0,.314,.263,.699,.43,.222,orange,.101)
    box(bag,0,.399,.367,.582,.048,.031,butter)
    box(bag,.136,.366,.394,.066,.118,.03,navy)
    box(bag,0,.698,.271,.306,.165,.035,snow)
    box(bag,0,.705,.293,.194,.042,.018,blue)
    pin(.398,1.754,1.849)

    // A feeder and output tray on a separate mobile printer cabinet.
    const px=2.095,pz=-.199
    const printer=transform(scene,px,floor,pz,.183)
    for(const x of [-.577,.577]) for(const z of [-.422,.422]) orb(printer,x,.088,z,.106,.105,.106,navy)
    box(printer,0,.579,0,1.576,.88,1.279,blue,.087)
    for(let i=0;i<2;i++){
      box(printer,0,.37+i*.395,.626,1.392,.331,.097,ice)
      box(printer,0,.395+i*.395,.69,.448,.069,.072,royal)
    }
    box(printer,0,1.299,0,1.504,.597,1.223,snow,.12)
    box(printer,0,1.517,0,1.558,.221,1.261,royal,.073)
    box(printer,0,1.782,-.059,1.575,.38,1.24,snow,.116)
    box(printer,0,2.006,-.081,1.432,.109,1.121,ice,.053)
    box(printer,0,1.336,.611,1.19,.144,.086,navy)
    box(printer,0,1.223,.804,1.166,.077,.677,blue)
    box(printer,.132,1.778,.57,.445,.187,.044,navy)
    dot(printer,.511,1.77,.572,.059,jade)
    const sheet=moving(px,1.618,pz,(p,t,done)=>{
      const d=.714+(done[2] ? 0.17 : .095*Math.sin(t*1.59))
      p.position.x=px+Math.sin(.183)*d
      p.position.z=pz+Math.cos(.183)*d
      p.rotation.y=.183
    })
    box(sheet,0,0,0,.922,.029,.615,snow)
    for(let j=0;j<3;j++) box(sheet,-.031,.021,.046+j*.073,.56-.05*j,.015,.022,blue)
    pin(px,2.404,pz)
    plant(scene,2.747,floor,1.897,1.1,plum)
    plant(scene,-2.877,floor,2.042,.956,snow)
  }

  function star(p,x,y,z,r,c=butter) {
    for(let i=0;i<2;i++)
      box(p,x,y,z,r*2,.065,.071,c,.025).rotation.z=i*PI/2
  }
  function coin(p,x,y,z) {
    dot(p,x,y,z,.501,orange)
    dot(p,x,y,z+.026,.463,gold)
    ring(p,x,y,z+.054,.39,.028,butter)
    box(p,x,y,z+.055,.235,.303,.091,butter,.042).rotation.z=PI/4
  }
  function parcel(p,x,y,z,w,h,d,c) {
    const o=transform(p,x,y,z)
    box(o,0,h/2,0,w,h,d,c,.064)
    box(o,0,h/2,0,.139,h+.016,d+.017,butter,.01)
    box(o,-w*.24,h*.58,d/2,.213,.14,.033,snow,.01)
    return o
  }
  function openBook(p,x,y,z,s,c) {
    const b=transform(p,x,y,z,-.048)
    b.scale.setScalar(s)
    for(const i of [-1,1]){
      const page=transform(b,.406*i,.102,0)
      page.rotation.z=i*.135
      box(page,0,0,0,.844,.07,1.122,c)
      box(page,0,.067,0,.765,.12,1.044,snow)
      for(let j=0;j<5;j++)
        box(page,-.045,.138,-.3+.137*j,.522-(j%3)*.055,.017,.047,j===0?jade:sky,.007)
    }
    box(b,.565,.22,.479,.114,.026,.325,gold,.009).rotation.z=.136
    return b
  }
  function tree(x,z,h,c=leaf) {
    const p=transform(scene,x,floor,z)
    p.scale.setScalar(h)
    tube(p,0,.45,0,.086,.89,oak,.069,12)
    orb(p,0,1.055,0,.452,.676,.442,c)
    orb(p,.194,.888,.137,.338,.478,.35,c===leaf?mint:leaf)
  }
  function observatory() {
    // A wall of plotted sky with a hanging model of a ringed planet.
    box(scene,0,1.681,-2.756,6.66,2.793,.247,royal,.12)
    box(scene,0,1.68,-2.654,6.491,2.608,.14,navy,.065)
    const stars=[[-2.78,2.222],[-2.17,1.836],[-1.489,2.436],[-.687,2.195],[.053,2.644],[1.1,2.34],[2.16,1.42],[2.637,1.836]]
    for(const [i,[x,y]] of stars.entries()){
      dot(scene,x,y,-2.55,.069,i%2?sky:snow)
      if(i) rod(scene,[x,y,-2.581],[...stars[i-1],-2.581],.016,sky)
    }
    for(const [x,y,r] of [[-2.77,1.275,.126],[-.88,2.69,.157],[.17,1.566,.108],[2.728,2.536,.177]])
      star(scene,x,y,-2.546,r)
    const planet=moving(.258,2.324,-1.703,(p,t)=>{
      p.position.y=2.324+.079*Math.sin(t*1.34)
      p.rotation.z=.365+.138*Math.sin(t*.738)
    })
    orb(planet,0,0,0,.394,.394,.394,coral)
    ring(planet,0,0,0,.612,.048,butter).rotation.x=1.345

    tube(scene,-1.786,.394,.071,1.162,.14,blue)
    tube(scene,-1.786,.472,.071,1.027,.064,ice)
    for(let j=0;j<3;j++){
      const x=-1.786+Math.cos(j*TAU/3)*.814,z=.071+Math.sin(j*TAU/3)*.814
      rod(scene,[x,.505,z],[-1.786,1.9,.071],.075,navy)
      tube(scene,x,.54,z,.114,.082,gold)
    }
    tube(scene,-1.786,1.901,.071,.257,.243,blue)
    const scope=moving(-1.786,2.17,.071,(p,t,done)=>{
      p.rotation.z=1.063+.055*Math.sin(t*.873)+(done[0] ? 0.107 : 0)
      p.rotation.y=.535
    })
    tube(scope,0,.013,0,.287,1.691,sky,.408)
    tube(scope,0,.844,0,.462,.223,blue)
    tube(scope,0,.958,0,.391,.054,ink)
    tube(scope,0,.989,0,.297,.031,plum)
    tube(scope,0,-.796,0,.328,.126,blue)
    tube(scope,0,-.983,0,.145,.32,navy)
    for(const side of [-1,1]) tube(scope,0,.38*side,0,.378+side*.026,.114,butter)
    orb(scope,.171,1.016,0,.094,.028,.066,snow)
    pin(-2.327,2.882,.408)

    table(scene,.572,floor,1.265,3.347,1.455,.926)
    book(scene,-.257,1.246,1.369,royal,1.184,.949,.067)
    book(scene,-.297,1.392,1.372,coral,1.214,.885,-.092)
    openBook(scene,-.215,1.538,1.343,.895,blue)
    note(scene,1.184,1.25,1.423,snow,-.256)
    pin(-.224,1.926,1.734)

    // A physical magnifier suspended above the reading table.
    const loupe=transform(scene,1.758,.32,-.438,.318)
    tube(loupe,.455,.097,0,.582,.194,blue)
    rod(loupe,[.455,.143,0],[.114,1.25,0],.114,navy)
    rod(loupe,[.368,.496,0],[.154,1.21,0],.16,royal)
    ring(loupe,0,1.911,0,.689,.102,gold)
    dot(loupe,0,1.911,0,.611,sky)
    dot(loupe,-.237,2.14,.036,.107,snow)
    box(loupe,.04,1.973,.033,.269,.077,.033,snow).rotation.z=.62
    plant(scene,2.551,floor,-1.863,1.141,snow)
    plant(scene,-2.5,floor,1.987,.879,jade)
    pin(1.698,2.92,-.475)
  }

  function enterprise() {
    // Launch pad, growing customer signal and a fully stocked market stand.
    rug(0,.03,6.305,4.878,ice)
    const x=-1.945, z=.362
    tube(scene,x,.465,z,1.024,.211,blue)
    tube(scene,x,.615,z,.896,.105,navy)
    tube(scene,x,.673,z,.722,.025,sky)
    const rocket=moving(x,1.852,z,(p,t,done)=>{
      p.position.y=1.852+.063*Math.sin(t*2.18)+(done[0] ? 0.077 : 0)
      p.rotation.y=.648
    })
    tube(rocket,0,0,0,.504,1.292,snow,.469)
    tube(rocket,0,.959,0,.473,.642,coral,.063)
    orb(rocket,0,1.275,0,.064,.06,.064,coral)
    tube(rocket,0,-.527,0,.528,.158,blue)
    tube(rocket,0,-.726,0,.322,.201,navy,.41)
    orb(rocket,0,-.876,0,.172,.246,.172,gold)
    dot(rocket,0,.17,.491,.255,blue)
    ring(rocket,0,.17,.522,.236,.044,royal)
    dot(rocket,0,.17,.55,.181,sky)
    dot(rocket,-.064,.238,.583,.056,snow)
    for(const s of [-1,1]){
      orb(rocket,s*.473,-.472,0,.19,.439,.214,coral).rotation.z=s*.346
      star(scene,x+s*.913,2.458+s*.186,z,.147)
    }
    pin(x,3.113,z)
    for(let i=0;i<5;i++){
      const h=.341+.394*i
      box(scene,-2.469+.568*i,.356+h/2,-1.81,.501,h,.754,[plum,blue,sky,mint,jade][i],.09)
    }
    const shop=transform(scene,1.595,.357,-.921,.107)
    box(shop,0,.472,0,2.456,.946,1.559,blue,.116)
    box(shop,0,.959,0,2.614,.153,1.691,wood,.069)
    box(shop,0,.447,.803,1.787,.455,.087,ice)
    for(let i=0;i<3;i++) star(shop,(i-1)*.443,.445,.867,.129,[orange,jade,blue][i])
    for(const s of [-1,1]) for(const z of [-.599,.611])
      tube(shop,1.081*s,1.683,z,.073,1.424,navy)
    for(let i=0;i<7;i++){
      const x=(i-3)*.415, c=i%2?snow:coral
      box(shop,x,2.494,0,.428,.193,2.002,c,.059).rotation.x=.189
      box(shop,x,2.184,.959,.419,.348,.182,c,.089)
    }
    for(let i=0;i<3;i++)
      parcel(shop,(i-1)*.596,1.035,.251,.498,.34+(i%2)*.173,.482,[sky,plum,jade][i])
    for(let i=0;i<3;i++){
      const count=[2,5,3][i]
      for(let k=0;k<count;k++)
        tube(scene,-.257+.702*i,.412+k*.124,1.923-(i%2)*.286,.36,.118,k%2?gold:butter)
    }
    const token=moving(.427,1.587,1.705,(p,t,done)=>{
      p.rotation.y=.587+Math.sin(t*1.612)*.372
      p.position.y=1.587+.06*Math.sin(t*1.873)+(done[1] ? 0.075 : 0)
    })
    coin(token,0,0,0)
    pin(.427,2.086,1.705)
    pin(1.889,2.73,-.06)
    plant(scene,2.596,floor,1.457,1.085,sky)
    plant(scene,-2.746,floor,2.001,.68)
  }

  function garden() {
    // Tiled water court and an asymmetric bonsai canopy.
    box(scene,-.379,.369,-.049,5.744,.093,5.027,0x72d3e9,.045)
    for(const [x,z,s] of [[-1.65,.03,1.267],[.584,1.585,1.194],[1.803,-1.334,1.133],[-1.698,1.628,.442],[-1.116,2.066,.282]]){
      tube(scene,x,.431,z,s,.182,0x96b3e1,s,30)
      tube(scene,x,.536,z,s*.951,.06,ice,s*.951,30)
    }
    for(const [x,z,s] of [[-2.783,.985,.192],[.42,-1.531,.252],[1.154,.334,.15],[-1.694,-1.568,.181]]){
      tube(scene,x,.443,z,s,.028,jade)
      ring(scene,x,.429,z,s+.071,.012,snow).rotation.x=PI/2
      orb(scene,x,.491,z,.064,.077,.072,coral)
    }
    const tree=transform(scene,-1.859,.565,-.134)
    tube(tree,0,.155,0,.616,.31,royal,.803)
    tube(tree,0,.326,0,.826,.115,blue)
    tube(tree,0,.387,0,.738,.037,jade)
    rod(tree,[0,.333,0],[.159,.913,.076],.153,oak)
    rod(tree,[.159,.913,.076],[-.189,1.587,0],.116,oak)
    rod(tree,[-.189,1.579,0],[.114,2.037,-.088],.091,oak)
    rod(tree,[.118,.921,.067],[.727,1.388,-.022],.086,oak)
    rod(tree,[-.079,1.215,0],[-.657,1.404,.226],.101,oak)
    for(const [x,y,z,r,c] of [[-.627,1.568,.149,.619,jade],[.692,1.434,-.045,.612,leaf],[.097,2.118,-.076,.82,jade],[-.241,2.357,.008,.523,leaf]]){
      orb(tree,x,y,z,r,r*.556,r*.794,c)
      orb(tree,x+r*.415,y+r*.185,z+r*.187,r*.566,r*.422,r*.562,c)
    }
    for(const [x,y,z] of [[-.53,1.695,.567],[.671,1.669,.286],[.519,2.328,.344],[-.4,2.467,.41]])
      orb(tree,x,y,z,.073,.073,.073,butter)
    pin(-1.778,2.989,.096)
    const journal=transform(scene,.614,.562,1.557,.435)
    tube(journal,0,.193,0,.464,.386,blue,.392)
    tube(journal,0,.459,0,1.07,.162,wood,1.07,38)
    openBook(journal,0,.562,.02,.937,royal)
    rod(journal,[.735,.654,.312],[.759,.651,-.477],.047,orange)
    pin(.704,1.388,1.752)
    const glass=transform(scene,1.784,.565,-1.316,.191)
    for(const y of [.11,2.18]) {
      tube(glass,0,y,0,.852,.213,blue)
      tube(glass,0,y+.095,0,.748,.056,royal)
    }
    for(const a of [0,TAU/3,2*TAU/3]){
      const x=.717*Math.cos(a),z=.717*Math.sin(a)
      tube(glass,x,1.143,z,.054,2.127,butter)
      orb(glass,x,2.296,z,.069,.073,.069,gold)
    }
    // Open-frame hourglass leaves the falling grains readable from all angles.
    tube(glass,0,1.664,0,.068,.807,gold,.536)
    tube(glass,0,.513,0,.596,.588,gold,.05)
    for(const a of [PI/2,PI,3*PI/2,0]){
      const x=.596*Math.cos(a),z=.596*Math.sin(a)
      rod(glass,[x,.213,z],[0,1.163,0],.039,sky)
      rod(glass,[x,2.067,z],[0,1.163,0],.039,sky)
    }
    for(let j=0;j<3;j++) {
      const grain=moving(1.784,1.706,-1.316,(p,t)=>{
        p.position.y=1.775-.389*((t*1.136+j/3)%1)
      })
      orb(grain,0,0,0,.032,.056,.032,orange)
    }
    const petal=moving(-.785,1.538,.926,(p,t)=>{
      p.position.x=-.785+.26*Math.sin(t*1.265)
      p.position.y=1.538+.207*Math.cos(t*1.265)
      p.rotation.z=.39+.612*Math.cos(t*1.615)
      p.rotation.y=t*1.433
    })
    for(const s of [-1,1]) orb(petal,s*.083,0,0,.105,.124,.053,s===1?coral:gold).rotation.z=-.465*s
    orb(petal,0,0,0,.031,.125,.031,navy)
    pin(1.784,2.913,-1.316)
    for(let j=0;j<4;j++) orb(scene,2.949,.438,1.683-j*.57,.256,.169,.25,[butter,lilac,sky,snow][j])
  }

  function person(x,z,shirt,skin,hair,ry) {
    const p=transform(scene,x,floor,z,ry)
    tube(p,0,.084,0,.439,.154,royal)
    for(const side of [-1,1]){
      box(p,side*.151,.246,.047,.221,.33,.265,navy,.08)
      box(p,side*.151,.166,.134,.233,.176,.351,snow,.084)
    }
    box(p,0,.719,0,.764,.843,.603,shirt,.242)
    for(const side of [-1,1]){
      const limb=transform(p,.379*side,.898,0)
      limb.rotation.z=side===-1?-1.986:.346
      box(limb,0,-.169,0,.246,.521,.263,shirt,.112)
      orb(limb,0,-.421,0,.114,.138,.126,skin)
    }
    orb(p,0,1.41,.022,.511,.553,.473,skin)
    orb(p,0,1.648,-.077,.554,.408,.492,hair)
    for(const side of [-1,1]){
      orb(p,.162*side,1.41,.476,.039,.069,.027,ink)
      orb(p,.476*side,1.412,.055,.085,.105,.069,skin)
      orb(p,.278*side,1.302,.411,.068,.044,.035,coral)
      orb(p,.296*side,1.741,.285,.217,.159,.119,hair)
    }
    box(p,0,1.249,.478,.13,.04,.021,navy,.01)
    return p
  }
  function meeting() {
    rug(.02,.131,5.96,4.882,ice)
    person(-2.103,.214,blue,wood,navy,.933)
    person(-.802,-1.327,coral,0xbf764d,ink,.35)
    person(1.771,.166,jade,0xffcc9f,oak,-.52)
    const bubble=moving(-1.996,2.932,.225,(p,t,done)=>{
      p.position.y=2.932+.054*Math.sin(t*2)+(done[0] ? 0.116 : 0)
      p.rotation.y=.544
    })
    box(bubble,0,0,0,1.274,.593,.215,blue,.104)
    box(bubble,-.204,-.265,0,.296,.296,.137,blue,.054).rotation.z=.788
    for(let i=-1;i<=1;i++) dot(bubble,i*.245,0,.121,.075,[sky,mint,butter][i+1])
    pin(-2.159,2.272,.431)

    const desk=transform(scene,-.073,.352,.842)
    tube(desk,0,.123,0,.694,.224,navy)
    tube(desk,0,.657,0,.267,1.048,blue,.208)
    tube(desk,0,1.119,0,1.369,.162,royal,1.369,40)
    tube(desk,0,1.213,0,1.399,.147,wood,1.399,40)
    note(desk,-.613,1.291,.332,snow,-.23)
    note(desk,.707,1.291,.321,snow,.516)
    box(desk,0,1.327,-.318,.949,.069,.692,navy)
    box(desk,0,1.67,-.618,.974,.682,.052,navy).rotation.x=-.118
    box(desk,0,1.67,-.582,.892,.583,.046,sky).rotation.x=-.118
    for(let j=0;j<3;j++) dot(desk,-.243+j*.243,1.634,-.532,.087,[snow,coral,jade][j])
    for(let j=0;j<3;j++) box(desk,0,1.375,-.468+j*.109,.642,.019,.073,ice,.008)
    pin(.053,1.716,1.738)
    const board=bulletin(scene,1.342,2.055,-2.054,2.608,1.79)
    for(const s of [-1,1]){
      box(board,s*1.068,-1.314,0,.119,.891,.118,royal)
      box(board,s*1.068,-1.674,0,.282,.099,.705,blue)
    }
    for(let j=0;j<4;j++) box(board,-.981+j*.657,-.686,.134,.451,.229,.044,[jade,coral,plum,snow][j])
    pin(1.657,2.83,-1.971)
    plant(scene,-2.564,floor,-1.983,1.217,gold)
    plant(scene,2.658,floor,1.715,.934,snow)
  }

  function dataCity() {
    // A street section parallel to the back of the diorama.
    box(scene,0,.361,.172,6.93,.081,1.962,navy)
    for(let j=0;j<10;j++) box(scene,-3.012+j*.671,.414,.961,.416,.026,.066,butter)
    for(let i=0;i<4;i++){
      const x=-2.616+i*1.347,rows=[3,5,4,2][i],h=rows*.416+.286
      box(scene,x,.322+h/2,-1.965,1.119,h,1.412,[plum,blue,jade,royal][i],.091)
      box(scene,x,.35+h,-1.965,1.193,.128,1.491,ice)
      for(let j=0;j<rows;j++) for(let k=-1;k<2;k++)
        box(scene,x+.323*k,.637+.409*j,-1.254,.207,.227,.041,(j+2*k)%4===0?butter:sky,.016)
      box(scene,x,.514+h,-1.963,.751,.193,.774,sky)
    }
    tree(2.478,-1.754,1.131)
    const bus=moving(-1.404,.408,.114,(p,t,done)=>{
      p.position.x=-1.404+.216*Math.sin(t*.754)
      p.position.y=.408+.014*Math.sin(t*3.016)+(done[0] ? 0.017 : 0)
    })
    box(bus,0,.778,0,2.751,1.142,1.213,gold,.184)
    box(bus,0,1.362,0,2.592,.176,1.151,snow,.084)
    box(bus,.063,1.471,0,1.265,.1,.737,ice)
    for(const s of [-1,1]){
      for(let i=0;i<4;i++) box(bus,-.943+i*.626,.957,s*.592,.548,.489,.072,navy)
      box(bus,0,.591,s*.604,2.502,.097,.03,blue,.011)
      for(const x of [-.84,.84]) {
        dot(bus,x,.26,s*.592,.261,ink).scale.y=.12
        dot(bus,x,.26,s*.662,.152,snow)
        dot(bus,x,.26,s*.687,.069,sky)
      }
      box(bus,s*1.362,.946,0,.082,.529,.938,navy)
      for(const z of [-.334,.334]) box(bus,s*1.37,.526,z,.066,.156,.184,snow)
    }
    pin(-1.543,1.977,.161)
    const chart=transform(scene,.954,.323,2.034,.151)
    box(chart,0,.089,0,2.578,.168,1.141,snow,.078)
    for(let i=0;i<4;i++){
      const h=[.372,.791,.582,1.172][i]
      box(chart,-.826+.551*i,.173+h/2,.014,.404,h,.678,[sky,blue,plum,jade][i],.082)
    }
    pin(1.206,1.597,2.056)
    const stop=transform(scene,2.275,.32,-.011,.489)
    tube(stop,0,.105,0,.471,.21,blue)
    tube(stop,0,1.222,0,.087,2.271,navy)
    dot(stop,0,2.104,.043,.623,blue).scale.y=.175
    dot(stop,0,2.104,.152,.521,snow)
    box(stop,0,2.124,.196,.581,.52,.086,blue)
    box(stop,0,2.184,.243,.436,.206,.041,sky)
    for(const i of [-1,1]){
      dot(stop,i*.158,1.993,.244,.051,butter)
      box(stop,i*.202,1.848,.202,.082,.155,.051,navy)
    }
    pin(2.346,2.961,.05)
    tree(-2.749,1.987,.941,jade)
  }

  function factory() {
    rug(0,.033,6.317,4.91,0xb0cdff)
    const x=-2.108,z=-.313
    tube(scene,x,.504,z,.914,.292,blue)
    tube(scene,x,.711,z,.728,.13,navy)
    const arm=moving(x,.769,z,(p,t,done)=>{
      p.rotation.y=-.181+.148*Math.sin(t*1.754)-(done[0] ? 0.154 : 0)
    })
    tube(arm,0,.235,0,.428,.47,sky,.347)
    rod(arm,[0,.321,0],[.337,1.916,0],.241,gold)
    rod(arm,[.337,1.916,0],[1.603,1.513,0],.206,butter)
    for(const [x,y] of [[0,.358],[.337,1.916],[1.603,1.513]]){
      dot(arm,x,y,0,.329,blue).scale.y=.52
      dot(arm,x,y,.279,.201,ice)
      dot(arm,x,y,.303,.088,royal)
    }
    for(const s of [-1,1]){
      box(arm,1.603+s*.204,1.036,0,.124,.634,.207,navy).rotation.z=.396*s
      box(arm,1.603+s*.317,.722,0,.17,.182,.22,jade)
    }
    pin(-1.758,2.946,-.06)
    // Conveyor belt, footings and a parcel moving into the scanner.
    for(const i of [-1,1]) for(const k of [-1,1])
      box(scene,.35+2.352*i,.665,1.462+.398*k,.266,.698,.242,blue)
    box(scene,.35,.976,1.462,5.641,.444,1.416,navy,.172)
    for(let j=0;j<15;j++){
      const x=-2.102+j*.35
      const roller=tube(scene,x,1.176,1.462,.134,1.211,sky)
      roller.rotation.x=PI/2
      dot(scene,x,1.006,2.177,.074,ice)
    }
    const pack=moving(.32,1.311,1.46,(p,t,done)=>{
      p.position.x=.32+.311*Math.sin(t*1.154)+(done[1] ? 0.174 : 0)
    })
    parcel(pack,0,0,0,.986,.807,.888,orange)
    pin(.334,2.203,1.523)

    const scanner=transform(scene,1.914,.356,-.959,.297)
    box(scanner,0,.153,0,1.982,.296,1.441,blue,.121)
    for(const s of [-1,1]){
      box(scanner,.744*s,1.256,0,.36,1.964,1.161,royal,.151)
      box(scanner,.744*s,1.35,.568,.131,1.471,.064,sky)
    }
    box(scanner,0,2.178,0,1.971,.515,1.283,snow,.181)
    box(scanner,0,2.19,.625,1.099,.289,.096,navy)
    for(let j=0;j<4;j++) dot(scanner,-.362+j*.241,2.195,.688,.065,[mint,mint,butter,coral][j])
    parcel(scanner,0,.307,0,.747,.532,.628,jade)
    const scan=moving(1.914,1.636,-.959,(p,t)=>{
      p.rotation.y=.297
      p.position.y=1.754+.33*Math.sin(t*2.583)
    })
    box(scan,0,0,0,1.148,.044,.936,aqua)
    pin(2.067,2.797,-.483)
    for(let j=0;j<3;j++) parcel(scene,-1.472+j*.749,.364,-2.055,.7,.406+.197*j,.817,[jade,plum,coral][j])
  }

  function ethics() {
    // A balance with an articulated beam and independently suspended dishes.
    const x=-1.632,z=.074
    tube(scene,x,.454,z,.953,.268,blue)
    tube(scene,x,.638,z,.66,.121,ice)
    tube(scene,x,1.753,z,.151,2.16,navy,.108)
    tube(scene,x,.89,z,.271,.436,gold,.192)
    const tilt=(t,done)=>done[0]?0:.119*Math.sin(t*1.73)
    const beam=moving(x,2.771,z,(p,t,done)=>{
      p.rotation.y=.486
      p.rotation.z=tilt(t,done)
    })
    box(beam,0,0,0,2.363,.165,.186,gold,.073)
    dot(beam,0,0,.017,.243,blue).scale.y=.28
    dot(beam,0,0,.176,.111,butter)
    for(const s of [-1,1]){
      const tray=moving(x,2.771,z,(p,t,done)=>{
        const a=tilt(t,done),offset=s*1.036*Math.cos(a)
        p.position.set(x+offset*Math.cos(.486),2.771+s*1.036*Math.sin(a),z-offset*Math.sin(.486))
      })
      tube(tray,0,-1.023,0,.302,.212,s===-1?jade:coral,.507)
      tube(tray,0,-.904,0,.524,.059,butter)
      for(let i=0;i<3;i++){
        const angle=.252+i*TAU/3
        rod(tray,[0,0,0],[Math.cos(angle)*.501,-.909,Math.sin(angle)*.501],.019,gold)
      }
      orb(tray,0,-.694,0,.196,.196,.196,s===-1?mint:lilac)
    }
    pin(x,3.055,z)
    const desk=transform(scene,.843,floor,1.661,.435)
    box(desk,0,.207,0,1.758,.414,1.406,blue,.167)
    tube(desk,0,.478,0,.621,.168,navy)
    tube(desk,0,.652,0,.544,.228,coral)
    for(const s of [-1,1]) box(desk,s*.127,.777,0,.139,.046,.455,snow)
    pin(.843,1.322,1.661)

    // The shield is cut from two nested, rounded plates.
    const shield=transform(scene,1.703,.322,-1.01,.473)
    tube(shield,0,.159,0,1.032,.305,blue)
    tube(shield,0,.375,0,.89,.149,mint)
    box(shield,0,1.216,0,1.336,1.336,.316,royal,.156).rotation.z=PI/4
    box(shield,0,1.924,0,1.981,1.427,.339,royal,.168)
    box(shield,0,1.267,.164,1.157,1.157,.186,jade,.088).rotation.z=PI/4
    box(shield,0,1.831,.17,1.672,1.304,.187,jade,.09)
    rod(shield,[-.505,1.579,.295],[-.126,1.204,.295],.089,snow)
    rod(shield,[-.126,1.204,.295],[.558,1.961,.295],.089,snow)
    pin(1.865,2.939,-.862)
    plant(scene,.218,floor,-2.151,1.174,snow)
    plant(scene,2.767,floor,.809,1.086,gold)
    book(scene,-1.307,floor,1.894,plum,.923,.734)
    book(scene,-1.307,.466,1.894,coral,.909,.751,-.208)
  }

  function classroom() {
    room()
    rug(0,.536,5.797,3.854,0xb4cbff)
    const x=-1.963,z=.15
    const lectern=transform(scene,x,.357,z,.201)
    box(lectern,0,.108,0,1.505,.214,1.006,royal,.075)
    box(lectern,0,.843,0,1.23,1.403,.767,blue,.083)
    box(lectern,0,1.523,0,1.609,.169,1.049,wood,.083)
    for(let j=-1;j<=1;j++) box(lectern,j*.181,.851,.401,.112,.773,.087,sky)
    openBook(lectern,-.097,1.621,.024,.681,coral)
    rod(lectern,[.611,1.598,-.312],[.611,2.121,-.124],.034,navy)
    orb(lectern,.61,2.133,-.108,.079,.107,.086,navy)
    pin(x,2.497,z)

    table(scene,.823,.356,1.527,3.035,1.467,.83)
    chair(scene,.304,.357,.323,-.098,plum)
    chair(scene,1.721,.357,.228,.223,jade)
    book(scene,.466,1.186,1.518,sky,1.37,1.04)
    book(scene,.452,1.332,1.543,gold,1.385,1.095,-.063)
    const cap=transform(scene,.475,1.478,1.57,.048)
    tube(cap,0,.178,0,.426,.356,navy,.473)
    box(cap,0,.401,0,1.323,.142,1.323,royal,.061)
    rod(cap,[0,.49,0],[.621,.498,.305],.023,gold)
    rod(cap,[.621,.498,.305],[.686,.21,.305],.024,gold)
    tube(cap,.699,.126,.305,.069,.176,gold,.034)
    orb(cap,0,.479,0,.082,.047,.082,butter)
    note(scene,1.709,1.196,1.563,snow)
    pin(.429,2.093,1.643)

    const board=transform(scene,.861,1.844,-2.649)
    box(board,0,0,0,4.218,2.097,.213,wood,.096)
    box(board,0,0,.103,4.008,1.899,.107,0x186d80,.051)
    box(board,0,-.939,.246,4.19,.112,.339,oak)
    box(board,.906,-.846,.266,.373,.083,.162,blue)
    for(let i=0;i<4;i++) box(board,-1.509+i*.315,-.541+i*.114,.176,.221,.391+i*.227,.036,[mint,ice,butter,coral][i],.016)
    for(let i=0;i<3;i++) rod(board,[-1.506+i*.319,-.104+i*.235,.208],[-1.196+i*.319,.121+i*.235,.208],.029,snow)
    ring(board,.854,.147,.192,.486,.043,mint)
    rod(board,[.857,.151,.195],[1.292,.376,.195],.032,butter)
    rod(board,[.857,.151,.195],[.851,.638,.195],.032,butter)
    const chalk=moving(1.74,1.404,-2.381,(p,t)=>{
      p.position.x=1.687+.45*Math.sin(t*1.964)
      p.position.y=1.336+.05*Math.sin(t*5.89)
      p.rotation.z=-.825
    })
    tube(chalk,0,0,0,.046,.325,snow)
    pin(1.657,2.615,-2.37)
    plant(scene,-2.405,floor,-1.917,1.424,gold)
    plant(scene,2.627,floor,-1.349,1.032,plum)
  }

  const themes=[repairLab,observatory,library,enterprise,garden,meeting,dataCity,factory,ethics,classroom]
  themes[track]()
  for(const root of group.children) bake(root)
  for(const g of cache.values()) g.dispose()
  cache.clear()
  function animate(t,done=[]) { for(const fn of motion) fn(t,done) }
  animate(0)
  return {group,pins,animate}
}
