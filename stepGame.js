// Decision basketball. Positions are fractions of the court. All rules,
// spacing and travel distances are calculated in metres and game seconds.
// Only committed plays spend time. An animation is a serialisable transition
// between two choices, so thinking, reading a tip and pausing are always safe.
window.createStepGame=function(n,player,saved,play,random,short){
  'use strict';
  play=play||(()=>{});random=random||Math.random;
  const full=n===5,L=full?28:11,W=15,limit=full?24:12;
  const dribbleStep=full?3.35:2.25;
  const all=Array.from({length:2*n},(_,i)=>i),white=all.slice(0,n),red=all.slice(n);
  const pt=(x,y)=>({x,y}),copy=q=>pt(q.x,q.y),zero=()=>pt(0,0);
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const dist=(a,b)=>Math.hypot((a.x-b.x)*L,(a.y-b.y)*W);
  const mix=(a,b,k)=>pt(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k);
  const step=(a,b,m)=>mix(a,b,Math.min(1,m/(dist(a,b)||.01)));
  const clip=a=>pt(clamp(a.x,.53/L,1-.53/L),clamp(a.y,.064,.936));
  const out=a=>a.x<=0||a.y<=0||a.x>=1||a.y>=1;
  const body=.92;
  const ease=t=>t*t*(3-2*t);
  // Sweep two moving circles in metres. Return the first contact along
  // their paths, including a crossing between two animation frames.
  function meet(a,b,c,d,r){
    const x=(a.x-c.x)*L,y=(a.y-c.y)*W;
    const vx=(b.x-a.x-d.x+c.x)*L,vy=(b.y-a.y-d.y+c.y)*W;
    const towards=-(x*vx+y*vy),v2=vx*vx+vy*vy;
    if(towards<=1e-8||v2<1e-10)return Infinity;
    const gap=x*x+y*y-r*r;
    if(gap<=0)return 0;
    const disc=towards*towards-v2*gap;
    if(disc<=0)return Infinity;
    const t=gap/(towards+Math.sqrt(disc));
    return t<=1?t:Infinity;
  }
  function firstBody(i,b){
    let at=Infinity,who=-1;
    for(const j of all)if(j!==i){
      const t=meet(p[i],b,p[j],p[j],body);
      if(t<at){at=t;who=j}
    }
    return who<0?null:{at,who};
  }
  // All players use the same eased clock. Resolve the swept paths, not
  // just the end positions. Remove only motion into the contact, so a
  // stationary player holds ground and a glancing runner can slide past.
  function separatePaths(next,from=p,straight=-1){
    for(let pass=0;pass<8;pass++){
      let changed=false;
      for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
        const a=from[i],b=next[i],c=from[j],d=next[j];
        const t=meet(a,b,c,d,body);
        if(t>=1-1e-6)continue;
        const u=mix(a,b,t),v=mix(c,d,t),span=dist(u,v);
        if(span<1e-6)continue;
        const nx=(v.x-u.x)*L/span,ny=(v.y-u.y)*W/span;
        const va=(b.x-a.x)*L*nx+(b.y-a.y)*W*ny;
        const vb=(c.x-d.x)*L*nx+(c.y-d.y)*W*ny;
        const closing=Math.max(0,va)+Math.max(0,vb);
        if(closing<1e-6)continue;
        const fraction=(1-t)*(va+vb)/closing;
        const slide=(q,m)=>pt(clamp(q.x-nx*m/L,.001,.999),clamp(q.y-ny*m/W,.001,.999));
        // A defender can shorten the selected bounce. Don't let the slide
        // correction steer the child into a different direction instead.
        if(va>0)next[i]=i===straight?mix(a,b,1-fraction):slide(b,va*fraction);
        if(vb>0)next[j]=j===straight?mix(c,d,1-fraction):slide(d,-vb*fraction);
        // A dribbler moving along halfway can plant at contact instead
        // of being steered back over the line by the automatic slide.
        if(s.front&&i===s.owner&&front(a)&&front(b)&&!front(next[i]))next[i]=u;
        if(s.front&&j===s.owner&&front(c)&&front(d)&&!front(next[j]))next[j]=v;
        changed=true;
      }
      if(!changed)return;
    }
    // In a packed lane two slides may conflict. Stop the blocked pair, then
    // check the runners behind them. Every pass fixes at least one runner.
    for(let round=0;round<all.length;round++){
      let stopped=false;
      for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
        if(meet(from[i],next[i],from[j],next[j],body-.002)>=1)continue;
        next[i]=copy(from[i]);next[j]=copy(from[j]);stopped=true;
      }
      if(!stopped)break;
    }
  }
  const segment=(a,b,q)=>{
    const dx=(b.x-a.x)*L,dy=(b.y-a.y)*W;
    return clamp(((q.x-a.x)*L*dx+(q.y-a.y)*W*dy)/(dx*dx+dy*dy||1));
  };
  const roster=window.hoopRoster||require('./roster.js');
  if(saved)roster.restore(saved);
  // -1 is the team save. The active White jersey can change on every catch.
  const first=player===-1?0:player;
  const s=saved||{
    n,version:1,full,short:!!short,live:true,steps:true,locked:player!==-1,player,user:first,
    names:roster.names(n),
    numbers:[],t:0,age:0,turn:0,owner:first,red:false,right:true,p:all.map(zero),v:all.map(zero),
    us:0,them:0,period:1,time:short?(full?60:120):600,shotClock:limit,back:0,front:false,clearing:false,
    ap:null,otFirst:null,teamFouls:[0,0],fouls:all.map(()=>0),bench:[0,0],
    personal:{points:0,assists:0,opens:0,stops:0},assists:0,boards:0,passes:0,violations:0,
    message:'',mode:'',phase:'',banner:'',hintKid:-1,mark:-1,learned:[],motion:null
  };
  const p=s.p;
  let id=s.user;
  function control(i){
    id=s.user=i;
    s.assignment=s.red?s.matchups.indexOf(i):-1;
  }
  // The same match can switch controls between any two decisions.
  // Keep this preference out of the basketball state and saved positions.
  let simple=false,timed=false,riskyTarget=-1;
  s.screener??=-1;s.outlet??=-1;
  const attack=()=>s.red?red:white,defend=()=>s.red?white:red;
  const own=()=>s.owner===s.user,help=()=>!s.red&&!own();
  const side=()=>s.red?'Red':'White',other=()=>s.red?'White':'Red';
  const face=x=>s.right?x:1-x,spot=(x,y)=>pt(face(x),y);
  const rim=()=>spot(1-1.575/L,.5);
  const depth=a=>(1-face(a.x))*L,front=a=>face(a.x)>.5+1e-7;
  const paint=a=>depth(a)<=5.8&&Math.abs(a.y-.5)*W<=2.45;
  const beyond=a=>Math.abs(a.y-.5)*W>6.600001||depth(a)>1.575&&dist(a,rim())>6.750001;
  const arrow=()=>s.right?'right':'left';
  const minimum=(ids,fn)=>ids.reduce((a,b)=>fn(a)<=fn(b)?a:b);
  const nearest=(ids,q,points=p)=>minimum(ids,i=>dist(q,points[i]));
  const atHorn=()=>s.time!==null&&s.time<=0;
  const late=()=>full&&s.period>=4&&s.time<=120;
  const guardSpot=(i,points=p)=>step(points[i],rim(),Math.min(1.56,dist(points[i],rim())*.73));
  const clock=v=>Math.round(Math.max(0,v)*100)/100;
  const period=()=>full?(s.period>4?'OT '+(s.period-4):'Q'+s.period):s.period>1?'Overtime':'3v3';
  const clockLabel=()=>s.time===null?'First +2':s.time<10?s.time.toFixed(1):
    Math.floor(Math.ceil(s.time)/60)+':'+String(Math.ceil(s.time)%60).padStart(2,'0');
  function say(mode,message){s.mode=mode;s.message=message}
  function clearHint(){s.hintKid=-1;s.suggestion=null;s.guardGuide=null;s.showLane=false;riskyTarget=-1}
  function rest(phase,mode,message){
    // Keep the arms wide while the child thinks. The reach bonus ends with the move.
    s.guardHeld=phase==='play'&&s.red&&['play','pass'].includes(s.phase)&&
      ['Guard','Help','Deny','Close'].includes(s.cover);
    s.phase=phase;s.motion=null;s.age=0;s.banner='';s.v=all.map(zero);
    // Decide once how quickly a teammate will read a possible pass.
    // Looking at different defensive buttons can never reroll the play.
    s.passRead=phase==='play'&&s.red&&!s.locked?random():null;
    s.guard=false;s.cover='';s.callTime=0;s.ask=0;s.mark=-1;s.contested=false;
    clearHint();
    if(mode)say(mode,message);
    if(phase!=='play'||!own())clearSupport();
    s.passReady=phase==='play'&&help()&&!!callLane();
    s.passTarget=own()&&(phase==='play'||phase==='inbound')?clearPass():-1;
    if(phase==='play'&&help()){
      if(runAhead())s.suggestion='secondary';
      else if(giveRoom())s.suggestion='centre';
    }
  }
  function team(isRed){
    s.red=isRed;s.right=!full||isRed===(s.period>=3);
    s.facing=s.right?1:-1;
  }
  function pair(){
    const pool=defend().slice();s.matchups=[];
    for(const i of [s.owner,...attack().filter(j=>j!==s.owner)]){
      const guard=nearest(pool,guardSpot(i));
      s.matchups[i]=guard;pool.splice(pool.indexOf(guard),1);
    }
    // Start on the ball when Red gains possession. A Red pass does not
    // re-pair the teams or take away a defender the child picked.
    control(s.red&&!s.locked?s.matchups[s.owner]:id);
    s.slots=[s.owner,...attack().filter(i=>i!==s.owner).sort((a,b)=>p[a].y-p[b].y)];
  }
  function receive(i){
    clearSupport();
    if(!s.locked&&i<n)control(i);
    s.owner=i;s.bounces=0;s.caughtInStride=false;s.pickedUp=s.dribbling=false;s.bouncePhase=0;
    s.hold=0;s.heldClose=0;s.ask=0;s.facing=s.right?1:-1;
    s.startSpot=copy(p[s.user]);s.passReady=false;s.backing=0;
  }
  function possession(i,seconds=limit){
    team(i>=n);receive(i);pair();
    s.shotClock=seconds;s.back=0;s.front=full&&front(p[i]);
    s.clearing=!full&&!beyond(p[i]);
    s.passer=-1;s.passCount=0;s.laneTime=all.map(()=>0);
    s.mobileEnd=false;s.apThrow=false;s.inWait=0;s.continuous=false;
    s.free=null;s.shot=null;s.cutter=-1;s.cutPending=false;
  }
  function place(ids,first,coords){
    const order=[first,...ids.filter(i=>i!==first)];
    order.forEach((i,k)=>p[i]=spot(...coords[k]));
  }
  function begin(){
    team(false);
    if(full){
      const jumper=white.find(i=>i!==id),opp=n+1;
      place(white,jumper,[[.47,.50],[.30,.26],[.291,.781],[.136,.57],[.604,.165]]);
      place(red,opp,[[.53,.50],[.68,.35],[.69,.715],[.77,.53],[.398,.87]]);
      s.jumpers=[jumper,opp];possession(id);
      rest('tip','Jump ball','Tap Jump! Two players tip the ball to a teammate.');
    }else{
      check(false,id);
      rest('coin','Coin toss','Pick heads or tails. The winner chooses who starts.');
    }
  }
  function checkTip(){
    if(!s.locked&&s.red)return 'Tap Check. Tap a white shirt to switch defenders.';
    return s.checker===id?'Tap Check to give Red the ball. Then guard '+s.names[s.owner]+'.':
      'Tap Check. '+s.names[s.checker]+(s.red?' gives Red the ball.':' passes the ball to you.');
  }
  function check(isRed,first,seconds=12,reason='Check-ball',message){
    team(isRed);
    // Vary who starts with the ball and who checks it. The child gets
    // turns defending both wings and the dribbler without changing jersey.
    const key=isRed?'redChecks':'whiteChecks';
    const turn=(s[key]??0)%3;
    if(first===undefined)s[key]=turn+1;
    const i=first??(isRed?n+turn:s.locked?id:turn);
    s.checker=isRed&&turn===1?id:defend().find(j=>j!==id);
    const wings=turn===1?[[.46,.19],[.37,.86]]:[[.39,.122],[.39,.878]];
    const checkSpot=turn===2&&!isRed?[.32,.575]:[.269,.50];
    const guards=[[.615,.209],[.615,.791]];
    if(turn===2&&isRed)guards.reverse();
    if(turn===2&&!isRed){
      // One wing cuts behind a defender who is overplaying the outside pass.
      wings[0]=[.654,.31];guards[0]=[.413,.138];
    }
    place(attack(),i,[[.167,.50],...wings]);
    place(defend(),s.checker,[checkSpot,...guards]);
    possession(i,seconds);s.clearing=false;
    rest('checkReady',reason,message||checkTip());
  }
  function toss(redFirst){
    s.otFirst=!redFirst;
    check(redFirst,undefined,12,s.toss+' · '+sideFor(redFirst)+' first');
  }
  function sideFor(r){return r?'Red':'White'}
  // Throw-ins are on the boundary nearest the stoppage. Never directly
  // behind the backboard. After a make the whole endline is available.
  function lineAt(q){
    const dx=Math.min(q.x,1-q.x)*L,dy=Math.min(q.y,1-q.y)*W;
    return dx<dy?pt(q.x<.5?-.019:1.019,Math.abs(q.y-.5)<.118?(q.y<.5?.36:.64):clamp(q.y,.1,.9)):
      pt(clamp(q.x,.07,.93),q.y<.5?-.035:1.035);
  }
  function inbound(r,reason,q,mode,message,keepClock=false){
    const old=s.shotClock,back=s.back;
    team(r);
    const after=reason==='score',centre=reason==='period';
    const i=r?n+(s.turn%n):s.locked?id:s.turn%n;
    const start=after?spot(-.019,.64):centre?pt(.5,1.035):lineAt(q);
    const base=after?0:centre?.43:clamp(face(start.x)-.17,.02,.63);
    const near=start.y>.5?.69:.31;
    const target=after?[[.136,.695],[.245,.23],[.48,.373],[.57,.79]]:
      [[base+.103,near],[base+.29,1-near],[base+.35,.83],[base+.018,.19]];
    place(attack(),i,[[face(start.x),start.y],...target]);
    // Alternate defensive starting spots after made baskets. Every jersey
    // gets to chase a runner, guard the outlet and protect the basket.
    const guards=defend();
    let rotation=0;
    if(after&&r){rotation=s.returnTurn||0;s.returnTurn=(rotation+1)%n}
    const order=guards.slice(rotation).concat(guards.slice(0,rotation));
    place(order,order[0],after?[[.279,.70],[.388,.18],[.565,.38],[.665,.784],[.439,.547]]:
      [[base+.176,near],[base+.35,1-near],[base+.32,.61],[base+.235,.178],[base+.066,.49]]);
    if(after&&r&&rotation%2)for(const j of all)p[j].y=1-p[j].y;
    const advanced=!centre&&front(start);
    if(advanced)for(const j of attack())if(j!==i&&face(p[j].x)<.53)p[j].x=face(.54);
    // Keep the thrower behind the line. Frontcourt clamping can otherwise
    // put a receiver on the same spot as a defender near halfway.
    for(const j of defend())for(const k of attack())if(k!==i&&dist(p[k],p[j])<1.05){
      p[j]=clip(spot(face(p[k].x)+.054,p[j].y));
    }
    const seconds=keepClock?old:advanced?(reason==='foul'?Math.max(14,old):14):24;
    possession(i,seconds);s.front=advanced;
    if(keepClock)s.back=back;
    s.mobileEnd=after;s.continuous=after&&!late();
    s.apThrow=centre||reason==='held';
    rest('inbound',mode||side()+' throw-in',message||(r?
      'Red throws in. Tap Guard or Match up to cover a pass.':
      'Tap a white shirt or Pass. You have 5 game seconds.'));
  }
  function restart(r,q,mode,message,reason='turnover',keep=false){
    if(full)inbound(r,reason,q,mode,message,keep);
    else check(r,undefined,keep?s.shotClock:12,mode,message);
  }
  function fault(title,why,q=p[s.owner]){
    s.violations++;s.lastCall=title;play('retry');
    if(s.apThrow)s.ap=!s.ap;
    restart(!s.red,q,title,why+' '+other()+(full?' throws in.':' checks.'));
  }
  function held(q){
    const r=full?s.ap:!s.red;
    restart(r,q,'Held ball',full?sideFor(r)+' throws in. Teams take turns on held balls.':'Defence gets the check-ball.','held',r===s.red);
  }
  function afterBasket(){
    const next=!s.red;
    if(full){
      inbound(next,'score',null,'Endline throw-in',next?
        'Red throws in from behind the line. Get back!':'Pass from behind your basket. Tap a white shirt.');
    }else{
      // Half-court house rule. The scoring side takes a new check at the top.
      check(s.red,undefined,12,'Make it, take it',side()+' scored! Tap Check '+(s.red?'to give Red':'to get')+' the ball outside the arc.');
    }
  }
  function finish(){
    rest('end',s.us>s.them?'White wins!':'Red wins!','High five both teams. Every pass matters!');
    play(s.us>s.them?'win':'star');
  }
  function won(){
    return !full&&(s.period===1?Math.max(s.us,s.them)>=21:Math.max(s.us,s.them)>=s.otTarget);
  }
  function horn(){
    if(!atHorn())return false;
    if(s.period>=(full?4:1)&&s.us!==s.them){finish();return true}
    const ot=s.period>=(full?4:1);
    rest('quarter',ot?'Overtime!':s.period===2?'Half-time':'End of '+period(),
      !full?'First to add 2 wins. '+sideFor(s.otFirst)+' gets the check.':
      (s.period===2?'Swap ends. ':'')+sideFor(s.ap)+' throws in at halfway.'+(ot?(s.short?' Play 30 seconds.':' Play 5 minutes.'):''));
    return true;
  }
  function nextPeriod(){
    s.period++;
    if(full){
      if(s.period<=4)s.teamFouls=[0,0];
      s.time=s.short?(s.period>4?30:60):s.period>4?300:600;
      inbound(s.ap,'period',null,period()+' · '+sideFor(s.ap),'Throw in from halfway. The other team gets the next turn.');
    }else{
      s.time=null;s.otTarget=s.us+2;
      check(s.otFirst,undefined,12,'Overtime','The first team to add 2 wins!');
    }
  }
  function gameTime(dt){
    if(s.time!==null)s.time=clock(s.time-dt);
  }
  function startMotion(kind,duration,to,extra={}){
    clearHint();s.age=0;s.phase=kind;
    if(kind!=='play'&&kind!=='pass')clearSupport();
    if(to&&kind!=='pass')separatePaths(to,extra.atRelease,
      kind==='play'&&extra.dribble&&own()&&simple&&!s.locked?id:-1);
    const from=p.map(copy);
    s.motion={kind,duration,from,to:to||from,receiver:-1,...extra};
    s.v=s.motion.to.map((a,i)=>pt((a.x-p[i].x)/duration,(a.y-p[i].y)/duration));
  }
  function lane(i,points=p){
    const a=points[s.owner],b=points[i],length=dist(a,b);
    let gap=99,block=-1;
    for(const j of all){
      if(j===s.owner||j===i)continue;
      const k=segment(a,b,points[j]);
      if(k<=0||k>=1)continue;
      const ally=(j>=n)===s.red;
      const reach=dist(mix(a,b,k),points[j])+(ally?.4:j===s.user&&s.guard?-.56:0);
      if(reach<gap){gap=reach;block=j}
    }
    return {gap,block,length,room:dist(b,points[nearest(defend(),b,points)])};
  }
  function openTo(i,points=p){
    const r=lane(i,points);
    return r.gap>1.02&&r.room>1.45&&r.length>1.15&&r.length<15.5&&
      (!s.clearing||beyond(points[i]))&&(!s.front||front(points[i]));
  }
  function passChoice(points=p,targets=attack().filter(i=>i!==s.owner)){
    const orig=points[s.owner],hoop=rim();
    const weight=i=>{
      const r=lane(i,points),q=points[i];
      const gain=dist(orig,hoop)-dist(q,hoop);
      return 1.25*Math.min(3.2,r.room)+1.26*Math.min(2.6,r.gap)+gain*.42-r.length*.22+
        (s.clearing&&beyond(q)?14:0)+(s.front&&!front(q)?-80:0)-
        (r.gap<1?12:0)-(r.length>14?5:0)+(i===s.user&&openTo(i,points)?1.9:0);
    };
    return minimum(targets,i=>-weight(i));
  }
  function pressure(a=p[s.owner],points=p){
    const i=nearest(defend(),a,points),b=points[i];
    const level=clamp(1-(dist(a,b)-1)/1.8)*(dist(b,rim())<=dist(a,rim())+.22?1:.34);
    return {i,level:clamp(level*(s.guard&&i===id?1.5:1))};
  }
  // The handler looks first for a finish, then for a leading pass or a
  // driving lane. The player's destination influences the choice this turn.
  const keyUrgent=()=>!s.clearing&&s.laneTime[s.owner]>2.1&&paint(p[s.owner]);
  function plan(points,options){
    const a=p[s.owner],distance=dist(a,rim());
    const to=options?(options.length?passChoice(points,options):-1):passChoice(points);
    const {level}=pressure(a,points),safe=to>=0&&openTo(to,points);
    const gain=to>=0?distance-dist(points[to],rim()):-Infinity;
    if(s.clearing){
      if(safe&&beyond(points[to]))return {pass:to};
      return {go:pt(.125,a.y<.5?.235:.765)};
    }
    const urgent=s.shotClock<=1.55||s.time!==null&&s.time<=1.55;
    if(urgent||keyUrgent()||distance<2.9&&level<.72)return {shot:true};
    // Read the help defender. A crowded drive is a chance to kick the
    // ball out, especially to the player the helper has just left.
    if(s.red&&safe&&level>.58&&s.passCount<4&&distance<5.6&&
      lane(to,points).room>2.25&&gain>-2.45)return {pass:to};
    if(distance<3.15||distance<7.5&&s.passCount>=4)return {shot:true};
    if(full&&!s.front&&s.back>=5){
      const ahead=(options||attack()).filter(i=>front(points[i]));
      if(ahead.length)return {pass:minimum(ahead,i=>-lane(i,points).gap)};
      return {go:spot(.59,a.y)};
    }
    if(safe&&(gain>2.2||s.passCount<3&&gain>-.6&&(level>.57||to===id&&s.hold>=1||s.hold>=2)))return {pass:to};
    if(s.red&&safe&&s.passCount<3&&level>.5&&s.hold>=1&&gain>-2.4)return {pass:to};
    if(distance<5.6&&(level<.36||s.hold>=2))return {shot:true};
    if(s.hold>=2&&distance>6)return {go:rim()};
    const sides=[-.215,.215].map(d=>spot(Math.min(.94,face(a.x)+2.6/L),clamp(a.y+d,.13,.87)));
    const cost=q=>dist(q,rim())*.5-Math.min(3.2,dist(q,points[nearest(defend(),q,points)]));
    return {go:level>.35?minimum(sides,cost):rim()};
  }
  function direction(a,dx,dy,metres){
    const k=metres/(Math.hypot(dx,dy)||1);
    return pt(a.x+dx*k/L,a.y+dy*k/W);
  }
  function drive(goal){
    const a=p[s.owner],stride=full?3.13:2.27;
    const direct=clip(step(a,goal,stride));
    if(!firstBody(s.owner,direct))return direct;
    // A blocked computer dribbler can turn the corner, but must actually
    // travel through a gap. Keep the ball on the legal side of halfway.
    const heading=Math.atan2((goal.y-a.y)*W,(goal.x-a.x)*L);
    let best=a,cost=Infinity;
    for(const turn of [.65,-.65,1,-1,1.47,-1.47,1.89,-1.89]){
      const b=clip(direction(a,Math.cos(heading+turn),Math.sin(heading+turn),stride));
      if(s.front&&!front(b)||firstBody(s.owner,b))continue;
      const score=dist(b,goal)+Math.abs(turn)*.38-.4*Math.min(2.5,dist(b,p[nearest(defend(),b)]));
      if(score<cost){best=b;cost=score}
    }
    return best;
  }
  // Calling is a request addressed to the handler. Predict the complete
  // throw, including the defence's first step, before promising a catch.
  function callLane(){
    if(!help()||s.front&&!front(p[id])||s.clearing&&!beyond(p[id]))return;
    const next=p.map(copy);
    respond(next,.24);
    separatePaths(next);
    const flight=tracePass(id,next,false);
    if(flight.receiver!==id||s.front&&!front(next[id])||s.clearing&&!beyond(next[id])||
      dist(p[s.owner],next[id])>18||
      dist(next[id],next[nearest(red,next[id],next)])<1.13||
      s.shotClock<=flight.seconds+.16||s.time!==null&&s.time<=flight.seconds+.16||
      full&&!s.front&&s.back+flight.seconds>=8)return;
    return next;
  }
  function answerCall(afterDribble=false){
    const next=callLane();
    if(!next)return false;
    s.callTime=1;
    say('Here it comes!',s.names[s.owner]+' heard you. Get ready to catch!');
    passing(id,next,false,true);
    s.motion.newAngle=afterDribble;
    s.motion.backPass=runAhead()||dist(p[id],rim())>dist(p[s.owner],rim())+1.5;
    return true;
  }
  function passingAngle(){
    const a=p[s.owner],me=p[id],options=[a];
    // Move across the passing lane to change the angle. Seek a legal
    // clearing or frontcourt spot first when a clock or line demands it.
    for(let k=0;k<12;k++){
      const q=direction(a,Math.cos(k*Math.PI/6),Math.sin(k*Math.PI/6),full?2.8:2.05);
      if(!out(q)&&(!s.front||front(q))&&!firstBody(s.owner,q))options.push(q);
    }
    return minimum(options,q=>{
      const positions=p.slice();positions[s.owner]=q;
      const {gap,length}=lane(id,positions);
      const space=dist(q,p[nearest(red,q)]);
      const cross=full&&!s.front&&s.back>=6.5&&front(q)&&(.5-a.x)/(q.x-a.x)<=8-s.back;
      return (cross?-24:0)+Math.abs(length-4.8)*.24-2.4*Math.min(2,gap)-Math.min(2,space)+
        (s.clearing?dist(q,pt(.15,.5))*.8:full&&!s.front?depth(q)*.57:0)+
        (q===a?1:0);
    });
  }
  // A thrower has to rejoin the offence. Do not coach a return to the
  // endline while the team is trying to beat the eight-second count.
  function runAhead(){
    return full&&!front(p[id])&&(s.front||face(p[id].x)<face(p[s.owner].x)+1/L);
  }
  function giveRoom(){
    if(keyUrgent())return true;
    const range=dist(p[s.owner],rim());
    return !s.clearing&&s.laneTime[id]<1.5&&range<4.5&&dist(p[id],rim())>range+1&&
      pressure().level<.45&&plan(p).shot;
  }
  const openingWing=to=>!full&&!s.clearing&&!s.passCount&&!s.bounces&&to>=0&&dist(p[id],rim())>5.5;
  function cutForReturn(){
    s.suggestion='secondary';
    say('Give and go','Tap Cut to give '+s.names[s.owner]+' a target near the hoop.');
  }
  function spaceTip(){
    s.suggestion='centre';
    if(keyUrgent())return say('Quick shot','Tap Stay. '+s.names[s.owner]+' needs to shoot before 3 seconds.');
    say('Give space','Tap Stay. Give '+s.names[s.owner]+' room to shoot!');
  }
  function cutSpot(){
    const me=p[id],options=[];
    for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)if(x||y){
      const q=direction(me,x,y,full?3.65:2.52);
      if(!out(q))options.push(q);
    }
    return minimum(options,q=>{
      const next=p.slice();next[id]=q;
      const r=lane(id,next),space=Math.min(...white.filter(i=>i!==id).map(i=>dist(q,p[i])));
      // While clearing, steer towards the outside even if it takes several cuts.
      const progress=s.clearing?dist(q,pt(.12,me.y))*1.6:runAhead()?depth(q)*1.65:
        dist(q,rim())*.9+Math.max(0,depth(q)-depth(me))*.85;
      return progress-Math.min(2.5,r.gap)-Math.min(2.8,r.room)-Math.min(space,2.5)+(firstBody(id,q)?16:0)+
        (s.clearing&&!beyond(q)?11:0)+(s.front&&!front(q)?10:0);
    });
  }
  function matchup(){
    const i=s.assignment;
    if(s.cutPending&&s.cutter===i)return step(s.cutGoal,rim(),1.14);
    return i===s.owner?guardSpot(i):mix(guardSpot(i),p[s.owner],.09);
  }
  const trailing=()=>full&&s.assignment!==s.owner&&
    (s.front&&!front(p[s.assignment])||depth(p[s.assignment])-depth(p[s.owner])>5.3);
  // A defender can reach the line only by sliding around a real body.
  // Use this same first step for the coach, the floor marker and the move.
  function slide(target,metres=full?3.65:2.52){
    const end=clip(step(p[id],target,metres)),hit=firstBody(id,end);
    return hit?mix(p[id],end,hit.at):end;
  }
  function protectSpot(){
    const runner=p[s.assignment],ball=p[s.owner],hoop=rim();
    // When a trailer cannot legally catch a pass, run home with the ball.
    if(trailing())return step(mix(hoop,ball,.56),runner,1.45);
    const inside=step(runner,hoop,Math.min(3.4,dist(runner,hoop)*.65));
    return step(inside,ball,Math.min(1.25,dist(inside,ball)*.24));
  }
  function boxSpot(){
    return step(p[s.assignment],rim(),1.12);
  }
  function canDeny(){
    const runner=p[s.assignment],a=p[s.owner],d=dist(runner,a);
    if(trailing()||full&&!s.front||s.clearing&&!beyond(runner)||d<2.25||d>8.4||
       covered(s.assignment)||dist(runner,rim())<2.15)return false;
    // No need to chase a cross-court pass, a runner already behind us,
    // or a lane that another teammate already has covered.
    if(dist(p[id],rim())>dist(runner,rim())+1.5)return false;
    const q=slide(denySpot());
    return dist(q,runner)<2.3&&covered(s.assignment,q)&&
      !white.some(j=>j!==id&&covered(s.assignment,p[j],.84));
  }
  function defenceJob(){
    const ball=p[s.owner],main=s.matchups[s.owner];
    if(dist(p[id],ball)<1.57)return 'Steal';
    if(s.assignment===s.owner)return 'Close';
    const range=dist(ball,rim()),runner=p[s.assignment],cover=guardSpot(s.owner);
    if(!s.clearing&&range<7.1&&
      (dist(p[main],ball)>2.5||dist(p[main],rim())>range+.3||
        range<5.4&&dist(p[main],cover)>2.05)&&
      nearest(white.filter(i=>i!==main),cover)===id&&dist(slide(cover),cover)<1.9)return 'Help';
    const shotSoon=range<3.25||s.shotClock<=2||s.time!==null&&s.time<=2||keyUrgent()||
      range<7.5&&s.passCount>=4||
      range<5.6&&(s.hold>=2||pressure().level<.36);
    if(!s.clearing&&shotSoon){
      if(dist(runner,rim())<7.8&&dist(runner,rim())>1.15&&
         dist(slide(boxSpot()),boxSpot())<.72)return 'Box out';
      return 'Protect';
    }
    return canDeny()?'Deny':'Protect';
  }
  function denySpot(points=p){
    const runner=points[s.assignment],ball=points[s.owner];
    // Keep the feet a step inside the lane, with a hand in the gap.
    const hand=step(runner,ball,Math.min(1.18,.34*dist(runner,ball)));
    return step(hand,rim(),.63);
  }
  const defenceTarget=job=>job==='Deny'?denySpot():job==='Protect'?protectSpot():
    job==='Box out'?boxSpot():guardSpot(s.owner);
  function covered(i,q=p[id],reach=1.08,points=p){
    const a=points[s.owner],b=points[i],u=segment(a,b,q);
    return i!==s.owner&&u>.05&&u<1&&dist(q,mix(a,b,u))<reach;
  }
  function guardAdvice(hint=false){
    const job=defenceJob(),name=s.names[s.assignment],handler=s.names[s.owner];
    const cue=(button,title,msg)=>{
      if(hint){
        s.suggestion=button;
        s.showLane=button==='centre'&&job==='Deny';
        s.guardGuide=button==='centre'?slide(defenceTarget(job)):slide(matchup(),button==='primary'?1.93:3.1);
      }
      say(title,msg);
    };
    if(job==='Help')return cue('centre','Help out','Tap Help to get between '+handler+' and the hoop.');
    if(job==='Box out')return cue('centre','Shot coming','Tap Box out. Keep '+name+' behind you for the rebound.');
    if(s.cutPending&&s.cutter===s.assignment)return cue('secondary','Back cut!','Tap Match up. Run with '+name+' to the hoop.');
    if(s.front&&!front(p[s.assignment])&&job==='Protect')
      return cue('centre','Get back','Tap Protect. Red can’t pass back to '+name+'.');
    if(trailing()&&job==='Protect')
      return cue('centre','Get back','Tap Protect. Get to the hoop before Red.');
    if(job==='Close'&&dist(p[id],matchup())>1.2)
      return cue('centre','Close out','Tap Close. Arms wide. Keep '+name+' in front.');
    if(s.assignment===s.owner)
      return cue('primary','Guard '+name,'Tap Guard. Arms wide for a drive, hands up for a shot!');
    if(s.cutter===s.assignment||dist(p[id],rim())>dist(p[s.assignment],rim())+.85)
      return cue('secondary','Watch the cut','Tap Match up. Get back between '+name+' and the hoop.');
    if(dist(p[id],matchup())>3.4)
      return cue('secondary','Find '+name,'Tap Match up. Get between '+name+' and the hoop.');
    if(job==='Deny')
      return cue('centre','Guard '+name,'Tap Deny to cover the dotted pass to '+name+'.');
    if(job==='Protect'&&dist(p[id],protectSpot())>1.25&&dist(p[s.owner],rim())<4)
      return cue('centre','Protect the hoop','Tap Protect. Get inside for a rebound.');
    if(job==='Protect'&&dist(p[s.assignment],p[s.owner])>8.4&&dist(p[id],protectSpot())>1.25)
      return cue('centre','Far from the ball','Tap Protect. Watch '+name+' and the drive.');
    return cue('primary','Guard '+name,'Tap Guard. Watch '+name+' and the ball.');
  }
  function teammateGoal(i,a){
    const k=s.slots.indexOf(i),top=k===1||full&&k===2,sign=top?-1:1;
    if(s.clearing)return pt(k%2?.255:.19,top?.158:.842);
    if(i===s.cutter)return s.cutGoal;
    if(i===s.roller&&!paint(p[i])){
      // Roll to the basket on the side away from the dribbler's path.
      return spot(1-2.1/L,.5+(a.y>.5?-.09:.09));
    }
    if(full&&face(a.x)<.52){
      const x=clamp(face(a.x)+(k===1||k===4?.228:.368),.28,.87);
      return spot(x,.5+sign*(k===1||k===4?.339:.147));
    }
    const side=k===0?(a.y>.5?-1:1):sign;
    if(paint(p[i])&&s.laneTime[i]>1.15){
      // Leave by the near edge before three seconds, even if the ball
      // changes sides while a teammate is cutting across the key.
      return pt(p[i].x,p[i].y<.5?.192:.808);
    }
    if(i===s.passer&&s.hold<2)return spot(full?.892:.753,a.y<.5?.633:.367);
    // Stagger the wings and corners. Keep a trailing guard near the top
    // as a passing option when a teammate drives into the key.
    const x=full?[.572,.688,.887,.887,.688]:[.225,.625,.625];
    const width=full?[.12,.377,.225,.225,.377]:[.124,.342,.342];
    let q=spot(x[k],.5+side*width[k]);
    if(dist(q,a)<3.05||help()&&dist(q,p[id])<1.75)q=spot(full?.56:.263,.5-side*.126);
    return q;
  }
  function clearSupport(){
    s.screener=s.outlet=s.roller=-1;s.screenDir=null;
  }
  // A stopped handler needs a passing angle across the defender, not a
  // teammate standing directly behind the defender. Search reachable cuts.
  function supportCut(next,marker,exclude){
    const a=next[id],trial=next.slice();
    let best;
    for(const i of white)if(i!==id&&i!==exclude){
      const q0=p[i];
      for(const run of [0,1.75,3.45])for(let k=0;k<(run?16:1);k++){
        const q=run?direction(q0,Math.cos(k*Math.PI/8),Math.sin(k*Math.PI/8),run):q0;
        if(q.x<.045||q.x>.955||q.y<.075||q.y>.925||firstBody(i,q))continue;
        if(full&&(s.front||front(a))&&!front(q)||s.clearing&&!beyond(q))continue;
        if(s.laneTime[i]>1.15&&paint(q))continue;
        trial[i]=q;
        const {length,gap,room}=lane(i,trial);
        if(length<2.25||length>12||gap<.86||room<1.4)continue;
        const space=Math.min(...white.filter(j=>j!==i).map(j=>dist(q,trial[j])));
        if(space<1.85)continue;
        const safety=dist(next[marker],mix(a,q,segment(a,q,next[marker])));
        const score=2*Math.min(2,gap)+Math.min(3.4,room)+.45*Math.min(3,space)+
          Math.min(1.6,safety)-.24*Math.abs(length-5)-.16*run-.11*dist(q,rim());
        if(!best||score>best.score)best={i,q,score};
      }
      trial[i]=next[i];
    }
    return best;
  }
  // The screener approaches a shoulder from the side, leaves the defender
  // a step, then stays planted while the handler moves around the screen.
  function screenSpot(next,marker,exclude){
    const a=next[id],b=next[marker],d=dist(a,b)||1;
    const x=(b.x-a.x)*L/d,y=(b.y-a.y)*W/d;
    const shoulder=full?1.63:1.24;
    let best;
    for(const sign of [-1,1]){
      const angle=Math.round(Math.atan2(sign*x,-sign*y)/(Math.PI/4))*Math.PI/4;
      const dir=[Math.round(Math.cos(angle)),Math.round(Math.sin(angle))];
      const end=direction(a,...dir,dribbleStep);
      if(out(end)||full&&front(a)&&!front(end))continue;
      // A screen should free a lane, not send the child on a long
      // retreat that the next Dribble immediately undoes.
      const retreat=full?Math.max(0,dist(end,rim())-dist(a,rim())):0;
      if(s.bounces>=2&&retreat>.95||full&&!s.front&&s.back>=2)continue;
      for(const offset of [.56,.92]){
        const q=pt(b.x+(x*offset-sign*y*shoulder)/L,b.y+(y*offset+sign*x*shoulder)/W);
        if(q.x<.055||q.x>.945||q.y<.09||q.y>.91||dist(q,a)<1.87)continue;
        if(dist(q,mix(a,end,segment(a,end,q)))<1.12)continue;
        for(const i of white)if(i!==id&&i!==exclude){
          const run=dist(p[i],q);
          if(run>4.65||firstBody(i,q)||paint(q)&&s.laneTime[i]>.3)continue;
          if(all.some(j=>j!==i&&j!==marker&&dist(q,next[j])<1.23))continue;
          if(exclude>=0&&dist(q,mix(a,next[exclude],segment(a,next[exclude],q)))<.89)continue;
          const cost=run+.25*dist(end,rim())+offset*.2+retreat*2;
          if(!best||cost<best.cost)best={i,q,dir,cost};
        }
      }
    }
    return best;
  }
  function helpHandler(next,m,hit){
    const a=next[id],j=hit?.who>=n?hit.who:nearest(red,a,next);
    if(m.fault||m.contact||dist(a,next[j])>1.95)return;
    const cut=supportCut(next,j,-1);
    if(cut)next[cut.i]=cut.q;
    const screen=!s.pickedUp&&!s.clearing&&s.screener<0&&screenSpot(next,j,cut?.i??-1);
    if(screen)next[screen.i]=screen.q;
    m.support={outlet:cut?.i??-1,screen,marker:j};
  }
  function settleSupport(m){
    clearSupport();
    if(m.usedScreen>=0&&dist(p[id],m.from[id])>1)s.roller=m.usedScreen;
    if(!m.support)return;
    const {screen,outlet,marker}=m.support;
    s.outlet=outlet;
    if(!screen||dist(p[screen.i],screen.q)>.28||dist(p[screen.i],p[marker])<1.28)return;
    const end=direction(p[id],...screen.dir,dribbleStep);
    if(out(end)||s.front&&!front(end)||firstBody(id,end))return;
    s.screener=screen.i;s.screenDir=screen.dir;
  }
  // An overplayed wing can go behind the defender. Start the cut only
  // if there's a way around the defender and no teammate filling the gap.
  function readCut(next){
    const i=s.assignment,runner=p[i],guard=next[id],hoop=rim();
    if(i===s.owner||s.clearing||full&&!s.front||!covered(i,guard)||
       dist(runner,hoop)<3.4||dist(guard,hoop)<dist(runner,hoop)-.72||
       dist(guard,runner)>2.6||s.laneTime[i]>1)return;
    const wing=runner.y<.5?-1:1;
    for(const target of [hoop,spot(1-1.5/L,.5+wing*.15),spot(1-.7/L,runner.y)]){
      const end=clip(step(runner,target,2.7));
      if(dist(end,hoop)>dist(runner,hoop)-1.15||
         meet(runner,end,p[id],guard,body)<1||
         red.some(j=>j!==i&&dist(p[j],end)<2.25))continue;
      s.cutter=i;s.cutGoal=end;break;
    }
  }
  // On a drive or cut both players travel for the same beat. Aim inside
  // the runner's new position. If beaten, take the shorter route to the
  // basket, going around a shoulder instead of running through the runner.
  function contain(i,mark,next,speed,cushion){
    const a=p[i],from=p[mark],b=next[mark],hoop=rim();
    const behind=dist(a,hoop)-dist(from,hoop);
    const inside=step(b,hoop,Math.min(cushion,dist(b,hoop)*.77));
    const goal=clip(step(a,inside,speed));
    if(behind<.1||meet(a,goal,from,b,body)>=1)return goal;
    const dx=(hoop.x-b.x)*L,dy=(hoop.y-b.y)*W;
    if(Math.hypot(dx,dy)<.05)return goal;
    let best=goal,cost=Infinity;
    for(const side of [-1,1]){
      const shoulder=direction(inside,-dy*side,dx*side,1.16);
      const q=clip(step(a,shoulder,speed));
      if(meet(a,q,from,b,body)<1)continue;
      const score=dist(q,inside)+dist(q,hoop)*.32;
      if(score<cost){best=q;cost=score}
    }
    return best;
  }
  // A square defender can slide across a drive instead of retreating the
  // entire stride. Both feet and ball must reach the same gap in time.
  function cutOffDrive(next,m){
    if(s.clearing||full&&!s.front||m.usedScreen>=0)return;
    const i=s.matchups[s.owner],guard=p[i],a=p[s.owner],b=next[s.owner],hoop=rim();
    if(i===id&&!['Guard','Close','Match up'].includes(s.cover))return;
    const run=dist(a,b),range=dist(a,hoop);
    if(run<1||range>8.5||range-dist(b,hoop)<.38*run||
       range-dist(guard,hoop)<.72||dist(guard,a)>2.7)return;
    const x=(b.x-a.x)*L/run,y=(b.y-a.y)*W/run;
    const dx=(guard.x-a.x)*L,dy=(guard.y-a.y)*W;
    const lead=dx*x+dy*y,lateral=dx*y-dy*x;
    // A wide turn beats the slide. Allow a small drop step to stay
    // balanced and limit how far a defender can shuffle in one bounce.
    if(lead<.72||Math.abs(lateral)>1.32)return;
    const across=clamp(lateral,-1.24,1.24),drop=.35*run;
    const end=clip(pt(guard.x+(x*drop-y*across)/L,guard.y+(y*drop+x*across)/W));
    const t=meet(a,b,guard,end,1.12);
    if(t>=.9)return;
    const plant=mix(guard,end,t);
    if(firstBody(i,plant))return;
    next[s.owner]=mix(a,b,t);
    m.cutOff=i;
    return plant;
  }
  function followRunners(next,pace,holding,rotating){
    if(holding||s.clearing)return;
    const hoop=rim();
    for(const mark of attack()){
      const i=s.matchups[mark],on=mark===s.owner,me=i===id;
      const run=dist(p[mark],next[mark]);
      const advance=dist(p[mark],hoop)-dist(next[mark],hoop);
      // Off-ball cuts can start before a short pass. A runner who moved
      // a whole stride must not get a head start over a half-step defender.
      const beaten=dist(p[i],hoop)>dist(p[mark],hoop)+.2;
      const recovering=me&&beaten&&['Match up','Close','Guard'].includes(s.cover);
      // A trailing child still has a defensive step during a pass.
      // Take a shoulder route instead of stopping behind the receiver.
      if(pace<1&&!recovering&&!(mark===id&&!on&&run>1.35))continue;
      if(rotating&&on)continue;
      if(me){
        if(s.cover==='Deny'){
          // A genuine back cut can punish an overplay. On a normal run
          // slide along the passing lane instead of guarding empty floor.
          if(advance>.25){
            const turn=contain(i,mark,next,full?3.65:2.52,1.22);
            const angle=slide(denySpot(next));
            // Turn with a back cut but concede a half step when reaching
            // too far into the pass. A late recovery can still be beaten.
            next[i]=mix(s.cutter===mark?next[i]:angle,turn,.46);
          }
          continue;
        }
        if(s.cover==='Protect'){
          const home=step(next[mark],hoop,Math.min(2.8,dist(next[mark],hoop)*.64));
          if(dist(next[i],hoop)>dist(home,hoop)&&advance>.25)
            next[i]=step(p[i],home,full?3.65:2.52);
          continue;
        }
        if(!['Guard','Close','Match up','Box out'].includes(s.cover))continue;
      }else if(!full||on&&s.screener>=0||!on&&advance<.35)continue;
      // Sprint on a break. A closeout decelerates on the basket side.
      const sprint=full?(me?3.55:3.35):(me?2.52:2.27);
      const speed=beaten||!on&&run>sprint?sprint+(full?.42:.28):sprint;
      let reacting=pace<1?Math.min(speed,run+.1):speed;
      if(recovering){
        if(pace<1)reacting=s.cover==='Guard'?1.93:3.1;
        else if(full&&s.cover!=='Guard')reacting=4.45;
      }
      const space=me&&s.cover==='Box out'?1.12:on?(full&&dist(next[mark],hoop)>8?2.1:1.5):
        full&&!me?2.12:1.57;
      const goal=contain(i,mark,next,reacting,space);
      // Allow a little separation on changes of direction. The player
      // taking a good angle to the rim needs less time to recover.
      next[i]=beaten?goal:mix(goal,next[i],me?.1:.16);
    }
  }
  function respond(next,pace=1,holding=false){
    const a=next[s.owner];
    for(const i of attack())if(i!==id&&i!==s.owner){
      const q=teammateGoal(i,a);
      const running=full&&s.red&&depth(p[i])-depth(a)>4;
      next[i]=clip(step(p[i],q,(running?4.45:i===s.passer?3.45:2.7)*pace));
    }
    const rotating=s.red&&s.cover==='Help'&&dist(next[id],guardSpot(s.owner,next))<2.2;
    for(const i of defend())if(i!==id){
      const mark=s.matchups.indexOf(i),on=mark===s.owner;
      // Pick up runners closely in transition. Once the ball is across
      // halfway, give the weak side enough room to help on a drive.
      const target=full&&s.front&&!on?
        step(next[mark],rim(),Math.min(2.5,dist(next[mark],rim())*.8)):guardSpot(mark,next);
      // Off the ball, shade the passing lane without abandoning the
      // basket side of the matchup to chase the handler.
      let q=on?mix(target,guardSpot(mark),.32):mix(target,a,full?.035:.06);
      if(full&&s.red&&!on&&depth(next[mark])-depth(a)>5.3){
        // On a fast break sprint back first. Split the wide lanes instead
        // of following a trailing player toward the wrong basket.
        q=mix(mix(rim(),a,.57),next[mark],.24);
      }
      if(rotating&&on)q=guardSpot(s.assignment,next);
      if(holding&&on)q=dist(p[i],a)<=1.02?p[i]:step(a,rim(),.96);
      next[i]=clip(step(p[i],q,(on?2.28:full?3.03:2.06)*pace));
    }
    followRunners(next,pace,holding,rotating);
    // Let the primary defender contain the drive first. Only the closest
    // helper leaves their assignment when the dribbler turns the corner.
    const marker=s.matchups[s.owner],guard=next[marker],inside=guardSpot(s.owner,next);
    if(!rotating&&!holding&&!s.clearing&&dist(a,rim())<(full?6.1:4)&&
       (dist(guard,a)>2.35||dist(guard,rim())>dist(a,rim())+.35)&&
       (!s.red||marker===id||dist(next[id],a)>2.1)){
      const j=nearest(defend().filter(i=>i!==marker&&i!==id),inside);
      if(dist(p[j],inside)<(full?5.2:4))next[j]=clip(step(p[j],inside,(full?3.3:2.2)*pace));
    }
    spread(next,holding,pace);
    if(s.screener>=0)next[s.screener]=copy(p[s.screener]);
    if(pace<1&&s.outlet>=0)next[s.outlet]=copy(p[s.outlet]);
  }
  function spread(next,holding=false,pace=.5){
    const intended=full?next.slice():null;
    // Declutter the destination while respecting the child and ball carrier.
    const marker=holding?s.matchups[s.owner]:-1;
    for(let t=0;t<3;t++)for(let i=0;i<2*n;i++)for(let j=i+1;j<2*n;j++){
      const press=i===s.owner&&j===marker||j===s.owner&&i===marker;
      const a=next[i],b=next[j],d=dist(a,b);
      let space=press?.94:full?1.75:1.62;
      // In five-a-side, keep passing lanes between teammates. Defenders
      // can stay tighter to their own matchup and close down the ball.
      if(full&&!press){
        if((i>=n)===(j>=n))space=(i>=n)===s.red?3.5:3.2;
        else if(s.matchups[i]!==j&&s.matchups[j]!==i)space=2.45;
        else if(i!==s.owner&&j!==s.owner)space=2.15;
      }
      if(d>=space)continue;
      const k=(space-d)/(d||1);
      const dx=d?(b.x-a.x)*k:space/L,dy=(b.y-a.y)*k;
      const w=i===s.owner||i===id&&j!==s.owner?0:j===s.owner||j===id?1:i===marker?0:j===marker?1:.5;
      if(w)next[i]=clip(pt(a.x-dx*w,a.y-dy*w));
      if(w!==1)next[j]=clip(pt(b.x+dx*(1-w),b.y+dy*(1-w)));
    }
    // Allow time to separate. A quick pass permits only a small adjustment.
    if(full)for(const i of all)if(i!==id&&i!==s.owner){
      next[i]=step(intended[i],next[i],1.2*pace);
      // Spacing cannot give a runner a second burst past a sprinting guard.
      if(pace===1)next[i]=step(p[i],next[i],4.45);
    }
  }
  function clearAdvice(){
    if(s.red)return 'Red must go outside the green line. Guard '+s.names[s.assignment]+'.';
    if(own())return simple?'Get the ball outside the green line before shooting.':'Dribble left past the green line or pass outside it.';
    if(s.passReady)return 'You’re outside! Tap Call to get the ball.';
    if(simple)return 'Tap Cut to get open outside the green line.';
    return beyond(p[id])?'Stay outside the green line. Find a gap for a pass.':
      'Run past the green line. Then tap Call.';
  }
  function advise(){
    if(s.clearing)return say(s.red?'Guard the arc':own()?'Clear first':'Help clear it',clearAdvice());
    if(s.red)return guardAdvice();
    if(help()){
      if(runAhead())return say('Run ahead','Tap Cut to run '+arrow()+' past halfway for a pass.');
      if(giveRoom())return spaceTip();
      if(s.passReady)return say('You’re open!','Tap Call to ask '+s.names[s.owner]+' to pass to you.');
      if(s.passer===id&&s.hold<2)return say('Give and go','Tap Cut to run towards the hoop for a pass back.');
      return say('Get open','Tap Cut to move. Green Call means a clear pass.');
    }
    if(s.shotClock<=3)return say('Shot clock!','Shoot before the clock runs out.');
    if(s.pickedUp)return say('Feet still','Your dribble ended. Pass or shoot. No second dribble!');
    if(full&&!s.front){
      const left=Math.ceil(8-s.back);
      const forward=s.passTarget>=0&&face(p[s.passTarget].x)>face(p[id].x);
      const move=forward?'Go '+arrow()+' or pass ahead.':'Get the ball across halfway.';
      return say('Cross halfway',move+' '+left+(left===1?' second left.':' seconds left.'));
    }
    if(dist(p[id],rim())<4&&pressure().level<.51)return say('Open shot','You have room. Try a shot!');
    if(s.front&&face(p[id].x)<.65)return say('Frontcourt',simple?'Keep the ball on this side. Look ahead for a pass.':'Keep the ball on this side. Orange means backcourt.');
    if(pressure().level>.65)return s.passTarget>=0?
      say('Look up','Red is close. Pass to '+s.names[s.passTarget]+' or dribble around.'):
      say('Tight defence','Step sideways to open a passing lane.');
    if(s.passTarget>=0)return say('Your ball','The green ring shows a clear pass to '+s.names[s.passTarget]+'.');
    say('Your ball',simple?'Choose Dribble, Pass or Shoot.':'Tap an arrow to dribble, a white shirt to pass, or Shoot.');
  }
  function ready(title,msg){
    const matched=s.red&&!s.clearing&&s.cover==='Match up'&&dist(p[id],matchup())<1.6&&
      dist(p[id],rim())<dist(p[s.assignment],rim())+.2;
    rest('play');
    if(!title&&matched)return say('Good position!','You’re guarding '+s.names[s.assignment]+'. Watch the ball too.');
    if(s.outlet>=0&&s.outlet!==s.passTarget){s.outlet=-1;s.passTarget=clearPass()}
    if(s.screener>=0){
      s.suggestion=s.screenDir;
      return say('Screen!',simple?screenTip():'Tap the green arrow to go around the blue ring.');
    }
    if(s.roller>=0&&!s.clearing)return say('Nice move!',s.names[s.roller]+' slowed Red down. Look up for a pass or drive.');
    if(s.outlet>=0&&title!=='Dribble ended'&&s.heldClose<2)
      return say('Help is here!',s.names[s.outlet]+' got open. Tap Pass or their green name.');
    if(own()&&title==='Lane blocked'&&s.passTarget<0)msg='Step sideways to get around the defender.';
    if(title==='Find space'&&help()&&(s.passReady||runAhead()))return advise();
    if(title)say(title,msg);else advise();
  }
  function newBall(i,title){
    const me=i===id;
    possession(i);
    if(me)s.personal.stops++;
    play(s.red?'catch':'assist');
    ready(title,s.clearing?clearAdvice():side()+' ball. '+(s.red?
      'Protect the '+(full?arrow()+' ':'')+'hoop.':'Attack '+arrow()+'. Look up for a pass.'));
    if(!s.locked&&s.red)s.message=s.clearing?'Red must clear the arc. Tap White to switch defenders.':
      'Guard the shield. Tap a white shirt to switch.';
  }
  function switchIfHelping(){
    if(!s.red||s.cover!=='Help'||s.assignment===s.owner)return false;
    const other=s.matchups[s.owner];
    if(dist(p[id],guardSpot(s.owner))>2.2||dist(p[id],p[s.owner])>=dist(p[other],p[s.owner]))return false;
    s.matchups[s.assignment]=other;
    s.matchups[s.owner]=id;
    s.assignment=s.owner;
    return true;
  }
  // The coach and the controls share one ranked list. Check the entire
  // bounce against both teams. A defender may still slide over as we move.
  function directionName(dx,dy){
    return [dy<0?'up':dy>0?'down':'',dx<0?'left':dx>0?'right':''].filter(Boolean).join(' ');
  }
  function screenTip(){
    return 'Go '+directionName(...s.screenDir)+'. '+s.names[s.screener]+' blocks Red for you.';
  }
  function dribbleLanes(){
    if(!own()||s.motion||s.phase!=='play'||s.pickedUp||s.shotClock<=1||s.time!==null&&s.time<=1)return [];
    const a=p[id],hoop=rim(),options=[],range=dist(a,hoop);
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(dx||dy){
      let b=direction(a,dx,dy,dribbleStep);
      if(out(b)||s.front&&!front(b)||firstBody(id,b))continue;
      const screen=s.screener>=0&&dx===s.screenDir[0]&&dy===s.screenDir[1];
      // Resolve the very same moving defenders and teammates as a real
      // bounce, without advancing the clocks or consuming a random roll.
      if(simple&&!s.locked){
        const next=p.map(copy),m={dribble:true};
        if(screen)m.usedScreen=s.screener;
        next[id]=b;
        reactToMove(next,m);
        separatePaths(next,p,id);
        b=next[id];
        if(dist(a,b)<.48)continue;
      }
      const cross=full&&!s.front&&front(b);
      if(full&&!s.front&&s.back>=7&&(!cross||s.back+(.5-a.x)/(b.x-a.x)>8))continue;
      const distance=dist(b,hoop),gain=range-distance;
      if(paint(b)&&s.laneTime[id]>2&&gain<=0)continue;
      if(!full&&!s.clearing&&!beyond(b)&&s.backing>=3&&dx<=0&&gain>=-.02)continue;
      const gap=Math.min(...red.map(i=>dist(mix(a,b,segment(a,b,p[i])),p[i])));
      const bonus=screen?20:s.clearing&&beyond(b)?5:cross?1.3:0;
      const cost=(s.clearing?-distance:distance)-bonus+Math.max(0,1.63-gap)+
        (full&&!s.front&&face(b.x)<=face(a.x)?4:0)+Math.max(0,dribbleStep*.65-dist(a,b));
      const label=screen?'Screen':s.clearing&&beyond(b)?'Clear':cross?'Cross':
        !s.clearing&&gain>dribbleStep*.7?'Drive':!s.clearing&&gain<-.8?'Back up':'Wide';
      options.push({b,cost,dx,dy,label,direction:directionName(dx,dy)});
    }
    options.sort((a,b)=>a.cost-b.cost);
    // Prefer forward or lateral routes to a retreat when crossing midcourt.
    if(full&&!s.front&&!s.locked){
      const forward=options.filter(o=>face(o.b.x)>=face(a.x));
      if(forward.length>=2)return forward.slice(0,3);
    }
    return options.slice(0,3);
  }
  // A layup is a short running finish. The last step cannot cross a body.
  function layupStep(){
    if(s.locked||s.pickedUp||s.clearing)return;
    if(!s.bounces&&!(s.caughtInStride&&s.hold===0))return;
    const a=p[s.owner],d=dist(a,rim());
    if(d>2.7||d<.5)return;
    const b=step(a,rim(),Math.min(.85,d-.35));
    if(!firstBody(s.owner,b))return b;
  }
  function coach(){
    if(s.motion||s.phase==='aim')return;
    clearHint();
    if(s.phase==='checkReady'){s.suggestion='primary';return say('Check-ball',checkTip())}
    const tip=(q,msg)=>{
      const a=p[id],dx=(q.x-a.x)*L,dy=(q.y-a.y)*W;
      const k=Math.atan2(dy,dx)/(Math.PI/4),angle=Math.round(k)*Math.PI/4;
      s.suggestion=[Math.round(Math.cos(angle)),Math.round(Math.sin(angle))];
      say(simple?(own()?'Try Dribble':'Try Cut'):'Try this arrow',msg);
    };
    const shotOK=!s.clearing&&dist(p[id],rim())<(full?4.45:3.55);
    if(s.phase==='play'&&own()&&layupStep()){
      s.suggestion='primary';return say('At the basket','Tap Layup to finish close to the hoop!');
    }
    if(s.phase==='play'&&own()&&keyUrgent()){
      s.suggestion='primary';return say('Quick shot','Tap Shoot before 3 seconds in the key.');
    }
    if(s.phase==='play'&&own()&&!s.clearing&&(s.shotClock<=3||s.time!==null&&s.time<=1.5)){
      s.suggestion='primary';return say('Shot clock!','Tap Shoot before time runs out.');
    }
    if(s.phase==='play'&&own()&&!s.clearing&&shotOK){
      s.suggestion='primary';return say('Look at the rim','Tap Shoot. Close shots are easier.');
    }
    if(s.phase==='play'&&own()&&full&&!s.front&&s.back>=3&&s.passTarget>=0&&front(p[s.passTarget])){
      s.suggestion='secondary';s.hintKid=s.passTarget;
      return say('Beat the clock','Tap Pass to get the ball across halfway.');
    }
    if(s.phase==='play'&&own()&&s.screener>=0&&dribbleLanes()[0]?.label==='Screen'){
      return tip(direction(p[id],...s.screenDir,dribbleStep),
        simple?screenTip():'Dribble past the blue ring. The screen slows your defender.');
    }
    const bestMate=s.passTarget??-1;
    const passAhead=bestMate>=0&&dist(p[bestMate],rim())<dist(p[id],rim())-1.6;
    const firstWing=openingWing(bestMate);
    // A defender beat us to the lane. Find a safe outlet before
    // recommending another dribble into the same pressure.
    if(s.phase==='play'&&own()&&!s.clearing&&s.bounces&&bestMate>=0&&
       s.shotClock>3&&(!full||s.front)&&pressure().level>.82){
      s.suggestion='secondary';s.hintKid=bestMate;
      return say('Lane closed','Tap Pass to find '+s.names[bestMate]+(s.locked?'. Then cut to get open.':'. Look for a shot on the catch.'));
    }
    if(s.phase==='inbound'&&own()||s.phase==='play'&&own()&&
      (s.pickedUp||firstWing||s.clearing&&bestMate>=0||passAhead&&
        (pressure().level>.36||s.passCount===0||full&&!s.front))){
      if(bestMate<0&&s.phase==='play'&&!s.clearing){
        s.suggestion='primary';return say('Covered','No clear pass. Try a shot!');
      }
      s.suggestion='secondary';
      if(bestMate<0)return say('Tight defence','Tap Get open. Let a teammate cut for the ball.');
      s.hintKid=bestMate;
      if(firstWing&&dist(p[bestMate],rim())<4.5)return say('Look inside','Pass to '+s.names[bestMate]+' near the hoop.');
      if(firstWing)return say('Give and go','Pass to '+s.names[bestMate]+(s.locked?', then cut towards the hoop.':'. Watch for '+s.names[id]+' to cut.'));
      return say('Look for '+s.names[bestMate],simple?'Tap Pass. '+s.names[bestMate]+' is open in the green ring.':'Tap the white shirt with the green ring to pass.');
    }
    if(s.phase!=='play'){s.suggestion='primary';return}
    if(s.red){
      if(!s.clearing)return guardAdvice(true);
      s.guardGuide=clip(matchup());
      s.suggestion=dist(p[id],matchup())<2.4?'primary':'secondary';
      return say('Guard the arc',clearAdvice());
    }
    if(help()){
      if(s.clearing){
        if(s.passReady){s.suggestion='primary';return say('Help clear it',clearAdvice())}
        return tip(cutSpot(),clearAdvice());
      }
      if(runAhead()){
        s.suggestion='secondary';
        return say('Run ahead','Tap Cut. Run '+arrow()+' past halfway before you call.');
      }
      if(giveRoom())return spaceTip();
      if(s.laneTime[id]>1.5&&paint(p[id])){
        return tip(pt(p[id].x,p[id].y<.5?.14:.86),simple?'Tap Cut to leave the key before 3 seconds.':'Run out of the key before 3 seconds.');
      }
      if(s.passer===id&&s.hold===0&&dist(p[id],rim())>4.5&&dist(p[s.owner],rim())>3.5)return cutForReturn();
      if(s.passReady){s.suggestion='primary';return say('Call for it','Tap Call to ask '+s.names[s.owner]+' to pass to you!')}
      return tip(cutSpot(),simple?'Tap Cut to get away from Red and show your hands.':'Move away from Red. Show your hands.');
    }
    const best=dribbleLanes()[0];
    if(!best){
      if(bestMate<0&&!s.clearing){
        s.suggestion='primary';
        return say('No gap','No way through and no clear pass. Try a shot.');
      }
      s.suggestion='secondary';s.hintKid=bestMate;
      if(bestMate<0)return say('Tight defence','Tap Get open. Let a teammate cut for the ball.');
      return say('Pass around Red','Tap Pass to send it to '+s.names[s.hintKid]+'.');
    }
    const go='Go '+best.direction;
    const why={Cross:' to cross halfway.',Drive:' towards the hoop.',
      Wide:' to get around Red.','Back up':' to make room for a pass.'};
    tip(best.b,s.clearing?go+(beyond(best.b)?' to clear the green line.':' towards the green line.'):
      simple?go+(why[best.label]||' into space.'):'Go around Red. Attack the '+arrow()+' hoop.');
  }
  // Star one playable action without erasing feedback about the last play.
  // The defensive floor marker only appears if the child asks for a hint.
  function suggestAction(){
    if(!simple||s.motion||s.phase==='end'||s.phase==='aim')return;
    const {mode,message,guardGuide}=s;
    coach();
    s.guardGuide=guardGuide;
    if(s.mode==='Quick shot'||s.mode==='At the basket'||s.mode==='Shot clock!')return;
    if(mode==='Cross halfway'&&own()&&!s.locked){
      const left=Math.ceil(8-s.back);
      const move=s.suggestion==='secondary'&&s.passTarget>=0?'Pass to '+s.names[s.passTarget]+'.':
        Array.isArray(s.suggestion)?'Go '+directionName(...s.suggestion)+(dribbleLanes()[0]?.label==='Cross'?' to cross halfway.':' towards halfway.'):'';
      if(move)return say(mode,move+' '+left+(left===1?' second left.':' seconds left.'));
      return;
    }
    const update=s.phase==='play'&&(['Your ball','Try Dribble','Shot clock!','Look up','Tight defence','Get open','Open shot','Frontcourt','You’re open!'].includes(mode)||
      s.red&&(mode==='Cleared!'||s.showLane&&!['Pass covered!','Back cut!','Good switch!'].includes(mode)));
    if(mode==='Help is here!'&&s.outlet>=0&&s.suggestion!=='secondary'){
      return say(mode,s.names[s.outlet]+' got open. '+(s.suggestion==='primary'?
        'You’re close enough to shoot too!':'Try a dribble or pass to your teammate.'));
    }
    if(mode==='Screen!'){
      if(Array.isArray(s.suggestion)&&s.screener>=0&&dribbleLanes()[0]?.label==='Screen')say(mode,screenTip());
      return;
    }
    if(!update&&!/arrow|choose a direction|Step sideways|Orange means/.test(message))say(mode,message);
  }
  function setAdvanced(enabled){
    simple=!enabled;
    if(s.motion||s.phase==='end')return;
    if(simple)suggestAction();
    else if(s.phase==='play'&&(/(Tap|Try) Dribble/.test(s.message)||['Try Dribble','Try Cut','Screen!'].includes(s.mode)))coach();
  }
  // Durations are for the basketball play, independent of device frame rate.
  function spend(dt,countBack=true){
    if(s.time!==null)dt=Math.min(dt,s.time);
    dt=Math.min(s.shotClock,dt);
    gameTime(dt);s.shotClock=clock(s.shotClock-dt);
    if(horn())return false;
    if(s.shotClock===0){fault('Shot clock','Get a shot to the rim in '+limit+' seconds.');return false}
    if(full&&!s.front&&countBack){
      s.back+=dt;
      if(s.back>=8-1e-6){fault('8 seconds','Get the ball across halfway in 8 seconds.');return false}
    }
    return true;
  }
  function laneCount(dt,from){
    if(full&&!s.front)return true;
    for(const i of attack()){
      const was=paint(from[i]),now=paint(p[i]);
      s.laneTime[i]=now?s.laneTime[i]+(was?dt:dt*.5):0;
      if(s.laneTime[i]>3&&!(i===s.owner&&s.dribbling&&dist(rim(),p[i])<dist(rim(),from[i]))){
        fault('3 seconds',s.names[i]+' stayed in the key too long.',p[i]);return false;
      }
    }
    return true;
  }
  function moveEnd(m){
    const i=s.owner,a=p[i],from=m.from[i],dt=m.seconds;
    s.hold+=dt;
    const crossing=full&&!s.front&&front(a);
    if(!spend(dt,!crossing))return;
    if(crossing){
      const until=dt*(.5-from.x)/(a.x-from.x);
      if(s.back+until>8){fault('8 seconds','Cross halfway in 8 seconds.');return}
      s.front=true;
    }
    if(m.fault){fault(...m.fault);return}
    if(full&&s.front&&!front(a)){fault('Backcourt','You can’t take the ball back over halfway.');return}
    if(m.contact){foul(...m.contact);return}
    if(m.held){held(a);return}
    if(m.steal!=null){newBall(m.steal,'Stolen!');return}
    if(!laneCount(dt,m.from))return;
    if(m.dribble){
      s.bounces++;s.bouncePhase=0;s.heldClose=0;
      if(!full&&!s.clearing&&!beyond(a)&&dist(a,rim())<=dist(from,rim())+.02&&
        (s.facing<0||Math.abs(a.x-from.x)<.02))s.backing+=dt;
      else s.backing=0;
      if(s.backing>3){fault('Backing in','Face the hoop or pass within 3 seconds.');return}
    }else{
      s.heldClose=dist(p[nearest(defend(),a)],a)<=1.02?s.heldClose+dt:0;
      if(s.heldClose>=5){fault('5 seconds','Pass, shoot or dribble when guarded.');return}
    }
    s.dribbling=false;
    if(own())settleSupport(m);
    if(m.request){
      if(s.clearing&&beyond(a))s.clearing=false;
      if(answerCall(true))return;
      if(s.clearing)return ready('Help clear it',clearAdvice());
      if(s.front&&!front(p[id]))return ready('Cross halfway','Run across the middle line, then call again.');
      ready('Pass blocked','Tap Cut to get open. Call when it turns green.');
      s.suggestion='secondary';
      return;
    }
    if(s.clearing&&beyond(a)){
      s.clearing=false;ready('Cleared!',s.red?'Red can shoot now. Keep your arms wide.':'Now attack the basket.');return;
    }
    if(m.reason){ready(...m.reason);return}
    if(m.cutOff===id)
      return ready('Drive stopped!','You stayed in front of '+s.names[s.owner]+'. Watch for a pass.');
    if(m.cutOff>=0&&own())
      return ready('Lane closed',s.names[m.cutOff]+' slid across. Look for a pass or go wide.');
    if(s.red&&s.cover&&!s.clearing){
      const name=s.names[s.assignment];
      if(switchIfHelping())return ready('Good switch!','You guard '+s.names[s.owner]+'. Your teammate has '+name+'.');
      if(s.cutter===s.assignment&&dist(m.from[s.cutter],rim())-dist(p[s.cutter],rim())>1&&
         dist(p[id],rim())>dist(p[s.cutter],rim())+.3){
        return ready('Back cut!',name+' ran behind you. Get back to the hoop!');
      }
      s.cutter=-1;
      if(s.cover==='Deny'&&m.denied&&dist(p[id],rim())>dist(p[s.assignment],rim())+.5)
        return ready('Watch the cut',name+' slipped behind. Get back to the hoop!');
      if(s.cover==='Deny'&&m.denied)
        return ready('Pass covered!','Red dribbled instead. Watch '+name+' and the ball.');
      if((s.cover==='Guard'||s.cover==='Match up')&&s.assignment!==s.owner&&
         dist(m.from[s.assignment],rim())-dist(p[s.assignment],rim())>1.45&&
         dist(p[id],p[s.assignment])<2.5&&dist(p[id],rim())<dist(p[s.assignment],rim())-.3)
        return ready('Good slide!','You stayed between '+name+' and the hoop.');
      if(s.cover==='Protect'&&dist(p[id],protectSpot())<1.1)
        return ready('Ready to help','You’re near the drive. Keep watching '+name+'.');
      if(s.assignment===s.owner&&pressure().i===id&&pressure().level>.36&&dist(p[id],rim())<dist(a,rim())+.1)
        return ready('In front!','You slowed '+name+' down. Keep your arms wide.');
    }
    if(s.heldClose>=2){
      ready('Closely guarded',Math.ceil(5-s.heldClose)+' seconds left. '+(s.pickedUp?'Pass or shoot!':'Dribble, pass or shoot!'));
    }else if(s.laneTime[id]>=2&&s.laneTime[id]<=3&&!s.red)
      ready('Leave the key','Move out of the paint or shoot. Watch the 3 seconds!');
    else ready();
  }
  // The ring, the Pass button and a direct tap all read the same moving
  // defenders. Never aim the automatic pass at a known interception.
  function whitePaths(inbound){
    const next=p.map(copy);
    if(inbound)next[id]=clip(step(p[id],pt(.5,.5),2.25));
    else respond(next,.19);
    separatePaths(next);
    return next;
  }
  function clearPass(){
    const inbound=s.phase==='inbound',next=whitePaths(inbound);
    let safe=white.filter(i=>i!==id&&i!==s.screener&&(!s.front||front(next[i]))&&
      tracePass(i,next,inbound).receiver===i);
    if(s.clearing){
      const outside=safe.filter(i=>beyond(next[i]));
      // A trapped player can relay to White inside. That catch does not
      // clear the ball. The new handler must still take it outside.
      if(outside.length||dribbleLanes().length||s.locked)safe=outside;
    }
    if(full&&!s.front&&!inbound&&(s.back>=3||!s.locked)){
      safe=safe.filter(i=>s.back+tracePass(i,next,false).seconds<8-1e-6);
      const ahead=safe.filter(i=>front(next[i]));
      if(ahead.length)return passChoice(next,ahead);
      if(!s.locked){
        const forward=safe.filter(i=>face(next[i].x)>face(p[id].x));
        if(forward.length)return passChoice(next,forward);
      }
    }
    if(safe.includes(s.outlet))return s.outlet;
    return safe.length?passChoice(next,safe):-1;
  }
  function checkPass(to){
    if(!white.includes(to)){
      riskyTarget=-1;
      say('We’re White!',s.passTarget>=0?'Tap Pass or the green name for '+s.names[s.passTarget]+'.':
        'Tap a white name to choose your teammate.');
      return false;
    }
    if(simple&&!s.locked&&to!==riskyTarget){
      const inbound=s.phase==='inbound';
      const flight=tracePass(to,whitePaths(inbound),inbound);
      if(flight.intercept){
        riskyTarget=to;
        say('Red can steal!',s.passTarget>=0?
          'Tap Pass for '+s.names[s.passTarget]+', or tap '+s.names[to]+' again to risk it.':
          'Look for space, or tap '+s.names[to]+' again to risk it.');
        return false;
      }
    }
    return true;
  }
  // Read each legal passing angle after receivers move and collisions
  // settle. A sprint into the gap after release can still surprise Red.
  function redOutlets(next,inbound=false){
    const seen=next.slice();
    if(!s.guard)seen[id]=step(p[id],next[id],1.25);
    return red.filter(i=>i!==s.owner&&(!s.front||front(next[i]))&&
      (!s.clearing||beyond(next[i]))&&tracePass(i,seen,inbound).receiver===i);
  }
  // Once a pass is committed, a nearby teammate can break towards
  // the lane. Travel is limited by how long the ball is in the air.
  // Only actual ball contact on the new path can change possession.
  function breakOnPass(to,next){
    const a=p[s.owner],b=next[to],length=dist(a,b);
    let best=null;
    for(const j of white){
      if(j===id)continue;
      const t=segment(a,b,p[j]),cross=mix(a,b,t);
      if(t<.3||t>.98)continue;
      const gap=dist(p[j],cross),time=length*t/13-.23;
      if(time<.12||gap<.85||gap>Math.min(1.85,.8+2.9*time))continue;
      if(!best||gap<best.gap)best={j,gap,cross,time};
    }
    // A defender also has to read the release in time. Short, quick
    // passes rarely leave enough warning to leave their own matchup.
    if(!best||(s.passRead??random())>clamp((length-4)*.048+pressure().level*.15,.1,.57))return;
    const {j,cross,time}=best;
    next[j]=clip(step(p[j],cross,Math.min(1.45,2.9*time)));
  }
  function tracePass(to,next,inboundPass){
    const from=s.owner,a=p[from];
    const b=next[to],origin=step(a,b,.36),push=.19;
    const travel=t=>inboundPass?t:push+(1-push)*t;
    let receiver=to,first=1;
    // Sweep the ball against moving arms. Each short segment follows the
    // same eased paths as the animation, including the wind-up. A nearby
    // teammate can catch a ball at chest height before it reaches its target.
    for(const j of all){
      if(j===from||j===to)continue;
      const ally=(j>=n)===s.red;
      if(ally&&(to>=n)!==s.red)continue;
      const radius=ally?.43:j===id&&s.guard?1.08:.82;
      let ball=origin,player=mix(p[j],next[j],ease(travel(0)));
      for(let i=0;i<12&&i/12<first;i++){
        const t=(i+1)/12,point=mix(origin,b,t),moving=mix(p[j],next[j],ease(travel(t)));
        const hit=(i+meet(ball,point,player,moving,radius))/12;
        if(hit<first){first=hit;receiver=j;break}
        ball=point;player=moving;
      }
    }
    // End everyone's movement at contact. A defender reaches for the ball
    // instead of being moved to the intended receiver's position.
    const cut=travel(first),target=mix(origin,b,first),intercept=(receiver>=n)!==s.red;
    return {
      receiver,origin,target,release:Math.min(.52,push/(push+(1-push)*first)),inboundPass,intercept,cut,
      seconds:clamp(.23+dist(a,target)/13,.34,1.45)
    };
  }
  function passing(to,next,inboundPass=false,requested=false){
    if(!all.includes(to)||to===s.owner)return;
    const a=p[s.owner];
    if(inboundPass)next[s.owner]=clip(step(a,pt(.5,.5),2.25));
    if(s.red&&!inboundPass)breakOnPass(to,next);
    separatePaths(next);
    const flight=tracePass(to,next,inboundPass);
    flight.requested=requested;
    flight.openingWing=own()&&openingWing(to);
    if(flight.cut<1)for(const i of all)if(!inboundPass||i!==s.owner)next[i]=mix(p[i],next[i],ease(flight.cut));
    // Even a short deflection ends the throw-in. Leave an entry lane for
    // the thrower when the intended receiver is right on the boundary.
    if(inboundPass){
      if(out(next[s.owner])){
        const entries=[];
        for(let k=0;k<16;k++){
          const q=direction(a,Math.cos(k*Math.PI/8),Math.sin(k*Math.PI/8),1.85);
          if(!out(q)&&!firstBody(s.owner,q))entries.push(q);
        }
        if(entries.length)next[s.owner]=minimum(entries,q=>dist(q,pt(.5,.5)));
      }
      separatePaths(next);
    }
    startMotion('pass',.42+Math.min(.62,dist(a,flight.target)/19),next,flight);
    play('pass');
  }
  function passEnd(m){
    const to=m.receiver,from=s.owner,wasReceiver=s.user===to;
    if(m.inboundPass){
      if(s.apThrow)s.ap=!s.ap;
      s.apThrow=false;s.continuous=false;s.mobileEnd=false;
    }else{
      if(!spend(m.seconds)||!laneCount(m.seconds,m.from))return;
    }
    if(m.fumble){
      restart(s.red,p[to],'Tipped out!',s.names[to]+' touched it last. '+side()+' keeps it.','out',true);return;
    }
    const caughtFacing=p[from].x>p[to].x?1:-1;
    if(m.intercept){
      const denied=s.red&&s.cover==='Deny'&&covered(s.assignment)&&to!==id;
      newBall(to,to===id?'You stole it!':s.names[to]+' stole it!');
      if(denied)s.message='You covered the pass! '+(s.clearing?'Get outside the green line.':s.locked?'Run ahead for a pass.':'Look for a pass ahead.');
      s.facing=caughtFacing;
      if(s.red&&!s.clearing&&s.locked)s.message='Red ball. Get back on defence!';
      return;
    }
    if(s.front&&!front(p[to])){fault('Backcourt','Keep passes on this side of halfway.',p[to]);return}
    const switched=switchIfHelping();
    const denied=s.red&&s.cover==='Deny'&&to!==s.assignment&&covered(s.assignment);
    const gotThrough=s.red&&s.cover==='Deny'&&to===s.assignment;
    // A wing may now be free to slip behind an overplay as the ball
    // swings away. Give the child a beat to recognise and follow the cut.
    if(denied&&s.cutter<0&&random()<.57)readCut(p);
    s.cutPending=denied&&s.cutter===s.assignment&&dist(p[s.cutter],s.cutGoal)>.85;
    if(!s.cutPending)s.cutter=-1;
    const cut=wasReceiver&&dist(s.startSpot,p[to])>1.13&&dist(p[nearest(red,p[to])],p[to])>1.5;
    const forward=cut&&dist(s.startSpot,rim())-dist(p[to],rim())>.8;
    const give=forward&&s.passer===id;
    if(cut){s.personal.opens++;play('star')}
    s.passer=from;s.passCount++;
    if(!s.locked&&!s.red)s.passes++;
    receive(to);s.facing=caughtFacing;play('catch');
    // A cutter can gather straight into a layup on a moving catch. A
    // stationary catch still needs a dribble before taking a running step.
    s.caughtInStride=dist(m.from[to],rim())-dist(p[to],rim())>.3;
    if(full)s.front=front(p[to]);
    if(s.clearing&&beyond(p[to])){
      s.clearing=false;ready('Cleared!',s.red?'Red can shoot now.':'Good pass outside. Now attack!');return;
    }
    if(switched)return ready('Switch!','Stay with '+s.names[s.assignment]+'. Your teammate covers the pass.');
    if(s.cutPending)return ready('Pass covered!',s.names[s.assignment]+' is cutting behind you. Watch the hoop!');
    if(denied&&!s.clearing)return ready('Pass covered!','Red passed to '+s.names[to]+'. Watch '+s.names[s.assignment]+' too.');
    if(gotThrough)return ready('Pass got through',s.names[to]+' got open. Get between the ball and the hoop.');
    if(give){ready('Give and go!','You cut towards the hoop and got the pass back!');return}
    if(m.newAngle&&wasReceiver){ready('New angle!',s.names[from]+' took a dribble to get the pass to you.');return}
    if(forward){ready('Great cut!','You ran into space. Shoot or find a teammate.');return}
    if(m.backPass&&wasReceiver){
      return ready('Pass back',full&&!s.front?'Move '+arrow()+' across halfway. Next time, run ahead first.':
        'Next time, cut towards the hoop before you call.');
    }
    if(cut){ready('Found space!',full&&!s.front?'Go '+arrow()+' across halfway.':'Look for a teammate closer to the hoop.');return}
    if(m.requested&&wasReceiver){ready('Good call!',s.names[from]+' passed to you. Look for a shot or a pass.');return}
    ready();
    if(m.openingWing&&help()&&!giveRoom()&&dist(p[to],rim())>3.5)cutForReturn();
  }
  function setFree(i,count,keep){
    const order=attack().filter(j=>j!==i);
    const x=1-5.97/L;
    p[i]=spot(x,.5);
    order.forEach((j,k)=>p[j]=k<2?spot(1-3.66/L,k?.701:.299):spot(full?.586:.139,k===2?.24:.76));
    defend().forEach((j,k)=>p[j]=k<2?spot(1-2.12/L,k?.70:.30):k===2?spot(1-5.09/L,.293):
      spot(.675,k===3?.174:.826));
    receive(i);pair();s.front=full;s.clearing=false;
    s.free={i,left:count,keep};freeReady();
  }
  function freeReady(){
    rest('free','Free throw · '+s.free.left+' left',own()?'Tap Free shot. Each one is worth 1 point.':
      s.names[s.owner]+' shoots from the line. Watch for a rebound.');
  }
  function recordFoul(j){
    const t=+(j>=n);s.teamFouls[t]++;s.fouls[j]++;
    if(full&&s.fouls[j]===5){
      const num=++s.bench[t];
      s.sub=s.names[j]+' has 5 fouls. ';
      s.names[j]=(t?['Pip','Cal','Liv','Sid','Bea','Eve','Dan']:['Ali','Kit','Max','Jin','Ari','Ada','Lou'])[num-1];
      if(num>7)s.names[j]='Sub '+num;
      s.numbers[j]=11+num;s.fouls[j]=0;
      s.sub+=s.names[j]+' comes in.';
    }
    return s.teamFouls[t];
  }
  function foul(j,victim,kind,points=0,made=false){
    const attackFoul=(j>=n)===s.red;
    const name=s.names[j],total=recordFoul(j);
    s.lastCall=kind;play('retry');
    const bonus=total>=(full?5:7);
    let count=points?(made?1:points):0;
    if(bonus&&(!points||!full))count=2;
    if(attackFoul){
      restart(!s.red,p[j],kind,name+' ran into a set defender. '+other()+' ball.');
    }else if(count){
      setFree(victim,count,!full&&total>=10);
      say(kind,(made?'Basket counts! ':'')+name+' fouled. '+count+' free throw'+(count>1?'s':'')+(s.free.keep?' and the ball.':'.'));
    }else{
      restart(s.red,p[victim],kind,name+' made contact. '+side()+' keeps the ball.','foul');
    }
    if(s.sub){say('Substitution',s.sub);s.sub=null}
  }
  // Width is the green fraction of the track. Speed is seconds per sweep,
  // kept in the same units as saved games. Each attempt has a steady pace.
  function shotMeter(d,pressure,free){
    if(free)return {width:.48,speed:1.8};
    const range=Math.min(d,8);
    if(s.red){
      // A finish at the rim comes up quickly. Being in front of the shooter
      // gives the defender more time to put a hand up.
      return {width:Math.max(.15,.09+pressure*.225+range*.015),speed:1.53+range*.04};
    }
    const open=clamp(.91-.089*d,.14,.82);
    const width=Math.max(.105,open*(1-.64*pressure));
    // Pressure rushes the release. Keep at least 220 ms of green on the
    // hardest shots without a sudden slowdown at a particular width.
    const speed=Math.max(1.64+range*.025-pressure*.16,.22/width);
    return {width,speed};
  }
  function shotSetup(next,free,finish){
    // Split the paths at release. A late rebounder can't contest from their
    // future position. On a layup the last part of the stride is airborne.
    const atRelease=p.map(copy);
    if(finish)atRelease[s.owner]=mix(p[s.owner],finish,.78);
    if(s.red&&!free)atRelease[id]=step(p[id],next[id],1.65);
    separatePaths(atRelease);
    const point=atRelease[s.owner],d=dist(point,rim());
    const {i,level}=pressure(point,atRelease);
    const contest=free?0:level;
    return {atRelease,d,i,contest,...shotMeter(d,contest,free)};
  }
  function shoot(next,free=false){
    if(!free&&s.clearing){fault('Clear first','Take the ball outside the arc first.');return}
    const finish=!free&&layupStep();
    if(finish)next[s.owner]=finish;
    const {atRelease,d,i,contest,width,speed}=shotSetup(next,free,finish);
    const value=free?1:(full?2:1)+Number(beyond(p[s.owner]));
    s.mark=free?-1:i;s.contested=contest>.26;
    const boxing=s.red&&!free&&s.cover==='Box out';
    s.shot={free,value,layup:!!finish,seconds:.7+clamp(d/16,0,.71),boxing,d,contest};
    // Red free throws and completely open baskets have no reachable defender.
    if(timed&&(own()||s.red&&contest>0)){
      s.phase='aim';s.age=0;
      s.aim={atRelease,next,width,value:0,speed};
      const tight=contest>.42;
      if(s.red)say('Stop '+s.names[s.owner]+'!','Tap when the line hits green. '+(i===id?'Hands up!':s.names[i]+' can help!'));
      else{
        const kind=free?'Free throw':finish?(tight?'Tough layup':'Layup'):
          tight?'Guarded shot':d>=6?'Long shot':d<=2.8?'Close shot':'Open shot';
        say(kind,'Tap again when the white line is in green.');
      }
      return;
    }
    launch(next,atRelease);
  }
  function releaseShot(){
    const {next,atRelease,width,value,speed}=s.aim;
    // A tap on the right is early when the line is coming back to the left.
    const early=(value<.5)===(s.age/speed%2<1);
    s.shot.timing={width,value,early,good:Math.abs(value-.5)<=width/2};
    s.aim=null;
    launch(next,atRelease);
  }
  function launch(next,atRelease){
    const {free,value,boxing,layup,d,contest,timing}=s.shot;
    const i=s.mark,good=timing?.good;
    // Green rewards the child's timing. A late or early hand still leaves
    // Red to make the actual shot, including the difficulty of a long try.
    const chance=free?.754:clamp(.975-d*.071-contest*(timing?.12:.36)+(s.passCount?.053:0)+(own()?.056:0),.018,.975);
    s.made=timing?(s.red?!good&&random()<chance:good):random()<chance;
    if(timing&&s.red)s.contested=true;
    const contact=!free&&!(s.red&&good)&&(!full||s.front||s.time<=2||s.shotClock<=2)&&
      dist(atRelease[i],atRelease[s.owner])<1.86&&!(i===id&&s.guard)&&random()<.065;
    const challenged=s.red&&!free&&(timing?good:s.guard&&i===id&&s.contested);
    s.shot.contact=contact?i:-1;s.shot.challenged=challenged;
    for(const j of all)if(j!==s.owner&&j!==id&&(!free||s.free.left===1&&!s.free.keep)){
      const offset=spot(1-(2.05+(j%3)*.72)/L,.5+(j%2?.122:-.122));
      next[j]=clip(step(next[j],offset,1.24));
    }
    spread(next);
    if(timing&&!good)say(timing.early?'Too early!':'Too late!',s.red?'Time your hands with the shot. Watch the rim!':
      contest>.42?'Pass to an open teammate for more green.':'Try to stop the line inside the green bar.');
    else if(challenged)say('Hands up!',s.names[i]+' made that shot harder. Watch for the rebound!');
    else if(boxing)say('Box out!','Keep '+s.names[s.assignment]+' behind you. Watch the ball!');
    else if(layup)say('Layup!',s.names[s.owner]+' jumps off one foot and reaches for the hoop!');
    else if(timed&&s.red&&!free)say('Red is open!', 'Stay close to get a hand up next time.');
    else say(free?'Free throw':value+'-point shot',free?'One point from the line.':s.names[s.owner]+' shoots! Watch the rim.');
    const release=layup?.47:.3245;
    startMotion('shot',layup?1.14:.96+Math.min(.44,d*.045),next,{atRelease,release,layup});
    play('shoot');
  }
  function rimResult(){
    const shot=s.shot;
    if(!shot.free)gameTime(shot.seconds);
    if(s.made){
      const key=s.red?'them':'us';s[key]+=shot.value;
      if(own())s.personal.points+=shot.value;
      const teamAssist=!s.locked&&!s.red&&!shot.free&&s.passer>=0&&s.hold<2;
      if(teamAssist)s.assists++;
      const assist=!shot.free&&help()&&s.passer===id;
      if(assist)s.personal.assists++;
      s.banner=assist?'Your assist! +'+shot.value:side()+' +'+shot.value;
      say(side()+' scores!',teamAssist?s.names[s.passer]+' set up '+s.names[s.owner]+' for the basket!':s.red?'Take a breath. Stick together!':
        assist?'Your pass helped '+s.names[s.owner]+' score!':own()?'You scored for your team!':'High five, '+s.names[s.owner]+'!');
      play('swish');play('score');startMotion('basket',1.5);
    }else{play('rim');settleShot()}
  }
  function settleShot(){
    const shot=s.shot;
    if(won()){finish();return}
    if(shot.contact>=0){foul(shot.contact,s.owner,'Shooting foul',shot.value,s.made);return}
    if(shot.free){
      if(--s.free.left>0){freeReady();return}
      if(s.free.keep&&!atHorn()){check(s.red,undefined,12,'Team foul 10+','Two free throws and the ball.');return}
    }
    if(horn())return;
    if(s.made){afterBasket();return}
    const drop=spot(1-(1.94+random()*2.6)/L,.5+(random()-.5)*.306);
    // A seal only counts if the defender actually got inside and the
    // opponent must go around them to reach the rebound.
    const runner=p[s.assignment];
    shot.sealed=shot.boxing&&dist(runner,p[id])<2.15&&dist(p[id],rim())<dist(runner,rim())&&
      dist(p[id],mix(runner,drop,segment(runner,drop,p[id])))<1.12&&segment(runner,drop,p[id])>.05;
    const rank=i=>dist(p[i],drop)+(i===s.owner?.85:0)+
      (shot.sealed?(i===s.assignment?1.05:i===id?-.42:0):0);
    s.rebounder=minimum(all,rank);
    const next=p.map(copy);
    next[s.rebounder]=drop;
    say('Rebound!','Watch who catches the miss.');
    startMotion('gather',.66,next,{receiver:s.rebounder});
  }
  function rebound(){
    const i=s.rebounder,challenged=s.shot.challenged,boxed=s.shot.sealed;
    if(!s.shot.free)gameTime(.47);
    if(horn())return;
    if(!s.locked&&i<n)s.boards++;
    if((i>=n)!==s.red){
      if((challenged||boxed)&&i!==id)s.personal.stops++;
      newBall(i,boxed?'Great box out!':challenged?'Good stop!':'Defensive rebound');
      if(boxed)s.message='You kept Red out. '+(i===id?'You':s.names[i])+' got the ball! '+
        (s.clearing?'Clear the arc.':'Go '+arrow()+'!');
      if(challenged)s.message='Good stop! '+(i===id?'You':s.names[i])+' got the rebound. '+
        (s.clearing?'Clear the arc.':'Go '+arrow()+'!');
    }
    else{
      possession(i,full?14:12);s.clearing=false;
      ready('Offensive rebound',full?'Same team. A fresh 14 seconds to shoot.':'Same team. Shoot again without clearing!');
    }
  }
  function throwIn(action,dx,dy){
    const next=p.map(copy);
    if(own()&&action==='open'){
      if(s.continuous)gameTime(1);
      if(horn())return;
      if(++s.inWait>=5){fault('5 seconds','Release your throw-in sooner.');return}
      for(const i of white)if(i!==id){
        const q=clip(step(p[i],teammateGoal(i,p[id]),2.1));
        if(!s.front||front(q))next[i]=q;
      }
      startMotion('inbound',.55,next);return;
    }
    if(own()&&action==='centre'){
      if(s.continuous)gameTime(1);
      if(horn())return;
      if(++s.inWait>=5){fault('5 seconds','Release your throw-in sooner.');return}
      say('Throw it in',(5-s.inWait)+' seconds left. Pass from behind the line.');return;
    }
    if(s.continuous){gameTime(1.25);if(horn())return}
    if(s.red){
      if(action==='move')next[id]=clip(direction(p[id],dx,dy,2.75));
      else if(action==='secondary')next[id]=clip(step(p[id],matchup(),3));
      else s.guard=true;
      const hit=firstBody(id,next[id]);
      if(hit)next[id]=mix(p[id],next[id],hit.at);
      const outlets=redOutlets(next,true);
      if(outlets.length)return passing(passChoice(next,outlets),next,true);
      // The thrower stays outside while teammates try to shake free.
      if(++s.inWait>=5){fault('5 seconds','White covered all the passes.');return}
      for(const i of red)if(i!==s.owner){
        const q=teammateGoal(i,p[s.owner]);
        next[i]=clip(step(p[i],q,2.1));
        if(s.front&&!front(next[i]))next[i]=copy(p[i]);
      }
      startMotion('inbound',.55,next);return;
    }
    passing(action==='pass'?dx:own()?s.passTarget:passChoice(next),next,true);
  }
  function turn(action,dx,dy){
    const next=p.map(copy),a=p[s.owner];
    if(!s.cutPending)s.cutter=-1;
    const m={seconds:1,dribble:false};
    let hit;
    if(own()){
      if(action==='primary'){shoot(next);return}
      if(action==='open'){
        respond(next,.8,true);
        s.dribbling=m.dribble=s.bounces>0&&!s.pickedUp;
        startMotion('play',.65,next,m);return;
      }
      if(action==='pass'||action==='secondary'){
        const to=action==='pass'?dx:s.passTarget;
        respond(next,.19);
        passing(to,next);return;
      }
      if(action==='move'){
        if(s.pickedUp){fault('Double dribble','Once you stop, pass or shoot.');return}
        if(s.screener>=0&&dx===s.screenDir[0]&&dy===s.screenDir[1])m.usedScreen=s.screener;
        next[id]=direction(a,dx,dy,dribbleStep);
        if(out(next[id])){
          const q=next[id];next[id]=pt(clamp(q.x),clamp(q.y));
          m.fault=['Out of bounds','Stay inside the lines.'];
        }
        m.dribble=true;
      }else if(s.bounces&&!s.pickedUp){
        s.pickedUp=true;m.reason=['Dribble ended','Keep one foot still. Now pass or shoot.'];
      }
    }else{
      if(action==='move')next[id]=clip(direction(p[id],dx,dy,full?3.65:2.52));
      else if(action==='primary'){
        if(help()){
          if(answerCall())return;
          s.callTime=1;
          m.request=true;
        }
        else{s.guard=true;s.cover='Guard';next[id]=clip(step(p[id],matchup(),1.93))}
      }else if(action==='secondary'){
        if(s.red){s.cover='Match up';next[id]=clip(step(p[id],matchup(),3.1))}
        else next[id]=cutSpot();
      }else if(action==='centre'&&s.red){
        s.cover=defenceJob();
        if(s.cover==='Steal'){
          const roll=random();
          const reach=dist(p[id],a);
          if(roll<clamp(.52-.21*reach,.18,.33)){newBall(id,'Clean steal!');return}
          if(roll>.41&&roll<.53){held(a);return}
          if(roll>.76){foul(id,s.owner,'Reaching foul');return}
          m.reason=['Missed reach','Red kept the ball. Get back in front!'];
        }else{
          s.guard=s.cover!=='Box out';
          const target=defenceTarget(s.cover);
          next[id]=clip(step(p[id],target,full?3.65:2.52));
        }
      }
      hit=firstBody(id,next[id]);
      if(hit)next[id]=mix(p[id],next[id],hit.at);
      s.cutPending=false;
      const urgent=s.shotClock<=1.55||s.time!==null&&s.time<=1.55;
      let ai;
      if(s.red){
        if(s.cover==='Deny'){
          m.denied=covered(s.assignment,next[id]);
          readCut(next);
        }
        const receiving=next.slice();
        respond(receiving,.24);
        separatePaths(receiving);
        const options=redOutlets(receiving);
        const open=options.filter(i=>openTo(i,receiving));
        ai=plan(receiving,open.length?open:options);
        if(ai.pass!=null){passing(ai.pass,receiving);return}
      }else ai=m.request&&!urgent?{go:passingAngle()}:plan(next);
      if(ai.shot){shoot(next);return}
      if(ai.pass!=null){
        const receiving=next.slice();
        respond(receiving,.24);
        // Contact can stop a cutter just short of halfway. Check the
        // actual catch position before a teammate commits to the pass.
        if(s.front)separatePaths(receiving);
        if(!s.front||front(receiving[ai.pass])){passing(ai.pass,receiving);return}
        ai.go=rim();
      }
      if(m.request)say('You called!',s.names[s.owner]+' is looking for a way to pass.');
      next[s.owner]=drive(ai.go);
      if(full&&s.front&&face(next[s.owner].x)<=.5)next[s.owner].x=face(.54);
      m.dribble=true;
    }
    if(own()&&(hit=firstBody(id,next[id]))){
      const j=hit.who,def=p[j],b=next[id],origin=p[id];
      const gap=dist(def,mix(origin,b,segment(origin,b,def)));
      next[id]=mix(origin,b,hit.at);
      delete m.fault;
      if(j>=n&&gap<.5&&dist(a,def)>1.32&&dist(def,rim())<dist(a,rim())){
        m.contact=[id,j,'Charging'];
      }else{
        m.reason=[j>=n?'Lane blocked':'Teammate ahead','Go around '+s.names[j]+' or pass to an open teammate.'];
      }
    }else if(hit&&!s.red){
      m.reason=['Find space',s.names[hit.who]+' blocked that path. Tap Cut to try another.'];
    }
    if(m.dribble&&!m.fault){
      const b=next[s.owner];
      if(s.red&&action==='move'&&dist(next[id],b)<.7&&dist(p[id],a)>2.25){
        m.contact=[id,s.owner,'Blocking foul'];
      }
      s.facing=Math.sign(next[s.owner].x-a.x)||s.facing;
    }
    reactToMove(next,m,hit);
    s.dribbling=m.dribble;
    startMotion('play',.65,next,m);
  }
  function reactToMove(next,m,hit){
    const plant=m.dribble&&(!own()||!hit)&&!m.fault&&!m.contact&&cutOffDrive(next,m);
    respond(next,1,own()&&!m.dribble);
    if(plant)next[m.cutOff]=plant;
    // The player who stopped a drive holds their position for this beat.
    if(hit&&own())next[hit.who]=copy(p[hit.who]);
    if(own()&&s.screener<0&&!(s.roller>=0&&!hit))helpHandler(next,m,hit);
  }
  const crossesHalfway=(dx,dy)=>!front(direction(p[id],dx,dy,dribbleStep));
  function choices(){
    let primary='',secondary='',centre='',move='',finish;
    switch(s.phase){
      case 'aim':primary=s.red?'Hands up':s.shot.layup?'Layup':'Shoot';break;
      case 'coin':primary='Heads';secondary='Tails';break;
      case 'choose':primary='First';secondary='Overtime';break;
      case 'tip':primary='Jump';break;
      case 'checkReady':primary='Check';break;
      case 'quarter':primary='Start';break;
      case 'free':primary=own()?'Free shot':'Watch';break;
      case 'inbound':
        if(own()){secondary='Pass';centre='Wait'}
        else{primary='Guard';secondary='Match up';move='Move'}
        break;
      case 'play':
        move=own()?'Dribble':'Move';
        if(own()){
          finish=layupStep();
          primary=simple&&s.clearing?'':finish?'Layup':'Shoot';
          secondary='Pass';centre=s.bounces&&!s.pickedUp?'Stop':'Wait';
        }else if(help()){
          primary='Call';secondary='Cut';centre='Stay';
        }else{
          primary='Guard';secondary='Match up';centre=s.motion?'':defenceJob();
        }
        break;
      default:primary='Next';
    }
    const lanes=simple?dribbleLanes():[];
    const dribble=lanes.length?'Dribble':'';
    if(simple&&own())centre='';
    if(simple&&own()&&s.passTarget<0&&secondary==='Pass'&&!primary&&!dribble)secondary='Get open';
    const aim=Array.isArray(s.suggestion)?s.suggestion:null;
    const points=s.phase==='play'&&(primary==='Shoot'||primary==='Layup')?(full?2:1)+Number(beyond(p[id])):0;
    const shotWidth=timed&&!s.motion&&(points||primary==='Free shot')?
      shotSetup(p,s.phase==='free',finish).width:0;
    return {primary,secondary,centre,dribble,move,simple,lanes,points,shotWidth,enabled:!s.motion&&s.phase!=='end',
      backcourt:full&&s.front&&own()&&!s.pickedUp&&move&&!s.motion?crossesHalfway:null,
      hint:simple?null:aim,primaryHint:s.suggestion==='primary'||s.passReady&&!s.suggestion,
      secondaryHint:s.suggestion==='secondary'||!!(simple&&help()&&aim),centreHint:s.suggestion==='centre',
      dribbleHint:!!(dribble&&(aim||s.suggestion==='dribble'))};
  }
  // Resolve one decision on a private copy. This uses the same cuts,
  // screens, contacts and shot footwork as choose(), without advancing
  // the match, rolling a steal or revealing a shot result.
  function defencePreview(action){
    if(!s.red||s.motion||s.phase!=='play'&&s.phase!=='inbound'||
       !['primary','secondary','centre'].includes(action))return null;
    const job=choices()[action];
    if(!job)return null;
    const opponent=job==='Steal'||job==='Help'?s.owner:s.assignment;
    const route={job,opponent,assignment:s.assignment,b:copy(p[id])};
    // A reach is made from the current stance. Winning or losing the
    // ball depends on the actual attempt, not on holding the button.
    if(job==='Steal')return route;
    const trial=typeof structuredClone==='function'?structuredClone(s):JSON.parse(JSON.stringify(s));
    const game=window.createStepGame(n,player,trial,null,()=>1,short);
    game.choose(action);
    const motion=trial.motion;
    if(motion){
      route.b=motion.to[id];
      route.positions=motion.to;
      route.carrier=motion.receiver>=0?motion.receiver:s.owner;
      route.follow=job==='Deny'&&dist(p[opponent],motion.to[opponent])>1&&
        !covered(opponent,route.b);
    }
    return route;
  }
  function switchDefender(i){
    if(s.locked||!s.red||i===id||!white.includes(i)||
       !['play','checkReady','inbound','free'].includes(s.phase))return;
    control(i);
    s.guardHeld=false;
    clearHint();
    play('tap');
    if(s.phase==='play')advise();
    else if(s.phase==='checkReady')say('Check-ball',checkTip());
    else if(s.phase==='inbound')say('Guard '+s.names[s.assignment],'Cover the throw-in. Tap Guard or Match up.');
    suggestAction();
  }
  function choose(action,dx=0,dy=0){
    if(s.phase==='aim'){
      if(action==='primary')releaseShot();
      return;
    }
    const c=choices();
    if(!c.enabled)return;
    // Selecting a shirt is not a play. Leave the ball, feet and clocks alone.
    if(action==='switch')return switchDefender(dx);
    if(action==='secondary'&&own()&&c.secondary==='Pass'&&s.passTarget<0){
      riskyTarget=-1;
      const back=s.front&&!white.some(i=>i!==id&&front(p[i]));
      s.suggestion=c.dribble?'dribble':'primary';
      say(back?'Backcourt risk':'No clear pass',back?
        'Let White cross halfway. Try '+(c.dribble?'Dribble':'Shoot')+'.':
        c.dribble?'Dribble into space. Look for a green ring.':'Look at the hoop. Try a shot!');
      return;
    }
    if(action==='dribble'){
      const lane=dx||dy?c.lanes.find(d=>d.dx===dx&&d.dy===dy):c.lanes[0];
      if(!lane)return;
      dx=lane.dx;dy=lane.dy;action='move';
    }else if(simple&&action==='secondary'&&help()&&Array.isArray(s.suggestion)){
      // A cut can also leave the key or clear the arc.
      [dx,dy]=s.suggestion;action='move';
    }
    if(action==='pass'){
      if(!own()||!['play','inbound'].includes(s.phase)||!all.includes(dx)||dx===id||!checkPass(dx))return;
    }else if(!['move','primary','secondary','centre'].includes(action)||!c[action])return;
    if(action==='secondary'&&c.secondary==='Get open')action='open';
    if(action==='move'&&!(dx||dy))return;
    clearHint();s.turn++;s.lastCall='';play('tap');
    switch(s.phase){
      case 'tip':{
        const winner=random()<.57?id:n;
        s.owner=winner;
        startMotion('jump',1.29,null,{receiver:winner,jumpers:s.jumpers});break;
      }
      case 'coin':
        s.toss=random()<.5?'Heads':'Tails';
        s.wonToss=(s.toss==='Heads')===(action==='primary');
        startMotion('flip',.88);break;
      case 'choose':toss(action!=='primary');break;
      case 'checkReady':startMotion('check',.76,null,{receiver:s.owner});break;
      case 'quarter':nextPeriod();break;
      case 'inbound':throwIn(action,dx,dy);break;
      case 'free':shoot(p.map(copy),true);break;
      case 'play':turn(action,dx,dy);break;
    }
    suggestAction();
  }
  function advance(dt){
    s.t+=dt;
    if(s.phase==='aim'){
      s.age+=dt;
      const sweep=s.age/s.aim.speed%2;
      s.aim.value=sweep>1?2-sweep:sweep;
      return;
    }
    if(!s.motion)return;
    const m=s.motion,last=s.age/m.duration;
    s.age+=dt;const k=clamp(s.age/m.duration);
    if(m.dribble){
      if(last<.5&&k>=.5)play('bounce');
      s.bouncePhase=k;
    }
    const f=m.inboundPass?clamp((k-m.release)/(1-m.release)):k;
    const progress=m.cut>0?ease(f*m.cut)/ease(m.cut):ease(f);
    if(m.atRelease){
      const before=k<m.release;
      const a=before?m.from:m.atRelease,b=before?m.atRelease:m.to;
      // All bodies share the same eased path through take-off and landing.
      const end=m.layup?.71:1;
      const t=before?k/m.release:clamp((k-m.release)/(end-m.release));
      const step=m.layup?(before?t*(1.24-.24*t):t*(2-t)):ease(t);
      for(const i of all)p[i]=mix(a[i],b[i],step);
    }else for(const i of all)p[i]=mix(m.from[i],m.to[i],progress);
    if(k<1)return;
    s.motion=null;s.v=all.map(zero);s.guard=false;s.callTime=0;
    switch(m.kind){
      case 'jump':
        possession(m.receiver);gameTime(.53);s.ap=!s.red;play('catch');
        ready(side()+' wins the tip',own()?(simple?'Tap Dribble or Pass to get across halfway.':'Tap an arrow below to dribble or pass ahead.'):
          s.locked?'Watch the player with the shield. Protect your hoop!':'Guard the shield. Tap a white shirt to switch.');break;
      case 'flip':
        if(s.wonToss)rest('choose',s.toss+' · You win!','Start now or go first if the game ends in a tie?');
        else toss(true);
        break;
      case 'check':play('catch');ready();break;
      case 'inbound':rest('inbound',s.red?'Good coverage!':'Find a teammate',(5-s.inWait)+' seconds left for '+side()+' to pass in.');break;
      case 'play':moveEnd(m);break;
      case 'pass':passEnd(m);break;
      case 'shot':rimResult();break;
      case 'basket':settleShot();break;
      case 'gather':rebound();break;
    }
    suggestAction();
  }
  if(!saved)begin();
  // Migrate a paused post-basket restart from the old under-hoop rule.
  else if(!full&&s.protected){
    delete s.protected;
    if(!s.motion&&s.phase==='play'&&s.mode==='Clear the arc'&&!s.bounces){
      team(!s.red);afterBasket();
    }
  }
  if(saved&&s.red&&!s.locked&&s.phase==='play'&&!s.motion)s.passRead??=random();
  if(saved&&s.red&&s.phase==='play'&&!s.motion&&s.showLane===undefined){
    // Revalidate an older save's highlighted button against today's play.
    clearHint();if(!s.clearing)guardAdvice(true);
  }
  if(saved&&own()&&!s.motion&&['play','inbound'].includes(s.phase)){
    const previous=s.passTarget;
    s.passTarget=clearPass();
    if(previous!==s.passTarget||s.mode==='Red can steal!'){
      clearHint();
      if(s.phase==='play')advise();
      else say('White throw-in',s.passTarget>=0?'Tap Pass to find '+s.names[s.passTarget]+'.':'Tap Get open for a cut.');
    }
  }
  if(saved&&help()&&!s.motion&&s.phase==='play'){
    s.passReady=!!callLane();
    if(runAhead()&&s.suggestion!=='secondary'){
      s.suggestion='secondary';advise();
    }else if(!runAhead()&&giveRoom()&&s.suggestion!=='centre')spaceTip();
  }
  return {state:s,choose,choices,defencePreview,advance,hint:coach,period,clockLabel,setAdvanced,setTiming:enabled=>{timed=enabled}};
};
