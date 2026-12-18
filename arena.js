// Match rendering. The animated figures and the touch targets share the same
// projection, so rotating the iPad never changes a player's court position.
window.createArena = function(canvas,park,targets,choose) {
  'use strict';
  const c=canvas.getContext('2d',{alpha:false});
  const bg=document.createElement('canvas'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ink='#121339',cream='#fffada',gold='#ffdf21',mint='#56ffc9';
  const white='#fff',coral='#ff847b',redPlate='#a81638';
  const ids=[0,1,2,5,6,3,4,7,8,9];
  const mix=(x,y,k)=>x+(y-x)*k,clamp=x=>Math.max(0,Math.min(1,x));
  let w,h,d,top,bottom,unit,full,rims,baseRims,options,imagesReady=false;
  let zoom=1,zoomX=1,dx=0,dy=0,hotspots;
  let live=false,steps=false,players=[],liveRelease=null,clearArc;
  const tipPlay=s=>s.phase==='tip'||s.phase==='jump';
  let stepGuide=null;
  function hitGuide(clientX,clientY){
    if(!stepGuide||!steps)return false;
    const bounds=canvas.getBoundingClientRect();
    return Math.hypot(clientX-bounds.left-stepGuide.x,clientY-bounds.top-stepGuide.y)<=Math.max(22,stepGuide.r);
  }
  const checkPlay=s=>s.phase==='checkReady'||s.phase==='check';
  const coinPlay=s=>s.phase==='coin'||s.phase==='flip'||s.phase==='choose';
  function project(x,y){
    // Leave a strip beyond the endlines for an inbounder in step games.
    const width=steps?.795+(full?.077:.123)*y:.81+.15*y;
    return {x:dx+zoomX*w*(.5+(x-.5)*width),y:dy+zoom*mix(top,bottom,y)};
  }
  function resize(s){
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w||!h)return;
    d=Math.min(2,devicePixelRatio||1,Math.sqrt(4400000/(w*h)));
    unit=Math.min(w/1130,h/730);full=s.full;
    top=h*(w<h?.266:.29);bottom=h*(h<520?.759:w<620?.8:.823);
    live=s.live===true;steps=live&&!!s.steps;players=[];liveRelease=null;
    if(live){
      unit=Math.min(w/1120,h/625);
      top=h*(w<h?.29:full?.33:.345);bottom=h*.951;
      if(steps){
        top=h*(w<h?.311:full?.36:.38);
        bottom=h*.929;
      }
      targets?.replaceChildren();
    }
    canvas.width=bg.width=Math.round(w*d);canvas.height=bg.height=Math.round(h*d);
    const b=bg.getContext('2d');
    b.setTransform(d,0,0,d,0,0);
    c.setTransform(d,0,0,d,0,0);c.lineJoin=c.lineCap='round';
    zoom=zoomX=1;dx=dy=0;
    baseRims=(full?[-1,1]:[1]).map(dir=>{
      const inset=steps?1.575/(full?28:11):full?.09:.12;
      const {x,y}=project(dir<0?inset:1-inset,.5);
      const elevation=Math.min(h*(full?.225:.268),unit*(full?212:251));
      return {x,y:y-elevation,dir,r:unit*(full?26:31)};
    });
    clearArc=paintGym(b,{w,h,park,full,top,bottom,unit,rims:baseRims,project,steps});
    imagesReady=!!park.naturalWidth;options=null;
  }
  function ellipse(x,y,rx,ry,fill,stroke,weight){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=weight;c.stroke()}
  }
  function line(points,color,width){
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  const typeSize=()=>Math.max(w<600?11:14,unit*(full?17.4:20));
  function shieldIcon(x,y,size){
    c.save();c.translate(x,y);c.scale(size,size);
    c.beginPath();c.moveTo(0,-.66);c.lineTo(.58,-.47);c.lineTo(.53,-.03);
    c.quadraticCurveTo(.49,.36,0,.66);c.quadraticCurveTo(-.49,.36,-.53,-.03);
    c.lineTo(-.58,-.47);c.closePath();c.fillStyle=gold;c.fill();
    c.strokeStyle=ink;c.lineWidth=.13;c.stroke();
    c.beginPath();c.moveTo(0,-.43);c.lineTo(.35,-.30);
    c.quadraticCurveTo(.35,.16,0,.39);c.fillStyle='#d7850c';c.fill();
    c.restore();
  }
  function tagWidth(text,hasBall,shield){
    const size=typeSize();
    c.font=size+'px Lilita, sans-serif';
    return c.measureText(text).width+size*(1.18+(hasBall?1.14:0)+(shield?1.17:0));
  }
  function tag(x,y,text,fill,fg,shield=false,hasBall=false,side=0){
    const size=typeSize(),hh=size*1.48,ww=tagWidth(text,hasBall,shield);
    x=Math.max(ww*.5+2,Math.min(w-ww*.5-2,x));
    c.fillStyle=fill;c.strokeStyle=ink;c.lineWidth=Math.max(2,unit*2.5)+(shield?2.4:0);
    const r=hh*.45,l=x-ww/2;
    c.beginPath();c.moveTo(l+r,y);c.arcTo(l+ww,y,l+ww,y+hh,r);c.arcTo(l+ww,y+hh,l,y+hh,r);
    c.arcTo(l,y+hh,l,y,r);c.arcTo(l,y,l+ww,y,r);c.closePath();c.fill();c.stroke();
    if(shield){
      c.strokeStyle=gold;c.lineWidth=Math.max(2,unit*2.4);c.stroke();
    }
    if(side){
      const edge=x-side*ww*.5;
      const tip=[[edge+side*size*.12,y+hh*.29],[edge-side*size*.41,y+hh*.5],[edge+side*size*.12,y+hh*.71]];
      line(tip,ink,Math.max(2,unit*2.5));c.fillStyle=shield?gold:fill;c.fill();
    }
    if(shield)shieldIcon(l+.87*size,y+hh*.5,size*.85);
    if(hasBall){
      c.save();c.translate(shield?l+ww-.85*size:l+.85*size,y+hh*.5);c.rotate(-.46);
      c.scale(size*.515,size*.515);
      ellipse(0,0,1,1,'#ff9228',ink,.17);
      line([[-1,0],[1,0]],ink,.12);line([[0,-1],[0,1]],ink,.12);
      for(const d of [-1,1]){
        c.beginPath();c.moveTo(.68*d,-.69);c.quadraticCurveTo(.29*d,0,.68*d,.69);c.stroke();
      }
      c.restore();
    }
    c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
    const textShift=shield?(hasBall?0:.585*size):hasBall?.57*size:0;
    c.fillText(text,x+textShift,y+hh*.52);
    if(live)return {left:l,top:y,right:l+ww,bottom:y+hh};
  }
  function floorButton(pos,lit,t){
    const r=pos.r;
    c.save();c.translate(pos.x,pos.y);c.scale(r,r);
    const glow=reduced?1.18:1.12+.09*Math.sin(t*5);
    ellipse(0,0,glow,glow,'#ffffff48',lit?mint:white,.065);
    ellipse(0,.03,.99,.99,ink);
    ellipse(0,-.06,.926,.926,lit?'#12b385':'#292c5b',ink,.1);
    ellipse(0,-.11,.84,.84,lit?mint:white,lit?cream:gold,.063);
    if(pos.angle!=null){
      c.translate(0,-.1);c.rotate(pos.angle);
      const arrow=[[-.56,-.16],[.02,-.16],[.02,-.48],[.58,0],[.02,.48],[.02,.16],[-.56,.16]];
      c.beginPath();for(const [x,y] of arrow)c.lineTo(x,y);
      c.closePath();c.strokeStyle=ink;c.lineWidth=.128;c.stroke();
      c.fillStyle=ink;c.fill();
      c.restore();return;
    }
    c.beginPath();c.moveTo(0,-.72);c.lineTo(.55,-.51);c.lineTo(.51,-.04);
    c.quadraticCurveTo(.48,.33,0,.6);c.quadraticCurveTo(-.48,.33,-.51,-.04);
    c.lineTo(-.55,-.51);c.closePath();c.fillStyle=ink;c.fill();
    c.strokeStyle=ink;c.lineWidth=.06;c.stroke();
    if(lit)line([[-.27,-.11],[-.07,.11],[.32,-.32]],mint,.13);
    else{
      c.fillStyle=gold;c.beginPath();c.moveTo(0,-.60);c.lineTo(.43,-.43);
      c.quadraticCurveTo(.44,.18,0,.45);c.fill();
    }
    c.restore();
  }
  function lane(p,route){
    const a=p[route.from];
    const b=project(route.x,route.y),pass=route.type==='pass';
    const ya=a.y-a.h*(pass?.36:.045),yb=b.y-a.h*(pass&&b.y<a.y?.65:pass?.36:.045);
    return {a,b,ya,yb,pass};
  }
  function route(p,route,t,coords){
    const {a,b,ya,yb,pass}=lane(p,route);
    const len=Math.hypot(b.x-a.x,yb-ya);
    const u=Math.max(.65,unit),start=a.h*.34;
    let end=len-(pass?a.h*.39:5*u);
    if(end<=start+10*u)return;
    // Stop the arrowhead just before an overlaid choice or a waiting defender.
    for(let d=end;d>start+19*u;d-=4*u){
      const x=mix(a.x,b.x,d/len),y=mix(ya,yb,d/len);
      if(coords.some(b=>b.r&&Math.hypot(b.x-x,b.y-y)<b.r*1.27+3*u))continue;
      if(p.some(b=>b!==a&&Math.abs(x-b.x)<b.h*.34&&y>b.y-b.h*1.07&&y<b.y+b.h*.14))continue;
      end=d;break;
    }
    c.save();c.translate(a.x,ya);c.rotate(Math.atan2(yb-ya,b.x-a.x));
    const shade=pass?'#fff6ad':'#ff831d';
    c.setLineDash(pass?[3*u,13*u]:[14*u,12*u]);
    c.lineDashOffset=reduced?0:-t*33*u;
    const steps=[[start,0],[end-12*u,0]];
    line(steps,ink,10*u);line(steps,shade,6*u);
    c.setLineDash([]);
    c.beginPath();c.moveTo(end,0);c.lineTo(end-21*u,-13*u);c.lineTo(end-17*u,0);
    c.lineTo(end-21*u,13*u);c.closePath();c.strokeStyle=ink;c.lineWidth=4*u;c.stroke();
    c.fillStyle=shade;c.fill();c.restore();
  }
  function ball(x,y,r,a){
    c.save();c.translate(x,y);c.scale(r,r);
    const g=c.createRadialGradient(-.4,-.6,0,0,0,1);
    g.addColorStop(0,'#ffdf56');g.addColorStop(.55,'#ff9715');g.addColorStop(1,'#f34a11');
    ellipse(0,0,1,1,g,ink,.14);
    c.rotate(a);c.strokeStyle='#451735';c.lineWidth=.108;
    c.beginPath();c.moveTo(-.99,0);c.lineTo(.99,0);c.moveTo(0,-.99);c.lineTo(0,.99);
    for(const i of [-1,1]){c.moveTo(-.8,i*.56);c.quadraticCurveTo(0,i*.12,.8,i*.56)}
    c.stroke();c.rotate(-a);ellipse(-.44,-.59,.215,.088,cream);
    c.restore();
  }
  function playerHeight(y){
    const h0=full?Math.min(h*(live?.169:.157),w*.113):Math.min(h*.211,w*.176);
    return h0*(.924+y*.152);
  }
  function points(p){
    const pts=p.map(({x,y})=>({...project(x,y),h:playerHeight(y)}));
    // Bodies have width in the drawing. Allow a little room when their
    // projected silhouettes coincide, especially for the two trailing guards.
    for(let i=0;i<pts.length;i++)for(let j=0;j<i;j++){
      const a=pts[i],b=pts[j],size=(a.h+b.h)*.5;
      const depth=clamp((.98-Math.abs(a.y-b.y)/size)*2);
      const gap=a.x-b.x;
      const offset=depth*Math.max(0,.69*size-Math.abs(gap))*.5*Math.tanh(gap/(.13*size));
      a.x+=offset;b.x-=offset;
    }
    if(steps){
      // Silhouette spacing cannot move a shot across the arc or a foot
      // across a boundary, the centre line or the free-throw line.
      for(let i=0;i<p.length;i++){
        const {x,y}=p[i],a=pts[i],at=project(x,y).x;
        if(x<=0||x>=1||y<=0||y>=1){a.x=at;continue}
        const cut=t=>{
          if(t<0||t>1)return;
          const edge=project(t,y).x;
          if((at-edge)*(a.x-edge)<=0)a.x=at;
        };
        cut(.012);cut(.988);
        if(full)cut(.5);
        const length=full?28:11,lateral=Math.abs(y-.5)*15;
        const limit=metres=>{cut(1-metres/length);if(full)cut(metres/length)};
        if(lateral<2.55)limit(5.8);
        if(lateral<=6.6)limit(1.575+Math.sqrt(6.75**2-lateral**2));
        if(lateral<=1.3)limit(1.575+Math.sqrt(1.3**2-lateral**2));
      }
    }
    return pts;
  }
  // Players often crowd the rim for a possible rebound. Give everyone room
  // to react after a make without changing any positions in the simulation.
  function scoringSpace(p,k){
    const start=p.map(({x,y})=>({x,y}));
    const floor=live?.918:.787,edge=w*(full?.17:.094);
    for(let pass=0;pass<16;pass++){
      for(let i=0;i<p.length;i++)for(let j=0;j<i;j++){
        const a=p[i],b=p[j],size=(a.h+b.h)*.5;
        const x=(a.x-b.x)||.01,y=(a.y-b.y)*.68;
        const d=Math.hypot(x,y),push=Math.max(0,.86*size-d)*.51/d;
        a.x+=x*push;b.x-=x*push;
        a.y+=y*push/.68;b.y-=y*push/.68;
      }
      for(const a of p){
        a.x=Math.max(edge,Math.min(w-edge,a.x));
        a.y=Math.min(h*floor,Math.max(h*(live?.268:.22)+a.h*1.17,a.y));
      }
    }
    const t=reduced?1:1-(1-clamp(k*2.7))**3;
    p.forEach((a,i)=>{
      a.x=mix(start[i].x,a.x,t);
      a.y=mix(start[i].y,a.y,t);
    });
  }
  // Keep tactical buttons close to their floor positions without covering a
  // face, a name or a neighbouring choice. Solve only when the board changes.
  function floorSpot(o,s,p,placed){
    const pt=project(o.x,o.y),r=Math.max(w<620?18:24,unit*(full?26:31));
    const origin=p[s.mark>=0?s.mark:s.owner];
    const angle=o.kind==='run'?Math.atan2(pt.y-origin.y,pt.x-origin.x):null;
    const spot={x:pt.x,y:pt.y-r*.42,r,width:r*2.44,height:r*2.44,angle};
    // Passing lanes sit at chest height. Project nearby shields onto that
    // same plane, so the line goes through the target in either direction.
    let anchor=spot.y;
    for(const path of s.routes||[]){
      if(path.type!=='pass')continue;
      const {a,b,ya,yb}=lane(p,path);
      const k=(pt.x-a.x)/(b.x-a.x);
      if(k>0&&k<1&&Math.abs(pt.y-mix(a.y,b.y,k))<a.h*.38)anchor=mix(ya,yb,k);
    }
    let best=Infinity;
    for(const d of [0,.44,.85,1.25,1.65,2.05]){
      for(let step=0;step<(d?12:1);step++){
        const theta=step*Math.PI/6;
        const x=pt.x+r*d*Math.cos(theta),y=anchor+r*d*Math.sin(theta);
        let cost=d*d;
        if(x<r*1.25||x>w-r*1.25||y<h*.106+r||y>h*.835-r)continue;
        for(let i=0;i<p.length;i++){
          const a=p[i],name=i===s.mark||i===s.owner||s.options.some(v=>v.kid===i);
          const px=Math.max(0,Math.abs(x-a.x)-a.h*.29);
          const py=Math.max(0,a.y-a.h*1.02-y,y-a.y-a.h*.09-(name?typeSize()*1.45:0));
          cost+=14*Math.max(0,1.23-Math.hypot(px,py)/r)**2;
        }
        for(const a of placed)if(a.r)cost+=70*Math.max(0,2.54-Math.hypot(a.x-x,a.y-y)/r)**2;
        if(cost<best){spot.x=x;spot.y=y;best=cost}
      }
      if(best<=d*d)break;
    }
    return spot;
  }
  function spots(s,p){
    if(options===s.options)return hotspots;
    hotspots=[];
    for(const o of s.options){
      if(o.kid!=null){
        const kid=p[o.kid];
        hotspots.push({x:kid.x,y:kid.y-kid.h*.34,width:Math.max(48,kid.h*.89),height:Math.max(55,kid.h*1.42)});
      } else hotspots.push(floorSpot(o,s,p,hotspots));
    }
    // Leave the generous padding on isolated children. Trim it between
    // neighbours so a tap at the edge of a jersey can't hit the next player.
    for(let i=0;i<hotspots.length;i++)for(let j=i+1;j<hotspots.length;j++){
      const a=hotspots[i],b=hotspots[j];
      const dx=Math.abs(a.x-b.x),dy=Math.abs(a.y-b.y);
      if(a.r||b.r||dx>(a.width+b.width)/2||dy>(a.height+b.height)/2)continue;
      const axis=dx/(a.width+b.width)>dy/(a.height+b.height)?'width':'height';
      const limit=(axis==='width'?dx:dy)-1;
      for(const box of [a,b])box[axis]=Math.max(44,Math.min(limit,box[axis]));
    }
    return hotspots;
  }
  function touchTargets(s,coords){
    if(options===s.options)return;
    options=s.options;
    targets.replaceChildren(...options.map((o,i)=>{
      const b=document.createElement('button'),a=coords[i];
      b.className='target';b.type='button';
      b.setAttribute('aria-label',o.label);b.dataset.best=o.best?'1':'0';
      b.style.cssText='left:'+a.x+'px;top:'+(a.mid??a.y)+'px;width:'+a.width+'px;height:'+a.height+'px';
      if(o.kid==null)b.style.zIndex=2;
      b.onclick=()=>choose(o);
      return b;
    }));
  }
  function pose(s,p,i,ratio){
    const m=s.motion,own=s.owner===i,home=i<s.n,defender=s.red===home;
    const dir=s.red&&full?-1:1;
    let face=defender?-dir:dir,progress=0;
    let role=own?'hold':defender?'defend':'idle';
    if(!own&&!defender&&s.options.some(o=>o.kid===i))role='ready';
    if(['read','aim','shot','slide','sprint'].includes(s.phase)){
      role=s.roles?.[i]||role;
      if(role==='call')face=p[s.owner].x>p[i].x?1:-1;
      if(role==='boxout')face=dir;
    }
    if(s.phase==='rebound'&&s.options.some(o=>o.kid===i)){
      role=s.help&&i===s.rebounder?'contest':'boxout';face=dir;
    }
    if(m){
      const dx=m.to[i].x-m.from[i].x,dy=m.to[i].y-m.from[i].y;
      if((Math.abs(dx)+Math.abs(dy)>.02)&&ratio<.91){
        if(defender&&(s.phase==='slide'||(s.phase==='contain'&&i===s.mark))){
          role='slide';face=p[s.owner].x>p[i].x?1:-1;
        } else {
          role=own?'drive':'run';
          if(Math.abs(dx)>.03)face=dx>0?1:-1;
          if(s.phase==='contain'&&own)face=dir;
        }
      }
      if((s.phase==='breakPass'||s.phase==='pass')&&m.receiver>=0){
        if(own&&ratio<.55){
          role='pass';progress=clamp(ratio*1.9);
          face=p[m.receiver].x>p[i].x?1:-1;
        }else if(i===m.receiver&&ratio>.7){
          role='catch';progress=clamp((ratio-.7)/.3);
          face=p[s.owner].x>p[i].x?1:-1;
        }
      }
      if(s.phase==='shot'){
        if(own&&ratio<.59){role='shoot';progress=clamp(ratio/.59)}
        if((s.red?i===s.mark&&s.contested:i===s.owner+s.n&&s.open!==s.owner)){
          role='contest';progress=clamp(ratio/.7);
        }
      }
      if(s.phase==='gather'&&i===s.rebounder){
        face=dir;role='rebound';progress=ratio;
      }
      if(s.phase==='basket'){
        role=defender?'sad':'cheer';progress=ratio;
      }
    }
    return {face,pose:role,progress};
  }
  function groundShadow(x,y,r,z){
    const k=clamp(z);
    c.save();c.globalAlpha=.56-k*.36;
    ellipse(x,y,r*(1.07-.27*k),r*.29,'#241339');
    c.restore();
  }
  // A pass travels on the same segment used to check for an interception.
  // Only its vertical displacement curves, rising slightly above chest height.
  function chestPass(s,k,hand,catchHand){
    const m=s.motion,release=m.release??.19;
    const short=steps&&m.cut<.36;
    const at=q=>{
      const x=mix(m.origin.x,m.target.x,q),y=mix(m.origin.y,m.target.y,q);
      const base=project(x,y),height=playerHeight(y);
      const z=short?.465:.524+.41*q*(1-q);
      const a={x:base.x,y:base.y-height*z,ground:base.y,r:Math.max(8,height*(full?.135:.123))};
      // Meet the reaching hands at the end of the flight. The sprite can
      // be a little to one side of its floor point in a crowded lane.
      if(catchHand&&(short||q>.72)){
        const t=short?q:clamp((q-.72)/.28);
        const reach=t*t*(3-2*t);
        a.x=mix(a.x,catchHand.x,reach);a.y=mix(a.y,catchHand.y,reach);
      }
      return a;
    };
    if(k<release){
      // The hand reaches forward during the push. Bring the rendered centre
      // to the release point gradually, including when passing up the court.
      const a=at(0),q=clamp((k/release-.3)/.7);
      ball(mix(hand.x,a.x,q),mix(hand.y,a.y,q),a.r,-.5+q*.45);
      return;
    }
    const q=clamp((k-release)/(1-release)),a=at(q);
    groundShadow(a.x,a.ground,a.r,.55);
    if(!reduced){
      for(let j=3;j>=1;j--){
        const b=at(clamp(q-.023*j));
        ellipse(b.x,b.y,b.r*(1-j*.2),b.r*(1-j*.2),'#fffac081');
      }
    }
    ball(a.x,a.y,a.r,(m.target.x<m.origin.x?-1:1)*q*5.7);
  }
  function looseBall(s){
    const a=s.loose;
    if(!a)return;
    const base=project(a.x,a.y),height=playerHeight(a.y);
    const r=Math.max(8,height*(full?.135:.123)),z=Math.max(0,a.z);
    const x=base.x,y=base.y-r-z*(height-r/.55);
    const radius=r*(reduced?1.37:1.4+.08*Math.sin(9*s.t));
    groundShadow(x,base.y,r,z);
    ellipse(x,y,radius,radius,'#ffdc3938',ink,Math.max(3,5.4*unit));
    ellipse(x,y,radius,radius,null,gold,Math.max(2,3.1*unit));
    const rotation=Math.sign(a.vx||a.vy)*s.age*Math.min(16,Math.hypot(a.vx,a.vy)*21);
    ball(x,y,r,rotation);
    // A small burst picks out the loose ball even among several arms.
    for(const angle of [-2.17,-1.57,-.97]){
      const ray=[radius+.34*r,radius+.88*r].map(d=>[x+d*Math.cos(angle),y+d*Math.sin(angle)]);
      line(ray,ink,Math.max(3,unit*5));line(ray,gold,Math.max(1.8,unit*2.7));
    }
  }
  function drawBall(s,p,hands,roles,rim,k){
    const hand=hands[s.owner],owner=p[s.owner],m=s.motion;
    const r=Math.max(8,owner.h*(full?.135:.123));
    let x=hand.x,y=hand.y,angle=-.5,rad=r;
    if(live&&s.phase==='pass'&&m.origin&&m.target){
      chestPass(s,k,hand,roles[m.receiver]?.pose==='catch'?hands[m.receiver]:null);return
    }
    if(live&&(!m||liveRelease?.motion!==m))liveRelease=null;
    if(['dribble','drive'].includes(roles[s.owner].pose)){
      if(live){
        const phase=clamp(s.bouncePhase??0);
        // One physical bounce. The ball accelerates down, contacts the
        // floor at the midpoint, then decelerates up into the hand.
        const drop=(1-Math.abs(2*phase-1))**2;
        y=mix(y,owner.y-r,drop);
        angle-=roles[s.owner].face*phase*Math.PI;
        groundShadow(x,owner.y,r,(1-drop)*.36);
      }else if(!reduced){
        const phase=(s.t*1.68)%1;
        y=mix(y,owner.y-r,Math.pow(2*phase-1,2));angle=s.t*3;
      }
    }
    const arc=(a,b,q,lift)=>{
      const gravity=4*lift+Math.abs(a.y-b.y);
      const at=t=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)-gravity*t*(1-t)});
      if(!reduced)for(let i=5;i>=1;i--){
        const prev=at(Math.max(0,q-i*.024)),size=rad*(1-i*.155);
        ellipse(prev.x,prev.y,size,size,'#fff6af88');
      }
      const now=at(q);x=now.x;y=now.y;angle=q*9;
    };
    if((s.phase==='pass'||s.phase==='breakPass')&&k>.288){
      if(live){
        if(!liveRelease){
          const dir=p[m.receiver].x>owner.x?1:-1;
          liveRelease=k<.52?{motion:m,x,y}:{motion:m,x:owner.x+dir*owner.h*.39,y:owner.y-owner.h*.506};
        }
        const q=(k-.288)/.712;
        rad=mix(r,Math.max(8,p[m.receiver].h*(full?.135:.123)),q);
        arc(liveRelease,hands[m.receiver],q,owner.h*.29);
      }else{
        const a=points(m.from)[s.owner];
        const f=hands[m.receiver].x>a.x?1:-1;
        arc({x:a.x+f*owner.h*.39,y:a.y-owner.h*.506},hands[m.receiver],(k-.288)/.712,owner.h*.29);
      }
    }else if(s.phase==='shot'&&k>.3245){
      const q=(k-.3245)/.6755;
      const release={x:owner.x+rim.dir*.29*owner.h,y:owner.y-owner.h*(reduced?.94:1.02)};
      if(live&&!liveRelease)liveRelease=k<.56?{motion:m,x,y}:{motion:m,...release};
      rad=mix(r,rim.r*.5,q);
      arc(live?liveRelease:release,{x:rim.x-(s.made?0:rim.dir*rim.r*.84),y:rim.y},q,Math.min(h*.096,Math.max(12,release.y*.55)));
    }else if(s.phase==='basket'){
      if(k>.285)return;
      rad=rim.r*.48;x=rim.x;y=rim.y+rad*(10*k+38*k*k);
    }else if(s.phase==='rebound'||s.phase==='gather'){
      const end=hands[s.rebounder],target=p[s.rebounder];
      const pos={x:rim.x-rim.dir*rim.r*.84,y:rim.y};
      // Follow the carom to the paint. A ball held above the rim can look
      // closer to somebody in the far corner than to the player underneath.
      const wait={x:target.x+rim.dir*target.h*(full?.225:-.295),y:target.y-target.h*1.115};
      rad=rim.r*.5;
      if(s.phase==='rebound'){
        const a=reduced?1:clamp(s.age/.41);
        x=mix(pos.x,wait.x,a);y=mix(pos.y,wait.y,a)-3*rad*a*(1-a)+(reduced?0:Math.sin(s.t*4)*3);
        ellipse(x,y,rad*1.42,rad*1.42,null,gold,3*unit);
      }else if(k<.51){
        arc(s.red&&!live?wait:pos,end,k/.51,rim.r*.46);
      }else{x=end.x;y=end.y}
    }
    ball(x,y,rad,angle);
  }
  // Free play uses the last painted silhouettes, not a collection of DOM
  // buttons chasing moving players. Coordinates are PointerEvent.clientX/Y.
  function hitPlayer(clientX,clientY,opponent){
    if(!live||!players.length)return -1;
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height||clientX<rect.left||clientX>rect.right||clientY<rect.top||clientY>rect.bottom)return -1;
    const x=(clientX-rect.left)*w/rect.width,y=(clientY-rect.top)*h/rect.height;
    const n=players.length/2;
    let best=Infinity,index=-1;
    // On offence a red shirt is a valid target only if it is the nearest
    // player. A tap directly on a name always belongs to that player.
    for(let i=0;i<(opponent?players.length:n);i++){
      const a=players[i],rx=Math.max(25,a.h*.475),ry=Math.max(32,a.h*.69);
      const tag=a.caption;
      if(tag&&x>=tag.left&&x<=tag.right&&y>=tag.top&&y<=tag.bottom)return (i>=n)===opponent?i:-1;
      const ax=Math.abs(x-a.x)/rx,ay=Math.abs(y-a.y+a.h*.46)/ry;
      const score=(x-a.x)**2+(y-a.y+a.h*.46)**2;
      if(ax<=1&&ay<=1&&ax*ax+ay*ay<1.52&&score<best){best=score;index=i}
    }
    return opponent&&index<n?-1:index;
  }
  const hitKid=(x,y)=>hitPlayer(x,y,false);
  const hitOpponent=(x,y)=>hitPlayer(x,y,true);
  const coinRadius=()=>Math.min(w*.079,h*.115);
  function hitCoin(clientX,clientY){
    if(!steps||full)return null;
    const rect=canvas.getBoundingClientRect(),r=coinRadius();
    const x=(clientX-rect.left)*w/rect.width-w*.5,y=(clientY-rect.top)*h/rect.height-h*.52;
    if(Math.abs(Math.abs(x)-1.24*r)>1.16*r||y< -1.16*r||y>1.67*r)return null;
    return x<0?'Tails':'Heads';
  }
  // Each side of the toss uses the same emblem as its button.
  function toss(s,k){
    const r=coinRadius(),heads=s.toss==='Heads';
    function coin(x,y,star,tilt){
      c.save();c.translate(x,y);
      const scale=Math.max(.065,Math.abs(tilt));
      ellipse(0,r*.077,r,r*scale,'#b75709',ink,r*.079);
      c.scale(r,r*scale);
      const g=c.createLinearGradient(-.47,-1,.58,1);
      for(const [v,tone] of [[0,'#fffcac'],[.4,'#ffc329'],[.5,'#ffeb60'],[1,'#ff9d16']])g.addColorStop(v,tone);
      ellipse(0,0,1,1,g,ink,.064);
      ellipse(0,0,.924,.924,null,cream,.043);
      ellipse(0,0,.825,.825,'#ffe263','#c87007',.042);
      if(star){
        c.beginPath();
        for(let j=0;j<10;j++){
          const a=j*.2*Math.PI,rad=j%2?.347:.666;
          c.lineTo(Math.sin(a)*rad,-Math.cos(a)*rad);
        }
        c.closePath();c.fillStyle=ink;c.fill();c.lineWidth=.08;c.strokeStyle=ink;c.stroke();
      }else ball(0,0,.548,-.58);
      c.restore();
      if(scale>.96){
        const size=Math.max(16,r*.43);
        c.save();c.font=size+'px Lilita,sans-serif';c.textAlign='center';c.textBaseline='middle';
        c.lineWidth=size*.24;c.strokeStyle=ink;c.fillStyle=cream;
        const text=star?'Heads':'Tails';
        c.strokeText(text,x,y+r*1.36);c.fillText(text,x,y+r*1.36);c.restore();
      }
    }
    if(s.phase==='coin'){
      coin(w*.5-1.24*r,h*.52,false,1);coin(w*.5+1.24*r,h*.52,true,1);
    }else{
      const q=s.phase==='choose'||reduced?1:clamp(k/.83),tilt=Math.cos(q*6*Math.PI);
      coin(w*.5,h*(.52-.81*q*(1-q)),tilt<0?!heads:heads,tilt);
    }
  }
  // The toss peaks before the tap. The winner extends one hand on the
  // downstroke, sending the ball to a non-jumper rather than catching it.
  const tapTime=.57;
  function jumpRole(s,p,i,k){
    const face=p[i].x<w*.5?1:-1;
    if((s.motion?.jumpers??s.jumpers).includes(i)){
      const winner=(i<s.n)===(s.owner<s.n);
      const u=clamp((k-tapTime+(winner?.25:.36))/.5);
      if(u>0&&u<1){
        const leap=reduced?0:4*u*(1-u);
        const x=mix(p[i].x,w*.5-face*p[i].h*.276,leap);
        return {pose:'contest',face,progress:u,x,y:p[i].y-(winner?.082:0)*p[i].h*leap};
      }
    }else if(i===s.owner&&k>.828){
      return {pose:'catch',face,progress:clamp((k-.828)/.172)};
    }
    return {pose:'ready',face};
  }
  function jumpBall(s,p,hands,k){
    const centre=project(.5,.5),height=playerHeight(.5),r=height*.135;
    const top=height*(reduced?1.28:1.66);
    const contact=height*(reduced?1.06:1.225);
    const peak=tapTime/(1+Math.sqrt((top-contact)/(top-height*.75)));
    const start=centre.y-contact;
    if(k<=tapTime){
      const y=centre.y-top+(top-height*.75)*(k/peak-1)**2;
      groundShadow(centre.x,centre.y,r,1);
      ball(centre.x,y,r,k*1.3);
    }else{
      const q=(k-tapTime)/(1-tapTime),end=hands[s.owner];
      const x=mix(centre.x,end.x,q),y=mix(start,end.y,q)-height*q*(1-q);
      groundShadow(x,mix(centre.y,p[s.owner].y,q),r,1-q*.55);
      ball(x,y,mix(r,p[s.owner].h*.135,q),.74+q*(end.x<centre.x?-5:5));
    }
  }
  function checkBall(s,p,hands,k){
    const a=hands[s.checker],b=hands[s.owner],q=clamp((k-.22)/.78);
    const x=mix(a.x,b.x,q),ground=mix(p[s.checker].y,p[s.owner].y,q);
    const r=mix(p[s.checker].h,p[s.owner].h,q)*.123;
    const drop=(1-Math.abs(2*q-1))**2;
    const y=mix(mix(a.y,b.y,q),ground-r,drop);
    groundShadow(x,ground,r,(1-drop)*.49);
    ball(x,y,r,-.5+(b.x<a.x?-5:5)*q);
  }
  function livePose(s,p,i,k,rim){
    if(steps){
      if(tipPlay(s))return jumpRole(s,p,i,k);
      if(coinPlay(s))return {face:p[i].x<w*.5?1:-1,pose:'idle'};
      if(checkPlay(s)){
        const dir=p[s.checker].x>p[s.owner].x?1:-1;
        if(i===s.checker)return {face:-dir,pose:k?'pass':'hold',progress:clamp(k*2.5)};
        if(i===s.owner)return {face:dir,pose:k>.76?'catch':'ready',progress:clamp((k-.76)/.24)};
      }
      if(s.phase==='inbound'){
        if(s.owner===i)return {face:p[i].x<w*.5?1:-1,pose:'hold'};
        return {face:p[i].x<p[s.owner].x?1:-1,pose:i===s.hintKid?'call':(i<s.n)===s.red?'defend':'ready',still:true};
      }
      if(s.phase==='free'){
        return {face:i===s.owner?rim.dir:p[i].x<p[s.owner].x?1:-1,pose:i===s.owner?'hold':'ready'};
      }
    }
    const v=s.v[i],running=Math.hypot(v.x,v.y)>.024;
    const loose=s.phase==='loose',own=!loose&&s.owner===i,defender=(i<s.n)===s.red;
    const focus=loose&&s.loose?project(s.loose.x,s.loose.y):p[s.owner];
    const dx=(focus?.x??p[i].x)-p[i].x,ballSide=dx>0?1:-1;
    const dir=rim.dir;
    if(loose){
      const face=running&&Math.abs(v.x)>.045?Math.sign(v.x):ballSide;
      return {face,pose:running?'run':'ready',progress:0};
    }
    // A sliding defender tracks their matchup, even if the ball is on the
    // other side. The help defender always turns towards the ball.
    const guarded=defender?s.matchups?.indexOf(i):-1;
    const watching=guarded>=0&&s.helping!==i&&s.mark!==i?p[guarded]:focus;
    const offBall=s.locked&&i===s.user&&!own&&!defender;
    let face=defender?(watching.x>p[i].x?1:-1):offBall?ballSide:dir,progress=0;
    let pose=defender?(i===s.user?'idle':'defend'):'idle';
    if(running){
      pose=defender&&Math.abs(v.x)<.25?'slide':'run';
      if(pose==='run'&&Math.abs(v.x)>.04)face=v.x>0?1:-1;
    }
    if(own){
      if(!running&&s.facing)face=s.facing;
      if(s.phase==='play'||s.phase==='ready'){
        pose=s.dribbling?(running?'drive':'dribble'):s.pickedUp?'pivot':'hold';
      }
      else pose='hold';
    }else if((s.phase==='play'||s.phase==='ready')&&s.hintKid===i&&!defender&&!offBall){
      pose='call';face=ballSide;
    }
    if(offBall&&s.callTime>0&&['play','ready','pass'].includes(s.phase)){
      pose='call';face=ballSide;
    }
    if(i===s.user&&s.guard&&defender){pose='contest';face=ballSide}
    if(s.phase==='pass'){
      const to=s.motion.receiver;
      const release=s.motion.release??.288;
      if(own&&k<release+.255){
        pose='pass';progress=k<release?.55*k/release:.55+.45*clamp((k-release)/.255);
        const dest=s.motion.target;
        const dx=dest&&s.motion.origin?dest.x-s.motion.origin.x:0;
        face=Math.sign(dx)|| (p[to].x>p[i].x?1:-1);
      }else if(i===to&&k>.57){
        pose='catch';progress=clamp((k-.57)/.43);face=ballSide;
      }else if(own)pose=running?'run':'ready';
    }else if(s.phase==='shot'){
      if(own){
        pose=k<.62?'shoot':'ready';progress=clamp(k/.59);
        face=rim.x>p[i].x?1:-1;
      }else if(s.contested&&i===s.mark){
        pose='contest';progress=clamp(k/.82);face=ballSide;
      }else if(defender&&!running&&Math.abs(rim.x-p[i].x)<w*.18){
        pose='boxout';face=dir;
      }
    }else if(s.phase==='gather'&&i===s.rebounder){
      pose='rebound';progress=k;face=rim.x>p[i].x?1:-1;
    }else if(s.phase==='basket'){
      pose=defender?'sad':'cheer';progress=k;
    }
    if(pose==='drive'||pose==='dribble')progress=clamp(s.bouncePhase??0);
    return {face,pose,progress,still:pose==='call'&&!running};
  }
  function guideSpot(s,p){
    const from=p[s.user],to=project(s.guide.x,s.guide.y);
    const r=Math.max(16,from.h*.23),angle=Math.atan2(to.y-from.y,to.x-from.x);
    let dist=Math.hypot(to.x-from.x,to.y-from.y);
    if(dist<r)return;
    if(steps){
      // Keep the floor target at the chosen spot. When it projects onto a
      // runner's face, place the arrow beside it with a short leader.
      const free=(x,y)=>x>r&&x<w-r&&y>h*.165+r&&y<h-r&&!p.some(a=>
        Math.abs(x-a.x)<a.h*.31+r&&y<a.y-a.h*.29+r&&y>a.y-a.h*1.08-r);
      if(!free(to.x,to.y)){
        let marker;
        for(const d of [r*1.45,r*2.35,r*3.25]){
          for(const shift of [0,Math.PI,Math.PI/2,-Math.PI/2,.79,-.79,2.36,-2.36]){
            const x=to.x+d*Math.cos(angle+shift),y=to.y+d*Math.sin(angle+shift);
            if(free(x,y)){marker={x,y};break}
          }
          if(marker)break;
        }
        if(marker){
          line([[to.x,to.y],[marker.x,marker.y]],ink,r*.23);
          line([[to.x,to.y],[marker.x,marker.y]],mint,r*.13);
          ellipse(to.x,to.y,r*.24,r*.24,mint,ink,r*.072);
          return {...marker,r,angle:s.red?null:angle};
        }
      }
    }
    // On a crowded lane, end the direction arrow just before a face.
    for(let i=0;!steps&&i<5&&dist>r*3;i++){
      if(!p.some(a=>Math.abs(to.x-a.x)<a.h*.205+r&&
        Math.abs(to.y-a.y+a.h*.73)<a.h*.215+r))break;
      dist-=r*.57;
      to.x=from.x+dist*Math.cos(angle);to.y=from.y+dist*Math.sin(angle);
    }
    c.save();c.translate(from.x,from.y);c.rotate(angle);
    if(dist>r*3.6){
      const path=[[r*1.85,0],[dist-r*1.32,0]];
      c.setLineDash([r*.24,r*.49]);c.lineDashOffset=reduced?0:-s.t*r;
      line(path,ink,r*.25);line(path,mint,r*.13);
    }
    c.restore();
    return {...to,r,angle:s.red?null:angle};
  }
  function celebrate(rim,k){
    if(reduced)return;
    for(let i=0;i<38;i++){
      c.save();c.translate(rim.x-rim.dir*(i*157%420)*unit*k,
        rim.y+unit*(-k*(i*67%417)+k*k*684));c.rotate(i+11*k);
      c.fillStyle=['#ffeb4d','#fa4381','#71ffff',cream][i%4];
      c.fillRect(0,0,5*unit,11*unit);c.restore();
    }
  }
  // Give names the space below the shoes or above the head. Near the top
  // toolbar, a small pointer lets an important name sit beside the player.
  function labelSpot(p,i,me,pinned,guide,carrier,hand,width){
    const a=p[i],size=typeSize(),hh=size*1.48,radius=width/2;
    const below=Math.min(a.y+a.h*(me?.13:.114),h-hh-2);
    const above=a.y-a.h*(me?1.27:1.08)-size*1.56;
    function fit(x,y,side=0,tight=false){
      if(y<h*.162||y+hh>h-1||x-radius<2||x+radius>w-2)return;
      const left=x-radius-(side>0?size*.4:0),right=x+radius+(side<0?size*.4:0);
      const bottom=y+hh;
      if(guide&&left<guide.x+guide.r&&right>guide.x-guide.r&&
        y<guide.y+guide.r&&bottom>guide.y-guide.r)return;
      if(hand&&left<hand.x+carrier.h*.15&&right>hand.x-carrier.h*.15&&
        bottom>hand.y-carrier.h*.15&&y<carrier.y)return;
      for(const b of p){
        if(b===a)continue;
        const box=b.caption;
        if(box&&right>box.left-3&&left<box.right+3&&bottom>box.top-3&&y<box.bottom+3)return;
        if(left>b.x+.29*b.h||right<b.x-.29*b.h||bottom<b.y-1.08*b.h)continue;
        if(y<b.y+(tight?-.46:.045)*b.h)return;
      }
      return {x,y,side};
    }
    const central=fit(a.x,below)||fit(a.x,above);
    if(central||!pinned)return central;
    function beside(tight){
      const inside=a.x<w*.5?1:-1;
      for(const level of [0,.47,.83]){
        for(const side of [inside,-inside]){
          const x=a.x+side*(radius+a.h*.41),y=a.y-level*a.h-hh*.5;
          const point=fit(x,y,side,tight);
          if(point)return point;
        }
      }
    }
    const side=beside(false);
    if(side)return side;
    // In a packed lane keep the badge on the wearer's own shoes. Allow
    // overlap with legs, but never draw the name across a face.
    for(const raise of [.44,.93,1.36]){
      const point=fit(a.x,a.y-hh*raise,0,true);
      if(point)return point;
    }
    return fit(a.x,below,0,true)||fit(a.x,above,0,true)||beside(true);
  }
  function markCourt(s,rim){
    if(tipPlay(s)||coinPlay(s)||s.phase==='end'||s.phase==='quarter')return;
    const size=Math.max(1.5,unit*2.6);
    const highlight=(points,tone)=>{
      line(points,ink,size*2.8);
      line(points,tone,size*1.55);
    };
    if(s.phase==='inbound'){
      const a=s.p[s.owner],base=a.x<=0||a.x>=1;
      const span=base?.157:.086;
      const segment=[-span,span].map(offset=>{
        const q=project(clamp(a.x+(base?0:offset)),clamp(a.y+(base?offset:0)));
        return [q.x,q.y];
      });
      highlight(segment,gold);
    }else if((s.clearing||checkPlay(s))&&clearArc){
      // Leave the line behind the glass backboard.
      c.save();c.beginPath();c.rect(0,0,rim.x+.44*rim.r,h);
      c.rect(rim.x+.44*rim.r,rim.y+rim.r,w,h);c.clip();
      highlight(clearArc,mint);c.restore();
    }else if(full&&s.front&&['play','pass','violation'].includes(s.phase)){
      // The highlighted line belongs to the backcourt. Two arrows point
      // towards the end that is still in play after crossing it.
      const x=w*.5;
      for(const y of [top,bottom]){
        const dir=y===top?1:-1,end=y+dir*(bottom-top)*.364;
        highlight([[x,y],[x,end]],'#ff9b3f');
        const cy=y+(end-y)*.18,away=rim.dir*size*4;
        for(const shift of [1,2.6]){
          const cx=x+shift*away;
          highlight([[cx,cy-size*3],[cx+away,cy],[cx,cy+size*3]],gold);
        }
      }
    }
    if(full){
      const glow=c.createRadialGradient(rim.x,rim.y,0,rim.x,rim.y,1.87*rim.r);
      glow.addColorStop(0,'#ffcf35db');glow.addColorStop(1,'#ffcf3500');
      ellipse(rim.x,rim.y,rim.r*1.87,rim.r*1.87,glow);
      ellipse(rim.x,rim.y,rim.r*1.14,rim.r*.34,null,cream,size);
    }
  }
  function drawLive(s){
    const right=!full||(steps?s.right??!s.red:!s.red);
    const rim=baseRims[right?baseRims.length-1:0];
    const k=s.motion?clamp(s.age/s.motion.duration):0;
    const dip=s.phase==='basket'?Math.sin(Math.PI*clamp(k*4)):0;
    // Line up on opposite sides of the toss, leaving both emblems visible.
    const court=steps&&coinPlay(s)?s.p.map((_,i)=>({
      x:i<s.n?.246-(i%3===1?.064:0):.754+(i%3===1?.064:0),y:.19+(i%3)*.31
    })):s.p;
    const p=points(court),scored=s.phase==='basket';
    if(scored)scoringSpace(p,k);
    const order=p.map((_,i)=>i).sort((a,b)=>p[a].y-p[b].y);
    players=p;
    c.drawImage(bg,0,0,w,h);
    if(steps)markCourt(s,rim);
    for(const r of baseRims){paintRim(c,r,r===rim?dip:0,false);paintRim(c,r,0,true)}
    if(scored)celebrate(rim,k);
    const guide=s.guide&&guideSpot(s,p);
    stepGuide=steps?guide:null;
    const free=i=>i!==s.user&&(i===s.hintKid||steps&&i===s.passTarget)&&!s.red&&
      !s.motion&&['play','ready','inbound'].includes(s.phase);
    const carrying=['ready','play','aim'].includes(s.phase)||
      steps&&(s.phase==='inbound'||s.phase==='free')||
      s.phase==='pass'&&k<(s.motion.release??.19)||s.phase==='shot'&&k<.3245;
    const carrier=carrying?s.owner:steps&&checkPlay(s)&&k<.22?s.checker:-1;
    const assignment=!scored&&s.locked&&s.red&&!(steps&&(tipPlay(s)||coinPlay(s)))?s.assignment:-1;
    const open=s.passReady&&s.locked&&!s.red&&s.user!==s.owner&&['ready','play'].includes(s.phase);
    const hands=[],roles=[];
    for(const i of order){
      const {x,y,h:ht}=p[i],me=i===s.user;
      ellipse(x+.056*ht,y+.014*ht,ht*.39,ht*.092,'#23153f60');
      if(steps&&coinPlay(s))continue;
      if(i>=s.n&&i!==carrier&&i!==assignment)continue;
      const handler=i===carrier&&!me;
      const tone=me?gold:i>=s.n?coral:free(i)&&!handler?mint:white;
      const width=Math.max(2,unit*(me?4.5:handler?4:2.8));
      const base=y+ht*.017,rx=ht*((me||handler)?.455:.398),ry=ht*((me||handler)?.13:.102);
      if(me&&open){
        const pulse=reduced?0:.026*Math.sin(6*s.t);
        const xGlow=ht*(.554+pulse),yGlow=ht*(.19+pulse*.4);
        ellipse(x,base,xGlow,yGlow,'#56ffc938','#56ffc948',width*3.3);
        ellipse(x,base,xGlow,yGlow,null,ink,width*1.5);
        ellipse(x,base,xGlow,yGlow,null,mint,width);
      }
      if(i===assignment){
        ellipse(x,base,rx+width*1.2,ry+width*1.2,null,ink,width*1.78);
        ellipse(x,base,rx+width*1.2,ry+width*1.2,null,gold,width);
      }
      ellipse(x,base,rx,ry,me?'#ffdf214f':'#181d673d',ink,width+Math.max(2,unit*3));
      ellipse(x,base,rx,ry,null,tone,width);
      if(handler){
        ellipse(x,base,rx*.83,ry*.68,null,'#ff991b',Math.max(1.6,unit*2.4));
      }else if(free(i)){
        const pulse=reduced?0:.04*Math.sin(s.t*6);
        ellipse(x,base,ht*(.5+pulse),ht*.159,null,mint,Math.max(2,unit*2.4));
      }
    }
    for(const i of order){
      roles[i]=livePose(s,p,i,k,rim);
      const id=s.kits?.[i]??ids[i<s.n?i:i-s.n+5];
      hands[i]=drawKid(c,{...p[i],id,number:s.numbers?.[i],t:s.t,reduced,...roles[i]});
    }
    if(steps&&coinPlay(s)){
      c.fillStyle='#140f434d';c.fillRect(0,0,w,h);
      toss(s,k);return;
    }
    // A defensive spot is often behind a taller player in this projection.
    // Draw its translucent icon above the figures, but below the moving ball.
    if(guide){
      c.save();
      c.globalAlpha=p.some(a=>Math.abs(guide.x-a.x)<a.h*.42&&
        guide.y>a.y-a.h*1.07&&guide.y<a.y+a.h*.1)?.63:.87;
      floorButton(guide,true,s.t);
      c.restore();
    }
    const jumpers=steps&&tipPlay(s)?s.motion?.jumpers??s.jumpers:null;
    // A name can sit right in the arc of a pass or the referee's toss.
    // Paint the moving ball last so the child can always follow its path.
    function paintBall(){
      if(jumpers)jumpBall(s,p,hands,k);
      else if(steps&&checkPlay(s))checkBall(s,p,hands,k);
      else if(!['end','loose','violation','quarter'].includes(s.phase))drawBall(s,p,hands,roles,rim,k);
      if(s.phase==='shot'&&k>.94||scored&&k<.285)paintRim(c,rim,dip,true);
    }
    if(!steps)paintBall();
    // The player, their matchup and the ball handler get first choice.
    const priority=i=>i===s.user?0:i===assignment?1:i===carrier?2:i<s.n?3:4;
    for(const i of order.sort((a,b)=>priority(a)-priority(b))){
      const a=p[i],me=i===s.user,handler=i===carrier&&!me,away=i>=s.n;
      if(scored&&!me&&i!==s.owner)continue;
      const shield=i===assignment,name=me?'YOU':s.names[i];
      const spot=jumpers?.includes(i)?{x:a.x,y:a.y+a.h*.21}:
        labelSpot(p,i,me,me||handler||shield,guide,p[carrier],hands[carrier],tagWidth(name,handler,shield));
      if(!spot){
        // In a very tight pack, keep the chevron and shield without text.
        if(shield){
          const small=labelSpot(p,i,false,true,guide,p[carrier],hands[carrier],typeSize()*1.4);
          const x=small?.x??a.x,y=small?small.y+typeSize()*.74:a.y-a.h*1.14;
          shieldIcon(x,y,typeSize());
          a.caption={left:x-typeSize()*.7,right:x+typeSize()*.7,top:y-typeSize()*.75,bottom:y+typeSize()*.75};
        }
        continue;
      }
      const fill=me?gold:away?redPlate:free(i)&&!handler?mint:white;
      a.caption=tag(spot.x,spot.y,name,fill,away?white:ink,shield,handler,spot.side);
    }
    if(steps)paintBall();
    const a=p[s.user],r=Math.max(7,a.h*.089);
    if(jumpers?.includes(s.user))return;
    const rise=['shoot','rebound','cheer'].includes(roles[s.user].pose)?1.19:1.07;
    const y=a.y-a.h*rise-(reduced?0:Math.sin(s.t*5)*r*.17);
    c.beginPath();c.moveTo(a.x-r,y-r);c.lineTo(a.x+r,y-r);c.lineTo(a.x,y+.17*r);
    c.closePath();c.fillStyle=gold;c.fill();c.strokeStyle=ink;c.lineWidth=Math.max(2,unit*2.8);c.stroke();
    if(s.phase==='loose')looseBall(s);
  }
  function draw(s){
    if(!w||w!==canvas.clientWidth||h!==canvas.clientHeight||full!==s.full||live!==(s.live===true)||steps!==(s.live===true&&!!s.steps)||(!imagesReady&&park.naturalWidth))resize(s);
    if(!w||!h)return;
    if(live)return drawLive(s);
    // The camera follows the break from end to end. Show the whole floor on
    // changes of possession, then bring the five matchups closer for touch.
    const focus=full?(s.camera??(s.red?-1:1)):0;
    const far=Math.max(...s.p.map(a=>.5+(a.x-.5)*(.81+.15*a.y)*(focus>0?-1:1)));
    zoomX=1+Math.abs(focus)*Math.min(.52,Math.max(0,.935/far-1));
    zoom=1+Math.abs(focus)*.28;dx=focus>0?w*(1-zoomX):0;dy=h*(1-zoom)*.64;
    rims=baseRims.map(r=>({x:dx+r.x*zoomX,y:dy+r.y*zoom,r:r.r*zoom,dir:r.dir}));
    c.drawImage(bg,dx,dy,w*zoomX,h*zoom);
    const rim=rims[s.red?0:rims.length-1];
    const k=s.motion?clamp(s.age/s.motion.duration):0;
    const dip=s.phase==='basket'?Math.sin(Math.PI*clamp(k*4)):0;
    for(const a of rims){paintRim(c,a,a===rim?dip:0,false);paintRim(c,a,0,true)}
    const p=points(s.p);
    if(s.phase==='basket'){scoringSpace(p,k);celebrate(rim,k)}
    const order=p.map((_,i)=>i).sort((a,b)=>p[a].y-p[b].y);
    const coords=spots(s,p);
    touchTargets(s,coords);
    const roles=[],hands=[];
    const read=!s.motion&&s.phase!=='aim';
    if(read)for(const r of s.routes||[])route(p,r,s.t,coords);
    const selectable=s.options.filter(o=>o.kid!=null);
    const active=i=>i===s.owner&&s.phase!=='rebound'&&s.phase!=='gather';
    const mark=i=>i===s.mark&&read&&s.phase!=='rebound';
    for(const i of order){
      const {x,y,h:ht}=p[i];
      ellipse(x+.058*ht,y+.012*ht,ht*.37,ht*.081,'#23153f67');
      const option=selectable.find(o=>o.kid===i);
      if(active(i)||mark(i)||option){
        const lit=s.help&&option?.best;
        const colour=lit?mint:i>=s.n?coral:option?white:active(i)?gold:cream;
        const base=y+ht*.019;
        ellipse(x,base,ht*.423,ht*.114,lit?'#13bb79b0':'#132c6a45',ink,Math.max(4,7.2*unit));
        ellipse(x,base,ht*.423,ht*.114,null,colour,Math.max(2.5,4.4*unit));
        if(lit){
          const pulse=reduced?0:.03*Math.sin(5*s.t);
          ellipse(x,base,ht*(.51+pulse),ht*.17,null,cream,Math.max(2,3*unit));
        }
      }
    }
    for(const i of order){
      roles[i]=pose(s,p,i,k);
      hands[i]=drawKid(c,{...p[i],id:ids[i<s.n?i:i-s.n+5],t:s.t,reduced,...roles[i]});
    }
    drawBall(s,p,hands,roles,rim,k);
    if(s.phase==='shot'&&k>.94||s.phase==='basket'&&k<.285)paintRim(c,rim,dip,true);
    if(read){
      const size=typeSize();
      for(const i of order){
        const {x,y,h:ht}=p[i];
        const option=selectable.find(o=>o.kid===i);
        const named=s.message?.includes(s.names[i]);
        if(!active(i)&&!mark(i)&&!option&&!named)continue;
        const lit=s.help&&option?.best;
        const fill=lit?mint:i>=s.n?redPlate:!option&&active(i)?gold:white;
        const fg=fill===redPlate?white:ink;
        const labelY=Math.min(y+ht*.119,h*(h<520?.785:w<620?.808:.841)-size*1.5);
        tag(x,labelY,s.names[i],fill,fg);
        if(lit){
          const cy=y-ht*.65,tx=x+(x>w*.76?-1:1)*ht*.372;
          ellipse(tx,cy,size*.74,size*.74,mint,ink,Math.max(2,3*unit));
          line([[tx-.38*size,cy],[tx-.1*size,cy+.29*size],[tx+.37*size,cy-.29*size]],ink,size*.21);
        }
      }
      for(let i=0;i<s.options.length;i++){
        if(coords[i].r)floorButton(coords[i],s.help&&s.options[i].best,s.t);
      }
    }
  }
  return {draw,resize,hitKid,hitOpponent,hitCoin,hitGuide,project,position:i=>players[i]};
};
