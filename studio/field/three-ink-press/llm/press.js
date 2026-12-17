(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const print = byId('print');
  const ctx = print.getContext('2d', {alpha:false});
  const names = ['Vermilion', 'Cobalt', 'Golden Ochre'];
  const edition = makeEdition();
  const defaults = () => names.map(() => ({ x:0, y:0, rotation:0, visible:true }));
  let layers = defaults(), active = 0, drag = null;
  const clamp = (v, limit) => Math.max(-limit,Math.min(limit,v));
  const axes = [
    { key:'x', name:'X offset', max:360, step:1, unit:'px' },
    { key:'y', name:'Y offset', max:360, step:1, unit:'px' },
    { key:'rotation', name:'Rotation', max:15, step:.1, unit:'°' }
  ];

  function paint() {
    ctx.drawImage(edition.paper,0,0);
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    layers.forEach((l,i) => {
      if(!l.visible) return;
      ctx.save();
      ctx.translate(900+l.x,1200+l.y);
      ctx.rotate(l.rotation*Math.PI/180);
      ctx.drawImage(edition.plates[i],-900,-1200);
      ctx.restore();
    });
    ctx.restore();
  }
  function updateFields() {
    for(const {key} of axes) {
      byId(key).value = layers[active][key];
      byId(key+'-value').value = layers[active][key];
    }
  }
  function reflect() {
    byId('count').textContent = layers.filter(l=>l.visible).length + ' / 3 on';
    byId('selected').textContent = names[active];
    byId('selected').style.setProperty('--color',edition.inks[active]);
    const lastEye = byId('toggle');
    if(lastEye) lastEye.removeAttribute('id');
    layers.forEach((l,i) => {
      const row = byId('rows').children[i];
      row.classList.toggle('active',i===active);
      row.classList.toggle('hidden',!l.visible);
      row.firstElementChild.setAttribute('aria-pressed',i===active);
      const eye = row.lastElementChild;
      if(i===active) eye.id = 'toggle';
      eye.title = (l.visible?'Hide ':'Show ') + names[i];
      eye.setAttribute('aria-label',eye.title);
      eye.setAttribute('aria-pressed',l.visible);
      eye.querySelector('use').setAttribute('href',l.visible?'#show':'#hide');
    });
    updateFields();
  }
  names.forEach((name,i) => {
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML =
      '<button data-layer="'+i+'"><span class="swatch" style="--color:'+edition.inks[i]+'"></span>'+name+'</button>'+
      '<button class="eye"><svg aria-hidden="true" viewBox="0 0 24 24"><use/></svg></button>';
    row.firstElementChild.onclick = () => { active=i; reflect(); };
    row.lastElementChild.onclick = () => {
      layers[i].visible = !layers[i].visible;
      reflect();
      paint();
    };
    byId('rows').append(row);
  });

  axes.forEach(({key,name,max,step,unit}) => {
    const line = document.createElement('div');
    line.className = 'control';
    line.innerHTML =
      '<label for="'+key+'">'+name+'</label>'+
      '<input type="range" id="'+key+'">'+
      '<label class="readout"><input type="number" aria-label="'+name+' in '+unit+'" id="'+key+'-value">'+unit+'</label>';
    byId('controls').append(line);
    const slider = byId(key), field = byId(key+'-value');
    for(const el of [slider,field]) {
      el.min = -max;
      el.max = max;
      el.step = step;
      el.oninput = () => {
        if(!Number.isFinite(el.valueAsNumber)) return;
        const value = clamp(Math.round(el.valueAsNumber / step)*step,max);
        layers[active][key] = Number(value.toFixed(1));
        if(el === slider) field.value = layers[active][key];
        else slider.value = layers[active][key];
        paint();
      };
    }
    field.onblur = updateFields;
    field.onkeydown = event => { if(event.key==='Enter') field.blur(); };
  });

  function move(x,y) {
    layers[active].x = clamp(Math.round(x),axes[0].max);
    layers[active].y = clamp(Math.round(y),axes[1].max);
    updateFields();
    paint();
  }
  print.onpointerdown = event => {
    if(drag || event.button!==0) return;
    print.setPointerCapture(event.pointerId);
    drag = { id:event.pointerId, startX:event.clientX, startY:event.clientY,
      x:layers[active].x, y:layers[active].y, scale:print.width/print.getBoundingClientRect().width };
  };
  print.onpointermove = event => {
    if(!drag || drag.id!==event.pointerId) return;
    move(drag.x+(event.clientX-drag.startX)*drag.scale,
         drag.y+(event.clientY-drag.startY)*drag.scale);
  };
  print.onlostpointercapture = () => { drag=null; };
  print.onkeydown = event => {
    const delta = {ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1]}[event.key];
    if(!delta) return;
    event.preventDefault();
    const step = event.shiftKey ? 10 : 1;
    move(layers[active].x+step*delta[0],layers[active].y+step*delta[1]);
  };
  byId('reset').onclick = () => {
    drag = null;
    active = 0;
    layers = defaults();
    reflect();
    paint();
  };
  byId('export').onclick = () => {
    print.toBlob(blob => {
      const link = document.createElement('a');
      link.download = 'Pacific-Drift.png';
      link.href = URL.createObjectURL(blob);
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    }, 'image/png');
  };
  window.press = { state:() => ({active,layers:layers.map(l=>({...l}))}) };
  reflect();
  paint();
})();
