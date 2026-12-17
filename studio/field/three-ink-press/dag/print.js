// All artwork is defined in half-millimetres. Render at six pixels per mm.
const proof = (() => {
  const canvas = document.querySelector('#print')
  const W = canvas.width, H = canvas.height, scale = W / 500
  const surface = () => {
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const ctx = c.getContext('2d')
    ctx.scale(scale, scale)
    return ctx
  }

  // A common noise field correlates dry patches across successive passes.
  let seed = 3737
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const tile = Float32Array.from({length: 512*512}, () => random() - .5)
  function noise(x,y) {
    const i = Math.floor(x), j = Math.floor(y)
    const lo = (j&511)<<9, hi = ((j+1)&511)<<9, a = i&511, b = (i+1)&511
    const l = tile[lo+a] + (tile[lo+b] - tile[lo+a])*(x-i)
    const r = tile[hi+a] + (tile[hi+b] - tile[hi+a])*(x-i)
    return l+(r-l)*(y-j)
  }
  const tooth = new Float32Array(W*H)
  function makePaper() {
    const p = surface()
    const im = p.createImageData(W,H)
    const data = im.data
    for (let y=0,k=0;y<H;y++) {
      for (let x=0;x<W;x++,k++) {
        const fiber = noise((x-.32*y)/2,y/5)
        const relief = noise(x/5,y/9)
        const speck = random() - .5
        const field = noise(x/19,y/19) + noise(x/48,y/48) + noise(x/91,y/91)
        const t = 16*speck+18*fiber+11*relief+4*field + (random()<.001 ? -55 : 0)
        tooth[k] = field*.18 + fiber*.54 + relief*.23 + speck*.53
        data[k*4] = 246+t
        data[k*4+1] = 244+t
        data[k*4+2] = 238+t
        data[k*4+3] = 255
      }
    }
    p.putImageData(im,0,0)
    for(let n=0;n<29000;n++){
      const x=random()*500,y=random()*600, angle=random()*Math.PI
      const length=.3+random()**4*6
      p.beginPath()
      p.moveTo(x,y)
      p.quadraticCurveTo(x+length*.45*Math.cos(angle)+.55,y+length*.45*Math.sin(angle),x+length*Math.cos(angle),y+length*Math.sin(angle))
      p.strokeStyle=n%7===0?'#58361520':'#ffffffa8'
      p.lineWidth=.12+random()*.33
      p.stroke()
    }
    return p.canvas
  }
  function deckle() {
    const path = new Path2D()
    function side(x,y,dx,dy,len,n) {
      for(let i=0;i<=len;i+=.25){
        const r=4.6*noise(i/17,n)+3.7*noise(i/7,n+1)+1.7*noise(i/2.3,n)+1.45*(random()-.5)
        path.lineTo(x+i*dx-r*dy,y+i*dy+r*dx)
      }
    }
    side(5,5,1,0,490,71)
    side(495,5,0,1,590,100)
    side(495,595,-1,0,490,180)
    side(5,595,0,-1,590,350)
    path.closePath()
    return path
  }

  const west = 'M62 226 C97 222 104 243 123 248 C140 253 149 245 163 255 C182 268 181 270 202 270 C232 270 226 293 256 292 C279 292 265 308 293 311 C333 316 329 338 287 337 C251 336 213 336 204 348 C231 362 203 368 137 366 C180 392 159 411 62 408 Z'
  const east = 'M438 343 C391 354 391 389 366 399 C339 409 316 398 290 434 C268 464 253 473 211 470 C145 465 134 519 102 539 L438 539 Z'
  const sea = 'M62 205 C158 199 176 214 254 227 C313 237 336 237 438 227 L438 539 H62 Z'
  const cape = 'M166 539 C173 517 180 484 197 474 C217 462 207 423 227 405 C245 389 264 365 282 380 C310 403 311 422 343 432 C367 440 373 469 387 479 C415 499 424 489 430 539 Z'
  const profiles = [
    {rgb:[214,51,24], density:.952},
    {rgb:[235,159,23], density:.908},
    {rgb:[12,42,103], density:.984}
  ]
  function makePlate({rgb,density},plate) {
    const p = surface()
    p.fillStyle = 'rgb('+rgb.join(',')+')'
    if(plate===0){
      p.beginPath()
      p.arc(304,203,53,0,2*Math.PI)
      p.fill()
    } else if(plate===1) {
      p.fill(new Path2D(west))
      p.fill(new Path2D(east))
    } else {
      p.fill(new Path2D(sea))
      p.globalCompositeOperation='destination-out'
      // Slight trapping keeps a narrow overprinted seam along the shore.
      p.save()
      p.translate(-.72,-.12)
      p.fill(new Path2D(west))
      p.translate(1.28,.7)
      p.fill(new Path2D(east))
      p.restore()
      p.globalCompositeOperation='source-over'
      p.fill(new Path2D(cape))
    }
    const im = p.getImageData(0,0,W,H), data=im.data
    for(let y=0,k=0;y<H;y++){
      for(let x=0;x<W;x++,k++){
        const i=k*4
        if(!data[i+3])continue
        const spread = noise(x/7+plate*66,y/7)*.35 + noise(x/3,y/3+plate*204)*.47
        const pores = tooth[k] + spread + (random()-.5)*.91
        const ink = density + .24*pores - Math.max(0,-pores-.38)*.58 - (random()<.009?random()*.67:0)
        const shade=13*pores
        data[i]+=shade
        data[i+1]+=shade
        data[i+2]+=shade
        data[i+3]*=Math.min(1,ink)
      }
    }
    p.putImageData(im,0,0)
    return p.canvas
  }
  function marks(ctx) {
    ctx.lineWidth=.64
    ctx.fillStyle=ctx.strokeStyle='#211e1c'
    for (const x of [66,434]) for(const y of [66,304,535]) {
      ctx.beginPath()
      ctx.moveTo(x-7,y)
      ctx.lineTo(x+7,y)
      ctx.moveTo(x,y-7)
      ctx.lineTo(x,y+7)
      ctx.stroke()
    }
    ctx.textAlign='center'
    ctx.font='6.2px Menlo,monospace'
    ctx.fillText('T I P   /   0 1',250,68)
  }
  const paper=makePaper(), edge=deckle(), plates=profiles.map(makePlate)
  const ctx=canvas.getContext('2d')
  ctx.scale(scale,scale)
  return function render(layers){
    ctx.clearRect(0,0,500,600)
    ctx.save()
    ctx.clip(edge)
    ctx.drawImage(paper,0,0,500,600)
    ctx.globalCompositeOperation='multiply'
    layers.forEach(({visible,x,y,rotation},index)=>{
      if(!visible) return
      ctx.save()
      ctx.translate(250+x*2,300+y*2)
      ctx.rotate(rotation*Math.PI/180)
      ctx.drawImage(plates[index],-250,-300,500,600)
      ctx.restore()
    })
    marks(ctx)
    ctx.restore()
    ctx.save()
    ctx.translate(.35,.75)
    ctx.lineWidth=1.35
    ctx.strokeStyle='#ffffffe0'
    ctx.stroke(edge)
    ctx.restore()
  }
})()
