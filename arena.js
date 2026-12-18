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
  let zoom=1,dx=0,dy=0;
  function project(x,y){
    return {x:dx+zoom*w*(.5+(x-.5)*(.81+.15*y)),y:dy+zoom*mix(top,bottom,y)};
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
    zoom=1;dx=dy=0;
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
  function tag(x,y,text,fill,fg,above=false){
    const size=Math.max(w<600?11:14,unit*(full?17.4:20));
    c.font=size+'px Lilita, sans-serif';
    const hh=size*1.48,ww=c.measureText(text).width+1.18*size;
    x=Math.max(ww*.5+2,Math.min(w-ww*.5-2,x));
    c.fillStyle=fill;c.strokeStyle=ink;c.lineWidth=Math.max(2,unit*2.5);
    const r=hh*.45,l=x-ww/2;
    c.beginPath();c.moveTo(l+r,y);c.arcTo(l+ww,y,l+ww,y+hh,r);c.arcTo(l+ww,y+hh,l,y+hh,r);
    c.arcTo(l,y+hh,l,y,r);c.arcTo(l,y,l+ww,y,r);c.closePath();c.fill();c.stroke();
    if(above){
      c.beginPath();c.moveTo(x-size*.36,y+hh);c.lineTo(x,y+hh+size*.36);c.lineTo(x+size*.36,y+hh);
      c.fill();c.stroke();
    }
    c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
    c.fillText(text,x,y+hh*.52);
  }
  function shield(pos,lit,t){
    const r=pos.r;
    c.save();c.translate(pos.x,pos.y);c.scale(r,r);
    const glow=reduced?1.18:1.12+.09*Math.sin(t*5);
    ellipse(0,0,glow,glow,'#e7fcff48',lit?gold:'#e7fcff',.065);
    ellipse(0,.03,.99,.99,ink);
    ellipse(0,-.06,.926,.926,lit?'#ffa312':'#1162d8',ink,.1);
    ellipse(0,-.11,.84,.84,lit?gold:'#168af7',lit?cream:'#5cedff',.063);
    c.beginPath();c.moveTo(0,-.72);c.lineTo(.55,-.51);c.lineTo(.51,-.04);
    c.quadraticCurveTo(.48,.33,0,.6);c.quadraticCurveTo(-.48,.33,-.51,-.04);
    c.lineTo(-.55,-.51);c.closePath();c.fillStyle=lit?ink:'#fff';c.fill();
    c.strokeStyle=ink;c.lineWidth=.06;c.stroke();
    if(lit)line([[-.27,-.11],[-.07,.11],[.32,-.32]],gold,.13);
    else{
      c.fillStyle='#a6e7ff';c.beginPath();c.moveTo(0,-.60);c.lineTo(.43,-.43);
      c.quadraticCurveTo(.44,.18,0,.45);c.fill();
    }
    c.restore();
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
    return p.map(({x,y})=>{
      const h0=full?Math.min(h*.157,w*.113):Math.min(h*.211,w*.176);
      return {...project(x,y),h:h0*(.924+y*.152)};
    });
  }
  function spots(s,p){
    return s.options.map(o=>{
      if(o.kid!=null){
        const kid=p[o.kid];
        return {x:kid.x,y:kid.y-kid.h*.38,width:Math.max(48,kid.h*.92),height:Math.max(55,kid.h*1.4)};
      }
      const pt=project(o.x,o.y);
      const r=Math.max(w<620?19:25,unit*(full?27:34));
      const spot={x:pt.x,y:pt.y-r*.65,r,width:r*2.6,height:r*2.6};
      if(o.hoop){
        const rim=rims[o.x<.5?0:1];
        spot.width=Math.max(spot.width,rim.r*3.3);
        spot.height=spot.y-rim.y+3.4*r;
        spot.mid=spot.y+r*1.25-spot.height/2;
      }
      return spot;
    });
  }
  function touchTargets(s,coords){
    if(options===s.options)return;
    options=s.options;
    targets.replaceChildren(...options.map((o,i)=>{
      const b=document.createElement('button'),a=coords[i];
      b.className='target';b.type='button';
      b.setAttribute('aria-label',o.label);b.dataset.best=o.best?'1':'0';
      b.style.cssText='left:'+a.x+'px;top:'+(a.mid??a.y)+'px;width:'+a.width+'px;height:'+a.height+'px';
      b.onclick=()=>choose(o);
      return b;
    }));
  }
  function pose(s,p,i,ratio){
    const m=s.motion,own=s.owner===i,blue=i<s.n,defender=s.red===blue;
    const dir=s.red&&full?-1:1;
    let face=defender?-dir:dir,progress=0;
    let role=own?'hold':defender?'defend':'idle';
    if(s.phase==='retreat'&&i!==s.owner)role='ready';
    if(s.phase==='guard'&&own)role='dribble';
    if(s.phase==='attack'&&s.open===i&&!own)role='ready';
    if(s.phase==='outlet'&&s.options.some(o=>o.kid===i))role='ready';
    if(s.phase==='rebound'&&i===s.rebounder)role='contest';
    if(m){
      const dx=m.to[i].x-m.from[i].x,dy=m.to[i].y-m.from[i].y;
      if((Math.abs(dx)+Math.abs(dy)>.02)&&ratio<.91){
        if(s.phase!=='slide'&&!(s.phase==='contain'&&i===s.mark)){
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
      const a=project(m.from[s.owner].x,m.from[s.owner].y);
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
      const end=hands[s.rebounder];
      const pos={x:rim.x-rim.dir*rim.r*.84,y:rim.y};
      const wait={x:pos.x-rim.dir*.52*rim.r,y:pos.y-rim.r*.98};
      rad=rim.r*.5;
      if(s.phase==='rebound'){
        const a=clamp(s.age/.185);
        x=mix(pos.x,wait.x,a);y=mix(pos.y,wait.y,a)+(reduced?0:Math.sin(s.t*4)*3);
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
    const focus=s.camera||0;
    zoom=1+Math.abs(focus)*.28;dx=focus>0?w*(1-zoom):0;dy=h*(1-zoom)*.64;
    rims=baseRims.map(r=>({x:dx+r.x*zoom,y:dy+r.y*zoom,r:r.r*zoom,dir:r.dir}));
    c.drawImage(bg,dx,dy,w*zoom,h*zoom);
    const rim=rims[s.red?0:rims.length-1];
    const k=s.motion?clamp(s.age/s.motion.duration):0;
    const dip=s.phase==='basket'?Math.sin(Math.PI*clamp(k*4)):0;
    for(const a of rims){paintRim(c,a,a===rim?dip:0,false);paintRim(c,a,0,true)}
    const p=points(s.p),order=p.map((_,i)=>i).sort((a,b)=>p[a].y-p[b].y);
    const coords=spots(s,p);
    touchTargets(s,coords);
    const roles=[],hands=[],owner=p[s.owner];
    const highlight=s.options.find(o=>o.best);
    const waiting=s.help||s.age>7;
    if(s.phase==='guard'&&waiting){
      const end=project(full?.09:.88,.5);
      c.setLineDash([9*unit,8*unit]);line([[owner.x,owner.y],[end.x,end.y]],gold,5*unit);c.setLineDash([]);
    }
    for(const i of order){
      const {x,y,h:ht}=p[i];
      ellipse(x+.058*ht,y+.012*ht,ht*.37,ht*.081,'#23153f67');
      const mark=(i===s.mark&&s.red)||(s.phase==='rebound'&&s.help&&i===s.rebounder);
      const option=s.options.find(o=>o.kid===i);
      const active=i===s.owner&&s.phase!=='rebound'&&s.phase!=='gather';
      if(active||mark||option){
        const colour=active?gold:mark?'#40f3ff':option?.best&&(s.phase!=='rebound'||waiting)?mint:'#94cfff';
        ellipse(x,y+ht*.015,ht*.416,ht*.107,'#132c6a45',ink,Math.max(3,6.5*unit));
        ellipse(x,y+ht*.015,ht*.416,ht*.107,null,colour,Math.max(2,4.1*unit));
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
    if(!s.motion&&s.phase!=='aim'){
      const size=Math.max(13,(full?17.4:20)*unit);
      for(let i=0;i<s.n;i++){
        const {x,y,h:ht}=p[i];
        if(s.phase==='attack'||s.phase==='outlet'||s.phase==='rebound'||(s.mark===i&&s.red)){
          const active=s.owner===i&&s.phase!=='rebound';
          const isOpen=s.open===i&&s.phase==='attack'&&!active;
          const show=highlight?.kid===i&&(s.phase==='outlet'||waiting);
          const lit=isOpen||show;
          tag(x,y+ht*.102,s.names[i],active?gold:lit?mint:s.red&&s.mark===i?'#62eeff':'#222369',
            active||lit||s.red&&s.mark===i?ink:'#fff');
          if(lit){
            const conflict=p.some((other,j)=>i!==j&&Math.abs(x-other.x)<size*3.25&&
              Math.abs(y-ht-size*1.35-(other.y+other.h*.1+size*.74))<size*1.64);
            if(conflict)continue;
            tag(x,y-ht-size*2.15,isOpen?'Open!':s.phase==='outlet'?'Pass!':'Catch!',mint,ink,true);
          }
        }
      }
      if(s.phase==='guard'||s.phase==='contest'){
        tag(owner.x,owner.y+owner.h*.111,s.names[s.owner],gold,ink);
      }
      if(s.phase==='retreat'||s.phase==='guard'){
        for(let i=0;i<s.options.length;i++)shield(coords[i],s.options[i].best&&waiting,s.t);
      }
    }
  }
  return {draw,resize};
};
