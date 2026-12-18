// Project touch targets around the selected jersey. Reserve every face,
// name and passing target. The fixed pad stays available in a crowd.
window.createCourtArrows=function(canvas,view,move){
  'use strict';
  const layer=document.createElement('div');
  layer.id='courtArrows';layer.setAttribute('role','group');
  layer.setAttribute('aria-label','Move beside your player');
  canvas.after(layer);
  const arrows=[];
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    if(!dx&&!dy)continue;
    const button=document.createElement('button'),angle=Math.atan2(dx,-dy)*180/Math.PI;
    const name=[dy<0?'up':dy>0?'down':'',dx<0?'left':dx>0?'right':''].filter(Boolean).join(' and ');
    button.type='button';button.dataset.dx=dx;button.dataset.dy=dy;
    button.innerHTML='<svg aria-hidden="true" viewBox="-24 -24 48 48" style="transform:rotate('+angle+'deg)">'+
      '<path class="arrowEdge" d="M0 -18L17 -1H8V15H-8V-1H-17Z"/>'+
      '<path d="M0 -18L17 -1H8V15H-8V-1H-17Z"/>'+
      '<path class="shine" d="M-10 -3L0 -13L10 -3L0 -7Z"/></svg>';
    button.onclick=()=>move(dx,dy);
    button.hidden=true;layer.appendChild(button);
    arrows.push({button,name,dx,dy});
  }
  let last='',lastState;
  function show(s,c){
    const active=c.enabled&&c.move&&!(s.pickedUp&&s.user===s.owner);
    if(!active){layer.hidden=true;last='';return}
    const width=canvas.clientWidth,height=canvas.clientHeight;
    const stamp=[width,height,s.turn,s.mode,c.hint,document.fonts.status].join('/');
    if(lastState===s&&stamp===last)return;
    last=stamp;lastState=s;
    const players=s.p.map((_,i)=>view.position(i)),a=players[s.user];
    if(!a){layer.hidden=true;last='';return}
    const size=Math.max(46,Math.min(62,Math.round(a.h*.48)));
    layer.style.setProperty('--tap',size+'px');
    const margin=size*.5;
    const block=[];
    const box=(left,top,right,bottom)=>block.push({left,top,right,bottom});
    const rect=canvas.getBoundingClientRect();
    for(const el of document.querySelectorAll('#scoreboard,#goal,#matchTools,.topRight')){
      const b=el.getBoundingClientRect();
      box(b.left-rect.left-6,b.top-rect.top,b.right-rect.left+6,b.bottom-rect.top+6);
    }
    for(const [i,b] of players.entries()){
      const w=b.h*(s.owner===i?.48:.34);
      box(b.x-w,b.y-b.h*(i===s.user?1.2:1.04),b.x+w,b.y+b.h*.07);
      const t=b.caption;
      if(t)box(t.left-3,t.top-3,t.right+3,t.bottom+3);
    }
    // Avoid the basket at either end too.
    for(const side of s.full?[0,1]:[1]){
      const k=1.575/(s.full?28:11),q=view.project(side?1-k:k,.5);
      box(q.x-a.h*.38,q.y-a.h*1.47,q.x+a.h*.38,q.y-a.h*.5);
    }
    const fits=(x,y)=>x>margin+2&&x<width-margin-2&&y>margin+4&&y<height-margin-4&&
      block.every(b=>x+margin<=b.left||x-margin>=b.right||y+margin<=b.top||y-margin>=b.bottom);
    const recommended=o=>!!c.hint&&o.dx===c.hint[0]&&o.dy===c.hint[1];
    const order=arrows.slice().sort((a,b)=>Number(recommended(b))-Number(recommended(a)));
    const cy=a.y-a.h*.42;
    let count=0;
    for(const o of order){
      const {button,dx,dy,name}=o;
      button.hidden=true;
      const axis=Math.atan2(dy,dx),best=recommended(o);
      // Omit moves out of bounds. Backcourt moves remain playable and
      // have an amber warning so a child can try them and learn the rule.
      const scale=(s.user===s.owner?(s.full?3.35:2.25):(s.full?3.65:2.52))/Math.hypot(dx,dy);
      const xTo=s.p[s.user].x+dx*scale/(s.full?28:11),yTo=s.p[s.user].y+dy*scale/15;
      if(xTo<=0||xTo>=1||yTo<=0||yTo>=1)continue;
      const back=s.front&&s.user===s.owner&&(s.right?xTo<=.5:xTo>=.5);
      const range=Math.max(71,a.h*(dx===0?.84:dy===0?.56:.68)+margin);
      let pos=null;
      for(const offset of [0,8,-8,16,-16,24,32,40]){
        for(const drift of [0,.087,-.087,.174,-.174]){
          const r=range+offset;
          const x=Math.round(a.x+Math.cos(axis+drift)*r);
          const y=Math.round(cy+Math.sin(axis+drift)*r);
          if(fits(x,y)){pos={x,y};break}
        }
        if(pos)break;
      }
      if(!pos)continue;
      const {x,y}=pos;
      box(x-margin-2,y-margin-2,x+margin+2,y+margin+2);
      button.hidden=false;
      button.classList.toggle('suggested',best);
      button.classList.toggle('warning',back);
      button.setAttribute('aria-label',c.move+' '+name+(back?', backcourt':best?', coach’s pick':''));
      button.style.left=x+'px';button.style.top=y+'px';
      count++;
    }
    layer.hidden=count===0;
  }
  return {show};
};
