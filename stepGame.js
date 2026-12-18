// Decision basketball. Positions are fractions of the court. All rules,
// spacing and travel distances are calculated in metres and game seconds.
// Only committed plays spend time. An animation is a serialisable transition
// between two choices, so thinking, reading a tip and pausing are always safe.
window.createStepGame=function(n,id,saved,play,random,short){
  'use strict';
  play=play||(()=>{});random=random||Math.random;
  const full=n===5,L=full?28:11,W=15,limit=full?24:12;
  const all=Array.from({length:2*n},(_,i)=>i),white=all.slice(0,n),red=all.slice(n);
  const pt=(x,y)=>({x,y}),copy=q=>pt(q.x,q.y),zero=()=>pt(0,0);
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const dist=(a,b)=>Math.hypot((a.x-b.x)*L,(a.y-b.y)*W);
  const mix=(a,b,k)=>pt(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k);
  const step=(a,b,m)=>mix(a,b,Math.min(1,m/(dist(a,b)||.01)));
  const clip=a=>pt(clamp(a.x,.53/L,1-.53/L),clamp(a.y,.064,.936));
  const out=a=>a.x<=0||a.y<=0||a.x>=1||a.y>=1;
  const segment=(a,b,q)=>{
    const dx=(b.x-a.x)*L,dy=(b.y-a.y)*W;
    return clamp(((q.x-a.x)*L*dx+(q.y-a.y)*W*dy)/(dx*dx+dy*dy||1));
  };
  const s=saved||{
    n,version:1,full,short:!!short,live:true,steps:true,locked:true,player:id,user:id,
    names:['Kai','Maya','Leo','Zoe','Ben'].slice(0,n).concat(['Sam','Ivy','Jay','Mia','Noah'].slice(0,n)),
    numbers:[],t:0,age:0,turn:0,owner:id,red:false,right:true,p:all.map(zero),v:all.map(zero),
    us:0,them:0,period:1,time:short?(full?60:120):600,shotClock:limit,back:0,front:false,clearing:false,
    ap:null,otFirst:null,teamFouls:[0,0],fouls:all.map(()=>0),bench:[0,0],
    personal:{points:0,assists:0,opens:0,stops:0},violations:0,
    message:'',mode:'',phase:'',banner:'',guide:null,hintKid:-1,mark:-1,learned:[],motion:null
  };
  const p=s.p;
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
  function clearHint(){s.guide=null;s.hintKid=-1;s.suggestion=null}
  function rest(phase,mode,message){
    s.phase=phase;s.motion=null;s.age=0;s.banner='';s.v=all.map(zero);
    s.guard=false;s.callTime=0;s.mark=-1;s.contested=false;
    clearHint();
    if(mode)say(mode,message);
    s.passReady=phase==='play'&&help()&&openTo(s.user);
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
    s.assignment=s.red?s.matchups.indexOf(s.user):-1;
    s.slots=[s.owner,...attack().filter(i=>i!==s.owner).sort((a,b)=>p[a].y-p[b].y)];
  }
  function receive(i){
    s.owner=i;s.bounces=0;s.pickedUp=s.dribbling=false;s.bouncePhase=0;
    s.hold=0;s.heldClose=0;s.ask=0;s.facing=s.right?1:-1;
    s.startSpot=copy(p[s.user]);s.passReady=false;s.backing=0;
  }
  function possession(i,seconds=limit){
    team(i>=n);receive(i);pair();
    s.shotClock=seconds;s.back=0;s.front=full&&front(p[i]);
    s.clearing=!full&&!beyond(p[i]);s.protected=false;
    s.passer=-1;s.passCount=0;s.laneTime=all.map(()=>0);
    s.mobileEnd=false;s.apThrow=false;s.inWait=0;s.continuous=false;
    s.free=null;s.shot=null;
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
  function check(isRed,first,seconds=12,reason='Check-ball',message){
    team(isRed);
    const i=first??(isRed?n:id);
    s.checker=defend().find(j=>j!==id)??defend()[0];
    place(attack(),i,[[.167,.50],[.39,.122],[.39,.878]]);
    place(defend(),s.checker,[[.269,.50],[.615,.209],[.615,.791]]);
    possession(i,seconds);s.clearing=false;
    rest('checkReady',reason,message||'The defender gives '+side()+' the ball beyond the arc.');
  }
  function toss(redFirst){
    s.otFirst=!redFirst;
    check(redFirst,undefined,12,s.toss+' · '+sideFor(redFirst)+' first',
      (s.wonToss?'You chose. ':'Red won the toss. ')+sideFor(!redFirst)+' starts if we tie. Tap Check.');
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
    const i=r?n+(s.turn%n):id;
    const start=after?spot(-.019,.64):centre?pt(.5,1.035):lineAt(q);
    const base=after?0:centre?.43:clamp(face(start.x)-.17,.02,.63);
    const near=start.y>.5?.69:.31;
    const target=after?[[.136,.695],[.245,.23],[.48,.373],[.57,.79]]:
      [[base+.103,near],[base+.29,1-near],[base+.35,.83],[base+.018,.19]];
    place(attack(),i,[[face(start.x),start.y],...target]);
    place(defend(),defend()[0],after?[[.279,.70],[.388,.18],[.565,.38],[.665,.784],[.439,.547]]:
      [[base+.176,near],[base+.35,1-near],[base+.32,.61],[base+.235,.178],[base+.066,.49]]);
    const advanced=!centre&&front(start);
    if(advanced)for(const j of attack())if(j!==i&&face(p[j].x)<.53)p[j].x=face(.54);
    const seconds=keepClock?old:advanced?(reason==='foul'?Math.max(14,old):14):24;
    possession(i,seconds);s.front=advanced;
    if(keepClock)s.back=back;
    s.mobileEnd=after;s.continuous=after&&!late();
    s.apThrow=centre||reason==='held';
    rest('inbound',mode||side()+' throw-in',message||(r?
      'Red throws in. Cover a pass. Tap Guard or choose a direction.':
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
    restart(r,q,'Held ball',full?'Use the arrow. '+sideFor(r)+' throws in.':'Defence gets the check-ball.','held',r===s.red);
  }
  function afterBasket(){
    const next=!s.red;
    if(full){
      inbound(next,'score',null,'Endline throw-in',next?
        'Red throws in from behind the line. Get back!':'Pass from behind your basket. Tap a white shirt.');
    }else{
      team(next);
      const i=next?n+(s.turn%n):id;
      place(attack(),i,[[.854,.5],[.304,.147],[.24,.836]]);
      place(defend(),defend()[0],[[.59,.5],[.497,.228],[.475,.789]]);
      possession(i);s.protected=true;s.clearing=true;
      rest('play','Clear the arc',next?'Red starts under the hoop. Give them room to clear.':
        'Start under the hoop. Pass or dribble outside the arc.');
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
      inbound(s.ap,'period',null,period()+' · '+sideFor(s.ap),'Throw in from halfway. The arrow switches after the pass.');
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
    const from=p.map(copy);
    s.motion={kind,duration,from,to:to||from,receiver:-1,...extra};
    s.v=s.motion.to.map((a,i)=>pt((a.x-p[i].x)/duration,(a.y-p[i].y)/duration));
  }
  function lane(i,points=p){
    const a=points[s.owner],b=points[i],length=dist(a,b);
    let gap=99,block=-1;
    for(const j of defend()){
      const k=segment(a,b,points[j]);
      if(k<.07||k>.985)continue;
      const reach=dist(mix(a,b,k),points[j])-(j===s.user&&s.guard?.56:0);
      if(reach<gap){gap=reach;block=j}
    }
    return {gap,block,length,room:dist(b,points[nearest(defend(),b,points)])};
  }
  function openTo(i,points=p){
    const r=lane(i,points);
    return r.gap>1.02&&r.room>1.45&&r.length>1.15&&r.length<15.5&&
      (!s.clearing||beyond(points[i]))&&(!s.front||front(points[i]));
  }
  function passChoice(points=p){
    const orig=points[s.owner],hoop=rim();
    const weight=i=>{
      const r=lane(i,points),q=points[i];
      const gain=dist(orig,hoop)-dist(q,hoop);
      return 1.25*Math.min(3.2,r.room)+1.26*Math.min(2.6,r.gap)+gain*.42-r.length*.22+
        (s.clearing&&beyond(q)?14:0)+(s.front&&!front(q)?-80:0)-
        (r.gap<1?12:0)-(r.length>14?5:0)+(i===s.user&&openTo(i,points)?(s.ask?6:1.9):0);
    };
    return minimum(attack().filter(i=>i!==s.owner),i=>-weight(i));
  }
  function pressure(a=p[s.owner],points=p){
    const i=nearest(defend(),a,points),b=points[i];
    const level=clamp(1-(dist(a,b)-1)/1.8)*(dist(b,rim())<=dist(a,rim())+.22?1:.34);
    return {i,level:clamp(level*(s.guard&&i===id?1.5:1))};
  }
  // The handler looks first for a finish, then for a leading pass or a
  // driving lane. The player's destination influences the choice this turn.
  function plan(points){
    const a=p[s.owner],distance=dist(a,rim()),to=passChoice(points);
    const {level}=pressure(a,points),safe=openTo(to,points),gain=distance-dist(points[to],rim());
    if(s.clearing){
      if(safe&&beyond(points[to]))return {pass:to};
      return {go:pt(.125,a.y<.5?.235:.765)};
    }
    const urgent=s.shotClock<=1.55||s.time!==null&&s.time<=1.55;
    if(urgent||distance<2.9&&level<.72)return {shot:true};
    if(distance<3.15||distance<7.5&&s.passCount>=4)return {shot:true};
    if(full&&!s.front&&s.back>=5){
      const ahead=attack().filter(i=>front(points[i]));
      if(ahead.length)return {pass:minimum(ahead,i=>-lane(i,points).gap)};
      return {go:spot(.59,a.y)};
    }
    if(help()&&s.ask&&openTo(id,points)&&dist(points[id],rim())-distance<4&&s.passCount<5)return {pass:id};
    if(safe&&(gain>2.2||s.passCount<3&&gain>-.6&&(level>.57||to===id&&s.hold>=1||s.hold>=2)))return {pass:to};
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
  function cutSpot(){
    const me=p[id],options=[];
    for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)if(x||y){
      const q=direction(me,x,y,full?3.65:2.52);
      if(!out(q))options.push(q);
    }
    return minimum(options,q=>{
      const next=p.slice();next[id]=q;
      const r=lane(id,next),space=Math.min(...white.filter(i=>i!==id).map(i=>dist(q,p[i])));
      return dist(q,rim())*.48-Math.min(3.5,r.gap)-Math.min(3.8,r.room)-Math.min(space,3)+
        (s.clearing&&!beyond(q)?11:0)+(s.front&&!front(q)?10:0);
    });
  }
  function matchup(){
    const i=s.assignment;
    return i===s.owner?guardSpot(i):mix(guardSpot(i),p[s.owner],.09);
  }
  function teammateGoal(i,a){
    const k=s.slots.indexOf(i),top=k===1||full&&k===2,sign=top?-1:1;
    if(s.clearing)return pt(k%2?.255:.19,top?.158:.842);
    if(full&&face(a.x)<.52){
      const x=clamp(face(a.x)+(k===1||k===4?.228:.368),.28,.87);
      return spot(x,.5+sign*(k===1||k===4?.339:.147));
    }
    const side=k===0?(a.y>.5?-1:1):sign;
    if(paint(p[i])&&s.laneTime[i]>1.15)return spot(full?.724:.447,.5+side*.277);
    if(i===s.passer&&s.hold<2)return spot(full?.892:.753,a.y<.5?.633:.367);
    const x=full?[.614,.752,.88,.886,.739]:[.225,.625,.625];
    let q=spot(x[k],.5+side*(k===0?.124:full&&(k===2||k===3)?.165:.342));
    if(dist(q,a)<3.05||help()&&dist(q,p[id])<1.75)q=spot(full?.646:.263,.5-side*.126);
    return q;
  }
  function respond(next,pace=1,holding=false){
    const a=next[s.owner];
    for(const i of attack())if(i!==id&&i!==s.owner){
      const q=teammateGoal(i,a);
      next[i]=clip(step(p[i],q,(i===s.passer?3.45:2.7)*pace));
    }
    const helpGuard=dist(a,rim())<4&&dist(next[s.matchups[s.owner]],a)>2.1?
      nearest(defend().filter(i=>i!==s.matchups[s.owner]&&i!==id),a):-1;
    for(const i of defend())if(i!==id){
      const mark=s.matchups.indexOf(i),on=mark===s.owner;
      const target=guardSpot(mark,next);
      let q=on?mix(target,guardSpot(mark),.32):mix(target,a,.12);
      if(i===helpGuard)q=step(a,rim(),1.44);
      if(holding&&on&&!s.protected)q=step(a,rim(),.96);
      if(s.protected&&dist(q,rim())<1.63)q=spot(1-3.35/L,.5);
      next[i]=clip(step(p[i],q,(on?2.28:full?3.03:2.06)*pace));
    }
    spread(next,holding);
  }
  function spread(next,holding=false){
    // Declutter the destination while respecting the child and ball carrier.
    for(let t=0;t<3;t++)for(let i=0;i<2*n;i++)for(let j=i+1;j<2*n;j++){
      const press=holding&&s.owner===i&&s.matchups[i]===j;
      const a=next[i],b=next[j],d=dist(a,b),space=press?.94:full?1.75:1.62;
      if(d>=space)continue;
      const k=(space-d)/(d||1);
      const dx=d?(b.x-a.x)*k:space/L,dy=(b.y-a.y)*k;
      const w=i===s.owner||i===id&&j!==s.owner?0:j===s.owner||j===id?1:.5;
      if(w)next[i]=clip(pt(a.x-dx*w,a.y-dy*w));
      if(w!==1)next[j]=clip(pt(b.x+dx*(1-w),b.y+dy*(1-w)));
    }
  }
  function advise(){
    if(s.clearing){
      if(s.red)return say('Guard the arc','Let Red leave the hoop. Cover your player.');
      if(own())return say('Clear first','Go left beyond the line or pass to someone outside.');
      return say('Help clear it','Move outside the arc. Then call for a pass.');
    }
    if(s.red){
      const name=s.names[s.assignment];
      return say('Guard '+name,s.owner===s.assignment?'Stay between '+name+' and the hoop. Tap Guard.':
        'Watch '+name+' and the ball. Follow the gold shield.');
    }
    if(help()){
      if(s.passer===id&&s.hold<2)return say('Give and go','Cut towards the hoop for a pass back!');
      return s.passReady?say('You’re open!','Call for the ball. Your teammate chooses the pass.'):
        say('Get open','Tap an arrow to run or tap Cut to find space.');
    }
    if(s.shotClock<=3)return say('Shot clock!','Shoot before the clock runs out.');
    if(s.pickedUp)return say('Feet still','Your dribble ended. Pass or shoot. No second dribble!');
    if(full&&!s.front)return say('Cross halfway','Go '+arrow()+' or pass ahead. '+Math.ceil(8-s.back)+' seconds left to cross.');
    if(dist(p[id],rim())<4&&pressure().level<.51)return say('Open shot','You have room. Try a shot!');
    if(s.front&&face(p[id].x)<.65)return say('Frontcourt','Keep the ball on this side. Orange means backcourt.');
    if(pressure().level>.65&&openTo(passChoice()))
      return say('Look up','Red is close. Pass to '+s.names[passChoice()]+' or dribble around.');
    say('Your ball','Tap an arrow to dribble, a white shirt to pass, or Shoot.');
  }
  function ready(title,msg){
    rest('play');if(title)say(title,msg);else advise();
  }
  function newBall(i,title){
    const me=i===id;
    possession(i);
    if(me)s.personal.stops++;
    play(s.red?'catch':'assist');
    ready(title,side()+' ball. '+(s.clearing?'Clear the arc before shooting.':
      s.red?'Protect the '+(full?arrow()+' ':'')+'hoop.':'Attack '+arrow()+'. Look up for a pass.'));
  }
  // A hint must suggest an actual legal arrow, including near a boundary.
  // Compare the whole path with each set defender before teaching a drive.
  function bestDirection(aim){
    const a=p[id],options=[],stride=full?3.35:2.25;
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(dx||dy){
      const b=direction(a,dx,dy,stride);
      if(out(b)||s.front&&!front(b))continue;
      const gap=Math.min(...red.map(i=>dist(mix(a,b,segment(a,b,p[i])),p[i])));
      const bonus=s.clearing&&beyond(b)?4:full&&!s.front&&front(b)?1.3:0;
      const loss=dist(aim,b)-bonus+(gap<.6?40:0)+Math.max(0,1.63-gap)+
        (full&&!s.front&&face(b.x)<=face(a.x)?4:0);
      options.push({b,loss});
    }
    return options.length?minimum(options,o=>o.loss):null;
  }
  function coach(){
    if(s.motion)return;
    clearHint();
    const tip=(q,msg)=>{
      const a=p[id],dx=(q.x-a.x)*L,dy=(q.y-a.y)*W;
      const k=Math.atan2(dy,dx)/(Math.PI/4),angle=Math.round(k)*Math.PI/4;
      s.suggestion=[Math.round(Math.cos(angle)),Math.round(Math.sin(angle))];s.guide=q;
      say('Try this arrow',msg);
    };
    const shotOK=!s.clearing&&dist(p[id],rim())<(full?4.45:3.55);
    if(s.phase==='play'&&own()&&!s.clearing&&(shotOK||s.shotClock<=2||s.time!==null&&s.time<1.5)){
      s.suggestion='primary';return say('Look at the rim','Tap Shoot. Close shots are easier.');
    }
    const bestMate=own()?passChoice():-1;
    const passAhead=own()&&openTo(bestMate)&&dist(p[bestMate],rim())<dist(p[id],rim())-1.6;
    if(s.phase==='inbound'&&own()||s.phase==='play'&&own()&&
      (s.pickedUp||s.clearing&&openTo(bestMate)||passAhead&&
        (pressure().level>.36||s.passCount===0||full&&!s.front))){
      const to=passChoice();s.hintKid=to;s.suggestion='secondary';
      return say('Look for '+s.names[to],'Tap the white shirt with the green ring to pass.');
    }
    if(s.phase!=='play'){s.suggestion='primary';return}
    if(s.red){
      if(dist(p[id],matchup())<2.4){s.suggestion='primary';return say('Hands up','Tap Guard. Stand tall without reaching.')}
      return tip(matchup(),'Slide between '+s.names[s.assignment]+' and the basket.');
    }
    if(help()){
      if(s.laneTime[id]>1.5&&paint(p[id])){
        return tip(pt(p[id].x,p[id].y<.5?.14:.86),'Run out of the key before 3 seconds.');
      }
      if(s.passReady&&dist(p[id],rim())<dist(p[s.owner],rim())+1.25){s.suggestion='primary';return say('Call for it','You have a clear lane. Call for a pass!')}
      return tip(cutSpot(),'Move away from Red. Show your hands.');
    }
    const best=bestDirection(s.clearing?pt(.113,.5):rim());
    if(!best||best.loss>=35){
      s.suggestion='secondary';s.hintKid=passChoice();
      return say('Pass around Red','Tap '+s.names[s.hintKid]+' to move the ball.');
    }
    tip(best.b,s.clearing?'Move away from the hoop to clear it.':'Go around Red. Attack the '+arrow()+' hoop.');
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
    if(s.protected&&dist(a,rim())>1.3)s.protected=false;
    if(s.clearing&&beyond(a)){
      s.clearing=false;ready('Cleared!',s.red?'Red can shoot now. Hands up!':'Now attack the basket.');return;
    }
    if(m.reason){ready(...m.reason);return}
    if(s.heldClose>=2){
      ready('Closely guarded',Math.ceil(5-s.heldClose)+' seconds left. '+(s.pickedUp?'Pass or shoot!':'Dribble, pass or shoot!'));
    }else if(s.laneTime[id]>=2&&s.laneTime[id]<=3&&!s.red)
      ready('Leave the key','Move out of the paint or shoot. Watch the 3 seconds!');
    else ready();
  }
  function passing(to,next,inboundPass=false){
    const from=s.owner;
    if(!all.includes(to)||to===from)return;
    const a=copy(p[from]),b=next[to];let receiver=to,fumble=false,intercept=(to>=n)!==s.red;
    // Resolve the first hand in the moving passing lane. A direct throw to
    // an opponent always belongs to the other side.
    if(!intercept){
      let first=1;
      for(const j of defend()){
        const k=segment(a,b,p[j]);if(k<.048||k>=first)continue;
        const touch=mix(a,b,k),reach=dist(touch,mix(p[j],next[j],k));
        const radius=j===id&&s.guard?1.37:.71;
        if(reach<radius+.13){
          first=k;receiver=j;intercept=true;fumble=reach>radius;
          next[j]=clip(touch);
        }
      }
    }
    const target=copy(next[receiver]);
    if(inboundPass)next[from]=clip(step(a,pt(.5,.5),2.25));
    startMotion('pass',.47+Math.min(.46,dist(a,target)/24),next,{
      receiver,origin:step(a,target,.36),target,release:.19,inboundPass,intercept,fumble,
      seconds:clamp(.23+dist(a,target)/13,.34,1.45)
    });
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
    if(m.intercept){newBall(to,'Interception!');return}
    if(s.front&&!front(p[to])){fault('Backcourt','Keep passes on this side of halfway.',p[to]);return}
    const cut=wasReceiver&&dist(s.startSpot,p[to])>1.13&&dist(p[nearest(red,p[to])],p[to])>1.5;
    const give=cut&&s.passer===id;
    if(cut){s.personal.opens++;play('star')}
    s.passer=from;s.passCount++;
    receive(to);play('catch');
    if(full)s.front=front(p[to]);
    s.protected=false;
    if(s.clearing&&beyond(p[to])){
      s.clearing=false;ready('Cleared!',s.red?'Red can shoot now.':'Good pass outside. Now attack!');return;
    }
    if(give){ready('Give and go!','Pass, cut and catch. Now look at the hoop.');return}
    if(cut){ready('Great cut!','You ran into space. Shoot or find a teammate.');return}
    ready();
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
  function shoot(next,free=false){
    const a=p[s.owner],d=dist(a,rim());
    if(!free&&s.clearing){fault('Clear first','Take the ball outside the arc first.');return}
    const {i,level}=pressure(a,next);
    const value=free?1:(full?2:1)+Number(beyond(a));
    const contest=free?0:level;
    const chance=free?.754:clamp(.975-d*.071-contest*.36+(s.passCount?.053:0)+(own()?.056:0),.018,.975);
    s.mark=i;s.contested=contest>.26;s.made=random()<chance;
    const contact=!free&&(!full||s.front||s.time<=2||s.shotClock<=2)&&
      dist(next[i],a)<1.86&&!(i===id&&s.guard)&&random()<.065;
    s.shot={free,value,contact:contact?i:-1,seconds:.7+clamp(d/16,0,.71)};
    for(const j of all)if(j!==s.owner&&j!==id&&(!free||s.free.left===1&&!s.free.keep)){
      const offset=spot(1-(2.05+(j%3)*.72)/L,.5+(j%2?.122:-.122));
      next[j]=clip(step(next[j],offset,1.24));
    }
    spread(next);
    say(free?'Free throw':value+'-point shot',free?'One point from the line.':s.names[s.owner]+' shoots! Watch the rim.');
    startMotion('shot',.96+Math.min(.44,d*.045),next);play('shoot');
  }
  function rimResult(){
    const shot=s.shot;
    if(!shot.free)gameTime(shot.seconds);
    if(s.made){
      const key=s.red?'them':'us';s[key]+=shot.value;
      if(own())s.personal.points+=shot.value;
      const assist=!shot.free&&help()&&s.passer===id;
      if(assist)s.personal.assists++;
      s.banner=assist?'Your assist! +'+shot.value:side()+' +'+shot.value;
      say(side()+' scores!',s.red?'Take a breath. Stick together!':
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
    const rank=i=>dist(p[i],drop)+(i===s.owner?.85:0)-(i===id&&s.guard?.63:0);
    s.rebounder=minimum(all,rank);
    const next=p.map(copy);
    next[s.rebounder]=drop;
    say('Rebound!','Watch who catches the miss.');
    startMotion('gather',.66,next,{receiver:s.rebounder});
  }
  function rebound(){
    const i=s.rebounder;
    if(!s.shot.free)gameTime(.47);
    if(horn())return;
    if((i>=n)!==s.red)newBall(i,'Defensive rebound');
    else{
      possession(i,full?14:12);s.clearing=false;
      ready('Offensive rebound',full?'Same team. A fresh 14 seconds to shoot.':'Same team. Shoot again without clearing!');
    }
  }
  function throwIn(action,dx,dy){
    const next=p.map(copy);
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
    }
    passing(action==='pass'?dx:passChoice(next),next,true);
  }
  function turn(action,dx,dy){
    const next=p.map(copy),a=p[s.owner];
    const m={seconds:1,dribble:false};
    if(own()){
      if(action==='primary'){shoot(next);return}
      if(action==='pass'||action==='secondary'){
        const to=action==='pass'?dx:passChoice();
        respond(next,.19);
        passing(to,next);return;
      }
      if(action==='move'){
        if(s.pickedUp){fault('Double dribble','Once you stop, pass or shoot.');return}
        next[id]=direction(a,dx,dy,full?3.35:2.25);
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
        if(help()){s.ask=2;s.callTime=1}
        else{s.guard=true;next[id]=clip(step(p[id],matchup(),1.93))}
      }else if(action==='secondary'){
        if(s.red)next[id]=clip(step(p[id],matchup(),3.1));
        else next[id]=cutSpot();
      }else if(action==='centre'&&s.red){
        const d=dist(a,p[id]);
        if(s.protected){say('Give space','Let the new team leave the circle first.');return}
        if(d<1.83){
          const roll=random();
          if(roll<.36){newBall(id,'Clean steal!');return}
          if(roll<.59){held(a);return}
          foul(id,s.owner,'Reaching foul');return;
        }
        next[id]=clip(step(p[id],a,2.1));m.reason=['Too far','Stay close and keep your hands up.'];
      }
      const ai=plan(next);
      if(ai.shot){shoot(next);return}
      if(ai.pass!=null){
        respond(next,.24);passing(ai.pass,next);return;
      }
      if(s.ask){s.ask--;m.reason=['Keep moving','Try running to a gap closer to the hoop.']}
      next[s.owner]=clip(step(a,ai.go,full?3.13:2.27));
      if(full&&s.front&&face(next[s.owner].x)<=.5)next[s.owner].x=face(.54);
      m.dribble=true;
    }
    if(m.dribble&&!m.fault){
      const b=next[s.owner],j=nearest(defend(),b),def=p[j];
      const k=segment(a,b,def),gap=dist(def,mix(a,b,k));
      if(!s.protected&&gap<.54&&k>.24&&dist(def,rim())<dist(a,rim())){
        if(own()||j===id&&s.guard&&dist(def,rim())>1.3){
          next[s.owner]=step(a,def,Math.max(0,dist(a,def)-.91));
          m.contact=[s.owner,j,'Charging'];
        }else{
          const side=b.y>=def.y?1:-1;
          next[s.owner]=clip(pt(b.x,b.y+side*.107));
        }
      }
      if(!s.protected&&s.red&&action==='move'&&dist(next[id],b)<.7&&dist(p[id],a)>2.25){
        m.contact=[id,s.owner,'Blocking foul'];
      }
      if(!s.protected&&s.red&&s.guard&&dist(next[id],b)<1.05&&!m.contact&&random()<.29)m.steal=id;
      s.facing=Math.sign(next[s.owner].x-a.x)||s.facing;
    }
    if(s.protected&&s.red&&dist(next[id],rim())<1.46)next[id]=pt(.663,.5);
    respond(next,1,own()&&!m.dribble);
    s.dribbling=m.dribble;
    startMotion('play',.65,next,m);
  }
  function choices(){
    let primary='',secondary='',centre='',move='';
    switch(s.phase){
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
          primary='Shoot';secondary='Pass';centre=s.bounces&&!s.pickedUp?'Stop':'Wait';
        }else if(help()){
          primary='Call';secondary='Cut';
        }else{
          primary='Guard';secondary='Match up';centre='Steal';
        }
        break;
      default:primary='Next';
    }
    return {primary,secondary,centre,move,enabled:!s.motion&&s.phase!=='end',
      hint:Array.isArray(s.suggestion)?s.suggestion:null,primaryHint:s.suggestion==='primary'||s.passReady&&!s.suggestion,
      secondaryHint:s.suggestion==='secondary',centreHint:s.suggestion==='centre'};
  }
  function choose(action,dx=0,dy=0){
    const c=choices();
    if(!c.enabled)return;
    if(action==='pass'){
      if(!own()||!['play','inbound'].includes(s.phase)||!all.includes(dx)||dx===id)return;
    }else if(!['move','primary','secondary','centre'].includes(action)||!c[action])return;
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
  }
  function advance(dt){
    s.t+=dt;
    if(!s.motion)return;
    const m=s.motion,last=s.age/m.duration;
    s.age+=dt;const k=clamp(s.age/m.duration);
    if(m.dribble){
      if(last<.5&&k>=.5)play('bounce');
      s.bouncePhase=k;
    }
    for(const i of all){
      const f=m.inboundPass&&i===s.owner?clamp((k-.33)/.67):k;
      p[i]=mix(m.from[i],m.to[i],f*f*(3-2*f));
    }
    if(k<1)return;
    s.motion=null;s.v=all.map(zero);s.guard=false;s.callTime=0;
    switch(m.kind){
      case 'jump':
        possession(m.receiver);gameTime(.53);s.ap=!s.red;play('catch');
        ready(side()+' wins the tip',own()?'Tap an arrow beside YOU to dribble or pass ahead.':
          'Tap an arrow to defend. Watch the player with the shield.');break;
      case 'flip':
        if(s.wonToss)rest('choose',s.toss+' · You win!','Take the ball first or save it for overtime?');
        else toss(true);
        break;
      case 'check':play('catch');ready();break;
      case 'play':moveEnd(m);break;
      case 'pass':passEnd(m);break;
      case 'shot':rimResult();break;
      case 'basket':settleShot();break;
      case 'gather':rebound();break;
    }
  }
  if(!saved)begin();
  return {state:s,choose,choices,advance,hint:coach,period,clockLabel};
};
