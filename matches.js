// Small-sided matches. Each decision waits for the child. Movement, shots and
// changes of possession run continuously between those decisions.
window.createMatches = function(ui) {
  'use strict';
  const {home,dialog,hideDialog,btn,row,para,button,icon,speak}=ui;
  const $=id=>document.getElementById(id);
  const action=$('action'),match=$('match');
  const view=createArena($('arena'),$('park'),$('targets'),pick);
  const live=createLiveMatches(ui,view,start,(n,id,back)=>start(n,true,id,back),awardFor,bookItems);
  let returnLive=null;
  const names=['Kai','Maya','Leo','Zoe','Ben','Sam','Ivy','Jay','Mia','Noah'];
  const mix=(a,b,t)=>a+(b-a)*t;
  const xy=(x,y)=>({x,y});
  const map=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const copy=p=>p.map(a=>({...a}));
  const key=n=>'hoop-match-v1-'+n;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const memory={};
  let s=null,raf=0,last=0,pointer=null;

  function saved(n){
    try{
      const entry=JSON.parse(localStorage.getItem(key(n)));
      if(entry?.n===n&&entry.p?.length===n*2)return entry;
    }catch{}
    return memory[n]||null;
  }
  function save(){
    if(s.practice)return;
    // Save only stationary decisions, never partial passes or meter positions.
    const entry=JSON.parse(JSON.stringify(s));
    memory[s.n]=entry;
    try{localStorage.setItem(key(s.n),JSON.stringify(entry))}catch{}
  }
  function stop(){
    live.stop();
    cancelAnimationFrame(raf);raf=0;pointer=null;s=null;
    match.classList.remove('duel');delete match.dataset.step;delete match.dataset.play;delete match.dataset.stage;
    $('targets').replaceChildren();$('banner').hidden=true;
    action.classList.remove('guide');
  }
  const starKey=n=>'hoop-stars-v2-'+n;
  const pool=n=>matchPlays.filter(p=>n===5||!p.full);
  const info=id=>matchPlays.find(p=>p.id===id);
  function list(id){
    try{
      const stored=JSON.parse(localStorage.getItem(id));
      if(Array.isArray(stored))return stored;
    }catch{}
    return memory[id]||[];
  }
  function persist(id,items){
    memory[id]=items;
    try{localStorage.setItem(id,JSON.stringify(items))}catch{}
  }
  function shuffle(a){
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  // Deal each play once per side before repeating, even across short games.
  function drawPlay(red){
    const side=red?'defence':'attack',key='hoop-deck-v2-'+s.n+'-'+side;
    const plays=pool(s.n).filter(p=>p.side===side).map(p=>p.id);
    const deck=list(key).filter(id=>plays.includes(id));
    if(!deck.length){
      const first=s.full?(red?'safety':'break'):(red?'help':'kick');
      const initial=!list(starKey(s.n)).includes(first);
      deck.push(...shuffle(plays.filter(id=>!initial||id!==first)));
      if(initial)deck.push(first);
    }
    const id=deck.pop();persist(key,deck);
    return id;
  }
  function awardFor(n,id){
    const key=starKey(n),stars=list(key);
    if(!stars.includes(id))persist(key,stars.concat(id));
  }
  function award(){awardFor(s.n,s.play)}
  function bookItems(n){
    const stars=list(starKey(n));
    return pool(n).map(p=>({...p,done:stars.includes(p.id)}));
  }
  function book(){
    if(!s||s.motion||s.phase==='aim')return;
    const n=s.n;
    showPlaybook(ui,n,bookItems(n),
      s.phase==='complete'?()=>practiceResult(s.solved):resume,id=>start(n,true,id));
  }
  function backToMatch(){
    const n=s.n;
    if(returnLive){const back=returnLive;returnLive=null;stop();back()}
    else start(n);
  }
  function start(n,fresh=false,practice=null,back=returnLive){
    stop();hideDialog();
    returnLive=practice?back:null;
    $('titleScreen').hidden=true;match.hidden=$('pause').hidden=false;
    match.classList.add('duel');
    const entry=!fresh&&saved(n);
    s={
      n,full:n===5,goal:n*2,us:0,them:0,assists:0,boards:0,slides:0,turn:0,
      misses:0,lapses:0,t:0,age:0,red:true,owner:n,options:[],p:[],open:-1,mark:-1,
      camera:0,wrong:0,passes:0,help:false,mode:'',message:'',button:'',result:'',
      routes:[],roles:{},practice,reads:0,stops:0,steals:0
    };
    s.names=names.slice(0,n).concat(names.slice(5,5+n));
    if(entry&&entry.version===2&&info(entry.play)){
      Object.assign(s,entry);
      for(const field of ['message','mode','tip','result'])
        if(s[field])s[field]=s[field].replace(/\bBlue\b/g,'White').replace(/\bblue\b/g,'white');
      hud();speak(s.message);
    }else{
      // Older checkpoints kept scores and possession but used different positions.
      if(entry)for(const k of ['us','them','turn','boards','assists','slides','red','lapses','misses']){
        if(entry[k]!=null)s[k]=entry[k];
      }
      s.version=2;
      prepare(practice?info(practice).side==='defence':s.red,practice);
      s.camera=s.full?(s.red?-1:1):0;
      show(situation(s));
    }
    view.resize(s);view.draw(s);last=performance.now();raf=requestAnimationFrame(tick);
  }
  function prepare(red,id=null){
    s.play=id||drawPlay(red);s.red=red;
    s.passes=0;s.open=-1;s.mark=-1;s.step=0;s.roles={};s.routes=[];
    s.flip=Math.random()<.5;s.variant=Math.random()<.5;
    const first=s.owner%s.n;
    s.cast=[first,...shuffle(map(s.n,i=>i).filter(i=>i!==first))];
  }
  function setPhase(phase){
    s.phase=phase;s.age=0;match.dataset.step=phase;
  }
  function hud(){
    $('us').textContent=s.us;$('them').textContent=s.them;
    $('goal').textContent=s.n+'v'+s.n+'  ·  '+(s.practice?'Practice':'First to '+s.goal);
    $('label').textContent=(s.red?'Defence':'Offence')+'  ·  '+s.mode;
    $('hint').textContent=s.message;
    $('instruction').hidden=s.phase==='aim';$('gauge').hidden=s.phase!=='aim';
    $('banner').hidden=!s.result;
    if(s.result)$('banner').textContent=s.result;
    match.dataset.step=s.phase;match.dataset.play=s.play;match.dataset.stage=s.step;
    action.disabled=!s.button;action.textContent=s.button||(s.red?'Defend':'Attack');
    action.dataset.best=s.button&&s.choice?.best?'1':'0';
    action.classList.toggle('answer',!!(s.help&&s.choice?.best&&s.button));
    action.classList.toggle('guide',s.button==='Show me');
    $('playbook').disabled=!!s.motion||s.phase==='aim';
    $('showHint').disabled=!s.button||s.phase==='aim';
  }
  function decide(phase,mode,message,tip,choice,options=[]){
    setPhase(phase);
    Object.assign(s,{mode,message,tip,choice,button:choice?.label||'Show me',options,result:'',motion:null,help:false,wrong:0});
    hud();save();speak(message);
  }
  function show(b){
    for(const key of ['p','owner','mark','roles','routes','step'])s[key]=b[key];
    s.open=b.button?.next==='shoot'?b.owner:-1;
    let mode=b.mode;
    // Avoid giving away the answer on paired reads.
    if(!s.practice){
      if(['home','help'].includes(s.play)&&!s.step)mode='Guard the drive';
      if(['drive','kick'].includes(s.play)&&!b.finish)mode='Read the defence';
    }
    decide('read',mode,b.message,b.tip,b.button,b.options);
  }
  function hint(){
    if(!s||s.motion||s.phase==='aim')return;
    s.help=true;s.message=s.tip;hud();speak(s.tip,true);
  }
  button('showHint',()=>live.active()?live.hint():hint());
  button('playbook',()=>live.active()?live.book():book());
  function read(){speak(s.phase==='aim'?$('timing').textContent:s.message,true)}
  // Plan between the fixed teaching positions. A moving player goes around
  // someone who is planted, while two runners share the detour.
  function routesBetween(from,to,kind){
    const scale=s.full?1.86:1.04,count=s.full?40:24;
    const speed=from.map((p,i)=>Math.hypot((to[i].x-p.x)*scale,to[i].y-p.y));
    if(!speed.some(Boolean))return [from,to];
    const release=kind==='pass'?.2:kind==='shot'?.25:0;
    const frames=map(count+1,k=>from.map((p,i)=>{
      const t=k/count,a=i===s.owner?Math.max(0,(t-release)/(1-release)):t;
      return xy(mix(p.x,to[i].x,a),mix(p.y,to[i].y,a));
    }));
    const pairs=[];
    for(let i=1;i<from.length;i++)for(let j=0;j<i;j++){
      if(!speed[i]&&!speed[j])continue;
      const x=(from[i].x-from[j].x)*scale,y=from[i].y-from[j].y;
      const u=(to[i].x-to[j].x)*scale,v=to[i].y-to[j].y;
      const gap=Math.min(.126,Math.hypot(x,y),Math.hypot(u,v));
      // Use a consistent passing side even for two kids swapping places.
      const length=Math.hypot(u-x,v-y);
      const sign=x*v-y*u<0?-1:1;
      const nx=length?sign*(v-y)/length:1,ny=length?sign*(x-u)/length:0;
      pairs.push({i,j,gap,nx,ny});
    }
    // Smooth the paths between checks. First choose which side to pass on,
    // then resolve any remaining crowding by the shortest distance.
    for(let sweep=0;sweep<25;sweep++)for(let k=1;k<count;k++){
      const p=frames[k],before=frames[k-1],after=frames[k+1];
      const weight=i=>i===s.owner&&k/count<=release?0:speed[i];
      for(let i=0;i<p.length;i++)if(weight(i)){
        p[i].x=(before[i].x+2*p[i].x+after[i].x)*.25;
        p[i].y=(before[i].y+2*p[i].y+after[i].y)*.25;
      }
      for(const {i,j,gap,nx,ny} of pairs){
        const a=p[i],b=p[j],dx=(a.x-b.x)*scale,dy=a.y-b.y;
        if(dx*dx+dy*dy>=gap*gap)continue;
        const w=weight(i)+weight(j);
        if(!w)continue;
        const d=Math.hypot(dx,dy),steer=sweep<4||!d;
        const u=steer?nx:dx/d,v=steer?ny:dy/d;
        const push=gap-dx*u-dy*v,share=weight(i)/w;
        a.x+=u*push*share/scale;a.y+=v*push*share;
        b.x-=u*push*(1-share)/scale;b.y-=v*push*(1-share);
      }
      for(const q of p){
        q.x=Math.min(.955,Math.max(.045,q.x));
        q.y=Math.min(.938,Math.max(.062,q.y));
      }
    }
    return frames;
  }
  function animate(kind,duration,to,then,{receiver=-1,message='',result='',focus=s.camera}={}){
    const from=copy(s.p);
    s.motion={kind,duration:reduced?duration*.75:duration,from,to,then,receiver,startFocus:s.camera,focus};
    s.motion.path=routesBetween(from,to,kind);
    s.options=[];s.routes=[];s.button='';s.result=result;s.help=false;
    if(message)s.message=message;
    setPhase(kind);hud();
  }
  function advance(){
    const m=s.motion,t=Math.min(1,s.age/m.duration),a=t*t*(3-2*t);
    s.camera=mix(m.startFocus,m.focus,a);
    const at=a*(m.path.length-1),k=Math.min(m.path.length-2,Math.floor(at));
    const left=m.path[k],right=m.path[k+1];
    s.p=left.map((p,i)=>xy(mix(p.x,right[i].x,at-k),mix(p.y,right[i].y,at-k)));
    if(t===1){
      s.p=copy(m.to);
      if(m.receiver>=0){s.owner=m.receiver;sfx.play('catch')}
      s.motion=null;s.result='';m.then();
    }
  }
  function passTo(to,dest,then,message,kind='pass',focus=s.camera){
    if(!s.red)s.passes++;
    sfx.play('pass');
    animate(kind,kind==='pass'?.79:1.22,dest,then,{receiver:to,message,focus});
  }
  function pick(o){
    if(!s||s.motion||$('popup').open||!s.options.includes(o))return;
    choose(o);
  }
  function choose(o){
    if(o.next==null){mistake(o);return}
    if(o.next==='board'){takeBoard(o.kid);return}
    if(o.next==='clear'){advanceBall(o.kid??s.owner);return}
    s.routes=[];s.help=false;
    if(o.next==='reset'){
      // An extra pass is legal. Let the receiver set up another chance.
      const first=o.kid,idx=s.cast.indexOf(first);
      [s.cast[0],s.cast[idx]]=[first,s.cast[0]];
      const b=situation(s);
      passTo(first,b.p,()=>show(b),'You had space to shoot. Build a new chance!');
      return;
    }
    s.reads++;
    if(o.next==='steal'){
      const dest=copy(s.p);dest[s.mark]=xy(o.x,o.y);
      passTo(s.mark,dest,()=>{
        s.stops++;s.steals++;award();sfx.play('assist');
        const msg='You read the pass and stayed clear of the player!';
        speak(msg);
        animate('reset',1.05,copy(s.p),()=>s.practice?practiceResult(true):changeEnds(false,true),
          {message:msg,result:'Interception!'});
      },'You got in the passing lane!');
      return;
    }
    const b=situation(s,o.next);
    if(s.red)s.slides++;
    const done=()=>show(b);
    if(s.owner!==b.owner){
      passTo(b.owner,b.p,done,s.red?'The ball moved. Stay with your player!':'Nice pass! Watch the defence.');
    }else{
      sfx.play(s.red?'catch':'bounce');
      const msg=s.red?'Move your feet. Keep your hands clear!':
        o.label==='Pivot'?'Keep one foot still. Turn and look up.':s.mark>=0?'Run into space!':'Head for the hoop!';
      s.roles=b.roles;
      animate(s.red?'slide':'sprint',.73,b.p,done,{message:msg});
    }
  }
  // A blocked move stops at the first occupied spot. Keep the child on the
  // chosen line instead of automatically finding a way past a defender.
  function stopShort(dest,i){
    const a=s.p[i],scale=s.full?1.86:1.04;
    const dx=(dest[i].x-a.x)*scale,dy=dest[i].y-a.y,len=Math.hypot(dx,dy);
    if(!len)return;
    let travel=len;
    for(let j=0;j<dest.length;j++)if(i!==j){
      const x=(dest[j].x-a.x)*scale,y=dest[j].y-a.y;
      const along=(x*dx+y*dy)/len,across=(x*dy-y*dx)/len;
      if(along>0&&Math.abs(across)<.12)
        travel=Math.min(travel,Math.max(0,along-Math.sqrt(.12**2-across**2)));
    }
    dest[i]=xy(a.x+dx*travel/(len*scale),a.y+dy*travel/len);
  }
  function mistake(o){
    const text=o.why||'Look again. Find the gap.';
    const original={
      phase:s.phase,button:s.button,options:s.options,routes:s.routes,roles:s.roles,
      p:copy(s.p),mark:s.mark,owner:s.owner
    };
    s.help=false;s.wrong++;s.routes=[];sfx.play('retry');speak(text);
    const dest=copy(s.p),whitePass=!s.red&&o.kid!=null;
    let i=s.mark;
    if(s.phase==='rebound')i=o.kid;
    else if(s.red&&o.kid<s.n)i=o.kid;
    else if(i<0)i=s.red?s.cast[0]:s.owner;
    // Play out the attempted move, then let the child try the decision again.
    let receiver=-1;
    if(whitePass){
      // The defender nearest the passing lane, sometimes a helper, can cut it off.
      const t=dest[o.kid],a=dest[s.owner],scale=s.full?1.86:1.04;
      const dx=(t.x-a.x)*scale,dy=t.y-a.y;
      const margin=Math.min(.5,.12/Math.hypot(dx,dy));
      let best=Infinity,spot;
      for(let j=s.n;j<dest.length;j++){
        const p=dest[j];
        const u=Math.max(.29,margin,Math.min(.87,1-margin,((p.x-a.x)*scale*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)));
        const q=xy(mix(a.x,t.x,u),mix(a.y,t.y,u));
        const distance=Math.hypot(scale*(p.x-q.x),p.y-q.y);
        if(distance<best){best=distance;spot=q;receiver=j}
      }
      dest[receiver]=spot;
    }else if(o.x!=null)dest[i]=xy(o.x,o.y);
    else if(o.kid!=null){
      const t=dest[s.phase==='rebound'?s.rebounder:o.kid>=s.n?o.kid:s.owner];
      dest[i]=xy(mix(dest[i].x,t.x,.62),mix(dest[i].y,t.y,.62));
    }
    stopShort(dest,whitePass?receiver:i);
    const lose=!s.practice&&s.wrong>=2&&s.phase!=='rebound';
    animate(whitePass?'pass':s.red?'slide':'sprint',.87,dest,()=>{
      // An intercepted pass ends the possession on the first catch.
      if(whitePass){
        s.red=true;s.mark=-1;s.open=-1;s.roles={};s.mode='Interception';
        animate('reset',1.08,copy(s.p),()=>{
          if(s.practice)practiceResult(false,text);
          else changeEnds(true,true);
        },{message:text,result:'Red ball!'});
        return;
      }
      if(lose){
        if(s.red){
          s.contested=false;s.made=true;s.mark=-1;s.roles={};
          const runner=s.n+s.cast[1];
          const leftFree=['home','deny','close','track'].includes(s.play)||
            (s.play==='help'||s.play==='safety')&&s.step===1;
          if(leftFree&&s.owner!==runner){
            passTo(runner,copy(s.p),()=>launch('The free player can shoot.'),'Red saw the open player!');
          }else launch('Red found a gap. Try to stay in front.');
        }else{
          if(s.owner<s.n)s.owner+=s.n;
          animate('reset',1,copy(s.p),()=>changeEnds(true,true),{result:'Red ball!',message:text});
        }
        return;
      }
      s.owner=original.owner;
      animate('reset',.5,original.p,()=>{
        Object.assign(s,original,{message:text,help:false,age:0});
        hud();save();
      },{message:text});
    },{receiver,message:text});
  }
  function requestBoard(){
    s.mark=-1;s.roles={};s.routes=[];
    const options=map(s.n,i=>({kid:i,label:'Rebound with '+s.names[i],best:i===s.rebounder,
      next:i===s.rebounder?'board':null,why:'That player is too far away. Find the white shirt under the ball.'}));
    decide('rebound','Get the rebound','Who has inside position? Tap a white player to catch the miss.',
      'Tap '+s.names[s.rebounder]+'. Catch the ball with two hands!',null,options);
  }
  function takeBoard(i){
    s.boards++;s.stops++;award();sfx.play('assist');
    animate('gather',.98,copy(s.p),()=>s.practice?practiceResult(true):changeEnds(false,true),{
      receiver:i,message:'Two hands on the ball. Keep it safe!',result:'Rebound!'});
  }
  function transition(){
    const {full,red,n,cast}=s;
    const side=Math.random()<.5;
    const points=full?[[.166,.52],[.361,.171],[.368,.814],[.531,.41],[.668,.744]]:
      [[.762,.487],[.182,.321],[.573,.824]];
    const runners=map(n,i=>{
      const [x,y]=points[cast.indexOf(i)];
      return xy(red&&full?1-x:x,side?1-y:y);
    });
    const guards=runners.map((p,i)=>{
      const slot=cast.indexOf(i);
      if(!full)return xy(...[[.589,.502],[.362,.302],[.79,.815]][slot]);
      if(!red&&slot===1)return xy(.54,p.y+.026);
      if(!red&&slot===2)return xy(.273,p.y+(side?.04:-.04));
      return xy(p.x+(red?-1:1)*(slot===0?.137:.115),p.y-.021);
    });
    if(!full&&side)guards.forEach(p=>p.y=1-p.y);
    return red?guards.concat(runners):runners.concat(guards);
  }
  function changeEnds(red,live=false){
    if(red)s.turn++;
    if(!live)s.owner=(red?s.n:0)+(s.turn+1)%s.n;
    prepare(red);
    const b=situation(s);
    if(red||!s.full&&!live){
      const ready=()=>animate('sprint',s.full?1.12:.81,b.p,()=>show(b),{
        focus:s.full?-1:0,message:red?'Red ball! Get back and find your player.':'White ball! Spread out and look for space.'});
      if(!s.full){
        if(live){ready();return}
        // After a make, hold the ball at the top before running the new play.
        // At y=.5 the arc is at x=.402 in this half-court view.
        const top=[[.231,.5],[.5,.165],[.49,.82]],guards=[[.474,.49],[.71,.19],[.654,.735]];
        s.p=map(2*s.n,i=>{
          const slot=s.cast.indexOf(i%s.n);
          const [x,y]=((i>=s.n)===red?top:guards)[slot];
          return xy(x,s.flip?1-y:y);
        });
        s.mode='Make it, take it';
        animate('reset',1.28,copy(s.p),ready,{message:(red?'Red':'White')+' starts again outside the arc.'});
        return;
      }
      animate('reset',.85,transition(),ready,{focus:0,message:'Sprint back to protect the left hoop!'});
    }else{
      animate('reset',.94,transition(),outlet,{focus:0,message:s.full?'White ball! Eyes up for the break.':'Take the ball beyond the arc first.'});
    }
  }
  function outlet(){
    const runners=s.cast.slice(1,s.full?3:undefined);
    const options=runners.map((i,j)=>({kid:i,label:'Pass to '+s.names[i],best:!j,next:j?null:'clear',
      why:s.full?'Red can jump in front of that pass. Look across the court.':'That player is inside the arc too. Pass outside or dribble out.'}));
    decide('outlet',s.full?'Start the break':'Clear the ball',
      s.full?'Which runner has a safe passing lane? You can also dribble up.':'Who is outside the arc? Pass out or dribble beyond the line.',
      'Look for '+s.names[runners[0]]+(s.full?' on the clear side.':' outside the arc.'),
      {label:'Dribble',next:'clear',best:false},options);
  }
  function advanceBall(to){
    const pass=to!==s.owner;
    if(pass){
      const j=s.cast.indexOf(to);
      [s.cast[0],s.cast[j]]=[to,s.cast[0]];
    }
    const b=situation(s);
    const run=()=>animate('sprint',s.full?1.04:.76,b.p,()=>show(b),{
      focus:s.full?1:0,message:s.full?'Go wide. Give each other space!':'You cleared it! Face the hoop.'});
    const outside=copy(s.p);
    if(pass){
      passTo(to,outside,run,s.full?'Safe pass! Run ahead.':'You passed outside the arc.');
    }else if(!s.full){
      outside[to]=xy(.173,s.p[s.cast[1]].y>.5?.35:.67);
      animate('sprint',.95,outside,run,{message:'Keep bouncing until you clear the arc.'});
    }else run();
  }
  function startMeter(id){
    const defend=s.red;
    sfx.hush();pointer=id;
    s.routes=[];s.help=false;
    s.band=defend?Math.min(.39,.238+.046*s.lapses):
      s.open===s.owner?Math.min(.405,.26+.04*s.misses):.062;
    s.speed=defend?1.94:1.73;
    $('sweet').style.left=(.5-s.band)*100+'%';$('sweet').style.width=s.band*200+'%';
    s.options=[];setPhase('aim');meter();hud();
  }
  function meter(){
    const cycle=s.age/s.speed%2;
    s.value=cycle>1?2-cycle:cycle;
    $('needle').style.left=s.value*100+'%';
    const good=Math.abs(s.value-.5)<=s.band;
    const prompt=pointer===null?(good?'Tap again now!':'Tap again in green!'):(good?'Let go now!':'Let go in green!');
    if($('timing').textContent!==prompt)$('timing').textContent=prompt;
    const label=pointer===null?'Tap!':'Release';
    if(s.button!==label)action.textContent=s.button=label;
  }
  function cancel(){
    pointer=null;
    const wrong=s.wrong;
    show(situation(s,s.step));s.wrong=wrong;save();
  }
  function fire(){
    pointer=null;
    const hit=Math.abs(s.value-.5)<=s.band;
    s.contested=s.red&&hit;
    s.made=s.red?!hit:hit;
    launch();
  }
  function launch(message){
    sfx.play('shoot');
    const dest=copy(s.p);
    if(!s.made){
      // Read who has inside position, then bring that player to the loose ball.
      const rim=xy(s.red&&s.full?.117:s.full?.888:.843,.51);
      const near=i=>Math.hypot((s.p[i].x-rim.x)*(s.full?2:1),s.p[i].y-rim.y);
      const defence=map(s.n,i=>i+(s.red?0:s.n));
      s.rebounder=s.play==='box'?s.cast[1]:defence.sort((a,b)=>near(a)-near(b))[0];
      dest[s.rebounder]=rim;
      // Keep the nearest opponent outside the player who has boxed out.
      for(let i=0;i<dest.length;i++)if(i!==s.rebounder&&near(i)<.215){
        dest[i].x+=s.full&&s.red?.105:s.full?-.105:-.18;
        stopShort(dest,i);
      }
    }
    animate('shot',1.24,dest,land,{message:message||(s.red?'Hands straight up. Give the shooter room!':'Follow the shot!')});
  }
  function land(){
    if(!s.made){
      sfx.play('rim');
      if(s.red){s.lapses=0;requestBoard()}
      else{
        s.misses++;
        animate('gather',1,copy(s.p),()=>s.practice?practiceResult(false):changeEnds(true,true),{
          receiver:s.rebounder,message:s.owner===s.open?'Good try! Watch the green zone.':'Tough shot. Look for space next time.',
          result:'Red rebound!'
        });
      }
      return;
    }
    sfx.play('swish');
    if(s.red){s.them+=2;s.lapses++}
    else{
      s.us+=2;if(s.passes)s.assists++;s.misses=0;sfx.play('score');
      if(s.open===s.owner)award();
    }
    const msg=!s.full&&!s.practice&&Math.max(s.us,s.them)<s.goal?
      (s.red?'Red':'White')+' scored! Start again outside the arc.':
      s.red?'Red scored. Take a breath and try again!':
      s.open!==s.owner?'Tough shot! An open look is easier.':s.passes?'Your pass set up the basket!':'You found space and scored!';
    speak(msg);
    animate('basket',1.52,copy(s.p),()=>{
      if(s.practice)practiceResult(!s.red&&s.open===s.owner);
      else if(s.us>=s.goal||s.them>=s.goal)finish();
      else changeEnds(s.full?!s.red:s.red);
    },{message:msg,result:s.red?'Red +2':s.passes?'Assist! +2':'White +2'});
  }
  function activate(id){
    if(!s||$('popup').open||!s.button)return;
    if(s.phase==='aim'){if(pointer===null)fire();return}
    if(!s.choice){hint();return}
    if(['tough','shoot','contest'].includes(s.choice.next)){startMeter(id);return}
    choose(s.choice);
  }
  action.addEventListener('pointerdown',e=>{
    if(!s||!e.isPrimary||e.button!==0)return;
    e.preventDefault();
    action.setPointerCapture(e.pointerId);activate(e.pointerId);
  });
  action.addEventListener('pointerup',e=>{
    if(!s||s.phase!=='aim'||e.pointerId!==pointer)return;
    if(s.age<.17){pointer=null;meter()}else fire();
  });
  action.addEventListener('pointercancel',e=>{if(s&&pointer===e.pointerId)cancel()});
  action.addEventListener('click',e=>{if(!e.detail)activate(null)});
  function practiceResult(solved,reason=''){
    setPhase('complete');s.solved=solved;
    const {title,tip}=info(s.play);
    const msg=reason?reason:solved?tip:s.red?'Watch the green zone. Keep your hands straight up.':
      s.open===s.owner?'You found the shot! Try letting go in green.':'Try the team play before taking a tough shot.';
    dialog(solved?'Play star!':'Try it again',para('<strong>'+title+'</strong>')+para(msg)+
      btn('retryPlay',icon(solved?'star':'play')+' Play again','primary')+
      row(btn('morePlays','Playbook')+btn('returnMatch','Back to match')),backToMatch);
    button('retryPlay',()=>start(s.n,true,s.play));button('morePlays',book);
    button('returnMatch',backToMatch);
    sfx.play(solved?'star':'tap');speak(msg);
  }
  function stats(){
    const stat=(n,label)=>'<div><b>'+n+'</b>'+label+'</div>';
    return '<div class="matchStats">'+stat(s.reads,'Good reads')+stat(s.stops,'Stops')+stat(s.assists,'Assists')+'</div>';
  }
  function finish(){
    const won=s.us>s.them;
    setPhase(won?'won':'lost');
    delete memory[s.n];
    try{localStorage.removeItem(key(s.n))}catch{}
    const title=won?'White wins!':'Good game!';
    const lesson=won?'High five the other team. Say “Good game!”':'Red won this one. Say “Good game!” and try again.';
    dialog(title,para('White '+s.us+' &nbsp; · &nbsp; Red '+s.them)+stats()+para(lesson)+
      btn('again','Play again','primary')+row(btn('other',s.full?'Play 3v3':'Play 5v5')+btn('menu','Home')),home);
    button('again',()=>start(s.n,true));button('other',()=>start(s.full?3:5));button('menu',home);
    sfx.play(won?'win':'star');speak(title+' '+lesson);
  }
  function pause(){
    if(!s||$('popup').open)return;
    if(s.phase==='aim')cancel();
    if(s.practice){
      dialog('Practice',para(info(s.play).title)+para(info(s.play).tip)+
        btn('resume',icon('play')+' Resume','primary')+row(btn('restart','Try again')+btn('returnMatch','Back to match')),resume);
      button('restart',()=>start(s.n,true,s.play));button('resume',resume);button('returnMatch',backToMatch);return;
    }
    dialog('Time out',para(s.n+'v'+s.n+' &nbsp; · &nbsp; White '+s.us+' &nbsp; · &nbsp; Red '+s.them)+stats()+
      '<p class="fine">Guided game · Try Hint for a clue. '+(s.full?'Protect the left hoop.':'Make it, take it! Scorers keep the ball.')+'</p>'+
      btn('resume',icon('play')+' Resume','primary')+row(btn('menu','Home')+btn('restart','Restart'))+
      row(btn('voice','Voice '+(ui.voice()?'on':'off'))+btn('toLive','Play live')),resume);
    button('toLive',()=>{const n=s.n;stop();live.start(n)});
    button('voice',()=>{ui.toggleVoice();hideDialog();pause()});
    button('resume',resume);button('menu',home);
    button('restart',()=>start(s.n,true));
  }
  function resume(){hideDialog();last=performance.now();speak(s.message)}
  function tick(now){
    if(!s)return;
    const dt=Math.min(.07,Math.max(0,(now-last)/1000));last=now;
    if(!$('popup').open){
      s.age+=dt;s.t+=dt;
      if(s.motion)advance();
      else if(s.phase==='aim')meter();
      view.draw(s);
    }
    raf=requestAnimationFrame(tick);
  }
  window.addEventListener('resize',()=>{if(s){view.resize(s);view.draw(s)}});
  document.addEventListener('keydown',e=>{
    if(!s||$('popup').open||e.repeat)return;
    if(e.key==='Escape')pause();
    if(e.code==='Space'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();activate(null)}
  });
  return {start:live.start,saved:live.saved,stop,pause:()=>live.active()?live.pause():pause(),
    read:()=>live.active()?live.read():read(),active:()=>!!s||live.active()};
};
