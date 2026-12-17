(() => {
  const byId = id => document.getElementById(id)
  const canvas = byId('print')
  const swatches = [...document.querySelectorAll('[data-layer]')]
  const toggle = byId('toggle')
  const controls = {}
  const blank = () => ({active:0,layers:swatches.map(()=>({x:0,y:0,rotation:0,visible:true}))})
  let state = blank(), drag = null
  const current = () => state.layers[state.active]
  const limits = {x:80,y:80,rotation:180}
  function change(key,value,source) {
    if (!Number.isFinite(value)) return
    current()[key] = Math.round(Math.min(limits[key],Math.max(-limits[key],value))*10)/10
    controls[key].forEach(c=>{ if(c!==source)c.value=current()[key] })
  }
  function refresh() {
    const plate = current()
    document.documentElement.style.setProperty('--active',['var(--red)','var(--yellow)','var(--blue)'][state.active])
    toggle.setAttribute('aria-checked',plate.visible)
    swatches.forEach((button,i)=>{
      button.setAttribute('aria-pressed',state.active===i)
      button.classList.toggle('muted',!state.layers[i].visible)
    })
    for (const key in controls) change(key,plate[key])
    proof(state.layers)
  }
  for (const [key,name,unit] of [['x','X position','mm'],['y','Y position','mm'],['rotation','Rotation','°']]) {
    const wrapper = document.createElement('div')
    wrapper.innerHTML = `<div class="row"><label for="${key}">${name}</label>
      <div class="field"><input type="number" id="${key}"><span>${unit}</span></div></div>
      <input type="range" id="${key}-slider" aria-label="${name} slider">`
    byId('settings').append(...wrapper.children)
    controls[key] = [byId(key),byId(key+'-slider')]
    for(const c of controls[key]) {
      c.step=.1
      c.min=-limits[key]
      c.max=limits[key]
      c.addEventListener('input',()=>{
        change(key,c.valueAsNumber,c)
        proof(state.layers)
      })
      c.addEventListener('change',()=>{
        change(key,c.valueAsNumber)
        refresh()
      })
      c.addEventListener('blur',()=>{ c.value=current()[key] })
    }
  }
  swatches.forEach((b,i)=>b.onclick=()=>{
    state.active=i
    refresh()
  })
  toggle.onclick=()=>{
    current().visible=!current().visible
    refresh()
  }
  byId('reset').onclick=()=>{
    state=blank()
    drag=null
    refresh()
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0 || drag || !current().visible)return
    const rect=canvas.getBoundingClientRect()
    drag={id:e.pointerId,left:e.clientX,top:e.clientY,x:current().x,y:current().y,mm:250/rect.width}
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    change('x',drag.x+(e.clientX-drag.left)*drag.mm)
    change('y',drag.y+(e.clientY-drag.top)*drag.mm)
    proof(state.layers)
  }
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
    if(drag?.id===e.pointerId)drag=null
  }
  canvas.onkeydown=e=>{
    const delta = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
    if(!delta)return
    e.preventDefault()
    const step=e.shiftKey?5:.5
    change('x',current().x+delta[0]*step)
    change('y',current().y+delta[1]*step)
    proof(state.layers)
  }
  byId('export').onclick=()=>{
    canvas.toBlob(blob=>{
      const a=document.createElement('a')
      a.download='low-tide.png'
      a.href=URL.createObjectURL(blob)
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),60000)
    },'image/png')
  }
  window.press={state:()=>JSON.parse(JSON.stringify(state))}
  refresh()
})()
