// Pacific Drift. All paths are drawn in a 600 × 800 design grid.
function makeEdition() {
  const inks = ['#fc4826', '#154bc2', '#edaa1c'];
  let seed = 158219;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const jitter = () => random() - random();
  function sheet() {
    const canvas = document.createElement('canvas');
    canvas.width = 1800;
    canvas.height = 2400;
    const c = canvas.getContext('2d');
    c.scale(3, 3);
    return c;
  }
  const paper = sheet();
  const surface = paper.createImageData(1800, 2400);
  const pixels = surface.data;
  for (let i = 0; i < pixels.length; i += 4) {
    const tint = jitter() * 17 - (random() < .018 ? 24 : 0);
    pixels[i] = 252 + tint;
    pixels[i+1] = 248 + tint;
    pixels[i+2] = 234 + tint;
    pixels[i+3] = 255;
  }
  paper.putImageData(surface, 0, 0);
  for (let i = 0; i < 42000; i++) {
    const x = random()*600, y = random()*800;
    paper.fillStyle = random() < .4 ? '#8061331a' : '#ffffff88';
    paper.beginPath();
    paper.ellipse(x, y, .2 + random()**3 * 2.6, .08 + random()*.22, random()*3.14, 0, Math.PI*2);
    paper.fill();
  }

  let ctx;
  function shape(d) { ctx.fill(new Path2D(d)); }
  function disk(x,y,r) {
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fill();
  }
  function knockOut(draw) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    draw();
    ctx.restore();
  }
  function inside(d,draw) {
    ctx.save();
    ctx.clip(new Path2D(d));
    draw();
    ctx.restore();
  }
  // Tapered, asymmetric strokes leave thin slivers of paper between the large forms.
  function stroke(x,y,w,h,tilt=0) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(tilt);
    ctx.scale(w,h);
    shape('M-.52 0 Q-.27 -.6 .04 -.43 L.55 0 Q.07 .6 -.15 .35Z');
    ctx.restore();
  }
  const headland = 'M17 266 L64 281 86 299 121 309 136 321 170 332 203 362 218 367 243 397 272 408 288 424 279 428 299 435 238 441 221 454 155 463 118 471 146 482 97 489 86 503 24 513Z';
  const coast = 'M576 484 C493 507 457 541 403 572 C348 603 294 608 252 624 C198 643 221 664 296 667 C431 673 453 719 320 785 L580 777Z';
  const ridge = 'M27 307 L79 321 102 344 132 351 171 380 186 408 215 421 229 446 192 469 146 473 180 487 158 493 192 498 125 507 114 519 43 542 22 533Z';
  const birds = [
    [99,196,.71,-.17],[147,169,1.03,.12],[171,210,.52,-.28],
    [212,185,.4,-.13],[120,218,.36,.24]
  ];
  function vermilion() {
    disk(342,275,174);
    knockOut(() => {
      shape('M148 387 Q290 385 518 388 L516 491H156Z');
      for (let i=0;i<22;i++) {
        stroke(327+jitter()*155,380+random()*10,40+random()*148,.3+random()*1.5);
      }
      for (let i=0;i<13;i++) {
        stroke(175+jitter()*80,250+jitter()*5,40+random()*130,.6+random()*2);
        stroke(505+jitter()*48,191+jitter()*4,22+random()*89,random()*2);
      }
    });
    // Sunset broken into a triangle of small, horizontal reflections.
    for (let i=0;i<230;i++) {
      const t = random()**1.6;
      stroke(353+jitter()*(122-69*t),388+158*t,7+random()*(106-59*t),.5+random()*4,-.08*t);
    }
    inside(headland, () => {
      shape('M13 302 L97 325 104 339 145 351 180 372 203 403 235 421 238 440 317 451H7Z');
      for(let i=0;i<180;i++) stroke(128+jitter()*155,371+jitter()*60,40*random(),1+random()*2,1.12);
    });
  }
  function ochre() {
    shape(headland);
    shape(coast);
    shape('M575 324 548 332 520 350 487 356 465 370 423 379 390 386 577 388Z');
    knockOut(() => {
      for (let i=0;i<125;i++) {
        const x=40+random()*202;
        stroke(x,278+.55*(x-40)+jitter()*29,5+random()*38,random()*2,1.18);
      }
      for (let i=0;i<240;i++) {
        const x=199+random()*360;
        stroke(x,660+jitter()*84,5+random()*37,random()*1.6,-.03);
      }
      shape('M425 640Q549 600 571 572 Q533 611 425 640');
    });
    // Small sunlit rock outcrops.
    shape('M293 462l17 -8 11 2 8 6z M246 471l17 -10 17 3 6 5z M114 548l13 -15 17 -4 17 9 22 4z');
    for(let i=0;i<110;i++) stroke(146+jitter()*170,463+jitter()*31,4+random()*45,random()*3);
  }
  function cobalt() {
    birds.forEach(([x,y,s,r]) => {
      ctx.save();
      ctx.translate(x,y); ctx.rotate(r); ctx.scale(s,s);
      shape('M-26 -8 Q-9 -8 0 0 Q10 -9 25 -9 Q9 -5 1 5 L-1 5 Q-9 -4 -26 -8');
      ctx.restore();
    });
    shape('M595 351 541 362 530 370 511 371 482 381 460 384 435 390H578Z');
    shape('M28 382 Q284 388 599 385V784H25Z');
    shape(ridge);
    knockOut(() => {
      // Thin ripples below the horizon give way to long swells in the foreground.
      for (let i=0; i<730; i++) {
        const t = random()**1.7;
        const x = 145+random()*460;
        const y = 385+225*t;
        if(x<287 && y<468-(x-170)*.24) continue;
        stroke(x,y,4+random()*(48+t*75),.4+random()*(1.5+t*2.7),-.19*t+(jitter()*.02));
      }
      for(let i=0;i<200;i++) {
        const t=random();
        stroke(355+jitter()*(115-44*t),388+t*182,7+random()*68,random()*4+.7,-.05*t);
      }
      shape('M27 535L96 518 119 503 177 497 148 495 207 483 170 482 222 470 174 476 122 489 140 490 99 500 87 514Z');
      shape('M34 594 C156 565 276 592 447 525 Q395 552 302 568 Q193 586 134 580Z');
      shape('M34 634 Q94 605 244 590 Q338 579 445 539 Q356 580 237 596 C125 610 86 621 30 657Z');
      shape('M21 726 Q96 664 161 680 Q244 696 333 688 Q234 704 157 687 Q111 676 21 726');
      shape('M116 780 Q204 731 306 750 Q240 750 151 775Z');
      // Blank sand and a curling tongue of surf.
      shape('M580 494C468 537 446 589 311 617 C218 637 224 650 295 654 C457 662 472 734 357 784H580Z');
      shape('M576 470C456 507 458 562 294 602 C169 633 179 666 295 673 C412 682 408 726 303 779 L326 779 C448 726 415 679 292 669 C189 660 182 636 299 606 C478 562 456 512 576 474');
      for(let i=0;i<1600;i++) {
        const t=random();
        const x=293+277*t;
        const y=603-127*t+15*Math.sin(t*3.7);
        disk(x,y+jitter()*15,.24+random()**3*2.1);
      }
      inside(ridge, () => {
        for(let i=0;i<245;i++) {
          const x = 23+random()*210;
          stroke(x,312+.67*(x-23)+jitter()*80,random()*71,random()*1.7,1.25+jitter()*.1);
        }
      });
      for(let i=0;i<185;i++) {
        const x=24+random()*330;
        stroke(x,604+jitter()*47-.14*x,4+random()*30,.5+random()*2,-.26);
      }
    });
    // Dry rocks and slashes of shadow on the sand.
    shape('M95 548 127 533 132 540 155 538 160 544 178 546Z M234 475 262 463 278 469Z M297 464 306 457 323 464Z');
    shape('M575 622 534 629 522 648 494 655 486 670 460 687 441 715 430 741 399 753 381 780H584Z');
    knockOut(() => {
      for(let i=0;i<184;i++) stroke(518+jitter()*80,696+jitter()*56,7+random()*64,random()*2.2,-.97+jitter()*.24);
    });
  }

  const plates = [vermilion,cobalt,ochre].map((draw,n) => {
    ctx = sheet();
    ctx.fillStyle = inks[n];
    ctx.save();
    ctx.translate([1.3,-.8,.3][n],[-1,.4,1.8][n]);
    inside('M35 35H565V765H35Z', draw);
    ctx.restore();
    // Each plate carries a cross at each corner and midway along both long edges.
    for (const x of [19,581]) for (const y of [20,400,780]) {
      ctx.fillRect(x-6,y-.37,12,.74);
      ctx.fillRect(x-.37,y-6,.74,12);
    }
    const data = ctx.getImageData(0,0,1800,2400);
    const p = data.data;
    for (let i=3;i<p.length;i+=4) {
      if (!p[i]) continue;
      const mottling = random() < .041 ? .2+random()*.58 : 1;
      p[i] *= (1-random()**2*.31)*mottling;
    }
    ctx.putImageData(data,0,0);
    knockOut(() => {
      ctx.globalAlpha = .32;
      for (let i=0;i<27000;i++) disk(35+random()*530,35+random()*730,.25+random()**3*.8);
    });
    return ctx.canvas;
  });

  return { inks, plates, paper:paper.canvas };
}
