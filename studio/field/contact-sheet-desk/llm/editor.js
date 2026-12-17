const $ = selector => document.querySelector(selector)
const icons = {
  undo:'M9 5 3 11l6 6M3 11h12q6 0 6 7',
  download:'M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6',
  crop:'M6 2v16h16M2 6h16v16', plus:'M4 12h16M12 4v16',
  reset:'M4 4v6h6M4 10a8 8 0 1 1 1 7',
  left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7'
}
const icon = key => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[key]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)))

const pad = n => String(n).padStart(2,'0')
const makePhoto = photo => photo ? {photo,zoom:100,x:0,y:0} : null
let state = {order:[1,2,3,4],active:1,selectedPhoto:3,selectedSlot:0,
  slots:Object.fromEntries([[1,2,0],[4,5,6],[7,8,9],[10,11,12]].map((list,i)=>[i+1,list.map(makePhoto)]))}
const current = () => state.slots[state.active][state.selectedSlot]
const snapshot = () => JSON.stringify(state)
const historyStack = []
window.lab = {inspect:()=>JSON.parse(snapshot())}
function record(before) {
  if (before!==snapshot()) historyStack.push(before)
  $('#undo').disabled = !historyStack.length
}
function edit(change) {
  const before = snapshot()
  change()
  record(before)
  render()
}
$('#undo').onclick = () => {
  if(historyStack.length) state = JSON.parse(historyStack.pop())
  render()
}
function insert(i,photo) {
  edit(()=>{
    state.selectedSlot=i
    state.selectedPhoto=photo
    state.slots[state.active][i]=makePhoto(photo)
  })
}
$('#insert').onclick=()=>insert(state.selectedSlot,state.selectedPhoto)
$('#reset').onclick=()=>edit(()=>state.slots[state.active][state.selectedSlot]=makePhoto(current().photo))
function move(id,to) {
  edit(()=>{
    state.order.splice(state.order.indexOf(id),1)
    state.order.splice(to,0,id)
    state.active=id
  })
}
$('#earlier').onclick=()=>move(state.active,state.order.indexOf(state.active)-1)
$('#later').onclick=()=>move(state.active,state.order.indexOf(state.active)+1)

const photos = []
const boxes = [[78,270,1044,604],[78,902,508,490],[614,902,508,490]]
const titles = ['In Transit','Intervals','Elsewhere','Return']
function paint(canvas,id) {
  const ctx=canvas.getContext('2d')
  ctx.setTransform(canvas.width/1200,0,0,canvas.height/1500,0,0)
  ctx.fillStyle='#fffdf5'
  ctx.fillRect(0,0,1200,1500)
  ctx.fillStyle='#282822'
  ctx.font='bold 26px Arial'
  ctx.fillText('F I E L D   N O T E S',78,86)
  ctx.textAlign='right'
  ctx.font='26px Menlo, monospace'
  ctx.fillText('VOL. 01',1122,86)
  ctx.fillRect(78,111,1044,3)
  ctx.textAlign='left'
  ctx.font='italic 119px Georgia, serif'
  ctx.fillText(titles[id-1],74,232)
  ctx.font='27px Menlo, monospace'
  ctx.fillText('PLATE  '+pad(id),78,1458)
  ctx.textAlign='right'
  ctx.fillText(pad(state.order.indexOf(id)+1)+' / 04',1122,1458)
  ctx.textAlign='left'
  state.slots[id].forEach((slot,i)=>{
    if(!slot) return
    const [x,y,w,h]=boxes[i]
    const side=Math.max(w,h)*slot.zoom/100
    ctx.save()
    ctx.beginPath()
    ctx.rect(x,y,w,h)
    ctx.clip()
    ctx.drawImage(photos[slot.photo-1],x-(side-w)*(1-slot.x)/2,y-(side-h)*(1-slot.y)/2,side,side)
    ctx.restore()
  })
}
function redraw() {
  paint($('#proof'),state.active)
  document.querySelectorAll('.page').forEach(el=>paint(el.querySelector('canvas'),+el.dataset.page))
  $('output').value=current()?current().zoom+'%':'—'
}
function render() {
  const index=state.order.indexOf(state.active)
  $('#pageLabel').textContent='Page '+pad(index+1)+' / 04'
  $('#earlier').disabled=index===0
  $('#later').disabled=index===3
  $('#undo').disabled=!historyStack.length
  $('#zoom').disabled=$('#reset').disabled=!current()
  $('#zoom').value=current()?.zoom||100
  const used=Object.values(state.slots).flat().map(s=>s?.photo)
  document.querySelectorAll('.photo').forEach((el,i)=>{
    el.setAttribute('aria-pressed',i+1===state.selectedPhoto)
    el.querySelector('span').classList.toggle('used',used.includes(i+1))
  })
  document.querySelectorAll('.slot').forEach((el,i)=>{
    const slot=state.slots[state.active][i]
    el.classList.toggle('empty',!slot)
    el.setAttribute('aria-pressed',i===state.selectedSlot)
    el.title=slot?'Photo '+pad(slot.photo)+' · Drag to pan, or use arrow keys':'Insert photo '+pad(state.selectedPhoto)
    el.innerHTML=slot?'':icon('plus')+'Insert photo'
  })
  state.order.forEach((id,i)=>{
    const el=$('.page[data-page="'+id+'"]')
    el.querySelector('span').textContent=pad(i+1)
    el.setAttribute('aria-pressed',state.active===id)
    if($('#pages').children[i]!==el) $('#pages').insertBefore(el,$('#pages').children[i])
  })
  redraw()
}
let zoomStart
$('#zoom').oninput=e=>{
  zoomStart ??= snapshot()
  current().zoom=+e.target.value
  redraw()
}
$('#zoom').onchange=()=>{
  if(zoomStart) record(zoomStart)
  zoomStart=null
}
function dragSource(el,type,n) {
  el.draggable=true
  el.ondragstart=e=>e.dataTransfer.setData(type,String(n))
}
function dropTarget(el,type,callback) {
  el.ondragover=e=>{
    if(!e.dataTransfer.types.includes(type)) return
    e.preventDefault()
    el.classList.add('over')
  }
  el.ondragleave=()=>el.classList.remove('over')
  el.ondrop=e=>{
    e.preventDefault()
    el.classList.remove('over')
    const n=+e.dataTransfer.getData(type)
    if(n) callback(n)
  }
}
const clamp=n=>Math.max(-1,Math.min(1,n))
function createSlot([x,y,w,h],i) {
  const el=document.createElement('button')
  el.className='slot'
  el.dataset.slot=i
  Object.assign(el.style,{left:x/12+'%',top:y/15+'%',width:w/12+'%',height:h/15+'%'})
  $('#slots').append(el)
  dropTarget(el,'photo',n=>insert(i,n))
  el.onclick=()=>{
    if(!state.slots[state.active][i]) insert(i,state.selectedPhoto)
    else {state.selectedSlot=i;render()}
  }
  el.onpointerdown=e=>{
    const slot=state.slots[state.active][i]
    if(!slot||e.button!==0) return
    state.selectedSlot=i
    render()
    const before=snapshot()
    const {x,y}=slot, side=Math.max(w,h)*slot.zoom/100, scale=w/el.getBoundingClientRect().width
    el.setPointerCapture(e.pointerId)
    el.onpointermove=event=>{
      if(side>w) slot.x=clamp(x+2*(event.clientX-e.clientX)*scale/(side-w))
      if(side>h) slot.y=clamp(y+2*(event.clientY-e.clientY)*scale/(side-h))
      redraw()
    }
    el.onlostpointercapture=()=>{el.onpointermove=null;record(before)}
  }
  el.onkeydown=e=>{
    if(!e.key.startsWith('Arrow')||!state.slots[state.active][i]) return
    e.preventDefault()
    state.selectedSlot=i
    edit(()=>{
      const s=current()
      const axis=['ArrowLeft','ArrowRight'].includes(e.key)?'x':'y'
      s[axis]=clamp(s[axis]+(['ArrowLeft','ArrowUp'].includes(e.key)?-.1:.1))
    })
  }
}
document.onkeydown=e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){
    e.preventDefault()
    $('#undo').click()
  }
}
function initialize(atlas) {
  for(let i=0;i<12;i++){
    const tile=document.createElement('canvas')
    tile.width=tile.height=atlas?Math.floor(atlas.width/3):420
    const ctx=tile.getContext('2d')
    const w=tile.width
    if(atlas) ctx.drawImage(atlas,i%3*atlas.width/3,Math.floor(i/3)*atlas.height/4,atlas.width/3,atlas.height/4,0,0,w,w)
    else {
      ctx.fillStyle=['#bda48a','#5b797d','#849890'][i%3]
      ctx.fillRect(0,0,w,w)
      ctx.fillStyle='#ffde96'
      ctx.beginPath()
      ctx.arc(100+i*20,165,56,0,Math.PI*2)
      ctx.fill()
      ctx.fillStyle='#414745'
      ctx.fillRect(0,250-i*6,w,w)
    }
    photos.push(tile)
    const el=document.createElement('button')
    el.className='photo'
    el.dataset.photo=i+1
    el.title='Select photo '+pad(i+1)
    el.append(tile,document.createElement('span'))
    el.lastChild.textContent=pad(i+1)
    el.onclick=()=>{state.selectedPhoto=i+1;render()}
    dragSource(el,'photo',i+1)
    $('#photos').append(el)
  }
  boxes.forEach(createSlot)
  state.order.forEach(id=>{
    const el=document.createElement('button')
    el.className='page'
    el.dataset.page=id
    el.title=titles[id-1]+' · Drag to reorder'
    el.innerHTML='<span></span><canvas width="160" height="200"></canvas>'
    el.onclick=()=>{state.active=id;state.selectedSlot=0;render()}
    dragSource(el,'page',id)
    dropTarget(el,'page',n=>move(n,state.order.indexOf(id)))
    $('#pages').append(el)
  })
  render()
}
const atlas=new Image()
atlas.onload=()=>initialize(atlas)
atlas.onerror=()=>initialize(null)
atlas.src=window.atlasData||'../fixtures.jpg'

// Each page embeds the same full-resolution proof used in the editor.
function buildPDF() {
  const encoder=new TextEncoder()
  const chunks=[],offsets=[0]
  let size=0
  function write(data) {
    const bytes=typeof data==='string'?encoder.encode(data):data
    chunks.push(bytes)
    size+=bytes.length
  }
  function object(body,stream) {
    offsets.push(size)
    write(offsets.length-1+' 0 obj\n'+body+'\n')
    if(stream) {
      write('stream\n')
      write(stream)
      write('\nendstream\n')
    }
    write('endobj\n')
  }
  write('%PDF-1.4\n%âãÏÓ\n')
  object('<< /Type /Catalog /Pages 2 0 R >>')
  object('<< /Type /Pages /Count 4 /Kids [3 0 R 6 0 R 9 0 R 12 0 R] >>')
  const canvas=document.createElement('canvas')
  canvas.width=1200
  canvas.height=1500
  state.order.forEach((id,i)=>{
    paint(canvas,id)
    const jpeg=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.96).split(',')[1]),c=>c.charCodeAt(0))
    const content=encoder.encode('q 432 0 0 540 0 0 cm /Plate'+id+' Do Q')
    object('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 432 540] /Resources << /XObject << /Plate'+id+' '+(5+i*3)+' 0 R >> >> /Contents '+(4+i*3)+' 0 R >>')
    object('<< /Length '+content.length+' >>',content)
    object('<< /Type /XObject /Subtype /Image /Width 1200 /Height 1500 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>',jpeg)
  })
  const xref=size
  write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
  offsets.slice(1).forEach(n=>write(String(n).padStart(10,'0')+' 00000 n \n'))
  write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n')
  return new Blob(chunks,{type:'application/pdf'})
}
$('#export').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(buildPDF())
  a.download='In-Transit.pdf'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
