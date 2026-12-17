// Coordinates use CSS pixels. Keep the outdoor court and glass board on a static layer.
window.createCourt = function (canvas, park, hits) {
  'use strict';
  const c = canvas.getContext('2d', {alpha:false}), bg = document.createElement('canvas');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const names = ['Kai','Maya','Leo'], ink='#16163c', yellow='#ffdf23', tau=Math.PI*2;
  const buttons = names.map((name,i)=>{
    const b=document.createElement('button');
    b.className='hit'; b.dataset.kid=i; hits.append(b); return b;
  });
  let w,h,d,u,cx,ry,floor,side,base,low,spread,small,cacheKey='';
  let ctx=c;
  const mix=(a,b,t)=>a+(b-a)*t;
  const clamp=t=>Math.min(1,Math.max(0,t));
  const smooth=t=>clamp(t)**2*(3-2*clamp(t));
  function path(fill,line,width,...xy){
    ctx.beginPath();ctx.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)ctx.lineTo(xy[i],xy[i+1]);
    paint(fill,line,width);
  }
  function paint(fill,line,width){
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(line){ctx.strokeStyle=line;ctx.lineWidth=width;ctx.stroke()}
  }
  function oval(x,y,a,b,fill,line,width,from=0,to=tau){
    ctx.beginPath();ctx.ellipse(x,y,a,b,0,from,to);paint(fill,line,width);
  }
  function box(x,y,width,height,r,fill,line,weight){
    r=Math.min(r,height/2,width/2);
    ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+width,y,x+width,y+height,r);
    ctx.arcTo(x+width,y+height,x,y+height,r);ctx.arcTo(x,y+height,x,y,r);
    ctx.arcTo(x,y,x+width,y,r);ctx.closePath();paint(fill,line,weight);
  }
  function gradient(y,end,...colors){
    const g=ctx.createLinearGradient(0,y,0,end);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w||!h)return;
    d=Math.min(2,devicePixelRatio||1,Math.sqrt(4500000/(w*h)));
    canvas.width=bg.width=Math.round(w*d);canvas.height=bg.height=Math.round(h*d);
    c.setTransform(d,0,0,d,0,0);c.lineCap=c.lineJoin='round';
    cx=w/2;small=w<h;u=Math.min(h/760,w/870);
    if(small)u=Math.min(h/810,w/730);
    floor=h*(small?.40:.394);
    ry=Math.max(h*.218,145*u);if(small)ry=h*.255;
    low=h*(h<520?.69:w<620?.73:small?.768:.757);
    spread=Math.min(w*.312,h*.51);
    side=h*(small?.62:.644);base=floor+h*.043;
    ctx=bg.getContext('2d');ctx.setTransform(d,0,0,d,0,0);ctx.lineCap=ctx.lineJoin='round';
    drawGround();backboard();ctx=c;cacheKey='';
  }
  function drawGround(){
    ctx.fillStyle=gradient(0,floor,'#3432ab','#ff9f84','#fecc8c');
    ctx.fillRect(0,0,w,h);
    if(park.naturalWidth){
      const imgW=Math.max(w,floor*2.05);
      ctx.drawImage(park,(w-imgW)*.5,0,imgW,floor+1);
    }
    ctx.fillStyle=gradient(floor,h,'#b46a91','#8c61a2','#62549e','#393e88');
    ctx.fillRect(0,floor,w,h-floor);
    const line='#ffecde',courtW=spread*1.26;
    const bound=y=>courtW*(1+.35*(y-base)/(h-base));
    const left=y=>cx-bound(y),right=y=>cx+bound(y);
    const b=base, lw=Math.max(2,u*4), bottom=h+6;
    path(gradient(b,h,'#fcad87','#ef8b6f','#bf636f','#8e4875'),line,lw,
      left(bottom),bottom,left(b),b,right(b),b,right(bottom),bottom);
    const lane=spread*.386,end=h*.654;
    path(gradient(b,end,'#7963ad','#584393'),line,lw,cx-lane*1.27,end,cx-lane,b,cx+lane,b,cx+lane*1.27,end,cx-lane*1.27,end);
    oval(cx,end,lane*1.27,h*.068,'#524599',line,lw);
    for(let i=0;i<4;i++)for(const dir of [-1,1]){
      const x=cx+dir*lane*(1.06+.053*i),y=mix(b,end,.22+.195*i);
      path(null,line,lw,x,y,x+dir*lw*3,y)
    }
    const corner=spread*1.24;
    const arcY=b+.073*h;
    path(null,line,lw,cx-corner,b,cx-corner,arcY);
    path(null,line,lw,cx+corner,b,cx+corner,arcY);
    oval(cx,arcY,corner,h*.338,null,line,lw,0,Math.PI);
    // Broken bands of sunset light outside the painted key.
    const sunX=cx-Math.max(w,floor*2.05)*.212;
    const light=ctx.createLinearGradient(sunX-w*.25,0,sunX+w*.25,0);
    light.addColorStop(0,'#ffb96d00');light.addColorStop(.5,'#ffdc8d82');light.addColorStop(1,'#ffc47700');
    ctx.fillStyle=light;ctx.fillRect(0,floor,w,h-floor);
    for(let i=0;i<88;i++){
      const k=(i*29%89)/89, y=floor+(h-floor)*k*k;
      ctx.fillStyle=i%3?'#fff2ad44':'#ffe49a66';
      ctx.fillRect(sunX+Math.sin(i*78)*w*.066-w*.05,y,(1+Math.cos(i*42)*.83)*w*.082,1+k*u*3);
    }
    // Edge strip and court texture.
    ctx.fillStyle='#37215b';ctx.fillRect(0,floor,w,u*4);
    for(let i=0;i<1450;i++){
      ctx.fillStyle=i%2?'#ffe8af28':'#44285822';
      ctx.fillRect(w*(i*731%1451)/1451,floor+(h-floor)*(i*163%1453)/1453,u*(2+i%8),u);
    }
    ctx.fillStyle=gradient(h*.76,h,'#16163d00','#17134388');
    ctx.fillRect(0,h*.76,w,h*.24);
  }
  function backboard(){
    ctx.save();ctx.translate(cx,ry);ctx.scale(u,u);
    const ground=(base-ry)/u-6;
    oval(0,ground,63,8,'#1e1a4e7a');
    box(-13,0,26,ground,3,'#656c98',ink,5);
    box(-18,ground-82,36,82,5,'#253784',ink,5);
    box(-14,ground-79,6,75,3,'#485acf');
    box(-115,-115,230,136,10,'#252956',ink,6);
    box(-115,-121,230,134,9,gradient(-121,13,'#aeebffed','#87bcf1ed','#867ee2f0'),ink,6);
    path('#ffffff44',null,0,-110,3,-110,-47,-51,-117,3,-117);
    path('#ffffff44',null,0,-79,8,25,-117,45,-117,-58,8);
    path('#ffffff30',null,0,29,8,106,-85,108,-46,62,8);
    box(-106,-112,212,116,4,null,'#fff9ee',5);
    box(-45,-61,90,61,2,null,'#454989',10);
    box(-45,-61,90,61,2,null,'#fffdf1',6);
    box(-16,-10,32,23,3,'#ea362c',ink,4);ctx.restore();
  }
  function hoop(dip,front){
    c.save();c.translate(cx,ry);c.scale(u,u);
    const bottom=49+dip*23;
    if(!front){
      oval(0,0,42,9,'#30153f7a',ink,9);
      oval(0,0,42,9,null,'#ff5934',4);
      const coords=(i,j)=>[Math.cos((i+j*.5)*tau/10)*(40-j*3+dip*j),Math.sin((i+j*.5)*tau/10)*(9-j)+bottom*j/5];
      for(const color of ['#453061','#fffdf3']){
        for(let i=0;i<10;i++){
          const size=color==='#453061'?3.8:2.3;
          path(null,color,size,...[0,1,2,3,4,5].flatMap(j=>coords(i,j)));
          path(null,color,size,...[0,1,2,3,4,5].flatMap(j=>coords(i-j,j)));
        }
      }
    }else{
      oval(0,0,42,9,null,ink,10,0,Math.PI);
      oval(0,-1,42,9,null,'#ff4928',6,0,Math.PI);
      oval(0,-3,41,9,null,'#ffb925',2,0,Math.PI);
    }
    c.restore();
  }
  function ball(x,y,r,a){
    c.save();c.translate(x,y);c.scale(r,r);c.rotate(a);
    oval(0,0,1,1,gradient(-1,1,'#ffcb34','#ff7813','#e54417'),ink,.13);
    c.strokeStyle='#481733';c.lineWidth=.093;
    c.beginPath();c.moveTo(-.99,0);c.lineTo(.99,0);c.moveTo(0,-.99);c.lineTo(0,.99);
    for(const q of [-1,1]){c.moveTo(-.81,q*.56);c.quadraticCurveTo(0,q*.13,.81,q*.56)}
    c.stroke();c.rotate(-a);
    oval(-.45,-.61,.19,.083,'#fffad4');c.restore();
  }
  function tag(x,y,str,bgColor,fg,arrow=false){
    c.font=Math.max(14,21*u)+'px Lilita, sans-serif';
    const pad=Math.max(8,u*14),width=c.measureText(str).width+2*pad,height=Math.max(23,32*u);
    y+=height/2;x=Math.max(width/2+2,Math.min(w-width/2-2,x));
    box(x-width/2,y-height/2,width,height,height*.44,bgColor,ink,2.8*u);
    if(arrow){
      path(bgColor,ink,2.8*u,x-8*u,y+height/2-1,x,y+height/2+9*u,x+8*u,y+height/2-1);
      path(null,bgColor,3*u,x-8*u,y+height/2-1,x+8*u,y+height/2-1);
    }
    c.fillStyle=fg;c.textBaseline='middle';c.textAlign='center';c.fillText(str,x,y+1.3*u);
  }
  function positions(s){
    const ht=Math.min(u*207,h*.268),cut=s.cut;
    const p=[{x:cx,y:low,h:ht},{x:cx-spread,y:side,h:ht*.87},{x:cx+spread,y:side,h:ht*.87}];
    if(s.inbound||s.justIn){
      const k=s.inbound?0:smooth(s.sinceCut/.58);
      p[1].x=cx-spread;
      p[1].y=mix(base-h*.024,side,k);
      p[1].h*=.84+.16*k;
    }
    if(cut>=0){
      const k=smooth(s.sinceCut/.45);
      p[cut].x=mix(p[cut].x,cx+(cut===1?-1:1)*spread*.7,k);
      p[cut].y-=h*.058*k;
    }
    return p;
  }
  function defender(n,p,other){
    const sign=n===1?-1:1;
    const x=n===0?cx+(other===1?1:-1)*spread*.235:cx+sign*spread*.61;
    return {x,y:n===0?h*.53:side-h*.103,h:p[0].h*(n===0?.77:.725)};
  }
  function showHits(p,s){
    const key=[s.phase,s.owner,s.open,s.cut,s.inbound].join();
    if(key===cacheKey)return;
    cacheKey=(s.cut>=0||s.justIn)&&s.sinceCut<.65?'':key;
    buttons.forEach((b,i)=>{
      const {x,y,h:ht}=p[i],r=ht*.47;
      b.style.cssText='left:'+(x-r)+'px;top:'+(y-ht*1.21)+'px;width:'+2*r+'px;height:'+(ht*1.23+33*u)+'px';
      b.setAttribute('aria-label',i===s.owner?names[i]+' with the ball':'Pass to '+names[i]+(s.open===i?', open':''));
      b.disabled=s.phase!=='ready';
    });
  }
  function burst(t){
    if(reduced)return;
    for(let i=0;i<52;i++){
      const dir=i%2?1:-1;
      const x=cx+dir*(10+t*(90+(i*87%370)))*u;
      const y=ry+u*(-t*(40+i*41%322)+550*t*t);
      c.save();c.translate(x,y);c.rotate(t*12+i);c.fillStyle=['#ffee47','#fb3a70','#fffcea','#36ebf6'][i%4];
      c.fillRect(0,0,6*u,12*u);c.restore();
    }
  }
  function draw(s){
    if(!w||canvas.clientWidth!==w||canvas.clientHeight!==h)resize();
    if(!w)return;
    c.drawImage(bg,0,0,w,h);
    const p=positions(s),age=s.age,t=s.time,phase=s.phase;
    const idle=phase==='ready',passing=phase==='pass',shot=phase==='shot',result=phase==='result';
    const made=result&&s.made,dip=made?Math.max(0,Math.sin(Math.min(1,age/.37)*Math.PI)):0;
    hoop(dip,false);
    const move=smooth(s.sinceCut/.52),blocked=s.defenders;
    for(let i=0;i<blocked.length;i++){
      const a=defender(s.prevDef[i]??blocked[i],p,s.prevDef[1-i]),b=defender(blocked[i],p,blocked[1-i]);
      const r=reduced?0:Math.sin(t*3+i)*4*u;
      p.push({x:mix(a.x,b.x,move)+r,y:mix(a.y,b.y,move),h:b.h});
    }
    showHits(p,s);
    const hands=[],r=p[s.owner].h*.113;
    const ids=p.map((_,i)=>i).sort((a,b)=>p[a].y-p[b].y);
    for(const i of ids){
      const {x,y,h:ht}=p[i],me=s.owner===i;
      oval(x+ht*.067,y,ht*.435,ht*.085,'#361b5463');
      if(i>2)continue;
      const ready=s.open===i&&!me&&idle&&s.showOpen;
      const color=me?yellow:ready?'#5affb7':'#b0eaff';
      oval(x,y+ht*.016,ht*.45,ht*.109,null,ink,7*u);
      oval(x,y+ht*.016,ht*.45,ht*.109,null,color,4*u);
      if(ready&&!reduced)oval(x,y+ht*.016,ht*(.5+.048*Math.sin(t*5)),ht*.14,null,'#77ffed',2*u);
    }
    for(const i of ids){
      const {x,y,h:ht}=p[i],me=s.owner===i;
      let pose=i>2?'defend':made?'cheer':me?'hold':i===s.open?'ready':'idle',progress=0;
      let face=x<=cx?1:-1;
      if(me&&idle&&s.bounce)pose='dribble';
      if(passing&&me){pose='pass';progress=clamp(age/.32);face=p[s.to].x>x?1:-1}
      if(passing&&i===s.to){pose='catch';progress=clamp((age-.31)/.32);face=p[s.owner].x>x?1:-1}
      if(shot&&me&&age<.63){pose='shoot';progress=clamp(age/.63)}
      if(made)progress=clamp(age/.95);
      if(i>=3)face=x<cx?-1:1;
      hands[i]=drawKid(c,{x,y,h:ht,id:i,face,pose,progress,t,reduced});
    }
    let hand=hands[s.owner],bx=hand.x,by=hand.y,br=r,rot=-.45;
    if(idle&&s.bounce&&!reduced){
      const k=(t*1.36)%1;
      by=mix(hand.y,p[s.owner].y-r,Math.pow(Math.abs(2*k-1),2));
      rot+=t*3;
    }
    if(passing&&age>.176){
      const k=clamp((age-.176)/.40),a=p[s.owner],f=p[s.to].x>a.x?1:-1;
      bx=mix(a.x+f*.39*a.h,hands[s.to].x,k);
      by=mix(a.y-.50*a.h,hands[s.to].y,k)-u*192*k*(1-k);
      br=mix(r,p[s.to].h*.113,k);rot+=k*6;
    }
    if(shot&&age>.346){
      const a=p[s.owner],k=clamp((age-.346)/.87),f=a.x<=cx?1:-1;
      const startX=a.x+f*.268*a.h,startY=a.y-a.h*(reduced?1:1.037);
      const endX=cx+(s.made?0:s.short?-34:34)*u;
      const gravity=(startY-ry)+u*317;
      const point=q=>[mix(startX,endX,q),mix(startY,ry,q)-gravity*q*(1-q)];
      [bx,by]=point(k);rot+=k*9;br=mix(r,18*u,k);
      if(!reduced)for(let i=5;i>0;i--){
        const [x,y]=point(Math.max(0,k-i*.021));
        oval(x,y,br*(1-i*.14),br*(1-i*.14),'#fff48570');
      }
    }
    if(result){
      const k=age;
      br=18*u;rot+=k*9;
      if(made){bx=cx;by=ry+u*(305*k+545*k*k)}
      else{
        const q=clamp(k/.82);
        bx=mix(cx+(s.short?-34:34)*u,p[s.owner].x,q);
        by=mix(ry,p[s.owner].y-r,q)-u*580*q*(1-q);
      }
    }
    if(!result||age<(made?.38:.82))ball(bx,by,br,rot);
    if(result&&!made&&age>=.82){
      const k=smooth((age-.82)/.44);
      ball(mix(p[s.owner].x,hand.x,k),mix(p[s.owner].y-r,hand.y,k),r,rot);
    }
    hoop(dip,true);
    if(made)burst(age);
    for(let i=0;i<3;i++){
      const {x,y,h:ht}=p[i],me=i===s.owner;
      tag(x,y+ht*.106,names[i],me?yellow:'#232561',me?ink:'#fff');
      if(!me&&idle&&s.open===i&&s.showOpen)
        tag(x,y-ht-Math.max(42,60*u)+(reduced?0:3*u*Math.sin(5*t)),'Open!','#64ffc2',ink,true);
      else if(me&&idle){
        const b=y-ht-u*(15+(reduced?0:4*Math.sin(t*4)));
        path(yellow,ink,3*u,x-u*14,b-u*16,x+u*14,b-u*16,x,b,x-u*14,b-u*16);
      }
    }
  }
  park.addEventListener('load',resize);
  return {resize,draw};
};
