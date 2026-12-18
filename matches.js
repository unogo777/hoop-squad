// Small-sided matches. Each decision waits for the child. Movement, shots and
// changes of possession run continuously between those decisions.
window.createMatches = function(ui) {
  'use strict';
  const {home,dialog,hideDialog,btn,row,para,button,icon,speak}=ui;
  const $=id=>document.getElementById(id);
  const action=$('action'),match=$('match');
  const view=createArena($('arena'),$('park'),$('targets'),pick);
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
    // Save only stationary decisions, never partial passes or meter positions.
    const entry=JSON.parse(JSON.stringify(s));
    memory[s.n]=entry;
    try{localStorage.setItem(key(s.n),JSON.stringify(entry))}catch{}
  }
  function stop(){
    cancelAnimationFrame(raf);raf=0;pointer=null;s=null;
    match.classList.remove('duel');delete match.dataset.step;
    $('targets').replaceChildren();$('banner').hidden=true;
    action.classList.remove('guide');
  }
  function start(n,fresh=false){
    stop();hideDialog();
    $('titleScreen').hidden=true;match.hidden=$('pause').hidden=false;
    match.classList.add('duel');
    const entry=!fresh&&saved(n);
    s=entry||{
      n,full:n===5,goal:n*2,us:0,them:0,assists:0,boards:0,slides:0,turn:0,
      misses:0,lapses:0,t:0,age:0,red:true,owner:n,options:[],p:[],open:-1,mark:-1,
      camera:0,wrong:0,passes:0,help:false,mode:'',message:'',button:'',result:''
    };
    s.names=names.slice(0,n).concat(names.slice(5,5+n));
    if(entry){hud();speak(s.message)}
    else if(s.full){
      s.p=transition(false);retreat();
    }else{
      s.p=formation(true);prepareGuard(true);
    }
    view.resize(s);view.draw(s);last=performance.now();raf=requestAnimationFrame(tick);
  }
  function setPhase(phase){
    s.phase=phase;s.age=0;match.dataset.step=phase;
  }
  function hud(){
    $('us').textContent=s.us;$('them').textContent=s.them;
    $('goal').textContent=s.n+'v'+s.n+'  ·  First to '+s.goal;
    $('label').textContent=(s.red?'Defence':'Offence')+'  ·  '+s.mode;
    $('hint').textContent=s.message;
    $('instruction').hidden=s.phase==='aim';$('gauge').hidden=s.phase!=='aim';
    $('banner').hidden=!s.result;
    if(s.result)$('banner').textContent=s.result;
    match.dataset.step=s.phase;
    action.disabled=!s.button;action.textContent=s.button||(s.red?'Defend':'Attack');
    action.classList.toggle('guide',s.button==='Show me');
  }
  function decide(phase,mode,message,label,options=[]){
    setPhase(phase);
    Object.assign(s,{mode,message,button:label,options,result:'',motion:null,help:false,wrong:0});
    hud();save();speak(message);
  }
  function feedback(text){
    s.message=text;s.help=true;
    sfx.play('retry');hud();speak(text);
  }
  function read(){speak(s.phase==='aim'?$('timing').textContent:s.message,true)}
  function animate(kind,duration,to,then,{receiver=-1,message='',result='',focus=s.camera}={}){
    const from=copy(s.p);
    s.motion={kind,duration:reduced?duration*.75:duration,from,to,then,receiver,startFocus:s.camera,focus};
    s.options=[];s.button='';s.result=result;
    if(message)s.message=message;
    setPhase(kind);hud();
  }
  function advance(){
    const m=s.motion,t=Math.min(1,s.age/m.duration),a=t*t*(3-2*t);
    s.camera=mix(m.startFocus,m.focus,a);
    s.p=m.to.map((p,i)=>xy(mix(m.from[i].x,p.x,a),mix(m.from[i].y,p.y,a)));
    if(t===1){
      s.p=copy(m.to);
      if(m.receiver>=0){s.owner=m.receiver;sfx.play('catch')}
      s.motion=null;s.result='';m.then();
    }
  }
  // Each child keeps an individual matchup. Rotate roles each trip so everyone
  // gets chances to start a play, protect the basket and receive a pass.
  const slot=i=>(i+s.turn)%s.n;
  const player=i=>(i+s.n-s.turn%s.n)%s.n;
  const red=i=>i+s.n;
  const mirror=(p,right)=>xy(right?p.x:1-p.x,p.y);
  function formation(defending){
    const full=s.full, right=!defending||!full;
    const places=full?[[.548,.49],[.553,.136],[.553,.842],[.758,.146],[.758,.84]]:
                      [[.236,.51],[.493,.15],[.493,.845]];
    const attack=map(s.n,i=>mirror(xy(...places[slot(i)]),right));
    const guards=attack.map((p,i)=>{
      const direction=right?1:-1;
      const near=slot(i)>2;
      const dx=full?(near?.092:.103):.174;
      const step=slot(i)===0?0:full?.021:.08;
      if(!defending&&i===s.open){
        // A defender is helping on the ball. The player they left can shoot.
        return full?xy(.81,.495):xy(.797,.498);
      }
      return xy(p.x+direction*dx,p.y+Math.sign(.5-p.y)*step);
    });
    return defending?guards.concat(attack):attack.concat(guards);
  }
  function transition(blue){
    const positions=[[.176,.53],[.367,.16],[.37,.82],[.543,.35],[.626,.73]];
    const runners=map(5,i=>mirror(xy(...positions[slot(i)]),blue));
    const guards=runners.map((p,i)=>xy(p.x+(blue?1:-1)*(slot(i)===0?.142:.112),p.y-.023));
    return blue?runners.concat(guards):guards.concat(runners);
  }
  function shield(x,y,label,best,hoop=false){return {x,y,label,best,hoop}}
  function retreat(){
    s.red=true;s.mark=-1;s.open=-1;
    decide('retreat','Get back','Red is on the break! Tap the hoop Blue protects.','Show me',[
      shield(.09,.55,'Protect the left hoop',true,true),
      shield(.91,.55,'Protect the right hoop',false,true)
    ]);
  }
  function getBack(){
    sfx.play('pass');
    const target=guardStart(player(0),true);
    const pass=s.owner!==red(player(0));
    animate(pass?'breakPass':'sprint',1.24,target,()=>prepareGuard(true),{
      receiver:pass?red(player(0)):-1,focus:-1,message:'Run back together. Find your player!',result:'Get back!'
    });
  }
  function guardStart(i,first){
    const start=formation(true);
    if(s.full)start[i]=first?xy(.563,.809):xy(.572,.5);
    else start[i]=first?xy(.362,.838):xy(.811,.495);
    return start;
  }
  function prepareGuard(first){
    const i=first?player(0):player(s.turn%4===1?1:2);
    const start=guardStart(i,first);
    const target=formation(true)[i];
    // Red arrives a step ahead of the defender. The two floor shields show
    // the space behind the dribbler and the line which protects the basket.
    if(!first)target.y=mix(start[red(i)].y,.5,s.full?.29:.43);
    const begin=()=>{
      s.owner=red(i);s.mark=i;
      const p=s.p[s.owner];
      const behind=xy(p.x+(s.full?.127:-.137),p.y);
      const near=shield(target.x,target.y,'Slide towards the hoop',true);
      const far=shield(behind.x,behind.y,'Slide behind the dribbler',false);
      decide('guard',s.names[i]+' guards '+s.names[s.owner],
        'Tap the shield between '+s.names[s.owner]+' and the hoop.','Show me',
        s.full?[near,far]:[far,near]);
    };
    s.guardedPass=!first;
    if(!first){
      sfx.play('pass');
      animate('pass',.79,start,begin,{receiver:red(i),message:'Red passed! The next defender steps up.'});
    }else{
      s.p=start;begin();
    }
  }
  function guard(o){
    const dest=copy(s.p);dest[s.mark]=xy(o.x,o.y);
    sfx.play('pass');
    if(!o.best){
      s.wrong++;
      const options=s.options;
      animate('slide',.43,dest,()=>{
        if(s.wrong>=2){
          s.contested=false;s.made=true;launch();
        }else{
          setPhase('guard');s.options=options;s.button='Show me';
          feedback('That leaves a path! Slide in front of '+s.names[s.owner]+'.');
        }
      },{message:'Watch the path to the hoop.'});
      return;
    }
    animate('slide',.48,dest,()=>{
      s.slides++;sfx.play('assist');
      if(!s.guardedPass&&s.turn%2===1)prepareGuard(false);
      else{
        // The dribbler drives and the defender shuffles with them, always
        // leaving space to shoot without contact.
        const drive=copy(s.p);
        const x=s.full?.326:(s.guardedPass?.568:.462);
        const y=mix(drive[s.owner].y,.5,.38);
        drive[s.owner]=xy(x,y);
        drive[s.mark]=xy(x+(s.full?-.11:.165),mix(y,.5,.48));
        if(!s.full&&!s.guardedPass){
          // The wings fill the space left behind by the drive.
          for(const wing of [1,2]){
            const j=player(wing);
            drive[red(j)]=xy(.17,wing===1?.198:.785);
            drive[j]=xy(.324,wing===1?.227:.773);
          }
        }
        if(s.full&&s.guardedPass){
          // Clear the driving lane as the wing dribbles in from the sideline.
          const far=slot(s.mark)===1?.562:.43;
          drive[red(player(0))]=xy(.488,far);
          drive[player(0)]=xy(.392,far);
        }
        animate('contain',.68,drive,()=>decide('contest','Stay tall',
          'Hold Hands up. Let go in green to guard the shot!','Hands up'),{message:'Stay in front. Give the shooter space.'});
      }
    },{message:'You closed the gap!'});
  }
  function pick(o){
    if(!s||$('popup').open||!s.options.includes(o))return;
    sfx.hush();
    if(s.phase==='guard')guard(o);
    else if(s.phase==='retreat'){
      if(o.best)getBack();
      else feedback('Blue scores on the right. Defend the left hoop!');
    }else if(s.phase==='rebound'){
      if(o.best)takeBoard(s.rebounder);
      else feedback('Look under the hoop. Who can catch the ball first?');
    }else if(s.phase==='outlet')advanceBall(o.kid);
    else if(s.phase==='attack')pass(o.kid);
  }
  function options(best,verb,exclude=-1){
    return map(s.n,i=>({kid:i,label:verb+' '+s.names[i],best:i===best})).filter(o=>o.kid!==exclude);
  }
  function requestBoard(){
    s.mark=-1;
    decide('rebound','Box out','Tap the blue player closest to the hoop for the rebound.','Show me',
      options(s.rebounder,'Rebound with'));
  }
  function takeBoard(i){
    s.boards++;sfx.play('assist');
    const spread=s.full?transition(true):copy(s.p);
    if(!s.full){
      spread[player(0)]=xy(.145,.446);
      spread[red(player(0))]=xy(.34,.488);
      for(const wing of [1,2]){
        const j=player(wing);
        spread[red(j)]=xy(.493,wing===1?.156:.84);
        if(j!==i)spread[j]=xy(.668,wing===1?.195:.747);
      }
    }
    animate('gather',1.02,spread,()=>{
      s.red=false;s.mark=-1;
      outlet();
    },{receiver:i,focus:0,message:'Two hands on the ball. Look for a pass!',result:'Rebound!'});
  }
  function outlet(){
    s.red=false;s.passes=0;s.open=-1;s.mark=-1;
    const to=s.full?player(1):player(0);
    const runners=options(to,'Pass to',s.owner).filter(o=>s.full?s.p[o.kid].x>s.p[s.owner].x:s.p[o.kid].x<.36);
    const best=runners.find(o=>o.kid===to)||runners[0];
    if(!best){advanceBall(s.owner);return}
    best.best=true;
    const message=s.full?'Tap a blue runner to pass ahead, or dribble across halfway.':
      'Clear the ball! Pass out to '+s.names[best.kid]+' beyond the arc, or dribble out.';
    decide('outlet',s.full?'Fast break':'Clear the ball',message,'Dribble',runners);
  }
  function advanceBall(to){
    const pass=to!==s.owner;
    s.passes=pass?1:0;
    const available=map(s.n,i=>i).filter(i=>i!==to&&slot(i)!==0);
    s.open=available[Math.floor(Math.random()*available.length)];
    const dest=formation(false);
    if(!s.full&&!pass){
      // Dribble beyond the arc first, then face up to the basket.
      const outside=copy(s.p);
      outside[to]=xy(.246,.656);
      animate('sprint',.94,outside,()=>{
        animate('sprint',.67,dest,attack,{message:'You cleared it! Look for a teammate.'});
      },{message:'Bounce the ball as you run outside the arc.'});
      return;
    }
    sfx.play(pass?'pass':'bounce');
    animate(pass?'breakPass':'sprint',s.full?1.34:.89,dest,attack,{
      receiver:pass?to:-1,focus:s.full?1:0,message:s.full?'Look up! Run into space.':'Spread out and look for a teammate.'
    });
  }
  function attack(){
    const clear=s.open===s.owner;
    const text=clear?s.names[s.owner]+' is open! Hold Shoot. Let go in green.':
      'Tap '+s.names[s.open]+' for an open shot, or shoot past the defender.';
    const choices=options(s.open,'Pass to',s.owner);
    choices.forEach(o=>{if(o.best)o.label+=', open'});
    decide('attack',clear?'Take the shot':'Find space',text,'Shoot',choices);
  }
  function pass(i){
    s.passes++;sfx.play('pass');
    const dest=formation(false);
    if(i===s.open){
      // The teammate cuts behind the help defender to receive the pass near the rim.
      dest[red(i)]=s.full?xy(.744,.488):xy(.578,slot(i)===1?.203:.784);
      dest[i]=s.full?xy(.85,.49):xy(.722,.498);
    }
    animate('pass',i===s.open?.81:.61,dest,attack,{receiver:i,message:'Nice pass, '+s.names[s.owner]+'!'});
  }
  function startMeter(id){
    const defend=s.phase==='contest';
    sfx.hush();pointer=id;
    s.before=s.phase;
    s.band=defend?Math.min(.39,.238+.046*s.lapses):
      Math.min(.405,(s.open===s.owner?.26:.087)+.04*s.misses);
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
    if(s.before==='contest')decide('contest','Stay tall','Hold Hands up. Let go in green to guard the shot!','Hands up');
    else attack();
  }
  function fire(){
    pointer=null;
    const hit=Math.abs(s.value-.5)<=s.band;
    s.contested=s.red&&hit;
    s.made=s.red?!hit:hit;
    launch();
  }
  function launch(){
    sfx.play('shoot');
    const dest=copy(s.p);
    if(!s.made){
      const i=player(s.full?0:s.turn%2?2:1);
      // A teammate on the weak side gets inside position for the rebound.
      s.rebounder=s.red?i:red(i);
      if(s.rebounder===s.owner)s.rebounder=s.red?player(0):red(player(0));
      dest[s.rebounder]=xy(s.red&&s.full?.133:s.full?.915:.847,s.full?.49:.564);
    }
    animate('shot',1.29,dest,land,{message:s.red?'Hands straight up. Give the shooter room!':'Follow the shot!'});
  }
  function land(){
    if(!s.made){
      sfx.play('rim');
      if(s.red){s.lapses=0;requestBoard()}
      else{
        s.misses++;
        animate('gather',.93,copy(s.p),nextRed,{
          receiver:s.rebounder,message:s.owner===s.open?'Good try! Now guard your player.':'Tough shot. Look for space next time.',
          result:'Red rebound!'
        });
      }
      return;
    }
    sfx.play('swish');
    if(s.red){s.them+=2;s.lapses++}
    else{s.us+=2;if(s.passes)s.assists++;s.misses=0;sfx.play('score')}
    const msg=s.red?'Red scored. Take a breath and try again!':
      s.passes?'Your pass set up the basket!':'Well played! Now get back.';
    speak(msg);
    animate('basket',1.57,copy(s.p),()=>{
      if(s.us>=s.goal||s.them>=s.goal)finish();
      else if(!s.red)nextRed();
      else nextBlue();
    },{message:msg,result:s.red?'Red +2':s.passes?'Assist! +2':'Blue +2'});
  }
  function nextBlue(){
    s.red=false;s.open=-1;s.mark=-1;s.passes=0;
    if(s.full){
      s.owner=player(0);
      animate('reset',.85,transition(true),outlet,{focus:0,message:'Blue ball! Look for a runner.'});
    }else{
      s.owner=player(0);s.open=player(s.turn%2?1:2);
      animate('reset',.85,formation(false),attack,{message:'Blue ball! Find space.'});
    }
  }
  function nextRed(){
    s.turn++;s.red=true;s.mark=-1;s.open=-1;s.passes=0;
    if(s.owner<s.n)s.owner=red(player(0));
    if(s.full){
      const players=transition(false);
      if(s.owner!==red(player(0))){
        const from=red(player(0));
        [players[s.owner],players[from]]=[players[from],players[s.owner]];
      }
      animate('reset',.85,players,retreat,{focus:0,message:'Red ball! Get back on defence.'});
    }else{
      const next=red(player(0)),receiver=s.owner!==next?next:-1;
      animate(receiver<0?'sprint':'breakPass',.93,guardStart(player(0),true),()=>prepareGuard(true),
        {receiver,message:'Red ball! Pick up your player.'});
    }
  }
  function activate(id){
    if(!s||$('popup').open||!s.button)return;
    if(s.phase==='aim'){if(pointer===null)fire();return}
    if(s.phase==='attack'||s.phase==='contest'){startMeter(id);return}
    if(s.phase==='outlet'){advanceBall(s.owner);return}
    if(s.button==='Show me'){
      s.help=true;
      const tip={guard:'Stand between the ball and the hoop. Tap the gold shield.',
        retreat:'Run back to the hoop on the left. Tap its gold shield.',
        rebound:'Tap '+s.names[s.rebounder]+'. Catch the ball with two hands!'};
      feedback(tip[s.phase]);
    }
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
  function stats(){
    const stat=(n,label)=>'<div><b>'+n+'</b>'+label+'</div>';
    return '<div class="matchStats">'+stat(s.slides,'Slides')+stat(s.boards,'Rebounds')+stat(s.assists,'Assists')+'</div>';
  }
  function finish(){
    const won=s.us>s.them;
    setPhase(won?'won':'lost');
    delete memory[s.n];
    try{localStorage.removeItem(key(s.n))}catch{}
    const title=won?'Blue wins!':'Good game!';
    const lesson=won?'High five the other team. Say “Good game!”':'Red won this one. Say “Good game!” and try again.';
    dialog(title,para('Blue '+s.us+' &nbsp; · &nbsp; Red '+s.them)+stats()+para(lesson)+
      btn('again','Play again','primary')+row(btn('other',s.full?'Play 3v3':'Play 5v5')+btn('menu','Home')),home);
    button('again',()=>start(s.n,true));button('other',()=>start(s.full?3:5));button('menu',home);
    sfx.play(won?'win':'star');speak(title+' '+lesson);
  }
  function pause(){
    if(!s||$('popup').open)return;
    if(s.phase==='aim')cancel();
    dialog('Time out',para(s.n+'v'+s.n+' &nbsp; · &nbsp; Blue '+s.us+' &nbsp; · &nbsp; Red '+s.them)+stats()+
      '<p class="fine">Protect the hoop. Tap a shield, then time Hands up in green. On a miss, tap a blue player to rebound. When you have the ball, pass to an open teammate.</p>'+
      btn('resume',icon('play')+' Resume','primary')+row(btn('menu','Home')+btn('restart','Restart'))+
      btn('voice','Coach voice '+(ui.voice()?'on':'off')),resume);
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
  return {start,saved,stop,pause,read,active:()=>!!s};
};
