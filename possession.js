// Live games use a fixed-step simulation. Court coordinates are fractions of
// length and width. Distances and speeds use the width of the court as one unit.
window.createPossession = function(n,saved,play,random){
  'use strict';
  play=play||(()=>{});random=random||Math.random;
  const full=n===5,scale=full?1.86:1.04;
  const all=Array.from({length:2*n},(_,i)=>i),blue=all.slice(0,n),red=all.slice(n);
  const pt=(x=0,y=0)=>({x,y}),clamp=(v,l=0,h=1)=>Math.max(l,Math.min(v,h));
  const dist=(a,b)=>Math.hypot((a.x-b.x)*scale,a.y-b.y);
  const toward=(a,b,u)=>pt(a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u);
  const stepTo=(a,b,d)=>toward(a,b,Math.min(1,d/Math.max(.0001,dist(a,b))));
  const clip=p=>{p.x=clamp(p.x,full?.042:.061,full?.958:.937);p.y=clamp(p.y,.108,.876);return p};
  const s=saved||{
    n,full,live:true,version:1,goal:n*2,us:0,them:0,t:0,age:0,round:0,red:false,
    names:['Kai','Maya','Leo','Zoe','Ben'].slice(0,n).concat(['Sam','Ivy','Jay','Mia','Noah'].slice(0,n)),
    p:[],v:[],camera:0,baskets:0,assists:0,boards:0,stops:0,steals:0,passes:0,
    made:false,contested:false,motion:null,guard:false,hands:0,turn:0,misses:0,
    banner:'',notice:0,guide:null,hintKid:-1,guideTime:0,mode:'',message:'',learned:[]
  };
  const p=s.p,v=s.v;
  const team=()=>s.red?red:blue,defence=()=>s.red?blue:red;
  const right=()=>!s.red||!full,dir=()=>right()?1:-1;
  const face=x=>right()?x:1-x;
  const hoop=()=>pt(full?face(.91):.88,.5);
  const outside=a=>a.x<=.88&&Math.hypot((a.x-.88)/.478,(a.y-.5)/.45)>1.018;
  const nearest=(ids,a)=>ids.reduce((best,i)=>dist(a,p[i])<dist(a,p[best])?i:best);
  function setPhase(kind,duration=0,receiver=-1){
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
  function receive(){
    s.catchDistance=dist(p[s.owner],hoop());s.receiveTime=s.t;
  }
  function clearHelp(){s.hintKid=-1;s.guide=null;s.guideTime=0}
  function assign(owner){
    s.owner=owner;
    s.mark=-1;s.cut=-1;s.cutTime=0;s.passCount=0;
    s.helping=-1;s.hold=0;s.clock=0;s.nextAI=2.1+random()*.7;
    s.lastSide=0;s.passPlay='';s.denied=false;receive();
    s.strategy=s.turn%4;
    s.side=p[owner].y>.58?-1:p[owner].y<.42?1:random()<.5?-1:1;
    s.turn++;
    s.held=s.guard=false;s.hands=0;s.clearing=false;
    s.user=s.red?nearest(blue,p[owner]):owner;
    clearHelp();
    // Put each wing on the side where they started. Keep those lanes when
    // the ball changes hands so the other players don't all cross at once.
    const spare=team().filter(i=>i!==owner).sort((a,b)=>p[a].y-p[b].y);
    s.lanes=[owner,spare.shift(),spare.pop(),...spare];
    s.matchups=[];
    const available=defence().slice();
    for(const i of s.lanes){
      const j=s.red&&i===owner?s.user:nearest(available,p[i]);
      s.matchups[i]=j;available.splice(available.indexOf(j),1);
    }
  }
  function restart(redBall,first=false){
    s.red=redBall;s.round++;
    const id=(s.round-1)%n;
    const spots=full?[[.24,.5],[.44,.195],[.46,.82],[.665,.305],[.69,.675]]:
      [[.231,.5],[.50,.165],[.49,.82]];
    const cover=full?[[.382,.49],[.584,.182],[.567,.801],[.777,.311],[.8,.661]]:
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
    if(first)tell('Move & dribble','Drag the stick. Tap a teammate or use Pass.',3.7);
    else if(!full)tell('Make it, take it',redBall?'Red scored. Guard again! Stay in front.':'You scored! Blue keeps the ball. Try a new play.',3);
    else tell(redBall?'Get back':'Blue ball',redBall?'Protect the left hoop. Move and hold Guard.':'Head right. Look for a pass ahead.',2.8);
  }
  if(!saved)restart(false,true);
  else{
    if(!Array.isArray(s.learned))s.learned=[];
    if(!Number.isFinite(s.catchDistance))receive();
  }
  function release(){
    s.held=s.guard=false;s.hands=0;
    if(s.phase==='aim'){setPhase('play');s.tapAim=false}
  }
  function wake(){
    if(s.phase==='ready'){setPhase('play');s.notice=Math.min(1.45,s.notice)}
  }
  // Distance from a defender to the open segment of a pass.
  function lane(a,b,i){
    const x=(b.x-a.x)*scale,y=b.y-a.y;
    const t=(((p[i].x-a.x)*scale)*x+(p[i].y-a.y)*y)/(x*x+y*y||1);
    if(t<.1||t>.93)return 2;
    return dist(p[i],toward(a,b,t));
  }
  function route(i){
    let under=-1,gap=2,space=2;
    for(const j of defence()){
      const d=lane(p[s.owner],p[i],j);
      if(d<gap){gap=d;under=j}
      space=Math.min(space,dist(p[i],p[j]));
    }
    return {under,gap,space};
  }
  function bestPass(){
    let best=-1,score=-Infinity;
    for(const i of team())if(i!==s.owner){
      const {space,gap}=route(i);
      let value=Math.min(.36,space)*1.55+Math.min(.19,gap)*1.8-
        dist(p[i],hoop())*.47-dist(p[i],p[s.owner])*.22;
      if(gap<.069)value-=1.6;
      if(s.clearing)value+=(outside(p[i])?2:0)-p[i].x;
      if(s.cut===i&&space>.119)value+=.26;
      if(value>score){best=i;score=value}
    }
    return best;
  }
  function guardSpot(i=s.owner){
    const a=p[i],b=hoop();
    return clip(stepTo(a,b,Math.min(.18,dist(a,b)*.71)));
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
      if(!s.red)tell('Cleared!','Now face the hoop. Look for a cutter.',1.65);
      clearHelp();
    }
  }
  function turnover(to,steal){
    const wasMe=to===s.user;
    const inside=wasMe&&dist(p[to],hoop())<.27&&dist(p[to],hoop())<dist(p[s.owner],hoop());
    s.red=to>=n;
    assign(to);setPhase('play');
    s.clearing=!full&&!outside(p[to]);
    if(!s.red){
      if(steal)s.steals++;else s.boards++;
      s.stops++;
    }
    const label=steal?'Interception!':'Rebound!';
    tell((s.red?'Red ':'Blue ')+label.toLowerCase(),
      s.red?(s.clearing?'Red has to clear it. Guard your player.':'Get between the ball and the hoop.') :
        s.clearing?'Clear the ball! Dribble left or pass outside the arc.':'Go! Find a pass ahead before Red gets back.',2.6);
    play(s.red?'catch':'assist');
    if(!s.red&&wasMe){
      const next=s.clearing?'Clear it beyond the arc.':'Pass ahead to a runner.';
      if(steal)credit('deny','Read the pass','You stepped into the lane! '+next);
      else if(inside)credit('box','Box out','You held the inside spot. '+next);
    }
  }
  function pass(to){
    if(s.phase!=='play'||!team().includes(to)||to===s.owner)return;
    const {under,gap}=route(to);
    const intercept=under>=0&&gap<(s.red?(under===s.user&&s.guard?.132:.059):.047);
    const target=intercept?under:to;
    s.intercept=intercept;s.intended=to;
    // Give credit for a real court read, only once the pass is caught.
    s.passPlay='';
    if(!s.red&&!s.clearing&&!intercept){
      const d=dist(p[s.owner],hoop()),toD=dist(p[to],hoop());
      const y=p[s.owner].y;
      if(to===s.cut&&s.cutTime>0&&toD<s.passDistance-.062)s.passPlay='give';
      else if(s.catchDistance-d>.10&&d<.41&&toD>d+.05&&pressure().level>.24)s.passPlay='kick';
      else if(s.passCount&&Math.abs(y-.5)<.18&&s.lastSide*(p[to].y-.5)<-.036)s.passPlay='swing';
      else if(s.passCount&&s.t-s.receiveTime<2.7&&route(to).space>.135&&toD<.6)s.passPlay='extra';
      else if(full&&toD<.55&&d>toD&&red.filter(j=>dist(p[j],hoop())<d).length===1)s.passPlay='break';
      s.lastSide=y-.5;s.passDistance=d;
    }
    setPhase('pass',.36+Math.min(.38,dist(p[s.owner],p[target])*.33),target);
    clearHelp();
    play('pass');
  }
  function catchPass(){
    const to=s.motion.receiver,from=s.owner;
    if(s.intercept){turnover(to,true);return}
    s.owner=to;s.hold=0;s.passCount++;s.helping=-1;
    s.nextAI=1.95+random()*.93;receive();
    s.cut=from;s.cutTime=2.65;
    s.side=p[from].y>.5?-1:1;
    setPhase('play');play('catch');
    if(!s.red){
      s.user=to;s.passes++;
      tell('Give and go',s.names[from]+' is cutting. Look for a pass back!',1.85);
      if(s.passPlay==='give')credit('give','Give and go','You passed back to the cutter! Look at the hoop.');
      if(s.passPlay==='kick')credit('kick','Drive and kick','You drew the defender and found the wing!');
      if(s.passPlay==='swing')credit('swing','Switch sides','You moved the ball across the court. Look up!');
      if(s.passPlay==='extra')credit('extra','One more pass','That extra pass created space to shoot!');
      if(s.passPlay==='break')credit('break','Two on one','Great pass ahead! Finish the break.');
    }else{
      tell('Find your player','Red passed! Tap Switch to guard the ball.',1.75);
    }
    checkClear();
    if(s.clearing&&!s.red)tell('Clear the ball','Go left behind the arc before you shoot.');
  }
  function teammate(id=-1,stick=pt()){
    wake();
    if(s.phase!=='play'||id===s.user)return;
    if(s.red){
      if(id<0){
        // Prefer the on-ball defender. Cycle through the others when already there.
        const choices=blue.slice().sort((a,b)=>dist(p[a],p[s.owner])-dist(p[b],p[s.owner]));
        id=choices.find(i=>i!==s.user);
      }
      if(!blue.includes(id))return;
      s.user=id;
      clearHelp();play('tap');tell('Switch','You’re '+s.names[id]+'. Stay between Red and the hoop.',1.65);
      return;
    }
    if(id<0){
      id=bestPass();
      if(Math.hypot(stick.x,stick.y)>.55){
        let score=.55;
        const a=p[s.owner];
        for(const i of blue)if(i!==s.owner){
          const b=p[i],dot=((b.x-a.x)*scale*stick.x+(b.y-a.y)*stick.y)/Math.max(.01,dist(a,b));
          if(dot>score){id=i;score=dot}
        }
      }
    }
    pass(id);
  }
  function shoot(made){
    const {mark,level}=pressure();
    s.mark=mark;s.made=made;s.contested=level>.37;s.denied=false;
    s.rebounder=-1;s.roll=random();
    clearHelp();
    const d=dist(p[s.owner],hoop());
    setPhase('shot',.84+Math.min(.48,d*.52));
    play('shoot');
    if(s.red){
      tell('Shot!','Guard close, then move in for the rebound.',1);
      s.made=s.roll<(.84-.3*clamp(d)-level*.41);
      if(mark===s.user&&s.guard&&level>.62){s.made=false;s.denied=true}
    }else tell(d<.255?'Layup':'Shot!','Follow the ball to the hoop.',1);
  }
  function startAction(){
    wake();
    if(s.red){
      if(['play','pass','shot'].includes(s.phase)){
        s.held=s.guard=true;s.hands=1.3;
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
    s.value=0;s.tapAim=false;
    clearHelp();setPhase('aim');
  }
  function finishShot(){
    if(s.phase!=='aim')return;
    s.tapAim=false;
    shoot(Math.abs(s.value-.5)<=s.band);
  }
  function letGo(quick){
    if(s.red){s.held=false;s.hands=quick?1.18:.2;return}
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
        play('score');
      }
      s.banner=s.red?'Red +2':s.passCount?'Assist! +2':'Blue +2';
      const end=s.us>=s.goal||s.them>=s.goal;
      tell(end?'Good game!':full?'Change ends':'Make it, take it',
        end?'Give the other team a high five!':full?
          (s.red?'Blue ball. Look up the court!':'Get back! Defend the left basket.'):
          (s.red?'Red scored. Red starts again.':'Blue scored. Blue starts again.'),2);
      if(!s.red&&s.catchDistance>.43&&dist(p[s.owner],hoop())<.27&&!s.contested){
        credit('drive','Take the lane',full?'Open drive! Now run back on defence.':'Open drive! Blue keeps the ball.');
      }
      setPhase('basket',1.46);
      return;
    }
    play('rim');
    if(!s.red)s.misses++;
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
    if(s.phase==='pass')catchPass();
    else if(s.phase==='shot')onRim();
    else if(s.phase==='gather'){
      const to=s.rebounder;
      if((to>=n)!==s.red)turnover(to,false);
      else{
        s.owner=to;s.hold=0;s.passCount=0;s.cut=-1;s.cutTime=0;s.nextAI=1.94;
        if(!s.red){s.boards++;s.user=to}
        s.clock=0;receive();setPhase('play');play('catch');
        tell('Second chance',s.red?'Red got it back! Guard the basket.':'Your team caught it! Shoot or pass back out.');
      }
    }else if(s.phase==='basket'){
      s.banner='';
      if(s.us>=s.goal||s.them>=s.goal)setPhase('end');
      else restart(full?!s.red:s.red);
    }
  }
  function advice(show){
    const a=p[s.owner],rim=hoop(),d=dist(a,rim);
    let target=null,kid=-1,mode,message;
    if(s.red){
      const spot=guardSpot(),behind=dist(p[s.user],rim)>d+.09;
      target=spot;
      if(s.phase==='pass'&&!s.intercept){
        target=guardSpot(s.motion.receiver);mode='Close out';message='Follow the pass and get to the new shooter.';
      }else if(dist(a,p[s.user])<.238&&!behind){
        mode='Hands up';message='Hold Guard. Stay in front without reaching.';
      }else if(behind){
        mode='Get back';message=full?'Run left. Protect your hoop before chasing the ball.':'Get back between the dribbler and the hoop.';
      }else if(dist(a,p[s.user])>.46){
        mode='Help out';message='Switch to a closer teammate or guard the passing lane.';
      }else{
        mode='Stop the drive';message='Move between the ball and the hoop. Hold Guard.';
      }
    }else{
      const laneMate=bestPass(),gap=route(laneMate),{level}=pressure();
      const name=s.names[laneMate];
      if(s.clearing){
        mode='Clear the ball';message='Dribble left past the arc or pass outside it.';
        target=pt(.32,.5);if(outside(p[laneMate]))kid=laneMate;
      }else if(full&&a.x<.48){
        mode='Move up court';message='Dribble right or pass ahead to a runner.';
        if(gap.gap>.06)kid=laneMate;
        target=pt(.55,a.y);
      }else if(level<.39&&d<.48){
        mode='Open shot';message='You have room! Let go of Shoot in green.';
      }else if((level>.38||s.cut===laneMate&&s.cutTime>0)&&gap.gap>.058){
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
  function attackAI(){
    if(s.clearing){
      const out=bestPass();
      if(s.hold>.85&&outside(p[out])&&route(out).gap>.055)pass(out);
      return;
    }
    if(s.hold<s.nextAI||full&&p[s.owner].x>.604)return;
    const a=p[s.owner],rim=hoop(),d=dist(a,rim),{level}=pressure();
    const to=bestPass(),gap=route(to);
    const forced=s.clock>10||s.passCount>=2;
    if(!forced&&((s.strategy===1||s.strategy===3)&&!s.passCount||
        level>.43&&gap.space>.12||d>.53&&dist(p[to],rim)<d-.15)){
      pass(to);return;
    }
    if(d<.55||forced||s.hold>4.25){shoot(false);return}
    s.nextAI=s.hold+.36;
  }
  // The two wings widen when a player drives, then take turns cutting.
  // In 5v5 the two extra players fill a corner and a trail position.
  function offBall(i){
    const a=p[s.owner],depth=face(a.x);
    const slot=s.lanes.indexOf(i);
    const side=slot===1||slot===3?-1:slot===0?(a.y<.5?1:-1):1;
    if(s.clearing){
      return pt(slot%2?.26:.44,.5+.31*side);
    }
    if(full&&depth<.51){
      const ahead=slot>=3?.412:.213;
      return pt(face(Math.min(.837,depth+ahead)),.5+side*(slot>=3?.206:.312));
    }
    // A give-and-go and an off-ball cut are different runs. Only one
    // player cuts at a time to leave the middle open for the dribbler.
    if(s.cut===i&&s.cutTime>0&&depth>(full?.51:.22))
      return pt(face(full?.862:.798),.5+(a.y<.5?.12:-.12));
    const rhythm=(s.clock+.95)%7;
    const wing=(Math.floor((s.clock+.95)/7)+s.round)%2+1;
    if(!s.passCount&&slot===wing&&rhythm>3.6&&rhythm<5.94&&depth<(full?.8:.65))
      return pt(face(full?.828:.764),.5+side*.085);
    if(slot===0)return pt(face(full?.549:.221),.5+side*.105);
    const x=full?(slot>=3?.858:.622):.531;
    const y=.50+side*(full?(slot>=3?.264:.339):.33);
    if(Math.abs(a.y-y)<.18&&Math.abs(depth-x)<.156){
      return pt(face(slot>=3?.688:full?.531:.254),.49-side*.03);
    }
    return pt(face(x+Math.sin(s.clock*1.32+i)*.047),y+Math.cos(s.clock*1.6+i)*.021);
  }
  function handler(){
    const a=p[s.owner],rim=hoop(),side=s.side;
    if(s.clearing)return pt(.245,.5+side*.17);
    if(full&&face(a.x)<.465)return pt(face(.592),.5+side*.195);
    const wiggle=s.strategy===0&&s.hold<1.6?-side:side;
    const trap=pressure().level>.54;
    if(trap&&s.hold<2.9)return clip(pt(a.x+dir()*.056/scale,.5+wiggle*.29));
    const lane=s.strategy===2?.055:.143;
    return pt(rim.x-dir()*.113/scale,.5+lane*wiggle);
  }
  function defenceTarget(i){
    const a=p[s.owner],rim=hoop();
    const player=s.lanes.find(j=>s.matchups[j]===i);
    if(full&&face(a.x)<.43){
      const runner=player===s.owner?a:p[player];
      return pt(face(Math.max(.49,face(runner.x)+.108)),.5+(runner.y-.5)*.86);
    }
    if(player===s.owner){
      const spot=guardSpot();
      // React to a change of direction with a short, beatable delay.
      spot.y+=Math.sin(s.clock*2.31+i)*.048;
      return spot;
    }
    if(i===s.helping)return stepTo(a,rim,.132);
    const other=p[player];
    const result=stepTo(other,rim,.153);
    return toward(result,a,.09);
  }
  function helpDefence(){
    const a=p[s.owner],rim=hoop();
    if(dist(a,rim)>.421||s.clearing||s.phase!=='play'){s.helping=-1;return}
    const main=s.matchups[s.owner];
    if(s.helping<0&&dist(a,p[main])>.215){
      const options=defence().filter(i=>i!==main&&i!==s.user);
      if(options.length)s.helping=nearest(options,a);
    }
    if(dist(a,p[main])<.159)s.helping=-1;
  }
  function move(dt,stick){
    const a=p[s.owner],speed=full?.405:.366;
    const active=s.phase==='play',passing=s.phase==='pass',shot=s.phase==='shot';
    helpDefence();
    for(const i of all){
      const own=s.owner===i,off=(i>=n)===s.red;
      let goal=null,pace=0,dx=0,dy=0;
      if(s.phase==='gather'){
        if(i===s.rebounder){goal=s.drop;pace=.41}
      }else if(shot&&own||passing&&own||s.phase==='basket'){
        // Plant both feet during the release.
      }else if(i===s.user){
        const force=Math.min(1,Math.hypot(stick.x,stick.y));
        if(force>.08){
          const f=speed*(s.guard?.85:1);
          dx=stick.x*f/scale;dy=stick.y*f;
        }else if(s.guard&&s.red&&active&&dist(a,p[i])<.32){
          goal=guardSpot();pace=speed*.65;
        }
      }else if(passing&&s.motion.receiver===i){
        if(s.intercept){goal=stepTo(p[i],a,.028);pace=.095}
      }else if(shot){
        const rim=hoop(),side=(i%2?.17:-.17);
        goal=pt(rim.x-dir()*(.07+(i%3)*.06)/scale,.5+side);
        pace=off?.179:.236;
      }else if(off){
        goal=own?handler():offBall(i);
        pace=own?(s.clearing?.253:full&&face(a.x)<.51?.245:.16):
          s.cut===i?.329:full&&face(a.x)<.51?.334:.236;
      }else{
        goal=defenceTarget(i);
        const fast=full&&face(a.x)<.51;
        pace=fast?.311:s.red?.215:.209;
        if(i===s.helping)pace=.271;
      }
      if(goal){
        const d=dist(p[i],goal),f=Math.min(4.4,pace/(d||.001));
        dx=(goal.x-p[i].x)*f;dy=(goal.y-p[i].y)*f;
      }
      const accel=1-Math.exp(-(i===s.user?19:9)*dt);
      v[i].x+=(dx-v[i].x)*accel;v[i].y+=(dy-v[i].y)*accel;
      p[i].x+=v[i].x*dt;p[i].y+=v[i].y*dt;clip(p[i]);
    }
    // Give bodies room. When the dribbler hits a defender head on, steering
    // sideways opens a lane. Teammates give the ball carrier right of way.
    const gap=full?.141:.145;
    for(let pass=0;pass<2;pass++)for(let i=0;i<2*n-1;i++)for(let j=i+1;j<2*n;j++){
      const u=p[i],b=p[j],dx=(b.x-u.x)*scale,dy=(b.y-u.y)*.83;
      const d=Math.hypot(dx,dy);
      if(d>=gap)continue;
      const push=(gap-d)/(d||1),same=(i<n)===(j<n);
      let share=.5;
      if(same&&i===s.user||i===s.owner&&shot)share=.08;
      else if(same&&j===s.user||j===s.owner&&shot)share=.92;
      else if(!same&&s.owner===i)share=.82;
      else if(!same&&s.owner===j)share=.18;
      const x=d?dx*push/scale:.02,y=dy*push/.83;
      u.x-=x*share;u.y-=y*share;b.x+=x*(1-share);b.y+=y*(1-share);
      clip(u);clip(b);
    }
  }
  function step(dt,stick=pt()){
    s.t+=dt;
    if(s.phase==='ready'&&Math.hypot(stick.x,stick.y)>.08)wake();
    if(s.phase==='end'||s.phase==='ready')return;
    s.age+=dt;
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
    move(dt,stick);
    if(s.phase==='play'){
      s.clock+=dt;s.hold+=dt;
      checkClear();
      if(s.red)attackAI();
      if(s.phase==='play'&&s.notice<=0)advice(false);
      if(Math.floor((s.t-dt)*1.68)<Math.floor(s.t*1.68))play('bounce');
    }else if(s.motion){
      if(s.phase==='shot'&&s.red&&s.age<s.motion.duration*.34&&s.guard&&dist(p[s.user],p[s.owner])<.235&&
        dist(p[s.user],hoop())<=dist(p[s.owner],hoop())+.04){
        s.mark=s.user;s.contested=true;s.made=false;s.denied=true;
      }
      if(s.age>=s.motion.duration)finishMotion();
    }
  }
  return {state:s,step,teammate,startAction,letGo,finishShot,release,hint};
};
