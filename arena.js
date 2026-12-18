// Match rendering. The animated figures and the touch targets share the same
// projection, so rotating the iPad never changes a player's court position.
window.createArena = function(canvas,park,targets,choose) {
  'use strict';
  const c=canvas.getContext('2d',{alpha:false});
  const bg=document.createElement('canvas'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ink='#121339',cream='#fffada',gold='#ffdf21',mint='#56ffc9';
  const ids=[0,1,2,5,6,3,4,7,8,9];
  const mix=(x,y,k)=>x+(y-x)*k,clamp=x=>Math.max(0,Math.min(1,x));
  let w,h,d,top,bottom,unit,full,rims,baseRims,options,imagesReady=false;
  let zoom=1,zoomX=1,dx=0,dy=0,hotspots;
  function project(x,y){
    return {x:dx+zoomX*w*(.5+(x-.5)*(.81+.15*y)),y:dy+zoom*mix(top,bottom,y)};
  }
  function resize(s){
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w||!h)return;
    d=Math.min(2,devicePixelRatio||1,Math.sqrt(4400000/(w*h)));
    unit=Math.min(w/1130,h/730);full=s.full;
    top=h*(w<h?.266:.29);bottom=h*(h<520?.759:w<620?.8:.823);
    canvas.width=bg.width=Math.round(w*d);canvas.height=bg.height=Math.round(h*d);
    const b=bg.getContext('2d');
    b.setTransform(d,0,0,d,0,0);
    c.setTransform(d,0,0,d,0,0);c.lineJoin=c.lineCap='round';
    zoom=zoomX=1;dx=dy=0;
    baseRims=(full?[-1,1]:[1]).map(dir=>{
      const {x,y}=project(dir<0?.09:full?.91:.88,.5);
      const elevation=Math.min(h*(full?.225:.268),unit*(full?212:251));
      return {x,y:y-elevation,dir,r:unit*(full?26:31)};
    });
    paintGym(b,{w,h,park,full,top,bottom,unit,rims:baseRims,project});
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
  function tag(x,y,text,fill,fg,outline){
    const size=typeSize();
    c.font=size+'px Lilita, sans-serif';
    const hh=size*1.48,ww=c.measureText(text).width+1.18*size;
    x=Math.max(ww*.5+2,Math.min(w-ww*.5-2,x));
    c.fillStyle=fill;c.strokeStyle=ink;c.lineWidth=Math.max(2,unit*2.5);
    const r=hh*.45,l=x-ww/2;
    c.beginPath();c.moveTo(l+r,y);c.arcTo(l+ww,y,l+ww,y+hh,r);c.arcTo(l+ww,y+hh,l,y+hh,r);
    c.arcTo(l,y+hh,l,y,r);c.arcTo(l,y,l+ww,y,r);c.closePath();c.fill();c.stroke();
    if(outline){
      c.strokeStyle=outline;c.lineWidth=Math.max(1.3,unit*1.5);c.stroke();
    }
    c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
    c.fillText(text,x,y+hh*.52);
  }
  function floorButton(pos,lit,t){
    const r=pos.r;
    c.save();c.translate(pos.x,pos.y);c.scale(r,r);
    const glow=reduced?1.18:1.12+.09*Math.sin(t*5);
    ellipse(0,0,glow,glow,'#e7fcff48',lit?mint:'#e7fcff',.065);
    ellipse(0,.03,.99,.99,ink);
    ellipse(0,-.06,.926,.926,lit?'#12b385':'#1162d8',ink,.1);
    ellipse(0,-.11,.84,.84,lit?mint:'#168af7',lit?cream:'#5cedff',.063);
    if(pos.angle!=null){
      c.translate(0,-.1);c.rotate(pos.angle);
      const arrow=[[-.56,-.16],[.02,-.16],[.02,-.48],[.58,0],[.02,.48],[.02,.16],[-.56,.16]];
      c.beginPath();for(const [x,y] of arrow)c.lineTo(x,y);
      c.closePath();c.strokeStyle=ink;c.lineWidth=.128;c.stroke();
      c.fillStyle=lit?ink:'#fff';c.fill();
      c.restore();return;
    }
    c.beginPath();c.moveTo(0,-.72);c.lineTo(.55,-.51);c.lineTo(.51,-.04);
    c.quadraticCurveTo(.48,.33,0,.6);c.quadraticCurveTo(-.48,.33,-.51,-.04);
    c.lineTo(-.55,-.51);c.closePath();c.fillStyle=lit?ink:'#fff';c.fill();
    c.strokeStyle=ink;c.lineWidth=.06;c.stroke();
    if(lit)line([[-.27,-.11],[-.07,.11],[.32,-.32]],mint,.13);
    else{
      c.fillStyle='#a6e7ff';c.beginPath();c.moveTo(0,-.60);c.lineTo(.43,-.43);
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
  function points(p){
    const pts=p.map(({x,y})=>{
      const h0=full?Math.min(h*.157,w*.113):Math.min(h*.211,w*.176);
      return {...project(x,y),h:h0*(.924+y*.152)};
    });
    // Bodies have width in the drawing. Allow a little room when their
    // projected silhouettes coincide, especially for the two trailing guards.
    for(let i=0;i<pts.length;i++)for(let j=0;j<i;j++){
      const a=pts[i],b=pts[j],size=(a.h+b.h)*.5;
      const depth=clamp((.98-Math.abs(a.y-b.y)/size)*2);
      const gap=a.x-b.x;
      const offset=depth*Math.max(0,.69*size-Math.abs(gap))*.5*Math.tanh(gap/(.13*size));
      a.x+=offset;b.x-=offset;
    }
    return pts;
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
    const m=s.motion,own=s.owner===i,blue=i<s.n,defender=s.red===blue;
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
      if(s.phase==='basket'&&!defender){
        role='cheer';progress=clamp(ratio*1.6);
      }
    }
    return {face,pose:role,progress};
  }
  function drawBall(s,p,hands,roles,rim,k){
    const hand=hands[s.owner],owner=p[s.owner],m=s.motion;
    const r=Math.max(8,owner.h*(full?.135:.123));
    let x=hand.x,y=hand.y,angle=-.5,rad=r;
    if(['dribble','drive'].includes(roles[s.owner].pose)&&!reduced){
      const phase=(s.t*1.68)%1;
      y=mix(y,owner.y-r,Math.pow(2*phase-1,2));angle=s.t*3;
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
      const a=points(m.from)[s.owner];
      const f=hands[m.receiver].x>a.x?1:-1;
      arc({x:a.x+f*owner.h*.39,y:a.y-owner.h*.506},hands[m.receiver],(k-.288)/.712,owner.h*.29);
    }else if(s.phase==='shot'&&k>.3245){
      const q=(k-.3245)/.6755;
      const release={x:owner.x+rim.dir*.29*owner.h,y:owner.y-owner.h*(reduced?.94:1.02)};
      rad=mix(r,rim.r*.5,q);
      arc(release,{x:rim.x-(s.made?0:rim.dir*rim.r*.84),y:rim.y},q,Math.min(h*.096,Math.max(12,release.y*.55)));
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
        arc(s.red?wait:pos,end,k/.51,rim.r*.46);
      }else{x=end.x;y=end.y}
    }
    ball(x,y,rad,angle);
  }
  function draw(s){
    if(!w||w!==canvas.clientWidth||h!==canvas.clientHeight||(!imagesReady&&park.naturalWidth))resize(s);
    if(!w||!h)return;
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
    const p=points(s.p),order=p.map((_,i)=>i).sort((a,b)=>p[a].y-p[b].y);
    const coords=spots(s,p);
    touchTargets(s,coords);
    const roles=[],hands=[];
    const read=!s.motion&&s.phase!=='aim';
    if(read)for(const r of s.routes||[])route(p,r,s.t,coords);
    const selectable=s.options.filter(o=>o.kid!=null);
    const active=i=>i===s.owner&&s.phase!=='rebound'&&s.phase!=='gather';
    const mark=i=>i===s.mark&&read&&s.phase!=='rebound';
    const sky='#72efff';
    for(const i of order){
      const {x,y,h:ht}=p[i];
      ellipse(x+.058*ht,y+.012*ht,ht*.37,ht*.081,'#23153f67');
      const option=selectable.find(o=>o.kid===i);
      if(active(i)||mark(i)||option){
        const lit=s.help&&option?.best;
        const colour=lit?mint:option?sky:active(i)?gold:cream;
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
    if(s.phase==='shot'&&k>.94||s.phase==='basket')paintRim(c,rim,dip,true);
    if(s.phase==='basket'&&!reduced){
      for(let i=0;i<38;i++){
        c.save();c.translate(rim.x-rim.dir*(i*157%420)*unit*k,
          rim.y+unit*(-k*(i*67%417)+k*k*684));c.rotate(i+11*k);
        c.fillStyle=['#ffeb4d','#fa4381','#71ffff',cream][i%4];
        c.fillRect(0,0,5*unit,11*unit);c.restore();
      }
    }
    if(read){
      const size=typeSize();
      for(const i of order){
        const {x,y,h:ht}=p[i];
        const option=selectable.find(o=>o.kid===i);
        const named=s.message?.includes(s.names[i]);
        if(!active(i)&&!mark(i)&&!option&&!named)continue;
        const lit=s.help&&option?.best;
        const fill=lit?mint:option?'#15255f':active(i)?gold:mark(i)?cream:'#191951';
        const fg=lit||(!option&&(active(i)||mark(i)))?ink:'#fff';
        const labelY=Math.min(y+ht*.119,h*(h<520?.785:w<620?.808:.841)-size*1.5);
        tag(x,labelY,s.names[i],fill,fg,option&&!lit?sky:null);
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
  return {draw,resize};
};
