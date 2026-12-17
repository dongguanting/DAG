'use strict';
const records=[
 ['Night Ferry','The Otis Vale Trio','#c54a28',114,0,['Slipstream','Lower Pier','Across the Narrows']],
 ['Soft Steps','Ada Hill Quartet','#315575',89,5,['A Little Later','So It Goes','Velvet Stair']],
 ['Brass No. 9','Earl Wynn & Co.','#d68623',148,2,['Nine Lives','Horn Talk','Easy Exit']],
 ['Sea Glass','The Iris Reed Duo','#29877e',103,7,['Quiet Tide','Foam Lines','Visible Stars']],
 ['Intervals','Len West Ensemble','#763a54',127,3,['Short Notice','Space Between','Out of Line']],
 ['Red Eye','Cole Wynn Quintet','#a83b30',164,8,['Switchback','Overnight Local','Dawn Train']]
];
let seed=1971;
function random(){seed=seed*16807%2147483647;return seed/2147483647}
function canvas(w,h=w){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')
}
const wood=canvas(1400,820);
for(let y=0;y<820;y++){
 const t=5*Math.sin(y*.135)+3*Math.sin(y*.51)+random()*8;
 wood.fillStyle='hsl(24,46%,'+(28+t)+ '%)';wood.fillRect(0,y,1400,1)
}
for(let i=0;i<11000;i++){
 const y=random()*820,x=random()*1400;
 wood.beginPath();wood.moveTo(x-520,y);wood.bezierCurveTo(x-160,y+10*Math.sin(y/57),x+80,y-16*Math.sin(y/42),x+650,y+2);
 wood.strokeStyle=random()>.49?'#f1a46816':'#30140521';wood.lineWidth=random()*1.45;wood.stroke()
}
document.body.style.setProperty('--grain','url('+wood.canvas.toDataURL('image/jpeg',.9)+')');
const ink='#111d28',cream='#f2dfb8',red='#da492d',teal='#317c80',gold='#f4b239';
function illustration(record,index){
 const c=canvas(800);
 function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function dot(color,x,y,r){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()}
 function polygon(color,...points){
  c.fillStyle=color;c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.fill()
 }
 function type(text,color,x,y,size,w,font='bold Arial'){
  c.font=font.replace('Arial',size+'px Arial').replace('Georgia',size+'px Georgia');
  c.fillStyle=color;c.fillText(text,x,y,w)
 }
 rect([red,teal,cream,'#adcaba',ink,gold][index],0,0,800,800);
 switch(index){
 case 0:
  dot(cream,557,388,187);
  rect(ink,0,519,800,281);
  for(let i=0;i<32;i++)rect(i%4?cream:red,310+random()*190,545+i*8,random()*230+50,2+random()*4);
  polygon(ink,44,453,746,412,646,526,119,531);
  polygon(ink,135,451,136,401,505,376,612,427);
  polygon(ink,231,399,228,351,431,338,481,390);
  polygon(ink,290,352,263,264,339,262,359,351);
  polygon(ink,264,278,124,224,251,237,190,203,324,254);
  rect(ink,512,288,6,115);
  polygon(ink,518,292,604,307,518,318);
  for(let j=0;j<2;j++)for(let i=0;i<12;i++)rect(cream,161+i*29,412-i*1.8+46*j,17,11);
  type('NIGHT FERRY',ink,22,177,177,750);
  type('The Otis Vale Trio',cream,28,223,41,390,'italic Georgia');
  break;
 case 1:
  for(let i=0;i<9;i++){
   rect(i%2?ink:cream,i*92,690-i*60,97,560);
   dot(i%3?gold:red,40+i*92,642-i*60,39)
  }
  type('soft',cream,25,208,202,600,'italic Georgia');type('steps',cream,117,375,202,640,'italic Georgia');break;
 case 2:
  for(let i=0;i<10;i++){
   dot(i%3?gold:red,86+i*71,360+90*Math.sin(i*.9),96);
   dot(ink,86+i*71,360+90*Math.sin(i*.9),64)
  }
  type('BRASS',ink,25,198,203,740);type('No. 9',red,88,718,265,670,'bold Georgia');break;
 case 3:
  for(let i=0;i<16;i++)for(let j=0;j<6;j++)dot([teal,cream,ink][(i+j)%3],i*58,785-j*61+57*Math.sin(i*.33),48);
  dot(red,584,257,145);type('Sea Glass',ink,39,230,176,715,'Georgia');break;
 case 4:
  for(let i=0;i<19;i++){
   const h=random()*450;
   rect([red,cream,teal,gold][i%4],i*43,620-h,30,h)
  }
  type('INTERVALS',cream,27,147,143,744);break;
 case 5:
  dot(ink,400,493,305);dot(red,400,493,254);
  polygon(cream,49,492,380,302,749,492,392,676);
  dot(ink,400,491,152);dot(gold,347,441,39);
  type('RED EYE',red,22,191,195,750)
 }
 const text=index===4||index===1||index===0?cream:ink;
 type('BH  /  00'+(index+1),text,30,42,22,190);
 type('HIGH FIDELITY    •    STEREO',text,454,42,20,310);
 type(index?record[1].toUpperCase():'BLUE HOUR',text,31,762,30,580);
 for(let i=0;i<99000;i++){
  c.fillStyle=random()>.5?'#ffefcf22':'#00000017';
  c.fillRect(random()*800,random()*800,random()*3,random()*2)
 }
 c.strokeStyle='#f5ebc67a';c.lineWidth=5;c.strokeRect(1,1,798,798);
 return c.canvas
}
const covers=records.map(illustration);
const images=covers.map(c=>c.toDataURL('image/jpeg',.92));
