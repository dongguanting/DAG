const $=s=>document.querySelector(s), num=n=>String(n).padStart(2,'0')
const icons={undo:'M9 4L3 10L9 16M3 10H15A6 6 0 0 1 15 22',redo:'M15 4L21 10L15 16M21 10H9A6 6 0 0 0 9 22',crop:'M6 2V18H22M2 6H18V22',left:'M21 12H3L10 5M3 12L10 19',right:'M3 12H21L14 5M21 12L14 19',trash:'M3 6H21M9 6V3H15V6M6 6L7 21H17L18 6',export:'M3 12H21L14 5M21 12L14 19'}
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[b.dataset.icon]+'"/></svg>'))
const sheet=new Image(), names=['In transit','Along the quay','Low tide','Last light']
const fresh=id=>id?{id,z:100,x:.5,y:.5}:null
let state={order:[0,1,2,3],slots:[[1,3,0,4,6,0],[7,8,0,9,5,0],[4,10,0,5,7,0],[11,12,0,10,1,0]].map(row=>row.map(fresh)),active:0,slot:0}
let selected=2,editing=false,past=[],future=[],drag=null
const inspect=()=>structuredClone(state), row=()=>state.slots[state.active], current=()=>row()[state.slot], index=()=>state.order.indexOf(state.active)
function record(before){
 if(JSON.stringify(before)!==JSON.stringify(state)){past.push(before);future=[]}
}
function commit(fn){const before=inspect();fn();record(before);editing=false;render()}
function travel(from,to){if(from.length){to.push(inspect());state=from.pop();editing=false;render()}}
$('#undo').onclick=()=>travel(past,future)
$('#redo').onclick=()=>travel(future,past)
document.onkeydown=e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'#redo':'#undo').click()}}
function choose(i){state.slot=i;editing=false;render()}
function insert(id,i){commit(()=>{state.slot=i;row()[i]=fresh(id)})}
function move(from,to){commit(()=>{state.active=state.order.splice(from,1)[0];state.order.splice(to,0,state.active)})}
function page(i){state.active=state.order[i];choose(0)}
$('#prev').onclick=()=>page(index()-1)
$('#next').onclick=()=>page(index()+1)
$('#earlier').onclick=()=>move(index(),index()-1)
$('#later').onclick=()=>move(index(),index()+1)
$('#insert').onclick=()=>insert(selected,state.slot)
$('#clear').onclick=()=>commit(()=>row()[state.slot]=null)
$('#done').onclick=$('#crop').onclick=()=>{editing=!editing;render()}
const zoom=$('#zoom')
let start
zoom.oninput=()=>{start??=inspect();current().z=+zoom.value;paint()}
zoom.onchange=()=>{if(start)record(start);start=null;render()}
function draw(ctx,f,x,y,w,h){
 const scale=36000/(Math.max(w,h)*f.z),sw=w*scale,sh=h*scale
 ctx.drawImage(sheet,(f.id-1)%3*362+1+(360-sw)*f.x,Math.floor((f.id-1)/3)*362+1+(360-sh)*f.y,sw,sh,x,y,w,h)
}
const slots=[],photos=[],pages=[]
function paint(){
 row().forEach((f,i)=>{const c=slots[i].firstChild;c.hidden=!f;if(f)draw(c.getContext('2d'),f,0,0,c.width,c.height)})
}
function render(){
 const p=index(),f=current()
 $('#title').textContent=names[state.active]
 $('#folio').textContent=num(p+1)
 $('#edition').textContent='NO. '+num(p+1)+' / 04'
 $('#count').textContent='Page '+num(p+1)+' of 04'
 $('#prev').disabled=$('#earlier').disabled=p===0
 $('#next').disabled=$('#later').disabled=p===3
 $('#undo').disabled=!past.length;$('#redo').disabled=!future.length
 $('#clear').disabled=$('#crop').disabled=!f
 $('#crop').setAttribute('aria-pressed',editing)
 $('#adjust').hidden=!editing;$('#instruction').hidden=editing
 $('#grid').classList.toggle('edit',editing)
 zoom.value=f?.z||100
 $('#hint').textContent=editing?'Drag the photo to position it.':'Frame '+num(selected)+' → Slot '+num(state.slot+1)
 $('#insert').textContent=(f?'Replace':'Insert')+' slot '+num(state.slot+1)
 photos.forEach((b,i)=>b.setAttribute('aria-pressed',selected===i+1))
 pages.forEach((b,i)=>{b.setAttribute('aria-current',i===p);b.title=names[state.order[i]]})
 slots.forEach((b,i)=>{
 b.setAttribute('aria-pressed',state.slot===i)
 b.setAttribute('aria-label','Slot '+(i+1)+(row()[i]?', frame '+row()[i].id:', empty'))
 b.lastChild.hidden=!!row()[i]
 })
 paint()
}
function button(parent){const b=document.createElement('button');$(parent).append(b);return b}
function source(b,type,i){
 b.draggable=true
 b.ondragstart=e=>{drag={type,i};e.dataTransfer.setData('text/plain',type+i)}
 b.ondragend=()=>drag=null
}
function target(b,type,fn){
 b.ondragover=e=>{if(drag?.type===type){e.preventDefault();b.classList.add('over')}}
 b.ondragleave=()=>b.classList.remove('over')
 b.ondrop=e=>{e.preventDefault();b.classList.remove('over');if(drag?.type===type)fn(drag.i);drag=null}
}
sheet.onload=()=>{
 for(let i=1;i<=12;i++){
 const b=button('#photos'),c=document.createElement('canvas')
 c.width=c.height=360;draw(c.getContext('2d'),fresh(i),0,0,360,360)
 b.innerHTML='<img draggable="false" alt="" src="'+c.toDataURL('image/jpeg',.94)+'"><span>'+num(i)+'</span>'
 b.setAttribute('aria-label','Frame '+i)
 b.onclick=()=>{selected=i;render()};source(b,'photo',i);photos.push(b)
 }
 for(let i=0;i<4;i++){
 const b=button('nav');b.textContent=num(i+1);b.onclick=()=>page(i)
 source(b,'page',i);target(b,'page',from=>move(from,i));pages.push(b)
 }
 for(let i=0;i<6;i++){
 const b=button('#grid');b.className='slot'
 b.innerHTML='<canvas width="'+(i%3===2?369:461)+'" height="493"></canvas><span><b>+</b><br>Insert</span>'
 b.onclick=()=>{if(i!==state.slot)choose(i)}
 target(b,'photo',id=>insert(id,i));slots.push(b)
 const c=b.firstChild
 c.onpointerdown=e=>{
 if(!editing||i!==state.slot)return
 const before=inspect(), f=current(),r=c.getBoundingClientRect(),size=Math.max(r.width,r.height)*f.z/100
 c.setPointerCapture(e.pointerId)
 const offset=(v,d,range)=>range<.01?v:Math.max(0,Math.min(1,v-d/range))
 c.onpointermove=m=>{
 const old=before.slots[state.active][i]
 f.x=offset(old.x,m.clientX-e.clientX,size-r.width);f.y=offset(old.y,m.clientY-e.clientY,size-r.height);paint()
 }
 c.onlostpointercapture=()=>{c.onpointermove=null;record(before);render()}
 }
 }
 render();window.lab={inspect}
}
sheet.src=film
// Render printable marks only, with the same normalized rectangles as the proof.
function proof(id,p){
 const c=document.createElement('canvas');c.width=1600;c.height=1200
 const g=c.getContext('2d')
 g.fillStyle='#fffef8';g.fillRect(0,0,1600,1200)
 const w=1600*.807/2.8,h=(1200*.83-10.4)/2
 state.slots[id].forEach((f,i)=>{if(f)draw(g,f,192+i%3*(w+10.4),72+Math.floor(i/3)*(h+10.4),i%3===2?w*.8:w,h)})
 g.fillStyle='#282823';g.font='35px monospace';g.fillText(num(p+1),64,105)
 g.font='26px monospace';g.fillText('HARBOUR STUDIES',192,1152)
 g.textAlign='right';g.fillText('NO. '+num(p+1)+' / 04',1504,1152)
 g.translate(116,1068);g.rotate(-Math.PI/2);g.textAlign='left';g.font='italic 66px Georgia';g.fillText(names[id],0,0)
 return Uint8Array.from(atob(c.toDataURL('image/jpeg',.95).split(',')[1]),v=>v.charCodeAt(0))
}
$('#export').onclick=()=>{
 const chunks=[],offsets=[0],enc=new TextEncoder()
 let length=0
 function write(v){const bytes=typeof v==='string'?enc.encode(v):v;chunks.push(bytes);length+=bytes.length}
 function obj(...parts){offsets.push(length);write((offsets.length-1)+' 0 obj\n');parts.forEach(write);write('\nendobj\n')}
 write('%PDF-1.4\n')
 obj('<< /Type /Catalog /Pages 2 0 R >>')
 obj('<< /Type /Pages /Count 4 /Kids [3 0 R 6 0 R 9 0 R 12 0 R] >>')
 state.order.forEach((id,p)=>{
 const n=3+p*3,img=proof(id,p),ops='q 576 0 0 432 0 0 cm /Photo Do Q'
 obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 576 432] /Resources << /XObject << /Photo '+(n+2)+' 0 R >> >> /Contents '+(n+1)+' 0 R >>')
 obj('<< /Length '+ops.length+' >>\nstream\n',ops,'\nendstream')
 obj('<< /Type /XObject /Subtype /Image /Width 1600 /Height 1200 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+img.length+' >>\nstream\n',img,'\nendstream')
 })
 const xref=length
 write('xref\n0 15\n0000000000 65535 f \n')
 offsets.slice(1).forEach(n=>write(String(n).padStart(10,'0')+' 00000 n \n'))
 write('trailer\n<< /Size 15 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(chunks,{type:'application/pdf'}))
 a.download='Harbour Studies.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
