// Live games use a fixed-step simulation. Court coordinates are fractions of
// length and width. Distances and speeds use the width of the court as one unit.
window.createPossession = function(n,saved,play,random,playerId){
  'use strict';
  play=play||(()=>{});random=random||Math.random;
  const full=n===5,scale=full?1.86:1.04;
  const all=Array.from({length:2*n},(_,i)=>i),white=all.slice(0,n),red=all.slice(n);
  const pt=(x=0,y=0)=>({x,y}),clamp=(v,l=0,h=1)=>Math.max(l,Math.min(v,h));
  const dist=(a,b)=>Math.hypot((a.x-b.x)*scale,a.y-b.y);
  const toward=(a,b,u)=>pt(a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u);
  const stepTo=(a,b,d)=>toward(a,b,Math.min(1,d/Math.max(.0001,dist(a,b))));
  const clip=p=>{p.x=clamp(p.x,full?.042:.061,full?.958:.937);p.y=clamp(p.y,.108,.876);return p};
  const roster=window.hoopRoster||require('./roster.js');
  if(saved)roster.restore(saved);
  const s=saved||{
    n,full,live:true,version:1,goal:n*2,us:0,them:0,t:0,age:0,round:0,red:false,
    names:roster.names(n),
    p:[],v:[],camera:0,baskets:0,assists:0,boards:0,stops:0,steals:0,passes:0,
    made:false,contested:false,motion:null,guard:false,hands:0,turn:0,misses:0,
    banner:'',notice:0,guide:null,hintKid:-1,guideTime:0,mode:'',message:'',learned:[]
  };
  if(!saved){
    s.locked=Number.isInteger(playerId)&&playerId>=0&&playerId<n;
    s.player=s.locked?playerId:-1;
  }else{
    for(const field of ['mode','message','banner'])
      s[field]=(s[field]||'').replace(/\bBlue\b/g,'White').replace(/blue shirts/g,'white shirts');
  }
  s.locked=!!s.locked;
  if(!s.locked)s.player=-1;
  if(s.locked){
    s.user=s.player;
    s.personal??={points:0,opens:0,assists:0};
    s.personal.stops??=0;
  }
  s.callTime??=0;s.runTime??=0;
  s.positionTime??=0;
  s.screener??=-1;s.outlet??=-1;
  const p=s.p,v=s.v;
  // Positions before the current tick, shared by body and ball contacts.
  const before=all.map(()=>pt()),bodyGap=full?.141:.145,bodyY=.83;
  const team=()=>s.red?red:white,defence=()=>s.red?white:red;
  const right=()=>!s.red||!full,dir=()=>right()?1:-1;
  const face=x=>right()?x:1-x;
  const hoop=()=>pt(full?face(.91):.88,.5);
  const outside=a=>a.x<=.88&&Math.hypot((a.x-.88)/.478,(a.y-.5)/.45)>1.018;
  const nearest=(ids,a)=>ids.reduce((best,i)=>dist(a,p[i])<dist(a,p[best])?i:best);
  // In fixed-player games the same jersey stays under human control.
  // Everyone else uses the same passing, dribbling and shooting simulation.
  function myBall(){return !s.red&&(!s.locked||s.owner===s.player)}
  function supporting(){return s.locked&&!s.red&&s.owner!==s.player}
  function matchup(){
    const i=s.assignment;
    return i===s.owner?guardSpot():coverRunner(i);
  }
  function openLane(r){
    const maxLength=s.red&&full?1.5:1.17;
    return (!s.clearing||outside(r.to))&&r.gap>.12&&r.space>.155&&r.len>.185&&r.len<maxLength;
  }
  function available(){
    return safePass(s.user);
  }
  function updateSignal(){
    s.passReady=supporting()&&(s.phase==='play'||s.phase==='ready')&&available();
  }
  // Rate cuts by the space at the catch and the path of the ball.
  // Running away from the hoop can be the right play to clear or bail out.
  function findSpace(){
    const me=p[s.user],a=p[s.owner],rim=hoop();
    const options=[];
    for(const y of [.153,.295,.35,.5,.65,.705,.847]){
      for(const x of full?[.28,.44,.505,.56,.676,.79,.884]:[.313,.402,.533,.69,.82]){
        const q=pt(x,y),run=dist(q,me),pass=dist(q,a);
        if(run<.125||run>.67||pass<.21||pass>1.12||s.clearing&&!outside(q))continue;
        options.push(q);
      }
    }
    const score=q=>{
      const crowd=Math.min(...white.filter(i=>i!==s.user).map(i=>dist(q,p[i])));
      const room=Math.min(...red.map(i=>dist(q,p[i])));
      const gap=Math.min(...red.map(i=>lane(a,q,i)));
      const space=Math.min(.31,room)+Math.min(.23,gap)+Math.min(.31,crowd);
      const drive=dist(me,rim)-dist(q,rim);
      return space+Math.min(.45,drive)*(full?.93:.56)-.25*dist(q,me)-.12*dist(a,q)-
        (gap<.106?.39:0)-(room<.158?.46:0)-(crowd<.207?.42:0);
    };
    let best=null,value=-Infinity;
    for(const q of options){
      const rank=score(q);
      if(rank>value){value=rank;best=q}
    }
    return best||pt(s.clearing?.265:full?.605:.454,me.y>.5?.2:.8);
  }
  function offBallTip(show=false){
    const hasRoom=available(),me=p[s.user],a=p[s.owner];
    let msg,title;
    if(s.clearing&&!outside(me)){
      title='Help clear it';msg='Run left beyond the arc. Give your teammate a way out.';
    }else if(hasRoom){
      title='You’re open!';msg=s.callTime>0?'Hands up! Watch the ball.':'Tap Call so '+s.names[s.owner]+' can see you.';
    }else if(dist(a,me)<.24){
      title='Spread out';msg='Give '+s.names[s.owner]+' space. Run to the other side.';
    }else if(s.lastPasser===s.user){
      title='Give and go';msg='Tap Cut. Tap Call when it turns green.';
    }else if(full&&a.x<.48){
      title='Fill a lane';msg='Run wide towards the right hoop. Look back for a pass.';
    }else{
      title='Get open';msg='Move where you can see the ball past Red. Then call!';
    }
    if(show){
      s.guide=hasRoom?null:findSpace();s.guideTime=4;
    }
    tell(title,msg,show?2.9:1.5);
  }
  function guardTip(show=false){
    const who=s.assignment,name=s.names[who];
    if(show){s.guide=matchup();s.guideTime=4}
    if(s.inPosition){
      tell('Good spot!',s.guard?'Arms wide! Stay with '+name+'.':'Hold Guard to slide with '+name+'.',1.5);
    }else if(who===s.owner){
      tell('Guard '+name,'Stay between '+name+' and the hoop. Hold Guard.',2);
    }else if(dist(p[s.user],p[who])>.32){
      tell('Find '+name,'Guard the red player with a gold shield.',2);
    }else tell('Watch both','See '+name+' and the ball. Keep a hand in the passing lane.',2);
  }
  // Green means the defender actually reached the basket side of the
  // matchup. Keep the destination moving as the attacker changes direction.
  function trackGuard(dt){
    const target=matchup(),me=p[s.user],runner=p[s.assignment];
    const gap=dist(me,target);
    if(gap>(s.inPosition?.133:.098)||dist(me,hoop())>dist(runner,hoop())+.016){
      s.positionTime=0;
      if(s.inPosition&&s.mode==='Good spot!')s.notice=0;
      s.inPosition=false;
    }else{
      s.positionTime+=dt;
      if(!s.inPosition&&s.positionTime>=.15){
        s.inPosition=true;
        if(s.guard||s.runTime>0)guardTip();
      }
    }
    if(s.showGuard||s.runTime>0||s.guideTime>0){
      s.guide=s.inPosition?null:target;
      if(s.showGuard)s.guideTime=.25;
      else if(s.runTime>0)s.guideTime=Math.max(s.guideTime,s.runTime);
    }
  }
  // Slide around a body blocking the direct route. A player may need
  // to take a sideways step first, especially when starting in contact.
  function matchRoute(target=matchup()){
    const a=p[s.user];
    if(dist(a,target)<.105)return target;
    let blocker=-1,first=1;
    for(const i of all){
      if(i===s.user)continue;
      const t=projection(a,target,p[i]);
      if(t>0&&t<first&&dist(p[i],toward(a,target,t))<bodyGap+.012){
        blocker=i;first=t;
      }
    }
    if(blocker<0)return target;
    const b=p[blocker],angle=Math.atan2((b.y-a.y)*bodyY,(b.x-a.x)*scale);
    const tangent=Math.asin(Math.min(1,(bodyGap+.008)/Math.max(.001,Math.hypot((b.x-a.x)*scale,(b.y-a.y)*bodyY))));
    let best,turn,cost=Infinity;
    for(const side of [-1,1]){
      const q=clip(pt(a.x+Math.cos(angle+side*tangent)*.165/scale,a.y+Math.sin(angle+side*tangent)*.165/bodyY));
      const score=(s.runBlock===blocker&&s.slideSide!==side?.14:0)+dist(q,target)+Math.max(0,.14-dist(a,q))*3+
        all.reduce((sum,i)=>i===s.user?sum:sum+Math.max(0,.17-dist(p[i],q))*2,0);
      if(score<cost){cost=score;best=q;turn=side}
    }
    s.runBlock=blocker;s.slideSide=turn;
    return best;
  }
  function makeRun(){
    clearHelp();
    s.runBlock=-1;
    s.runTarget=s.red?matchup():findSpace();s.runTime=1.88;
    s.guide=s.runTarget;s.guideTime=1.88;
    if(s.red)tell('Match up','Stay between '+s.names[s.assignment]+' and the hoop.',1.65);
    else tell('Cut into space','Look back for the pass. Tap Call when you’re free.',1.65);
    play('tap');
  }
  function call(){
    if(!s.callTime)s.calledAt=s.t;
    s.callTime=2.24;s.callSpot=null;
    play('tap');
    if(available()){
      clearHelp();tell('Pass to me!',s.names[s.owner]+' sees you. Hands ready!',1.55);
    }else{
      // Start looking for a better passing angle on the first bounce.
      s.scan=Math.min(s.scan,s.hold+.28);
      if(!s.runTime){s.guide=findSpace();s.guideTime=2.3}
      tell('Find a gap',s.clearing?'Run outside the arc for the pass.':
        'Red is in the way. Move into space to get the pass!',1.7);
    }
  }

  function clearSupport(){
    s.screener=s.outlet=-1;s.support=null;
  }
  function setPhase(kind,duration=0,receiver=-1){
    if(kind!=='play')clearSupport();
    s.phase=kind;s.age=0;
    s.motion=duration?{kind,duration,receiver,from:p.map(a=>pt(a.x,a.y))}:null;
  }
  function tell(mode,msg,seconds=2.3){
    s.mode=mode;s.message=msg;s.notice=seconds;
  }
  function credit(id,title,msg){
    if(!s.learned.includes(id)){s.learned.push(id);play('star')}
    tell('★ '+title,msg,2.4);
  }
  // A catch starts a new two-dribble challenge. Standing still never
  // consumes a bounce. The ball comes back to the hand before a pivot.
  function receive(followRunner=false){
    clearSupport();s.callSpot=null;s.calledAt=null;
    s.inPosition=false;s.positionTime=0;
    s.catchDistance=dist(p[s.owner],hoop());s.receiveTime=s.t;
    s.setGuard=-1;s.setUntil=0;
    s.dribbling=false;s.bounces=0;s.bouncePhase=0;s.pickedUp=false;
    s.facing=dir();s.crossed=false;s.pickTime=0;s.driveSide=0;
    s.scan=myBall()?0:(s.red?.38:.64)+random()*.28;
    s.nextAI=myBall()?0:(s.red?1.31:1.66)+random()*.72;
    if(s.locked){
      s.callTime=0;
      if(!followRunner){s.runTime=0;s.runTarget=null}
      s.startSpot=pt(p[s.user].x,p[s.user].y);
    }
    s.loose=null;s.hintKid=-1;s.guide=null;s.guideTime=0;
    v[s.owner]=pt();
  }
  function plant(){
    s.dribbling=false;s.bouncePhase=0;s.pickedUp=true;s.pickTime=s.t;
    v[s.owner]=pt();clearHelp();
    if(supporting()){
      tell('Help '+s.names[s.owner],'No more dribbles! Get open for a pass.',1.6);
    }else if(!s.red){
      tell(s.clearing?'Clear the ball':'Find a pass',s.clearing?'Feet still! Pass outside the arc.':
        'Keep one foot still. Turn to pass or shoot.',2);
    }else tell('Deny the pass','Red has stopped. Get in the passing lane!',1.45);
  }
  function dribble(dt,stick){
    const force=Math.hypot(stick.x,stick.y);
    if(s.pickedUp){
      if(myBall()&&Math.abs(stick.x)>.21)s.facing=Math.sign(stick.x);
      else if(!myBall())s.facing=Math.sign(p[bestPass()].x-p[s.owner].x)||dir();
      return;
    }
    const pushing=!myBall()?s.hold>=s.scan:force>.105;
    if(!s.dribbling){
      if(!pushing)return;
      s.dribbling=true;
    }
    if(myBall()&&Math.abs(stick.x)>.21)s.facing=Math.sign(stick.x);
    const before=s.bouncePhase;
    s.bouncePhase+=dt/(!myBall()?.77:.69);
    if(before<.5&&s.bouncePhase>=.5){
      s.bounces++;play('bounce');
    }
    if(s.bouncePhase>=1){
      s.bouncePhase-=1;
      if(s.bounces>=2||!pushing)plant();
    }
  }
  function clearHelp(){s.hintKid=-1;s.guide=null;s.guideTime=0}
  function assign(owner){
    s.owner=owner;
    s.runBlock=-1;
    s.mark=-1;s.cut=-1;s.cutTime=0;s.passCount=0;
    s.helping=-1;s.hold=0;s.clock=0;s.tripStart=s.t;
    s.lastSide=0;s.lastPasser=-1;s.passPlay='';s.denied=false;receive();
    s.strategy=s.turn%4;
    s.side=p[owner].y>.58?-1:p[owner].y<.42?1:random()<.5?-1:1;
    s.turn++;
    s.held=s.guard=false;s.hands=0;s.clearing=false;
    if(!s.locked)s.user=s.red?nearest(white,p[owner]):owner;
    clearHelp();
    // Put each wing on the side where they started. Keep those lanes when
    // the ball changes hands so the other players don't all cross at once.
    const spare=team().filter(i=>i!==owner).sort((a,b)=>p[a].y-p[b].y);
    s.lanes=[owner,spare.shift(),spare.pop(),...spare];
    s.matchups=[];
    const unmarked=defence().slice();
    for(const i of s.lanes){
      const j=s.red&&!s.locked&&i===owner?s.user:nearest(unmarked,p[i]);
      s.matchups[i]=j;unmarked.splice(unmarked.indexOf(j),1);
    }
    s.assignment=s.red?s.lanes.find(i=>s.matchups[i]===s.user):-1;
    s.showGuard=s.locked&&s.red&&!s.sawDefence;
    if(s.showGuard){
      s.sawDefence=true;
      s.guide=matchup();s.guideTime=.25;
    }
  }
  function restart(redBall,first=false){
    s.red=redBall;s.round++;
    // Start the child on a wing with a teammate bringing up the ball.
    const id=(s.round-1+(s.locked?s.player+n-1:0))%n;
    const spots=full?[[.24,.5],[.44,.195],[.46,.82],[.665,.305],[.69,.675]]:
      [[.231,.5],[.50,.165],[.49,.82]];
    // Stagger the first two defenders to leave a lane to cut into at half court.
    const cover=full?[s.locked?[.382,.557]:[.382,.49],s.locked?[.621,.205]:[.584,.182],[.567,.801],[.777,.311],[.8,.661]]:
      [[.474,.49],[.71,.19],[.654,.735]];
    const mirror=!first&&s.round%2===0;
    for(let i=0;i<n;i++){
      const j=(i+id)%n;
      for(const a of [true,false]){
        const [x,y]=(a?spots:cover)[i];
        const k=(a===redBall?n:0)+j;
        p[k]=pt(face(x),mirror?1-y:y);v[k]=pt();
      }
    }
    assign(id+(redBall?n:0));
    s.banner='';s.mark=-1;s.rebounder=-1;
    setPhase(!redBall?'ready':'play');
    if(!full&&!first)tell(redBall?'Red keeps the ball':'White keeps the ball',
      redBall?'Red starts outside the arc. Guard your player.':
      supporting()?'White starts outside the arc. Get open for a pass!':'Start outside the arc. Look for a teammate!',3.4);
    else if(supporting())tell(first?s.names[s.user]+' · Get open':'Run wide',
      'Move into space. Tap Call when it turns green!',3.4);
    else if(s.locked&&redBall)guardTip();
    else if(first)tell('Two-dribble game','Move for one or two bounces. Pass or shoot!',3.7);
    else tell(redBall?'Get back':'White ball',redBall?'Protect the left hoop. Move and hold Guard.':'Head right. Look for a pass ahead.',2.8);
  }
  if(!saved)restart(false,true);
  else{
    // Earlier team games could save the last defender's assignment after a switch.
    if(!s.locked&&s.red&&s.matchups)s.assignment=s.matchups.indexOf(s.user);
    if(!Array.isArray(s.learned))s.learned=[];
    if(!Number.isFinite(s.tripStart))s.tripStart=s.t-s.clock;
    if(!Number.isFinite(s.bounces)){
      receive();
      // A saved pass from the previous release has no flight coordinates.
      if(s.phase==='pass'){
        const to=s.motion.receiver;
        setPhase('play');pass(to);
      }
    }
  }
  updateSignal();
  function release(){
    s.held=s.guard=false;s.hands=0;
    if(s.phase==='aim'){setPhase('play');s.tapAim=false}
  }
  function wake(){
    if(s.phase==='ready'){setPhase('play');s.notice=Math.min(1.45,s.notice)}
  }
  function projection(a,b,q){
    const x=(b.x-a.x)*scale,y=b.y-a.y;
    return ((q.x-a.x)*scale*x+(q.y-a.y)*y)/(x*x+y*y||1);
  }
  // Include defenders near either end, even on long outlet passes.
  function lane(a,b,i){
    const t=projection(a,b,p[i]);
    if(t<=0||t>=1)return 2;
    return dist(p[i],toward(a,b,t));
  }
  // Judge a lane against where a runner and the defenders will be, not
  // just the snapshot at release. The actual catch is resolved in flight.
  function lead(i){
    const a=p[i],d=dist(a,p[s.owner]);
    const t=Math.min(.34,.12+d*.27);
    const ahead=clip(pt(a.x+v[i].x*t,a.y+v[i].y*t));
    if(!team().includes(i)||dist(a,ahead)<.023)return ahead;
    // Lead a runner into open space. If a guard has already rotated in
    // front, the receiver comes back towards the ball to meet the pass.
    const from=p[s.owner];
    const clearance=b=>Math.min(...defence().map(j=>lane(from,b,j)));
    if(clearance(ahead)<.134&&clearance(a)>clearance(ahead)+.024){
      const towardPasser=stepTo(a,from,.041);
      return clip(pt(towardPasser.x-v[i].x*.085,towardPasser.y-v[i].y*.085));
    }
    return ahead;
  }
  function route(i,from=p[s.owner],to=lead(i)){
    const len=dist(from,to);
    let under=-1,gap=2,space=2;
    for(const j of defence()){
      const d=lane(from,to,j);
      const dt=.11+dist(from,p[j])*.30;
      const other=clip(pt(p[j].x+v[j].x*dt,p[j].y+v[j].y*dt));
      const f=projection(from,to,other);
      const close=f>0&&f<1?dist(other,toward(from,to,f)):2;
      const risk=Math.min(d,close)-(j===s.user&&s.guard?.055:0);
      if(risk<gap){gap=risk;under=j}
      space=Math.min(space,dist(to,other));
    }
    return {under,gap,space,len,to};
  }
  // Check the visible lane as well as the lead pass, including where moving
  // defenders can meet it. Red can also throw a long full-court outlet.
  function safePass(i,r=route(i)){
    if(i===s.screener||!openLane(r)||s.clearing&&!outside(p[i]))return false;
    const from=p[s.owner];
    for(const j of defence()){
      const margin=s.red&&j===s.user&&s.guard?.15:.125;
      if(dist(p[j],p[i])<.155||lane(from,p[i],j)<margin)return false;
      const t=clamp(projection(from,r.to,p[j]));
      const arrival=(.276+Math.min(.605,r.len*.47))*(.19+.81*t);
      const future=clip(pt(p[j].x+v[j].x*arrival,p[j].y+v[j].y*arrival));
      const q=toward(from,r.to,clamp(projection(from,r.to,future)));
      if(dist(future,q)<margin)return false;
    }
    return true;
  }
  function bestPass(safeOnly=false){
    if(myBall()&&s.outlet>=0&&safePass(s.outlet))return s.outlet;
    let best=-1,score=-Infinity;
    const a=p[s.owner],rim=hoop();
    for(const i of team())if(i!==s.owner){
      const r=route(i),{space,gap,len,to}=r;
      if(safeOnly&&!safePass(i,r))continue;
      if(supporting()&&i===s.user&&s.calledAt!=null&&!safePass(i,r))continue;
      const advance=dist(a,rim)-dist(to,rim);
      // A string of safe sideways passes can strand Red in the backcourt.
      if(safeOnly&&s.red&&full&&s.t-s.tripStart>10.5&&dist(a,rim)>.77&&advance<.08)continue;
      let value=Math.min(.36,space)*1.8+Math.min(.225,gap)*1.7-
        len*.34+advance*(full&&face(a.x)<.49?1.02:.52);
      if(gap<.085)value-=1.5;
      else if(gap<.125)value-=.24;
      if(len>.9)value-=(len-.9)*.9;
      if(!myBall()&&!s.clearing&&s.t-s.tripStart>6.7)value+=advance*2.25;
      if(s.clearing)value+=(outside(to)?2.6:0)-to.x;
      if(s.cut===i&&s.cutTime>0&&space>.136&&advance>0)value+=.34;
      if(i===s.lastPasser&&advance<0)value-=.18;
      if(supporting()&&i===s.user&&openLane(r)){
        value+=s.callTime>0?1.15:Math.min(.39,dist(s.startSpot,p[i])*1.25);
      }
      if(value>score){best=i;score=value}
    }
    return best;
  }
  function guardSpot(i=s.owner){
    return slideSpot(i,.18);
  }
  function pressure(){
    const a=p[s.owner],rim=hoop();
    let most=0,mark=-1;
    for(const i of defence()){
      const d=dist(a,p[i]);
      const front=dist(rim,p[i])<=dist(rim,a)+.038;
      const hands=s.red&&s.user===i&&s.guard;
      const value=clamp(1-(d-.114)/(hands?.215:.155))*(front?1:.34)*(hands?1.65:1);
      if(value>most){most=value;mark=i}
    }
    return {mark,level:most};
  }
  function checkClear(){
    if(s.clearing&&outside(p[s.owner])){
      s.clearing=false;s.hold=0;s.clock=0;
      if(supporting())tell('Cleared!','Now cut to the hoop for a pass.',1.65);
      else if(!s.red)tell('Cleared!','Now face the hoop. Look for a cutter.',1.65);
      clearHelp();
    }
  }
  function turnover(to,steal){
    const wasMe=to===s.user;
    const challenged=s.locked&&s.red&&!steal&&s.mark===s.user&&s.contested;
    const inside=wasMe&&dist(p[to],hoop())<.27&&dist(p[to],hoop())<dist(p[s.owner],hoop());
    s.red=to>=n;
    assign(to);setPhase('play');
    s.clearing=!full&&!outside(p[to]);
    if(!s.red){
      if(steal)s.steals++;else s.boards++;
      s.stops++;
      if(s.locked&&(wasMe||challenged))s.personal.stops++;
    }
    const label=steal?'Interception!':'Rebound!';
    tell((s.red?'Red ':'White ')+label.toLowerCase(),
      s.red?(s.clearing?'Red has to clear it. Guard your player.':'Get between the ball and the hoop.') :
        s.clearing?'Clear the ball! Dribble left or pass outside the arc.':'Go! Find a pass ahead before Red gets back.',2.6);
    if(supporting())tell('White '+label.toLowerCase(),
      s.clearing?'Run outside the arc for a pass.':'Run wide for a pass from '+s.names[to]+'!',2);
    if(challenged&&!wasMe)tell('Good stop!','You challenged the shot. '+s.names[to]+' got the rebound!',2);
    play(s.red?'catch':'assist');
    if(!s.red&&wasMe){
      const next=s.clearing?'Clear it beyond the arc.':'Pass ahead to a runner.';
      if(steal)credit('deny','Read the pass','You stepped into the lane! '+next);
      else if(inside)credit('box','Box out','You held the inside spot. '+next);
    }
  }
  function pass(to,target){
    if(s.phase!=='play'||!all.includes(to)||to===s.owner)return;
    target??=lead(to);
    s.intercept=false;s.intended=to;
    // Give credit for a real court read, only once the pass is caught.
    s.passPlay='';
    if(!s.red&&!s.clearing&&to<n){
      const d=dist(p[s.owner],hoop()),toD=dist(p[to],hoop());
      const y=p[s.owner].y;
      if(to===s.cut&&s.cutTime>0&&toD<s.passDistance-.062)s.passPlay='give';
      else if(s.catchDistance-d>.10&&d<.41&&toD>d+.05&&pressure().level>.24)s.passPlay='kick';
      else if(s.passCount&&Math.abs(y-.5)<.18&&s.lastSide*(p[to].y-.5)<-.036)s.passPlay='swing';
      else if(s.passCount&&s.t-s.receiveTime<2.7&&route(to).space>.135&&toD<.6)s.passPlay='extra';
      else if(full&&toD<.55&&d>toD&&red.filter(j=>dist(p[j],hoop())<d).length===1)s.passPlay='break';
      // Only a play the child took part in can earn a Playbook star.
      if(s.locked&&!myBall()&&!(to===s.user&&s.passPlay==='give'))s.passPlay='';
      s.lastSide=y-.5;s.passDistance=d;
    }
    const a=p[s.owner],length=dist(a,target);
    const origin=stepTo(a,target,Math.min(.045,.21*length));
    setPhase('pass',.276+Math.min(.605,length*.47),to);
    Object.assign(s.motion,{origin,target,release:.19,direct:to>=n&&!s.red,
      previous:origin,graze:-1,nearest:2});
    s.dribbling=false;s.bouncePhase=0;v[s.owner]=pt();
    clearHelp();play('pass');
  }
  function takePass(to){
    const from=s.owner;
    if((to>=n)!==s.red){
      s.intercept=true;
      const direct=to===s.intended;
      turnover(to,true);
      if(s.red)tell('Red ball!',direct?'Red caught your pass. Look for white shirts.':'Red cut off that pass. Get back on defence!',2.65);
      return;
    }
    if(to!==s.intended)s.passPlay='';
    s.intercept=false;s.lastPasser=from;
    const wherePassed=s.motion?.from[from];
    const cutToSpace=s.locked&&to===s.user&&dist(s.startSpot,p[to])>.115&&
      red.every(j=>dist(p[j],p[to])>.154);
    s.owner=to;s.hold=0;s.passCount++;s.helping=-1;
    // The runner is still our assignment after Red swings the ball.
    receive(s.red&&s.locked&&s.runTime>0);
    if(s.locked&&from===s.user&&wherePassed)s.startSpot=wherePassed;
    s.cut=from;s.cutTime=2.65;
    s.side=p[from].y>.5?-1:1;
    setPhase('play');play('catch');
    if(!s.red){
      if(!s.locked)s.user=to;
      s.passes++;
      if(supporting()){
        if(from===s.user)tell('Give and go','You passed! Cut to the hoop for a pass back.',1.85);
        else offBallTip();
      }
      else if(cutToSpace){
        s.personal.opens++;
        if(s.passPlay!=='give')play('star');
        tell('Great cut!','You got open! Now pass, shoot or dribble.',2.25);
      }else if(s.locked)tell('Your ball!','Pass, shoot or take up to two dribbles.',2);
      else tell('Give and go',s.names[from]+' is cutting. Look for a pass back!',1.85);
      if(s.passPlay==='give')credit('give','Give and go',s.locked&&myBall()?
        'You passed, cut and got it back! Look at the hoop.':'You passed back to the cutter! Look at the hoop.');
      if(s.passPlay==='kick')credit('kick','Drive and kick','You drew the defender and found the wing!');
      if(s.passPlay==='swing')credit('swing','Switch sides','You moved the ball across the court. Look up!');
      if(s.passPlay==='extra')credit('extra','One more pass','That extra pass created space to shoot!');
      if(s.passPlay==='break')credit('break','Two on one','Great pass ahead! Finish the break.');
    }else if(s.locked)guardTip();
    else tell('Close out','Red passed! Tap a white shirt to switch or stay with your player.',1.7);
    checkClear();
    if(s.clearing&&myBall())tell('Clear the ball','Go left behind the arc before you shoot.');
  }
  function tipBall(ball,by){
    const m=s.motion,run=m.target.x-m.origin.x,rise=m.target.y-m.origin.y;
    const d=Math.max(.01,dist(m.target,m.origin));
    const side=by<0?1:((p[by].x-ball.x)*rise-(p[by].y-ball.y)*run>0?1:-1);
    s.loose={...ball,z:.48,vz:.46,vx:(.31*run-.41*side*rise/scale)/d,
      vy:(.31*rise+.41*side*run*scale)/d,by};
    s.passPlay='';s.intercept=false;s.cut=-1;s.cutTime=0;
    setPhase('loose');clearHelp();play('rim');
    tell('Loose ball!','Chase it with the stick. Get there first!',1.6);
  }
  // The first opponent to get both hands in the path wins possession.
  // Grazing the edge of a hand sends the ball into a live scramble.
  function flight(dt){
    const m=s.motion;
    const q=clamp((s.age/m.duration-m.release)/(1-m.release));
    if(!q)return;
    const ball=toward(m.origin,m.target,q),last=m.previous;
    m.previous=ball;
    // On the release tick only the portion after the ball left the
    // passer's hands can count. Sweep relative to each moving defender.
    const live=clamp((s.age-m.release*m.duration)/dt);
    let first=2,catcher=-1;
    for(const i of defence()){
      const a=p[i],reach=s.red&&i===s.user&&s.guard?.128:.074;
      const start=toward(a,before[i],live);
      const x=(start.x-last.x)*scale,y=start.y-last.y;
      const dx=(ball.x-a.x)*scale+x,dy=ball.y-a.y+y;
      const length=dx*dx+dy*dy,dot=x*dx+y*dy;
      const t=clamp(dot/(length||1)),gap=Math.hypot(x-dx*t,y-dy*t);
      if(gap<=reach){
        // The first hand to touch the ball wins, regardless of jersey order.
        const c=x*x+y*y-reach*reach;
        const hit=c<=0?0:(dot-Math.sqrt(Math.max(0,dot*dot-length*c)))/length;
        if(hit<first){catcher=i;first=hit}
      }else if(!m.direct&&gap<reach+.022&&gap<m.nearest){
        m.graze=i;m.nearest=gap;m.spot=toward(last,ball,t);
      }
    }
    if(catcher>=0){takePass(catcher);return}
    // Wait until the ball is moving away, so a clean catch is never
    // mistaken for a deflection on the frame before contact.
    if(m.graze>=0&&(dist(ball,p[m.graze])>m.nearest+.009||q===1)){
      tipBall(m.spot,m.graze);return;
    }
    if(q===1){
      const receiver=m.receiver;
      if(dist(ball,p[receiver])<=.125){takePass(receiver);return}
      const other=nearest(all.filter(i=>i!==s.owner),ball);
      if(dist(ball,p[other])<.097)takePass(other);
      else tipBall(ball,-1);
    }
  }
  function chase(dt){
    const a=s.loose;
    a.x+=a.vx*dt;a.y+=a.vy*dt;
    const drag=Math.exp(-dt*1.7);a.vx*=drag;a.vy*=drag;
    a.vz-=6.3*dt;a.z+=a.vz*dt;
    if(a.z<=0){
      a.z=0;
      if(a.vz<-.59){a.vz=-a.vz*.47;play('bounce')}
      else a.vz=0;
    }
    if(a.x<0||a.x>1||a.y<0||a.y>1){
      const last=a.by<0?s.owner:a.by;
      const next=last>=n?white:red;
      const to=nearest(next,a);
      p[to]=clip(pt(a.x,a.y));
      if((to>=n)!==s.red){
        s.red=to>=n;assign(to);s.clearing=!full&&!outside(p[to]);
        if(!s.red)s.stops++;
      }else{
        const clear=s.clearing;
        assign(to);s.clearing=clear&&!outside(p[to]);
      }
      setPhase('play');
      tell('Out of bounds',s.red?'Red ball. Find your player.':'White ball. Look for a teammate.',2);
      return;
    }
    if(s.age<.18)return;
    const nearestToBall=nearest(all,a);
    if(dist(a,p[nearestToBall])<.102||s.age>2.45){
      const changed=(nearestToBall>=n)!==s.red;
      if(changed){s.intercept=true;turnover(nearestToBall,true)}
      else{
        const clear=s.clearing,passes=s.passCount,start=s.tripStart;
        assign(nearestToBall);s.clearing=clear&&!outside(p[nearestToBall]);s.passCount=passes;s.tripStart=start;
        setPhase('play');play('catch');
      }
      tell(s.red?'Red recovered':'White recovered',s.red?'Stop the ball. Protect the hoop.':
        s.clearing?'Clear the arc first.':supporting()?'Get open for '+s.names[s.owner]+'!':'You won the loose ball! Look up.',1.9);
    }
  }
  function teammate(id=-1,stick=pt()){
    if(id===s.user||s.red&&id>=n)return;
    wake();
    if(s.phase!=='play'&&!(s.red&&!s.locked&&['pass','shot'].includes(s.phase)))return;
    if(s.locked&&!myBall()){
      if(id<0)makeRun();
      return;
    }
    if(s.red){
      if(id<0){
        // Prefer the on-ball defender. Cycle through the others when already there.
        const choices=white.slice().sort((a,b)=>dist(p[a],p[s.owner])-dist(p[b],p[s.owner]));
        id=choices.find(i=>i!==s.user);
      }
      if(!white.includes(id))return;
      s.user=id;s.assignment=s.matchups.indexOf(id);
      s.inPosition=false;s.positionTime=0;
      clearHelp();play('tap');tell('Switch','You’re '+s.names[id]+'. Guard '+s.names[s.assignment]+' near the gold shield.',1.65);
      return;
    }
    if(id<0){
      const green=s.outlet>=0?s.outlet:s.hintKid;
      if(green>=0&&safePass(green)){pass(green);return}
      id=bestPass(true);
      if(id<0)id=bestPass();
      if(Math.hypot(stick.x,stick.y)>.55){
        let score=.55;
        const a=p[s.owner];
        for(const i of white)if(i!==s.owner){
          const b=p[i],dot=((b.x-a.x)*scale*stick.x+(b.y-a.y)*stick.y)/Math.max(.01,dist(a,b));
          if(dot>score){id=i;score=dot}
        }
        // A deliberate pivot aimed straight at a red shirt is a live pass.
        if(s.pickedUp&&score<.88)for(const i of red){
          const b=p[i],dot=((b.x-a.x)*scale*stick.x+(b.y-a.y)*stick.y)/Math.max(.01,dist(a,b));
          if(dot>.965&&dot>score){id=i;score=dot}
        }
      }
    }
    pass(id);
  }
  function shoot(made){
    const {mark,level}=pressure();
    s.dribbling=false;s.bouncePhase=0;
    s.mark=mark;s.made=made;s.contested=level>.37;s.denied=false;
    s.rebounder=-1;s.roll=random();
    clearHelp();
    const d=dist(p[s.owner],hoop());
    setPhase('shot',.84+Math.min(.48,d*.52));
    play('shoot');
    if(!myBall()){
      if(s.red)tell('Shot!','Guard close, then move in for the rebound.',1);
      else tell(s.names[s.owner]+' shoots!','Move in for the rebound.',1);
      s.made=s.roll<(.84-.3*clamp(d)-level*.41);
      if(s.red&&full&&d>.87)s.made=s.roll<Math.max(.015,.48-(d-.87)*.8-level*.41);
      if(s.red&&mark===s.user&&s.guard&&level>.62){s.made=false;s.denied=true}
    }else tell(d<.255?'Layup':'Shot!','Follow the ball to the hoop.',1);
  }
  function startAction(){
    wake();
    if(supporting()){
      if(s.phase==='play')call();
      return;
    }
    if(s.red){
      if(['play','pass','shot'].includes(s.phase)){
        s.held=s.guard=true;s.hands=1.3;
        if(s.locked&&s.phase==='play')guardTip(!s.inPosition);
      }
      return;
    }
    if(s.phase==='aim'){finishShot();return}
    if(s.phase!=='play')return;
    if(s.clearing){
      hint();play('retry');return;
    }
    const {level}=pressure(),d=dist(p[s.owner],hoop());
    // Shooting is always possible. Closer looks, assists and a string of
    // misses widen the band. A tight closeout or a very long shot narrows it.
    const range=.32-.25*clamp((d-.17)/.92);
    s.band=clamp(range-.126*level+(s.passCount?.038:0)+Math.min(.07,s.misses*.024),.052,.355);
    if(s.dribbling)plant();
    s.value=0;s.tapAim=false;
    clearHelp();setPhase('aim');
  }
  function finishShot(){
    if(s.phase!=='aim')return;
    s.tapAim=false;
    shoot(Math.abs(s.value-.5)<=s.band);
  }
  function letGo(quick){
    if(s.red){s.held=false;s.hands=quick?Math.max(s.runTime,1.18):.2;return}
    if(s.phase!=='aim')return;
    if(quick)s.tapAim=true;else finishShot();
  }
  function onRim(){
    if(s.made){
      play('swish');
      if(s.red)s.them+=2;
      else{
        s.us+=2;s.misses=0;s.baskets++;
        if(s.passCount)s.assists++;
        if(s.locked){
          if(myBall())s.personal.points+=2;
          else if(s.passCount&&s.lastPasser===s.user)s.personal.assists++;
        }
        play('score');
      }
      s.banner=s.red?'Red +2':s.passCount?'Assist! +2':'White +2';
      if(s.locked&&!s.red)s.banner=myBall()?'You scored! +2':
        s.passCount&&s.lastPasser===s.user?'Your assist! +2':s.names[s.owner]+' +2';
      const end=s.us>=s.goal||s.them>=s.goal;
      tell(end?'Good game!':full?'Change ends':'Make it, take it',
        end?'Give the other team a high five!':full?
          (s.red?'White ball. Look up the court!':'Get back! Defend the left basket.'):
          (s.red?'Red':'White')+' scored! Start again outside the arc.',2);
      if(myBall()&&s.catchDistance>.43&&dist(p[s.owner],hoop())<.27&&!s.contested){
        credit('drive','Take the lane',full?'Open drive! Now run back on defence.':'Open drive! White starts again outside the arc.');
      }
      setPhase('basket',1.46);
      return;
    }
    play('rim');
    if(myBall())s.misses++;
    const a=hoop();
    // Rebound position depends on which side the shot came from. Inside
    // position and a small box-out advantage can beat a taller crowd.
    const drop=clip(pt(a.x-dir()*(.066+random()*.096)/scale,.5+(p[s.owner].y<.5?1:-1)*(.035+.09*random())));
    let best=Infinity;
    for(const i of all){
      const onDefence=(i<n)===s.red;
      const block=onDefence&&dist(a,p[i])<dist(a,p[s.owner])?.047:0;
      const value=dist(drop,p[i])-block+(i===s.owner?.115:0);
      if(value<best){best=value;s.rebounder=i}
    }
    s.drop=drop;
    setPhase('gather',.68,s.rebounder);
    tell('Miss!','Box out and catch with two hands.',.68);
    if(s.denied)credit(s.passCount?'close':'wall',s.passCount?'Close out':'Stop the drive','Your hands changed that shot!');
  }
  function finishMotion(){
    if(s.phase==='shot')onRim();
    else if(s.phase==='gather'){
      const to=s.rebounder;
      if((to>=n)!==s.red)turnover(to,false);
      else{
        s.owner=to;s.hold=0;s.passCount=0;s.cut=-1;s.cutTime=0;s.tripStart=s.t;
        if(!s.red){s.boards++;if(!s.locked)s.user=to}
        s.clock=0;receive();setPhase('play');play('catch');
        if(supporting())tell('Second chance','Find space while '+s.names[to]+' has the ball!');
        else tell('Second chance',s.red?'Red got it back! Guard the basket.':'Your team caught it! Shoot or pass back out.');
      }
    }else if(s.phase==='basket'){
      s.banner='';
      if(s.us>=s.goal||s.them>=s.goal)setPhase('end');
      else restart(full?!s.red:s.red);
    }
  }
  function advice(show){
    if(supporting()){offBallTip(show);return}
    if(s.red&&(s.locked||s.assignment!==s.owner)){guardTip(show);return}
    const a=p[s.owner],rim=hoop(),d=dist(a,rim);
    let target=null,kid=-1,mode,message;
    if(s.red){
      const spot=guardSpot(),behind=dist(p[s.user],rim)>d+.09;
      target=spot;
      if(s.pickedUp&&s.phase==='play'){
        const i=bestPass();
        target=toward(a,p[i],.59);mode='Deny the pass';
        message='Red stopped dribbling. Can you step into the lane?';
      }else if(s.phase==='pass'&&!s.intercept){
        target=guardSpot(s.motion.receiver);mode='Close out';message='Follow the pass and get to the new shooter.';
      }else if(dist(a,p[s.user])<.238&&!behind){
        mode='Arms wide';message='Hold Guard. Stay in front with your arms wide.';
      }else if(behind){
        mode='Get back';message=full?'Run left. Protect your hoop before chasing the ball.':'Get back between the dribbler and the hoop.';
      }else if(dist(a,p[s.user])>.46){
        mode='Help out';message='Switch to a closer teammate or guard the passing lane.';
      }else{
        mode='Stop the drive';message='Move between the ball and the hoop. Hold Guard.';
      }
    }else{
      const laneMate=bestPass(true),{level}=pressure();
      const name=s.names[laneMate];
      if(s.pickedUp){
        const open=!s.clearing&&d<.433&&level<.38;
        mode='Find a pass';
        if(open)mode='Open shot';
        message=open?'You have room to shoot! Keep one foot still.':
          s.clearing?(laneMate<0?'Keep one foot still. Wait for an open pass outside the arc.':'Pass to '+name+' outside the arc.'):
          laneMate<0?'Keep one foot still. Wait for a clear pass.':
          show?'Turn and pass to '+name+'. Keep one foot still.':'Turn on one foot. Look for a passing lane.';
        if(!open)kid=laneMate;
      }else if(s.clearing){
        mode='Clear the ball';message=laneMate<0?'Red blocks the pass. Dribble left past the arc.':
          'Pass to '+name+' outside the arc or dribble left.';
        target=pt(.32,.5);kid=laneMate;
      }else if(full&&a.x<.48){
        mode='Move up court';message=laneMate<0?'Find space. Dribble right.':'Dribble right or pass to '+name+'.';
        kid=laneMate;
        target=pt(.55,a.y);
      }else if(level<.39&&d<.48){
        mode='Open shot';message='You have room! Let go of Shoot in green.';
      }else if(laneMate>=0&&(level>.38||s.cut===laneMate&&s.cutTime>0)){
        mode=s.cut===laneMate?'Give and go':'Draw and pass';
        message=show?'Pass to '+name+'. Look where the defender moved!':
          s.cut===laneMate?'Your passer cut to the hoop. Can you pass back?':'Red came over! Who has room for a shot?';
        kid=laneMate;
      }else{
        const high=pt(Math.min(.79,a.x+.23),.275),low=pt(high.x,.725);
        const space=z=>dist(z,p[nearest(red,z)]);
        target=space(high)>space(low)?high:low;
        mode='Find a gap';message=level>.5?'Go around the defender. Try the other side.':'Dribble into space. Look up for a pass.';
      }
    }
    if(show){s.guide=target;s.hintKid=kid;s.guideTime=5.8}
    tell(mode,message,show?3.6:1.68);
  }
  function hint(){
    if(!['play','ready','pass'].includes(s.phase))return;
    advice(true);
  }
  // With no direct outlet, pivot and try to lead a runner away from
  // their defender. A rushed pass into space can become a loose ball.
  function escapePass(){
    const a=p[s.owner],rim=hoop();
    let best=null;
    for(const i of red)if(i!==s.owner){
      for(const radius of [.12,.205,.29])for(let j=0;j<12;j++){
        const q=clip(pt(p[i].x+radius*Math.cos(j*Math.PI/6)/scale,p[i].y+radius*Math.sin(j*Math.PI/6)));
        const {gap,len,space}=route(i,a,q);
        if(len<.18)continue;
        const reach=.317*(.276+Math.min(.605,len*.47));
        const advance=dist(a,rim)-dist(q,rim);
        const score=Math.min(gap,.18)*4+Math.min(space,.2)-Math.max(0,dist(p[i],q)-reach)*3+
          (gap<.1?-3:0)+(s.clearing?(outside(q)?.65:0)-q.x*.48:advance*(s.t-s.tripStart>8?1.6:.54))-len*.21;
        if(!best||score>best.score)best={i,q,score,gap};
      }
    }
    if(best&&(best.gap>.12||s.t-s.pickTime>2.55)){
      pass(best.i,best.q);
      tell('Tight defence!','Red passed into space. Watch the runner!',1.45);
    }
  }
  // Each AI ball handler reads the defence after each bounce. When help
  // comes across, reward the open runner.
  function attackAI(){
    const a=p[s.owner],rim=hoop(),d=dist(a,rim),{level}=pressure();
    const to=bestPass(s.red),r=to<0?null:route(to);
    const laneOpen=r&&r.gap>.102,ahead=r&&dist(r.to,rim)<d-.11;
    const free=laneOpen&&r.space>.177;
    const gathered=s.pickedUp&&s.t-s.pickTime>.33;
    // Do not let a string of emergency outlets loop in the backcourt.
    // Late in the possession take the long shot instead of retreating.
    if(s.red&&full&&gathered&&s.t-s.tripStart>18&&(!ahead||d<.9))return shoot(false);
    if(s.red&&!r&&(s.clearing||d>.77)&&s.pickedUp&&s.t-s.pickTime>1.75)return escapePass();
    if(supporting()&&s.callTime>0){
      if(available()){
        // Release while the cutter is still open. The pass animation
        // already includes a wind-up before the ball leaves the hands.
        if(s.hold>.26&&s.t-(s.calledAt??0)>.08)pass(s.user);
        return;
      }
      // Give the caller time to cut without letting repeated taps stall play.
      if(s.hold<3.1&&s.t-s.tripStart<10.5)return;
    }
    if(supporting()&&s.hold<1.28&&d>.28)return;
    if(s.clearing){
      if(!r)return;
      if(s.hold>.69&&outside(r.to)&&(laneOpen||gathered))pass(to);
      else if(gathered&&s.t-s.pickTime>1.14)pass(to);
      return;
    }
    if(s.hold<.79)return;
    const long=s.t-s.tripStart>10.5||s.passCount>=4;
    const ready=s.hold>s.nextAI||gathered||s.bounces>0&&s.bouncePhase>.8;
    const quickLook=d<.29&&level<.43;
    const cut=laneOpen&&to===s.cut&&r.space>.14&&ahead;
    if(quickLook&&s.hold>1.06){shoot(false);return}
    if(!long&&(cut||free&&(ahead||level>.58))&&s.hold>.94){pass(to);return}
    if(!ready)return;
    if(long&&d<.87){shoot(false);return}
    if(full&&face(a.x)<.49||d>.77){
      if(r&&(ahead&&laneOpen||gathered||s.hold>2.6))pass(to);
      return;
    }
    if(!long&&laneOpen&&(level>.65||d>.50&&ahead||s.strategy===1&&!s.passCount)){
      pass(to);return;
    }
    // Give a cutter time to get free before settling for a contested shot.
    if(!r&&gathered&&s.t-s.pickTime<.85)return;
    if(d<.43&&level<.53||long&&d<.68||gathered||s.hold>2.54){
      if(!long&&free&&d>.34&&level>.46)pass(to);
      else shoot(false);
    }
  }
  // Under pressure, send one teammate wide and a different one to the
  // guard's shoulder. Use real gaps between players to get there.
  function clearRun(i,q){
    return all.every(j=>i===j||dist(q,p[j])>.174&&lane(p[i],q,j)>.154);
  }
  function around(i,goal){
    // If a player cuts across the route, take a short step around their hip.
    if(clearRun(i,goal))return goal;
    const a=p[i],heading=Math.atan2(goal.y-a.y,(goal.x-a.x)*scale);
    for(const turn of [.8,-.8,1.35,-1.35,1.85,-1.85]){
      const q=clip(pt(a.x+.19*Math.cos(heading+turn)/scale,a.y+.19*Math.sin(heading+turn)));
      if(dist(a,q)>.13&&clearRun(i,q))return q;
    }
    return a;
  }
  function findOutlet(plan){
    const a=p[s.user];
    let best=-Infinity;
    const spots=[];
    for(let k=0;k<16;k++){
      const angle=k*Math.PI/8;
      for(const r of [.29,.465])spots.push(clip(pt(a.x+r*Math.cos(angle)/scale,a.y+r*Math.sin(angle))));
    }
    plan.helper=-1;
    for(const i of white)if(i!==s.user&&i!==plan.pick){
      for(const q of [p[i],...spots]){
        const run=dist(p[i],q);
        if(run>.7||dist(a,q)<.23||all.some(j=>j!==i&&dist(p[j],q)<.174))continue;
        const r=route(i,a,q);
        if(!openLane(r))continue;
        const value=Math.min(.30,r.space)+Math.min(.23,r.gap)*1.8-
          Math.abs(r.len-.42)*.24-run*.72+.22*(dist(a,hoop())-dist(q,hoop()))-
          (clearRun(i,q)?0:.14);
        if(value>best){
          best=value;plan.helper=i;plan.goal=pt(q.x,q.y);
        }
      }
    }
    plan.nextLook=s.t+.24;
  }
  function findScreen(plan){
    const a=p[s.user],b=p[plan.mark],d=dist(a,b)||1;
    const x=(b.x-a.x)*scale/d,y=(b.y-a.y)/d;
    let best=.46;
    for(const side of [-1,1])for(const turn of [0,.35,.71]){
      const across=.213*Math.cos(turn),extra=.213*Math.sin(turn);
      const q=clip(pt(b.x+(x*extra-side*y*across)/scale,b.y+y*extra+side*x*across));
      const t=clamp(projection(a,plan.goal,q));
      if(dist(q,b)<.198||dist(q,a)<.216||dist(q,toward(a,plan.goal,t))<.17)continue;
      for(const i of white)if(i!==s.user&&i!==plan.helper){
        const run=dist(p[i],q)+.06*turn+(clearRun(i,q)?0:.055);
        if(run<best&&all.every(j=>j===i||dist(p[j],q)>.174)){
          best=run;plan.pick=i;plan.post=q;plan.expires=s.t+1.95;
        }
      }
    }
    plan.nextScreen=s.t+.26;
  }
  function helpHandler(){
    const {mark,level}=pressure(),a=p[s.user];
    let plan=s.support;
    if(plan&&(dist(a,p[plan.mark])>.31||mark!==plan.mark&&level>.52)){
      clearSupport();plan=null;
    }
    if(!plan){
      if(mark<0||level<(s.dribbling?.05:.27))return;
      plan=s.support={mark,pick:-1,helper:-1,nextScreen:s.t};
      findOutlet(plan);
    }
    if(s.t>=plan.nextLook){
      if(plan.helper<0||!openLane(route(plan.helper,a,plan.goal)))findOutlet(plan);
      else plan.nextLook=s.t+.24;
    }
    // Finish each avoidance step before choosing another side of the marker.
    const steer=s.t>=(plan.nextStep??0);
    if(steer)plan.nextStep=s.t+.18;
    if(plan.helper>=0&&(steer||plan.runner!==plan.helper)){
      plan.runner=plan.helper;plan.way=around(plan.helper,plan.goal);
    }
    if(plan.pick<0&&!plan.plantedAt&&plan.helper>=0&&s.t>=plan.nextScreen&&
      !s.pickedUp&&!s.clearing&&s.bounces<2)findScreen(plan);
    if(plan.pick<0)return;
    const i=plan.pick,b=p[plan.mark];
    if(s.pickedUp||s.t>plan.expires||dist(b,plan.post)>.31){
      plan.pick=s.screener=-1;
      plan.pickWay=null;
    }else if(!plan.plantedAt&&dist(p[i],plan.post)<.023&&dist(p[i],b)>.18){
      // Leave a step of room, stop first, then announce the screen.
      plan.plantedAt=s.t;
    }else if(plan.plantedAt&&s.t-plan.plantedAt>.12&&s.screener<0){
      s.screener=i;
      tell('Screen!','Dribble past '+s.names[i]+'’s shoulder.',1.35);
    }else if(!plan.plantedAt&&(steer||!plan.pickWay))plan.pickWay=around(i,plan.post);
  }
  function showOutlet(){
    const plan=s.support;
    if(!plan)return;
    const i=plan.helper,previous=s.outlet;
    if(i>=0&&safePass(i)){
      if(plan.safe!==i){plan.safe=i;plan.safeAt=s.t}
      if(s.t-plan.safeAt>.08)s.outlet=i;
    }else plan.safe=-1;
    if(s.outlet!==i||plan.safe<0)s.outlet=-1;
    if(previous>=0&&s.outlet<0&&s.mode===s.names[previous]+' is open!'){
      tell('Watch Red','That gap closed. Look for another pass.',.9);
    }
    if(s.outlet>=0&&plan.shown!==i&&s.screener<0){
      plan.shown=i;
      tell(s.names[i]+' is open!','Tap Pass or tap '+s.names[i]+' in white.',1.45);
    }
  }
  // When the dribbler has picked up, one teammate shows for a short
  // return pass. The others keep width or cut behind an overplaying guard.
  function support(i,base){
    const a=p[s.owner],slot=s.lanes.indexOf(i),guard=s.matchups[i];
    const side=slot===1||slot===3?-1:slot===2||slot===4?1:a.y>.5?-1:1;
    const risky=lane(a,base,guard)<.117;
    const gettingDenied=lane(a,p[i],guard)<.108;
    if(!s.pickedUp&&!risky&&!gettingDenied)return base;
    const sideX=face(a.x);
    const choices=[base,
      clip(pt(face(sideX-.132/scale),a.y+side*.34)),
      clip(pt(face(sideX+.188/scale),a.y+side*.31)),
      clip(pt(face(sideX+.27/scale),.50+side*.16))];
    if(!s.pickedUp&&gettingDenied)choices.push(pt(face(full?.838:.76),.5+side*.12));
    if(s.clearing)choices.push(pt(.22,.5),pt(.41,.5+side*.32));
    let max=-Infinity,chosen=base;
    for(const q of choices){
      if(s.clearing&&!outside(q))continue;
      let room=1,gap=1,friend=1;
      for(const j of defence()){
        room=Math.min(room,dist(p[j],q));gap=Math.min(gap,lane(a,q,j));
      }
      for(const j of team())if(j!==i)friend=Math.min(friend,dist(p[j],q));
      const score=Math.min(.26,room)+Math.min(.225,gap)*1.54+
        Math.min(.32,friend)*1.42-dist(q,p[i])*.56-(dist(q,a)<.205?.64:0)+(q===base?.08:0);
      if(score>max){chosen=q;max=score}
    }
    return chosen;
  }
  // The two wings widen when a player drives, then take turns cutting.
  // In 5v5 the two extra players fill a corner and a trail position.
  function offBall(i){
    const a=p[s.owner],depth=face(a.x);
    const slot=s.lanes.indexOf(i);
    const side=slot===1||slot===3?-1:slot===0?(a.y<.5?1:-1):1;
    if(s.clearing){
      const wing=pt(slot%2?.22:.334,.5+.29*side);
      return s.red&&s.pickedUp?support(i,wing):wing;
    }
    if(full&&depth<.51){
      // A wing comes back to help a teammate trapped in the backcourt.
      const show=s.pickedUp&&slot===(a.y<.5?1:2);
      const ahead=show?.14:slot>=3?.412:.213;
      return support(i,pt(face(Math.min(.837,depth+ahead)),.5+side*(show?.23:slot>=3?.206:.312)));
    }
    // A give-and-go and an off-ball cut are different runs. Only one
    // player cuts at a time to leave the middle open for the dribbler.
    if(s.cut===i&&s.cutTime>0&&depth>(full?.51:.22))
      return pt(face(full?.862:.798),.5+(a.y<.5?.12:-.12));
    const rhythm=(s.clock+.95)%7;
    const wing=(Math.floor((s.clock+.95)/7)+s.round)%2+1;
    if(!s.passCount&&slot===wing&&rhythm>3.6&&rhythm<5.94&&depth<(full?.8:.65))
      return pt(face(full?.828:.764),.5+side*.085);
    if(slot===0)return support(i,pt(face(full?.549:.221),.5+side*.105));
    const x=full?(slot>=3?.858:.622):.531;
    const y=.50+side*(full?(slot>=3?.264:.339):.33);
    if(Math.abs(a.y-y)<.18&&Math.abs(depth-x)<.156){
      return pt(face(slot>=3?.688:full?.531:.254),.49-side*.03);
    }
    return support(i,pt(face(x+Math.sin(s.clock*1.32+i)*.047),y+Math.cos(s.clock*1.6+i)*.021));
  }
  // Compare short dribbles from the passer's side of the defence. A call
  // asks for the ball, without moving the child's jersey for them.
  function callAngle(){
    const a=p[s.owner],target=lead(s.user);
    if(available())return a;
    if(s.callSpot&&s.t<s.nextAngle)return s.callSpot;
    let best=a,score=-Infinity;
    for(let k=0;k<12;k++){
      const angle=k*Math.PI/6;
      const q=clip(pt(a.x+Math.cos(angle)*.25/scale,a.y+Math.sin(angle)*.25));
      if(!clearRun(s.owner,q))continue;
      const r=route(s.user,q,target);
      const value=Math.min(.24,r.gap)*2-Math.abs(.47-r.len)*.25+
        (openLane(r)?.55:0)+(s.clearing&&!outside(target)?.55*(a.x-q.x):0);
      if(value>score){score=value;best=q}
    }
    s.callSpot=best;s.nextAngle=s.t+.26;
    return best;
  }
  function handler(){
    const a=p[s.owner],rim=hoop(),side=s.side;
    // A covered call must not pull the passer backwards indefinitely.
    if(supporting()&&s.callTime>0&&s.t-s.tripStart<10.5)return callAngle();
    if(s.clearing)return pt(.235,.5+side*.22);
    if(full&&face(a.x)<.465)return pt(face(.61),.5+side*.18);
    // Probe the less crowded side, then cross over if the defender slides.
    if(!s.driveSide||s.bounces===1&&!s.crossed){
      const room=k=>{
        const q=clip(pt(a.x+dir()*.218/scale,a.y+.155*k));
        return Math.min(...defence().map(i=>dist(p[i],q)))-.24*dist(q,rim);
      };
      const high=room(-1),low=room(1);
      if(!s.driveSide||Math.abs(high-low)>.094)s.driveSide=Math.abs(high-low)<.03?side:high>low?-1:1;
      if(s.bounces===1)s.crossed=true;
    }
    if(pressure().level>.49)return clip(pt(a.x+dir()*.11/scale,a.y+s.driveSide*.232));
    return pt(rim.x-dir()*.085/scale,.5+s.driveSide*.071);
  }
  // Read the runner’s last step across the lane. A straight drive should
  // meet a planted defender, so only lead the sideways component.
  function slideSpot(j,gap){
    const a=p[j],rim=hoop(),d=dist(a,rim)||1;
    const spot=stepTo(a,rim,Math.min(gap,d*.75));
    const x=(rim.x-a.x)*scale/d,y=(rim.y-a.y)/d;
    const slide=(x*v[j].y-y*v[j].x*scale)*.16;
    return clip(pt(spot.x-y*slide/scale,spot.y+x*slide));
  }
  // Shade the passing lane without getting pulled behind a cutter.
  function coverRunner(player){
    const spot=slideSpot(player,.17),ball=p[s.owner];
    return stepTo(spot,ball,Math.min(.048,dist(spot,ball)*.07));
  }
  // Plant for the stop, then take a short recovery step. A well-timed
  // crossover can beat this commitment, but the next drive is defended.
  function recovering(i){
    return i===s.setGuard&&s.t<s.setUntil+.65;
  }
  // Stay with drives and hard cuts. Leave room for a pass to a
  // teammate who is moving out, or has already beaten their defender.
  function contain(i,player){
    const a=p[player],rim=hoop(),d=dist(a,rim);
    if(dist(a,p[i])>.42||dist(p[i],rim)>d)return false;
    if(player===s.owner)return s.dribbling&&!recovering(i);
    const towardRim=(rim.x-a.x)*v[player].x*scale*scale+(rim.y-a.y)*v[player].y;
    return towardRim>.09*d;
  }
  function defenceTarget(i,player,sliding){
    const a=p[s.owner],rim=hoop();
    // Close out on the wing during the pass, before the dribble starts.
    if(s.phase==='pass'&&s.motion.receiver===player)return slideSpot(player,.17);
    // A runner ahead of the ball still needs a basket-side defender.
    if(full&&face(a.x)<.43&&(s.phase==='pass'||face(p[player].x)<.43)){
      const runner=p[player];
      return pt(face(Math.max(.49,face(runner.x)+.108)),.5+(runner.y-.5)*.86);
    }
    if(player===s.owner){
      if(recovering(i))return stepTo(a,rim,.076);
      return s.dribbling?slideSpot(player,.22):guardSpot();
    }
    if(i===s.helping)return stepTo(a,rim,.132);
    const other=p[player];
    if(s.pickedUp&&s.phase==='play'&&s.t-s.pickTime>.35&&dist(a,other)>.27){
      // Deny a nearby passing lane but leave the far side open for a reversal.
      const distance=dist(a,other);
      if(distance<.51&&i===s.matchups[bestPass()])return stepTo(other,a,.096);
    }
    return sliding?coverRunner(player):toward(stepTo(other,rim,.153),a,.09);
  }
  function helpDefence(){
    const a=p[s.owner],rim=hoop();
    if(dist(a,rim)>.421||s.clearing||s.phase!=='play'){s.helping=-1;return}
    const main=s.matchups[s.owner];
    const lead=dist(a,rim)-dist(p[main],rim);
    if(s.helping<0&&(dist(a,p[main])>.23||lead<.04)){
      const options=defence().filter(i=>i!==main&&i!==s.user);
      if(options.length)s.helping=nearest(options,stepTo(a,rim,.132));
    }
    if(lead>.093&&dist(a,p[main])<.183)s.helping=-1;
  }
  function resolveBodies(dt,fixed){
    // A defender set squarely in front can hold their ground. Do not turn
    // a straight drive into a push or an automatic slide around the guard.
    if(s.phase==='play'&&s.dribbling){
      const a=p[s.owner],drive=v[s.owner];
      for(const i of defence()){
        const x=(p[i].x-a.x)*scale,y=(p[i].y-a.y)*bodyY;
        const d=Math.hypot(x,y),vx=drive.x*scale,vy=drive.y*bodyY;
        if(d>bodyGap+.005||vx*x+vy*y<=.924*d*Math.hypot(vx,vy))continue;
        drive.x=drive.y=0;
        if(s.setGuard!==i&&myBall())tell('Lane closed','Go around Red or pass to an open teammate.',1.2);
        s.setGuard=i;s.setUntil=s.t+.27;
        break;
      }
      // Committing to the stop leaves a moment for a crossover.
      if(s.setUntil>s.t&&s.setGuard!==s.user)v[s.setGuard].x=v[s.setGuard].y=0;
    }
    for(const i of all){
      const a=p[i];
      before[i].x=a.x;before[i].y=a.y;
      a.x+=v[i].x*dt;a.y+=v[i].y*dt;clip(a);
    }
    // Restore space along the contact normal. Charge the correction to
    // whoever moved into that space, preserving sideways movement. Iterate
    // for screens, groups under the hoop and players against a sideline.
    for(let round=0;round<8;round++){
      let contact=false;
      for(let i=0;i<2*n-1;i++)for(let j=i+1;j<2*n;j++){
        const a=p[i],b=p[j],x=(b.x-a.x)*scale,y=(b.y-a.y)*bodyY;
        const d2=x*x+y*y;
        if(d2>=bodyGap*bodyGap)continue;
        const d=Math.sqrt(d2),overlap=bodyGap-d;
        if(overlap<.00001)continue;
        contact=true;
        const nx=d?x/d:1,ny=d?y/d:0;
        const intoA=Math.max(0,(a.x-before[i].x)*nx*scale+(a.y-before[i].y)*ny*bodyY);
        const intoB=Math.max(0,(before[j].x-b.x)*nx*scale+(before[j].y-b.y)*ny*bodyY);
        let share=intoA+intoB>1e-7?intoA/(intoA+intoB):.5;
        if(s.screener===i)share=0;
        if(s.screener===j)share=1;
        if(fixed&&s.owner===i)share=0;
        if(fixed&&s.owner===j)share=1;
        const dx=overlap*nx/scale,dy=overlap*ny/bodyY;
        a.x-=dx*share;a.y-=dy*share;b.x+=dx*(1-share);b.y+=dy*(1-share);
        clip(a);clip(b);
      }
      if(!contact)break;
    }
    // Lead passes and the next acceleration must use actual motion, not
    // speed accumulated while pressing into another player or the boundary.
    for(const i of all){
      const dx=p[i].x-before[i].x,dy=p[i].y-before[i].y;
      const elapsed=Math.max(dt,Math.hypot(dx*scale,dy)/.41);
      v[i].x=dx/elapsed;v[i].y=dy/elapsed;
    }
  }
  function move(dt,stick){
    const a=p[s.owner],speed=full?.405:.366;
    const active=s.phase==='play',passing=s.phase==='pass',shot=s.phase==='shot';
    helpDefence();
    if(active&&myBall())helpHandler();
    const plan=s.support;
    const released=passing&&s.locked&&myBall()&&s.age>s.motion.duration*.39;
    const fixed=(s.phase==='play'&&(!s.dribbling||s.pickedUp))||(passing&&!released)||shot;
    const chaseBall=s.phase==='loose';
    const runners=chaseBall?[nearest(white,s.loose),nearest(red,s.loose)]:[];
    for(const i of all){
      const own=s.owner===i,off=(i>=n)===s.red;
      let goal=null,pace=0,dx=0,dy=0;
      if(own&&fixed||i===plan?.pick&&plan.plantedAt){
        v[i].x=0;v[i].y=0;
        continue;
      }
      if(chaseBall&&(i!==s.user||Math.hypot(stick.x,stick.y)<.1)){
        if(runners.includes(i)){goal=s.loose;pace=.39}
      }else if(s.phase==='gather'){
        if(i===s.rebounder){goal=s.drop;pace=.41}
      }else if(s.phase==='basket'){
        // Plant both feet during the release.
      }else if(i===s.user){
        const force=Math.hypot(stick.x,stick.y);
        if(passing&&s.motion.receiver===i){
          // Meet a pass, even when a young player is still holding the stick.
          goal=s.motion.target;pace=speed;
        }else if(force>.08){
          const f=speed*(s.guard?.85:1)/Math.max(1,force);
          dx=stick.x*f/scale;dy=stick.y*f;
        }else if(s.runTime>0&&(active||s.red&&passing)){
          goal=s.red?matchRoute():s.runTarget;pace=speed;
          if(!s.red&&dist(goal,p[i])<.04)s.runTime=0;
        }else if(s.guard&&s.red&&active){
          const mark=s.assignment;
          if(dist(p[mark],p[i])<.35){
            goal=matchup();
            // From behind, take the same shoulder route as Match Up.
            // Steering still takes priority over this short Guard assist.
            if(dist(p[i],hoop())>dist(p[mark],hoop()))goal=matchRoute(goal);
            pace=speed*.86;
          }
        }
      }else if(passing&&s.motion.receiver===i){
        goal=s.motion.target;pace=.317;
      }else if(shot){
        const rim=hoop(),side=(i%2?.17:-.17);
        goal=pt(rim.x-dir()*(.07+(i%3)*.06)/scale,.5+side);
        pace=off?.179:.236;
      }else if(i===plan?.helper||i===plan?.pick){
        goal=i===plan.pick?plan.pickWay:plan.way;pace=.355;
      }else if(off){
        goal=own?handler():offBall(i);
        pace=own?(s.clearing?.321:full&&face(a.x)<.51?.306:.25):
          s.cut===i?.329:full&&face(a.x)<.51?.334:.236;
      }else{
        const player=s.lanes.find(j=>s.matchups[j]===i);
        const sliding=active&&(i===s.helping||contain(i,player));
        goal=defenceTarget(i,player,sliding);
        pace=(sliding||full&&face(a.x)<.51)?.311:s.red?.215:.209;
        if(passing){
          const m=s.motion;
          const q=clamp((s.age/m.duration-m.release)/(1-m.release));
          const where=projection(m.origin,m.target,p[i]);
          // Hold a passing lane we already occupy. A nearby defender can
          // take a short step to the ball after reading the throw.
          if(where>q&&where<1){
            const block=toward(m.origin,m.target,where);
            if(dist(block,p[i])<(s.age>.13?.118:.096)){
              goal=block;pace=.27;
            }
          }
        }
      }
      if(goal){
        const d=dist(p[i],goal),f=Math.min(4.4,pace/(d||.001));
        dx=(goal.x-p[i].x)*f;dy=(goal.y-p[i].y)*f;
      }
      const accel=1-Math.exp(-(i===s.user?19:9)*dt);
      v[i].x+=(dx-v[i].x)*accel;v[i].y+=(dy-v[i].y)*accel;
    }
    resolveBodies(dt,fixed);
  }
  function step(dt,stick=pt()){
    if(!Number.isFinite(dt)||dt<=0)return;
    if(dt>1/45){
      const count=Math.ceil(dt*90);
      for(let i=0;i<count;i++)step(dt/count,stick);
      return;
    }
    s.t+=dt;
    const steering=Math.hypot(stick.x,stick.y)>.08;
    if(s.phase==='ready'&&(steering||supporting()&&s.t-s.receiveTime>1.05))wake();
    if(s.phase==='end'||s.phase==='ready')return;
    s.age+=dt;
    if(s.callTime>0)s.callTime=Math.max(0,s.callTime-dt);
    if(s.runTime>0){
      s.runTime=steering?0:Math.max(0,s.runTime-dt);
      if(!s.runTime&&s.guide===s.runTarget)clearHelp();
    }
    if(s.phase==='aim'){
      const cycle=s.age/1.56%2;
      s.value=cycle>1?2-cycle:cycle;
      return;
    }
    if(s.guideTime>0&&(s.guideTime-=dt)<=0)clearHelp();
    if(s.hands>0&&!s.held)s.hands=Math.max(0,s.hands-dt);
    s.guard=s.held||s.hands>0;
    s.notice-=dt;
    s.cutTime-=dt;if(s.cutTime<=0)s.cut=-1;
    if(s.phase==='play')dribble(dt,stick);
    move(dt,stick);
    if(s.red&&(s.locked||s.assignment!==s.owner)&&(s.phase==='play'||s.phase==='pass'))trackGuard(dt);
    if(s.phase==='play'){
      s.clock+=dt;s.hold+=dt;
      checkClear();
      if(!myBall())attackAI();
      else{
        showOutlet();
        const passingTip=s.hintKid>=0||s.clearing||s.mode==='Find a pass'||s.mode==='Move up court';
        if(s.guideTime>0&&passingTip&&s.hintKid!==bestPass(true)){
          const remaining=s.guideTime;
          advice(true);
          s.guideTime=remaining;
        }
      }
      if(s.phase==='play'&&s.notice<=0)advice(false);
    }else if(s.phase==='pass')flight(dt);
    else if(s.phase==='loose')chase(dt);
    else if(s.motion){
      if(s.phase==='shot'&&s.red&&s.age<s.motion.duration*.34&&s.guard&&dist(p[s.user],p[s.owner])<.235&&
        dist(p[s.user],hoop())<=dist(p[s.owner],hoop())+.04){
        s.mark=s.user;s.contested=true;s.made=false;s.denied=true;
      }
      if(s.age>=s.motion.duration)finishMotion();
    }
    updateSignal();
  }
  return {state:s,step,teammate,startAction,letGo,finishShot,release,hint};
};
