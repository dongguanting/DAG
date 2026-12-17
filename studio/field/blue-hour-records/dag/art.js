// Original screen prints. Each jacket uses a different cut-paper composition.
const $=id=>document.getElementById(id),ink='#191918',cream='#f2e5ca',red='#c02d21',blue='#183144',gold='#efa927';
const albums=[
 ['Jazz After Dark','Nora Vale Quartet','#bc251d',110,0,['Half Past Blue','Never Still','Red Window','Sixth Avenue']],
 ['High Brass','Theo Clay Trio','#c16a24',135,5,['Fast Company','Heatwave','The Crossing','Small Change']],
 ['Night Keys','Lea Park','#263c72',88,3,['Nocturne','Ivy Street','Study in F','Glass House']],
 ['Skyline','The Loom Quintet','#175653',125,7,['Clouds Below','Last Train','Silver Line','On the Roof']],
 ['Tempo','Otis Bell Four','#963435',148,2,['Side Step','Break Time','Orange Peel','Round Again']],
 ['Deep End','Ames & Co.','#39345a',97,9,['Ink Water','Low Tide','Long Shadows','Drift Away']]
];
let randomSeed=5134;
function random(){return (randomSeed=Math.imul(randomSeed,1664525)+1013904223>>>0)/4294967296}
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
function cover(id){
 const [title,artist,color]=albums[id];
 const path=(p,c=ink)=>'<path d="'+p+'" fill="'+c+'"/>',rect=(x,y,w,h,c=ink)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>',dot=(x,y,r,c=ink)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
 const type=(s,x,y,w,h,c=ink,f='Arial,Helvetica,sans-serif',weight=900)=>'<text x="'+x+'" y="'+y+'" font-family="'+f+'" fill="'+c+'" font-size="'+h+'" textLength="'+w+'" lengthAdjust="spacingAndGlyphs" font-weight="'+weight+'">'+s+'</text>';
 let art='';
 if(id===0){
 art=rect(0,0,600,600,cream)+type('JAZZ',34,105,324,106,red)+type('AFTER',398,64,148,32)+type('DARK',369,106,190,48,ink,'Georgia,serif')+
 rect(51,126,498,383,red)+path('M49 126H122L144 326L110 509H49ZM500 126H550V509H502L470 391L516 385Z')+
 path('M111 112L149 124L172 432L119 524L131 380ZM371 107L500 119L464 230L411 242ZM316 286L508 346L511 371L302 329Z',cream)+
 path('M88 515Q123 373 161 338L217 312L299 345L354 361L398 441L452 516L297 562L257 457L233 512Z')+
 path('M190 290L257 274L282 347L233 366L197 321Z','#921e18')+
 path('M185 311L223 338L245 352L258 343L258 402L231 369L127 493L167 390L153 365ZM262 378L275 334L313 344Z',cream)+
 path('M183 181L293 136L340 173L345 216L330 248L311 290L289 322L263 324L227 301L198 261Z')+
 path('M185 195L301 148L336 177L323 210L332 220L310 234L314 265L301 291L282 319L242 301L204 256Z',red)+
 path('M155 164L178 160L160 142L227 135L220 121L299 124L343 140L364 166L394 179L351 174L372 199L341 187L325 164L291 181L300 158L284 178L239 187L207 177L212 198L202 215L219 247L195 233L181 207L176 182L147 198Z')+
 path('M212 226Q232 198 263 217L270 248L283 261L269 268L270 263L276 260L264 249L255 220L238 219ZM286 212Q299 189 323 193L309 206Z')+
 path('M214 231Q238 220 254 232Q237 243 214 231M290 219L312 210Q309 222 290 219',cream)+dot(238,231,7)+dot(301,216,5)+
 path('M209 227L248 225L257 233L242 229ZM248 284L265 278L274 281L288 278L287 284L264 288ZM255 293L280 291L271 297Z')+
 path('M398 454L440 251L426 223L468 179L486 199L474 220L461 216L455 244L444 247L435 349L475 401L486 416L449 405L443 442Z')+
 path('M427 244L460 232L428 379L411 378Z',gold)+
 path('M464 165L528 141L530 172L481 183L462 207L439 199Z')+
 path('M334 384L391 397L439 329L450 354L414 448L362 457Z')+
 path('M400 369L428 346L449 353L452 362L426 356L411 379ZM372 426L415 422L446 391L454 397L419 437Z',cream)+
 repeat(7,i=>dot(445-i*2.7,257+i*13,3.5,ink))+
 type('NORA VALE',43,566,238,47,ink,'Georgia,serif')+type('QUARTET',44,582,137,13)+type('STEREO • BH 001',371,549,115,13)
 }else if(id===1){
 art=rect(0,0,600,600,'#eda024')+dot(287,309,233,red)+repeat(10,i=>path('M394 305L600 '+(42+i*51)+'V'+(69+i*51)+'Z',cream))+
 '<g transform="rotate(-18 300 300)">'+path('M25 277H390Q492 278 540 196V422Q474 334 394 334H31V318H334V295H25Z')+rect(131,344,227,28)+dot(132,331,41)+dot(132,331,18,red)+repeat(3,i=>rect(175+i*58,240,33,155)+rect(166+i*58,230,51,12)+rect(181+i*58,257,5,98,cream))+'</g>'+type('HIGH',32,148,329,145)+type('BRASS',30,563,537,145)+type('THEO CLAY TRIO',369,56,190,23)
 }else if(id===2){
 art=rect(0,0,600,600,'#18213b')+dot(435,152,113,'#8cd3da')+dot(394,124,99,'#18213b')+
 repeat(11,i=>'<g transform="translate('+(i*56-4)+' '+(367-82*Math.sin(i*.45))+') rotate('+(5-i)+')">'+rect(0,0,52,345,i%3===0?'#84b9c6':cream)+(![2,6,9].includes(i)?rect(41,0,23,151,ink):'')+'</g>')+type('NIGHT',34,124,369,111,cream,'Georgia,serif')+type('keys',43,219,234,99,'#86c9e0','Georgia,serif')+type('LEA PARK',388,551,96,22)
 }else if(id===3){
 art=rect(0,0,600,600,'#93b9ad')+dot(413,242,147,'#d74419')+repeat(12,i=>{
 let h=[145,230,290,210,138,199,345,265,379,234,315,247][i];
 return rect(i*53-12,600-h,54,h,[blue,'#246a68',ink][i%3])+repeat(30,j=>j%7===1?'':rect(i*53-7+j%3*13,616-h+Math.floor(j/3)*19,6,10,[cream,gold,'#a2bab3'][(i*j+j)%3]))
 })+type('SKYLINE',31,120,538,113)+type('THE LOOM QUINTET',37,158,299,29)+path('M0 540L600 456L600 600H0Z',ink)+type('BLUE HOUR IN STEREO',30,578,231,19,cream)
 }else if(id===4){
 art=rect(0,0,600,600,cream)+repeat(5,i=>'<g transform="translate('+[22,218,577,359,111][i]+' '+[110,32,197,450,487][i]+')">'+repeat(9,j=>dot(0,0,171-j*18,[red,ink,cream,'#bc741e'][(i+j)%4]))+'</g>')+rect(0,219,600,159,ink)+type('TEMPO',24,344,554,133,cream)+type('OTIS BELL FOUR',33,404,233,21)
 }else{
 art=rect(0,0,600,600,'#675d8a')+repeat(13,i=>rect(0,i*51,600,i%2?8:12,'#383251'))+
 path('M245 643Q109 528 276 383Q309 347 275 306Q245 198 406 173Q592 202 509 339Q489 363 538 400Q644 480 566 600Z','#d46c3c')+path('M380 29H418L442 355H351Z')+dot(394,49,37)+path('M353 363H441L412 542H376Z')+rect(338,365,113,15,cream)+repeat(4,i=>rect(374+i*13,55,2,392,cream))+type('DEEP',22,172,288,119,cream,'Georgia,serif')+type('END',22,275,245,110,cream,'Georgia,serif')+type('AMES &amp; CO.',28,331,174,26,cream)
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" aria-hidden="true">'+art+'</svg>'
}
function textures(){
 function paint(id,w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const ctx=c.getContext('2d');fn(ctx,w,h);
 document.documentElement.style.setProperty('--'+id,'url('+c.toDataURL('image/jpeg',.92)+')')
 }
 function grain(ctx,w,h,kind){
 const a=ctx.createImageData(w,h),data=a.data,wood=kind<2;
 for(let x=0;x<w;x++){
 const u=kind===1?x/2:x,s=Math.sin(u*.004),t=Math.sin(u*.009);
 for(let y=0;y<h;y++){
 const i=4*(y*w+x);let j;
 if(wood){
 let v=y+6*s+2*t+3*Math.sin(y*.022+s*3)+1.34*Math.sin(u*.024+y*.007)+Math.sin(u*.072+y*.035)*.76;
 let d=Math.sqrt((u-480)**2*.011+(y-580)**2),k=Math.max(0,1-d/170);
 v+=k*13*Math.cos(d*.097);
 j=118+12*Math.sin(v*.042)+10*Math.sin(v*.182)+9*Math.sin(v*.579)+6*Math.cos(v*1.8)+9*Math.sin(v*3.12+Math.sin(v*.09)*3)+28*(random()-.5)+9*Math.sin(u*.021+v*2);
 if(Math.sin(v*.94+Math.sin(v*.03)*3)>.84)j-=21*random()
 data[i]=j;data[i+1]=j*.623;data[i+2]=j*.394
 }else{
 j=kind===2?251-random()*23+random()*11+(random()<.047?-random()*62:0):128+(random()-.5)*38+Math.sin(y*3)*6;
 data[i]=data[i+1]=data[i+2]=j
 }data[i+3]=255
 }}
 ctx.putImageData(a,0,0)
 if(wood){
 for(let j=0;j<10200;j++){
 let x=random()*w,y=random()*h;ctx.strokeStyle=random()>.4?'#321a0d31':'#ecab6819';ctx.lineWidth=random()*1.8;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+60,y+4*random(),x+random()*190,y+random()*4-2);ctx.stroke()
 }
 for(let y of [108,398,747]){ctx.fillStyle='#1a0b0691';ctx.fillRect(0,y,w,2);ctx.fillStyle='#fed59142';ctx.fillRect(0,y+2,w,1)}
 }else if(kind===2){
 for(let i=0;i<830;i++){
 ctx.fillStyle='#75451b44';ctx.fillRect(random()*w,random()*h,random()*4,.7)
 }
 }
 }
 paint('walnut',1740,897,(...a)=>grain(...a,0));paint('crate',580,760,(...a)=>grain(...a,1));paint('paper-texture',684,684,(...a)=>grain(...a,2));paint('steel',590,452,(...a)=>grain(...a,3));
 const g=$('spines').getContext('2d');
 for(let x=-45;x<620;){
 let w=4+random()*17;g.save();g.translate(x,random()*57+9);g.rotate(-.03-random()*.056);
 g.fillStyle=ink;g.fillRect(-3,0,w+6,919);
 g.fillStyle=[cream,'#d1b07e','#a44026','#556761','#c88b5a','#f7dfc6','#373434'][Math.floor(random()*7)];g.fillRect(0,0,w,907);g.fillStyle='#fff7';g.fillRect(1,1,2,904);g.fillStyle='#16080588';g.fillRect(w*.7,0,w*.3,907);
 g.fillStyle='#16080565';for(let j=0;j<100;j++)g.fillRect(3,12+random()*872,w*.44,random()*4)
 g.restore();x+=w+2
 }
}
textures()
