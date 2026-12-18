// Hoop Squad • the park half-court and the indoor arena share one floor projection.
(() => {
  'use strict';
  const ink = '#17163e', cream = '#fff6df', tau = Math.PI * 2;

  function paintGym(c, { w, h, park, full, top, bottom, project, unit: u, rims, steps=false }) {
    c.save();
    c.lineCap = c.lineJoin = 'round';
    const height = bottom - top, horizon = top - .048 * height;
    const lw = Math.max(1.5, 3.3 * u);
    let clearArc;
    let seed = 17;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const pick = colors => colors[Math.floor(random() * colors.length)];
    function gradient(y1, y2, ...colors) {
      const g = c.createLinearGradient(0, y1, 0, y2);
      colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
      return g;
    }
    function rect(fill, x, y, width, hh) {
      c.fillStyle = fill;
      c.fillRect(x, y, width, hh);
    }
    function oval(fill, x, y, rx, ry) {
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, tau);
      c.fillStyle = fill;
      c.fill();
    }
    function shape(points, fill, stroke, size) {
      c.beginPath();
      for (const [x, y] of points) c.lineTo(x, y);
      if (fill) {
        c.closePath();
        c.fillStyle = fill;
        c.fill();
      }
      if (stroke) {
        c.lineWidth = size;
        c.strokeStyle = stroke;
        c.stroke();
      }
    }
    function glow(x, y, r, color) {
      const light = c.createRadialGradient(x, y, 0, x, y, r);
      light.addColorStop(0, color);
      light.addColorStop(1, color.slice(0, 7) + '00');
      rect(light, x-r, y-r, 2*r, 2*r);
    }

    function arena() {
      const sky = horizon;
      rect(gradient(0, sky, '#181538', '#403c85', '#171842'), 0, 0, w, sky);
      // Steel lighting truss, pennants and banks of floodlights.
      const step = w / 12;
      for (let i = -1; i < 13; i++) {
        const x = i * step, cx = x + step * .5;
        shape([[x,0],[cx,.25*sky],[x+step,0]], null, '#171a49', 8*u);
        if (i % 3) {
          const color = i < 6 ? '#fbfcff' : '#b34366', k = Math.min(step*.26,sky*.16);
          shape([[cx-k,0],[cx+k,0],[cx+k,sky*.32],[cx,sky*.41],[cx-k,sky*.32]], color, ink, 3*u);
          shape([[cx-k,sky*.26],[cx,sky*.35],[cx+k,sky*.26]], null, '#fec353', 4*u);
        }
      }
      rect('#151540', 0, .18*sky, w, .072*sky);
      rect('#5f60ba', 0, .225*sky, w, .012*sky);
      const rows = 5;
      for (let row = 0; row < rows; row++) {
        const y = sky * (.46 + .093 * row), size = sky * (.028 + .0023*row);
        rect('#20205a', 0, y - .9*size, w, size * 3);
        rect('#7668a4', 0, y - .9*size, w, 1.2*u);
        for (let x = (row%2-1)*size; x < w+size; x += 2.45*size) {
          // Dim upper seats and small breaks for the aisles.
          if (Math.abs((x/w-.5) * 5 - Math.round((x/w-.5)*5)) < .049) continue;
          const cy = y + size * (random()-.5);
          const team = x < w/2 ? '#f4f3ef' : '#ea6480';
          const shirt = pick([team,team,'#725bbe','#ffbc5c','#a0b4f6','#484392']);
          const face = pick(['#efae8d','#a56160','#ffcea4','#cb856d']);
          if (random() < .28) {
            shape([[x-size*1.45,cy-size],[x,cy+size*1.6],[x+size*1.45,cy-size]], null, shirt, size*.67);
          }
          oval(shirt, x, cy + 1.6*size, size*1.25, size*1.1);
          oval(ink, x, cy, size, size*1.05);
          oval(face, x, cy+size*.23, size*.76, size*.7);
        }
      }
      rect(gradient(.35*sky, .89*sky, '#1f1952d8','#2e266956'), 0, .35*sky, w, .54*sky);
      for (const k of [.104, .363, .637, .896]) {
        const x = k*w, y = sky*.25, r = Math.min(step,sky*.5);
        rect('#101136', x-.65*r, y-r*.18, r*1.3, r*.36);
        for (let i=-3; i<=3; i++) {
          const px = x+i*r*.166;
          oval('#f7ffff', px, y, r*.061, r*.079);
          glow(px, y, r*.26, '#99ecffbb');
        }
        shape([[x-.56*r,y],[x+.56*r,y],[x+1.76*r,sky],[x-1.76*r,sky]],
          gradient(y,sky,'#a4f2ff66','#93bbff00'));
        glow(x, y, r*1.15, '#82d7ff88');
      }
      // Illuminated cushion panels at courtside.
      rect('#131440', 0, .85*sky, w, .16*sky);
      for (let i=0; i<10; i++) {
        const x=i*w/10, color=i<5?'#fff':'#ff7d79';
        rect(i<5?'#272852':'#672b60', x+2*u, sky*.869, .1*w-4*u, sky*.105);
        rect(color, x+2*u, sky*.869, .1*w-4*u, 2*u);
        for (let j=-1; j<=1; j++) {
          const cx=x+.05*w+j*7*u;
          shape([[cx,.895*sky],[cx+(i<5?4:-4)*u,.925*sky],[cx,.955*sky]],null,color,2.5*u);
        }
      }
    }
    function sunset() {
      rect(gradient(0,horizon,'#4937b1','#ffad92','#804289'),0,0,w,horizon);
      if (park?.naturalWidth) {
        // Keep the disc of the setting sun round on extra wide displays.
        const sw=park.naturalWidth, sh=park.naturalHeight;
        const hh=Math.max(horizon,Math.min(horizon*1.27,w*sh/sw));
        const disc=.073*hh*sw/sh, sx=.288*w;
        const src=[0,sw*.215,sw*.361,sw], dst=[0,sx-disc,sx+disc,w];
        for (let i=0;i<3;i++)
          c.drawImage(park,src[i],0,src[i+1]-src[i],sh,dst[i],horizon-hh,dst[i+1]-dst[i]+.5,hh);
      }
      rect('#382157', 0, horizon-2*u, w, 3*u);
    }

    // Generate markings in court coordinates so all arcs follow the playable floor.
    function floor(points, fill, stroke, size=lw) {
      shape(points.map(([x,y]) => {
        const p = project(x,y);
        return [p.x,p.y];
      }), fill, stroke, size);
    }
    function arc(cx, rx, ry, start=0, end=tau) {
      const n = Math.ceil(Math.abs(end-start)*14);
      return Array.from({length:n+1}, (_,i) => {
        const a = start+(end-start)*i/n;
        return [cx+rx*Math.cos(a), .5+ry*Math.sin(a)];
      });
    }
    function parquet() {
      const rows = 42;
      for (let j=0; j<rows; j++) {
        const a=j/rows, b=(j+1)/rows;
        for (let x=0; x<1;) {
          const end=Math.min(1, x+.065+random()*.11);
          floor([[x,a],[end,a],[end,b],[x,b]],pick(['#fff2b127','#a9523612','#fff3c016','#a0524016']), '#77313a25', u*.75);
          floor([[x,.3*a+.7*b],[end,.3*a+.7*b]], null, '#fffbcf1c', u);
          x=end;
        }
      }
    }
    function key(dir) {
      const base=dir>0?1:0, side=dir>0?'#c84760':'#e4e5ef';
      // The step-mode rule engine measures from the endline in metres.
      // Preserve the original layouts for the practice and free-move saves.
      const metres=full?28:11;
      const hoop=steps?1.575/metres:full?.09:.12;
      const length=steps?5.8/metres:full?.227:.408;
      const rx=steps?1.8/metres:full?.064:.128;
      const lane=steps?2.45/15:.165;
      const line = full?'#fff9dded':'#fff5e5ed';
      const mark = (points, fill, stroke=line, size=lw) =>
        floor(points.map(([x,y])=>[base-dir*x,y]),fill,stroke,size);
      const angle=steps?Math.asin(6.6/6.75):1.36;
      const three=arc(hoop,steps?6.75/metres:full?.245:.478,.45,-angle,angle);
      const perimeter=[[0,three[0][1]],...three,[0,three[three.length-1][1]]];
      if(steps&&!full)clearArc=perimeter.map(([x,y])=>{const q=project(1-x,y);return [q.x,q.y]});
      mark(perimeter,
        full?'#fff5b321':gradient(top,bottom,'#8c95da','#6e7cc2','#53549e'));
      const paint = full
        ? gradient(top,bottom,side,dir>0?'#d96361':'#fffdf1',side)
        : gradient(top,bottom,'#ffae79','#ef8c76','#be5872');
      mark([[0,.5-lane],[length,.5-lane],[length,.5+lane],[0,.5+lane]],paint,dir<0?'#292555a6':line);
      mark(arc(length,rx,.12,-Math.PI/2,Math.PI/2), null);
      c.setLineDash([6*u,6*u]);
      mark(arc(length,rx,.12,Math.PI/2,Math.PI*1.5),null,dir<0?'#29255591':'#fff5dbab',lw*.72);
      c.setLineDash([]);
      if(steps){
        const noCharge=arc(hoop,1.3/metres,1.3/15,-Math.PI/2,Math.PI/2);
        mark([[1.2/metres,.5-1.3/15],...noCharge,[1.2/metres,.5+1.3/15]],
          null,dir<0?'#292555ac':line,lw*.82);
        for(const d of [-1,1]){
          const y=.5+d*lane;
          for(const m of [1.75,2.6,3,3.85,4.7])mark([[m/metres,y],[m/metres,y+d*.015]],null,line,lw*.86);
          mark([[2.6/metres,y+d*.008],[3/metres,y+d*.008]],null,line,lw*1.65);
          if(full)mark([[8.325/metres,.5+d*.5],[8.325/metres,.5+d*.51]],null);
        }
        return;
      }
      mark(arc(hoop,rx*.69,.084,-Math.PI/2,Math.PI/2),null,dir<0?'#29255591':'#fff1dda6',lw*.78);
      for (const d of [-1,1]) for (let i=1; i<5; i++) {
        const x=length*i/5;
        mark([[x,.5+d*.165],[x,.5+d*.187]],null,line,lw*.9);
      }
    }
    function centre() {
      if (!full) {
        if(steps)return;
        floor(arc(0,.113,.137,-Math.PI/2,Math.PI/2),'#43387f','#fff5ed');
        floor(arc(0,.094,.116,-Math.PI/2,Math.PI/2),null,'#faa37c',lw*1.5);
        return;
      }
      floor([[.5,steps?-.01:0],[.5,steps?1.01:1]],null,cream);
      floor(arc(.5,steps?1.8/28:.071,steps?.12:.13),'#313876',cream);
      floor(arc(.5,.061,.111),'#20245a','#aaa4eb',lw*.7);
      floor([[.493,.419],[.527,.419],[.506,.485],[.533,.485],[.478,.584],[.492,.514],[.471,.514]],
        '#ffce31','#fff49e',lw*.65);
    }
    function reflections() {
      const highlights = full?[.105,.362,.638,.895]:[.288];
      for (const k of highlights) {
        const x = k*w, width = (full?.086:.22)*w;
        const shine=c.createLinearGradient(x-width,0,x+width,0);
        shine.addColorStop(0,'#fff0cf00');
        shine.addColorStop(.5,full?'#fffbcc38':'#ffd79866');
        shine.addColorStop(1,'#fff0cf00');
        rect(shine,x-width,horizon,width*2,h-horizon);
        for (let i=0;i<(full?48:88);i++) {
          const y=horizon+(h-horizon)*random()**1.5;
          rect(full?'#fffbd026':'#ffdf9c55',x-width*.5+width*random()*.74,y,width*(.08+random()*.4),u*(.8+random()*1.5));
        }
      }
    }

    // The support pad sits outside the baseline. A foreshortened glass board
    // leaves the target ring unobstructed, including on narrower screens.
    function board({x,y,r,dir}) {
      const base = project(dir>0?1:0,.5);
      const pole = Math.max(2,(base.x-x)*dir/r + .65);
      const ground = (base.y-y)/r;
      c.save();
      c.translate(x,y);
      c.scale(r*dir,r);
      oval('#16134270',pole-.45,ground,1.63,.26);
      const rail = [[pole,ground],[pole,-.1],[1.48,-1.14]];
      const brace = [[pole,1.74],[1.48,.05]];
      shape(brace,null,ink,.29);
      shape(brace,null,'#8691c7',.14);
      shape(rail,null,ink,.48);
      shape(rail,null,'#60699a',.26);
      shape([[pole-.09,ground-1],[pole-.09,0],[1.48,-1.09]],null,'#a6c7ee',.067);
      const pad=Math.min(ground*.63,3.35);
      const padColor = full ? dir>0?'#a43355':'#f5f5ff' : '#283e94';
      shape([[pole-.42,ground],[pole-.42,ground-pad],[pole+.42,ground-pad],[pole+.42,ground]],padColor,ink,.142);
      rect('#ffffff38',pole-.325,ground-pad+.1,.16,pad-.22);
      rect('#1314396e',pole+.2,ground-pad+.1,.14,pad-.22);
      for (let i=0;i<2;i++)
        shape([[pole-.16,ground-.83-i*.29],[pole,ground-1-i*.29],[pole+.16,ground-.83-i*.29]],null,dir<0?ink:'#fff6c9',.082);
      c.translate(1.42,0);
      c.transform(1,.46,0,1,0,0);
      rect('#252857',-.66,-2.46,1.78,3.05);
      const frame = (a,b,t,l,fill,stroke,weight) =>
        shape([[a,b],[a+t,b],[a+t,b+l],[a,b+l],[a,b]],fill,stroke,weight);
      frame(-.89,-2.53,1.78,3.02,gradient(-2.53,.49,'#b3ecfc','#86bdef','#7774d2'),ink,.18);
      shape([[-.78,.09],[-.78,-.86],[-.21,-2.41],[.13,-2.41]],'#fffffa65');
      shape([[-.49,.35],[.49,-2.4],[.63,-2.4],[-.32,.35]],'#ffffff44');
      frame(-.73,-2.34,1.46,2.64,null,cream,.094);
      frame(-.37,-1.25,.74,1.25,null,'#3d3d8b',.19);
      frame(-.37,-1.25,.74,1.25,null,'#fffdeb',.108);
      frame(-.19,-.17,.38,.36,'#ec442d',ink,.082);
      c.restore();
    }
    if (full) arena(); else sunset();
    rect(full?gradient(horizon,h,'#2a3a82','#344695','#1e2157')
      :gradient(horizon,h,'#ad7099','#7a5bab','#343577'),0,horizon,w,h-horizon);
    const bounds = [[0,0],[1,0],[1,1],[0,1],[0,0]];
    floor(bounds,full?gradient(top,bottom,'#ffc480','#eaa763','#d98650')
      :gradient(top,bottom,'#788cc8','#5962af','#443f8b'),ink,lw*3.5);
    if (full) parquet();
    if (full) key(-1);
    key(1);
    centre();
    floor(bounds,null,cream,lw*1.18);
    reflections();
    if (!full) for (let i=0;i<1850;i++) {
      rect(i%2?'#32184922':'#ffefd428',random()*w,horizon+random()*(h-horizon),u*(1+random()*7),u);
    }
    rect(gradient(bottom,h,'#19194800','#101139bd'),0,bottom,w,h-bottom);
    for (const rim of rims) board(rim);
    c.restore();
    return clearArc;
  }

  function paintRim(c, {x,y,r,dir}, dip, front) {
    c.save();
    c.translate(x,y);
    c.scale(r*dir,r);
    c.lineCap=c.lineJoin='round';
    function lip(start,end,y,width,color) {
      c.beginPath();
      c.ellipse(0,y,1,.222,0,start,end);
      c.lineWidth=width;
      c.strokeStyle=color;
      c.stroke();
    }
    if (!front) {
      c.fillStyle=ink;
      c.fillRect(.97,-.115,.52,.26);
      c.fillStyle='#ff4d23';
      c.fillRect(.97,-.06,.47,.126);
      lip(Math.PI,tau,0,.26,ink);
      lip(Math.PI,tau,0,.135,'#ff542d');
      const depth=1.22+.55*dip;
      // Two sets of diagonal cords cross between successive rows of knots.
      c.beginPath();
      for (let i=0;i<9;i++) for(const sign of [-1,1]) {
        for (let j=0;j<=4;j++) {
          const angle=(i+j*sign*.5)*tau/9, t=j/4;
          const px=Math.cos(angle)*(.945-t*(.38-.12*dip));
          const py=Math.sin(angle)*(.215-t*.098)+depth*t;
          if (!j) c.moveTo(px,py); else c.lineTo(px,py);
        }
      }
      c.strokeStyle='#282349cb'; c.lineWidth=.12; c.stroke();
      c.strokeStyle='#fffdf3'; c.lineWidth=.069; c.stroke();
    } else {
      lip(0,Math.PI,0,.29,ink);
      lip(0,Math.PI,-.016,.18,'#ff452c');
      lip(0,Math.PI,-.066,.061,'#ffba27');
    }
    c.restore();
  }
  window.paintGym = paintGym;
  window.paintRim = paintRim;
})();
