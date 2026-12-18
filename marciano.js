// Texture coordinates run once around the bag, including at the sides.
function createViewer(T) {
  const renderer = new T.WebGLRenderer({alpha:true, antialias:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2.5))
  const camera = new T.OrthographicCamera(-1,1,1,-1,.1,30)
  camera.position.z = 8
  const scene = new T.Scene()
  const bag = new T.Group()
  scene.add(bag, new T.AmbientLight(0xfffaf5, 2.12))
  const key = new T.DirectionalLight(0xffffff, 1.45)
  key.position.set(-3,4,5)
  const rim = new T.DirectionalLight(0xfff8df, 1.2)
  rim.position.set(4,1,-3)
  scene.add(key,rim)
  stage.append(renderer.domElement)

  // A gathered plastic tail, knot, rounded shoulders and flattened bottom seam.
  const rings = [
    [16,74,.13],[36,82,.21],[110,15,.68],[118,14,.92],[124,23,.95],
    [139,24,1],[148,16,1],[153,34,1],[161,58,1],[178,84,1],[192,96,1],
    [206,99,1],[382,100,1],[562,100,1],[767,104,1],[802,105,.94],
    [832,110,.66],[847,114,.15],[854,114,.035],[872,114,.018]
  ]
  function surface(rings, paper) {
    const positions = [], uvs = [], indices = [], steps = 128
    const first = rings[0][0], last = rings.at(-1)[0]
    for (let y=first; y<=last; y+=2) {
      const k = rings.findIndex(row => row[0]>=y)
      const [y1,r1,z1] = rings[k]
      const [y0,r0,z0] = rings[Math.max(0,k-1)]
      const f = (y-y0)/(y1-y0 || 1)
      const depth = z0 + (z1-z0)*f
      for (let j=0;j<=steps;j++) {
        const u=j/steps, a=(u-.5)*2*Math.PI
        const ripple = Math.sin(17*a+y*.023)+.5*Math.cos(9*a-y*.047)
        const radius = r0+(r1-r0)*f + ripple*(paper?.23:y<118?2.6:y<200?1.4:.7)
        const edge = paper?.38:y<85?5:y>850?2:0
        const p = positions.length/3
        positions.push(radius*Math.sin(a)/443,(444-y+edge*ripple)/443,radius*Math.cos(a)*depth/443)
        uvs.push(u,1-(y-first)/(last-first))
        if (j && y>first) indices.push(p-steps-2,p,p-steps-1,p-steps-2,p-1,p)
      }
    }
    if (!paper) {
      // Seal the top and base so tilting cannot expose the inside of the bag.
      for (const end of [0,1]) {
        const start = end * (last-first)/2 * (steps+1)
        const center = positions.length/3
        positions.push(0,positions[3*start+1],0)
        uvs.push(.5,1-end)
        for (let i=start;i<start+steps;i++) {
          if (end) indices.push(center,i+1,i)
          else indices.push(center,i,i+1)
        }
      }
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const material = new T.MeshStandardMaterial({roughness:paper?.92:.46, side:T.DoubleSide})
    bag.add(new T.Mesh(geometry,material))
    return material
  }
  bag.visible=false
  const ice = surface(rings,false)
  const sleeve = surface([[382,103,1],[386,102,1],[558,102,1],[562,103,1]],true)

  function canvas(width,height) {
    const c = document.createElement('canvas')
    c.width=width
    c.height=height
    return c.getContext('2d')
  }
  function texture(ctx) {
    const map = new T.CanvasTexture(ctx.canvas)
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=T.RepeatWrapping
    map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
    return map
  }
  // Use only the sharp inner strip of the source image. Blend adjacent strips
  // in angular space so no single edge pixel is stretched over a side.
  function wrapIce(source) {
    const strip = canvas(184,856)
    strip.fillStyle='#f0deda'
    strip.fillRect(0,0,184,856)
    for (let row=0;row<856;row++) {
      const y=row+16
      const half = y<122 ? Math.max(10,Math.min(61,(119-y)*.64+10))
                 : y<152 ? 14 : Math.min(92,20+(y-152)*1.57)
      strip.drawImage(source,125-half,y,2*half,1,0,row,184,1)
    }
    const pixels=strip.getImageData(0,0,184,856)
    const ctx=canvas(640,856)
    const result=ctx.createImageData(640,856)
    for(let x=0;x<640;x++) {
      const sector=Math.floor((x+80)/160)
      const offset=x+80-sector*160
      const blend=Math.min(1,offset/24)
      const mix=blend*blend*(3-2*blend)
      for(let y=0;y<856;y++) {
        const shift = y>190 && y<781 ? Math.min(1,(y-190)/60,(781-y)/60) : 0
        const sample = part => {
          const delta = [0,22,0,-18][part & 3]
          return Math.round(y+shift*delta)
        }
        const a=(sample(sector)*184+offset)*4
        const b=(sample(sector-1)*184+offset+160)*4
        const out=(y*640+x)*4
        for(let c=0;c<3;c++) {
          result.data[out+c] = mix===1 ? pixels.data[a+c] : pixels.data[a+c]*mix + pixels.data[b+c]*(1-mix)
        }
        result.data[out+3]=255
      }
    }
    ctx.putImageData(result,0,0)
    return texture(ctx)
  }
  function wrapPaper(index) {
    const ctx=canvas(1920,540)
    const [name,color]=flavors[index]
    ctx.fillStyle='#fff0d3'
    ctx.fillRect(0,0,1920,540)
    ctx.textAlign='center'
    ctx.fillStyle=color
    for (const y of [18,32,504,518]) ctx.fillRect(0,y,1920,4)
    ctx.fillStyle='#154831'
    ctx.font='bold 38px sans-serif'
    ctx.fillText('M A R C I A N O S',960,128)
    ctx.font='232px Lobster, cursive'
    ctx.fillStyle='#c51e20'
    ctx.fillText('Juanita',960,350,620)
    ctx.fillStyle=color
    ctx.font='900 65px Fraunces, Georgia, serif'
    ctx.fillText(name,960,454,490)
    // Draw the back across the UV seam, with its own upright lettering.
    for(const x of [0,1920]) {
      const w=fruit.width/5
      ctx.globalCompositeOperation='multiply'
      if (fruit.naturalWidth) ctx.drawImage(fruit,index*w,0,w,fruit.height,x-152,71,304,294)
      ctx.globalCompositeOperation='source-over'
      ctx.font='900 78px Fraunces, Georgia, serif'
      ctx.fillText(name,x,444,510)
    }
    for (const x of [480,1440]) {
      ctx.save()
      ctx.translate(x,270)
      for(let j=0;j<6;j++) {
        ctx.rotate(Math.PI/3)
        ctx.beginPath()
        ctx.ellipse(0,33,12,26,0,0,2*Math.PI)
        ctx.fill()
      }
      ctx.restore()
    }
    return texture(ctx)
  }
  let angle=0, tilt=0, aspect=1
  draw = () => {
    bag.rotation.set(tilt,angle,-.215,'ZXY')
    bag.scale.setScalar(.95*zoom*Math.min(1,aspect/.84))
    renderer.render(scene,camera)
  }
  const fruit = new Image()
  fruit.src='sabores.webp'
  const ready = Promise.all([
    fruit.decode(), document.fonts.load('232px Lobster'), document.fonts.load('900 78px Fraunces')
  ].map(p=>p.catch(()=>null)))
  const loaded=new Map()
  function load(index) {
    if(!loaded.has(index)) {
      const image=new Image()
      image.src=index+'.webp'
      loaded.set(index,Promise.all([image.decode(),ready]).then(()=>[wrapIce(image),wrapPaper(index)]))
    }
    return loaded.get(index)
  }
  present = async () => {
    const index=current
    angle=tilt=0
    bag.visible=false
    photo.hidden=false
    draw()
    const maps=await load(index)
    if(index!==current) return
    ;[ice.map,sleeve.map]=maps
    ice.needsUpdate=sleeve.needsUpdate=true
    bag.visible=true
    photo.hidden=true
    draw()
  }
  new ResizeObserver(()=>{
    const w=stage.clientWidth,h=stage.clientHeight
    if(!w || !h) return
    aspect=w/h
    renderer.setSize(w,h,false)
    camera.right=aspect
    camera.left=-aspect
    camera.updateProjectionMatrix()
    draw()
  }).observe(stage)
  let lastX,lastY
  stage.onpointerdown=e=>{
    if(!e.isPrimary) return
    stage.setPointerCapture(e.pointerId)
    lastX=e.clientX
    lastY=e.clientY
  }
  stage.onpointermove=e=>{
    if(!stage.hasPointerCapture(e.pointerId)) return
    angle+=(e.clientX-lastX)*.019
    tilt=T.MathUtils.clamp(tilt+(e.clientY-lastY)*.005,-.58,.58)
    lastX=e.clientX
    lastY=e.clientY
    draw()
  }
  stage.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      angle+=e.key==='ArrowLeft'?-Math.PI/8:Math.PI/8
      draw()
    }
  }
  present()
}
try { createViewer(window.THREE) }
catch { $('.tools span').textContent='Vista frontal' }
