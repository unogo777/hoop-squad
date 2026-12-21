// Match controller. Practice, guided games and live games keep separate saves.
window.createLiveMatches=function(ui,view,guided,practice,awardFor,bookItems){
  'use strict';
  const {home,dialog,hideDialog,btn,row,para,button,icon,speak}=ui;
  const $=id=>document.getElementById(id),match=$('match'),canvas=$('arena');
  const storage=(n,id,steps=false,short=false)=>steps?'hoop-steps-v1-'+n+'-'+id+(short?'-short':''):id>=0?'hoop-solo-v1-'+n+'-'+id:'hoop-live-v1-'+n;
  const preference=n=>'hoop-choice-v2-'+n;
  const memory={},lastPlayer={},keys=new Set();
  const advancedKey='hoop-advanced-v1';
  let advanced=false;
  try{advanced=localStorage.getItem(advancedKey)==='1'}catch{}
  function arrowSwitch(id){
    return '<button class="arrowSwitch" role="switch" id="'+id+'" aria-checked="'+advanced+'">Advanced arrows<span aria-hidden="true"></span></button>';
  }
  function switchArrows(id){
    button(id,()=>{
      advanced=!advanced;
      try{localStorage.setItem(advancedKey,advanced?'1':'0')}catch{}
      $(id).setAttribute('aria-checked',String(advanced));
      if($('moveTip'))$('moveTip').textContent=moveTip();
      if(s?.steps){
        game.setAdvanced(advanced);
        data('advanced',+advanced);
        view.resize(s);draw();save();
      }
    });
  }
  const moveTip=()=>advanced?'Choose a direction for each step.':'Pick an action. Your player moves for you.';
  const roster=hoopRoster.white.map((name,i)=>{
    const id=hoopRoster.whiteKits[i];
    return [name,drawKid.jerseyNumber(id),id];
  });
  const pad=createLivePad(match,{down,up,cancel,pass:()=>pass(),read:()=>$('read').click()});
  const stepPad=createStepPad(match,{move:(x,y)=>decide('move',x,y),read:()=>$('read').click(),
    dribble:()=>decide('dribble'),
    primary:()=>decide('primary'),secondary:()=>decide('secondary'),centre:()=>decide('centre')});
  const bookLabel=$('playbook').lastChild;
  let s,game,raf,last,pressed,checkpoint,lastTip,lastTalk,slowUntil,recorded;
  // Keep the last selection for returning from a drill, plus one for the
  // other control mode. Older saves only have the top-level selection.
  function choice(n,steps){
    try{
      const last=lastPlayer[n]??JSON.parse(localStorage.getItem(preference(n)));
      const slot=steps===undefined||!!last?.steps===steps?last:last?.other;
      if(Number.isInteger(slot?.id)&&slot.id>=-1&&slot.id<n&&
        (steps===undefined||!!slot.steps===steps)){
        return {id:slot.id,steps:!!slot.steps,short:!!slot.steps&&!!slot.short};
      }
    }catch{}
    return null;
  }
  function saved(n,slot){
    if(!slot)return null;
    const {id,steps=false,short=false}=slot;
    const key=storage(n,id,steps,short);
    if(memory[key])return memory[key];
    try{
      const a=JSON.parse(localStorage.getItem(key));
      if(a?.n===n&&!!a.steps===steps&&!!a.short===short&&(a.locked?a.player:-1)===id&&a.live&&a.version===1&&a.p?.length===n*2&&a.phase!=='end')return a;
    }catch{}
    return null;
  }
  function save(){
    if(!s||s.phase==='end')return;
    const state=s.steps?{...s}:{...s,hands:0,held:false,guard:false,guide:null,hintKid:-1,guideTime:0};
    if(state.phase==='aim')Object.assign(state,{phase:'play',age:0,tapAim:false});
    const json=JSON.stringify(state);
    const key=storage(s.n,s.player,s.steps,s.short);
    memory[key]=JSON.parse(json);
    try{localStorage.setItem(key,json)}catch{}
    checkpoint=performance.now();
  }
  function reset(){
    keys.clear();pressed=null;pad.reset();
    if(game&&!s?.steps)game.release();
  }
  function stop(){
    if(!s)return;
    reset();save();cancelAnimationFrame(raf);s=null;game=null;
    match.classList.remove('live','duel','stepping');
    delete match.dataset.advanced;
    bookLabel.textContent='Playbook';
    for(const k of ['step','owner','user','x','y','red','green','guard','clear','bounces','pivot','locked','assignment','busy','front'])delete match.dataset[k];
    $('banner').hidden=true;
  }
  function playerCards(n,badge,current=-1){
    const cards=roster.slice(0,n).map(([name,num],i)=>{
      const tag=i===current?'You':badge(i);
      return '<button class="jersey" id="player'+i+'"'+(i===current?' aria-current="true"':'')+'>'+
        '<canvas width="300" height="410" aria-hidden="true"></canvas>'+
        '<span>'+name+' <em>#'+num+'</em></span>'+
        (tag?'<small>'+tag+'</small>':'')+'</button>';
    }).join('');
    return '<div class="roster size'+n+'">'+cards+'</div>';
  }
  function bindPlayers(n,choose){
    roster.slice(0,n).forEach(([,,id],i)=>{
      const el=$('player'+i).querySelector('canvas');
      drawKid(el.getContext('2d'),{id,x:150,y:386,h:345,pose:'idle',face:1,t:.75,reduced:true});
      button('player'+i,()=>choose(i));
    });
  }
  function teamButton(label){
    return btn('teamMode',icon('ball')+'<span>'+label+'</span>'+
      '<small>Play as the ball handler. Tap White to switch defenders.</small>');
  }
  function pick(n,steps=s?!!s.steps:true,short=choice(n,true)?.short??true){
    dialog('Player or team?',
      '<div class="pickStyle">'+
        '<button id="stepModePick" aria-pressed="'+steps+'">Step by step</button>'+
        '<button id="freeModePick" aria-pressed="'+!steps+'">Free play</button></div>'+
      (steps?'<div class="moveOptions"><div><strong>'+n+'v'+n+(n===3?' half court':' full court')+'</strong><span id="moveTip">'+moveTip()+'</span></div>'+
        arrowSwitch('advancedPick')+'</div>':
        '<p class="pickTip">'+n+'v'+n+(n===3?' half court':' full court')+' · Use the stick to move. Two dribbles per catch.</p>')+
      playerCards(n,id=>saved(n,{id,steps,short:steps&&short})?'Resume':'')+
      (steps?'<div class="pickClock" role="group" aria-label="Game length">'+
        '<button id="regulation" aria-pressed="'+!short+'">Full · '+(n===5?'4 × 10 min':'10 min')+'</button>'+
        '<button id="shortGame" aria-pressed="'+short+'">Practice · '+(n===5?'4 × 1 min':'2 min')+'</button></div>':
        '<p class="fine">'+(n===5?'House rules · First to 10':'House rules · Scoring team keeps the ball')+'</p>')+
      teamButton(saved(n,{id:-1,steps,short:steps&&short})?'Resume team':'Team mode'),s&&s.phase!=='end'?resume:home);
    button('stepModePick',()=>pick(n,true));button('freeModePick',()=>pick(n,false));
    if(steps){
      switchArrows('advancedPick');
      button('regulation',()=>pick(n,true,false));button('shortGame',()=>pick(n,true,true));
    }
    bindPlayers(n,i=>launch(n,i,steps,steps&&short));
    button('teamMode',()=>launch(n,-1,steps,steps&&short));
    speak('Pick one player or try Team mode. In Team mode you follow the ball. Tap a white shirt to switch defenders.');
  }
  // Restart keeps the court and controls. Leave the paused game intact until a choice is made.
  function pickRestart(back){
    const {n,player,steps=false,short=false}=s;
    const otherSave=id=>id!==player&&saved(n,{id,steps,short});
    const prompt='Pick a player or team mode to start at 0–0.';
    const teamLabel=player===-1?'Team mode again':'Team mode';
    dialog('New '+n+'v'+n+' game',para(prompt)+
      playerCards(n,id=>otherSave(id)?'Saved':'',player)+
      teamButton(teamLabel)+btn('restartBack','Back'),back);
    bindPlayers(n,choose);
    button('teamMode',()=>choose(-1));
    button('restartBack',back);
    speak(prompt);
    function choose(id){
      const fresh=()=>launch(n,id,steps,short,true);
      const previous=otherSave(id);
      if(!previous){fresh();return}
      const cancel=()=>pickRestart(back);
      const who=id===-1?'Your team':roster[id][0];
      const warning=who+' has a saved game.';
      const score='White '+Number(previous.us)+' · Red '+Number(previous.them);
      const question='Replace it with a new game?';
      dialog('Start over?',para(warning)+para('<b>'+score+'</b>')+para(question)+
        row(btn('restartBack','Go back')+btn('restartConfirm','Start at 0–0','primary')),cancel);
      button('restartBack',cancel);button('restartConfirm',fresh);
      speak(warning+' '+score+'. '+question);
    }
  }
  function start(n,steps){
    const slot=choice(n,steps);
    if(!saved(n,slot)){pick(n,steps??true);return}
    launch(n,slot.id,slot.steps,slot.short);
  }
  function launch(n,id,steps=false,short=false,fresh=false){
    stop();hideDialog();
    const slot={id,steps,short,other:choice(n,!steps)},previous=fresh?null:saved(n,slot);
    lastPlayer[n]=slot;
    try{localStorage.setItem(preference(n),JSON.stringify(slot))}catch{}
    $('titleScreen').hidden=true;match.hidden=$('pause').hidden=false;
    match.classList.add('duel','live');
    match.classList.toggle('stepping',steps);
    bookLabel.textContent=steps?'Rules':'Playbook';
    game=steps?createStepGame(n,id,previous,name=>sfx.play(name),null,short):
      createPossession(n,previous,name=>sfx.play(name),null,id);
    s=game.state;recorded=s.learned.length;
    if(steps){game.setAdvanced(advanced);data('advanced',+advanced)}
    reset();last=performance.now();slowUntil=0;lastTalk=last-6000;lastTip='';
    $('goal').textContent=n+'v'+n+'  ·  '+(s.locked?roster[id][0]+' #'+roster[id][1]:'First to '+s.goal);
    data('locked',+!!s.locked);
    $('targets').replaceChildren();view.resize(s);
    draw();save();raf=requestAnimationFrame(tick);
  }
  function text(node,value){
    if(node.textContent!==String(value))node.textContent=String(value);
  }
  function data(key,value){
    if(match.dataset[key]!==String(value))match.dataset[key]=value;
  }
  function draw(){
    while(recorded<s.learned.length)awardFor(s.n,s.learned[recorded++]);
    data('step',s.phase);data('red',+s.red);data('owner',s.owner);data('user',s.user);
    data('x',s.p[s.user].x.toFixed(4));data('y',s.p[s.user].y.toFixed(4));
    data('assignment',s.assignment??-1);
    data('guard',+s.guard);data('clear',+s.clearing);
    data('bounces',s.bounces);data('pivot',+s.pickedUp);
    data('green',+(s.phase==='aim'&&Math.abs(s.value-.5)<=s.band));
    text($('us'),s.us);text($('them'),s.them);
    const banner=$('banner');
    if(banner.hidden===!!s.banner)banner.hidden=!s.banner;
    if(s.banner)text(banner,s.banner);
    const allowHelp=s.steps?!s.motion:['ready','play','pass'].includes(s.phase);
    $('showHint').disabled=!allowHelp;
    $('playbook').disabled=s.phase==='end';
    if(s.steps){
      data('busy',+!!s.motion);data('front',+s.front);
      text($('goal'),game.period()+' · '+game.clockLabel()+(s.full?(s.right?' →':' ←'):''));
      const choices=game.choices();
      stepPad.show(s,choices);view.draw(s);
    }else{pad.show(s);view.draw(s)}
    if(lastTip!==s.message&&s.phase!=='aim'&&s.phase!=='shot'){
      lastTip=s.message;
      if(s.steps&&!s.motion||performance.now()-lastTalk>4800||s.phase==='basket'||s.mode==='Red ball!'||s.mode==='White interception!'){
        lastTalk=performance.now();speak(s.message);
      }
    }
  }
  function active(){return !!s&&!$('popup').open&&s.phase!=='end'}
  function stick(){
    let x=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
    let y=Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'));
    const d=Math.hypot(x,y);
    return d?{x:x/d,y:y/d}:pad.stick();
  }
  function tick(now){
    if(!s)return;
    let dt=Math.min(.092,Math.max(0,(now-last)/1000));last=now;
    if(active()&&s.steps){
      const motion=s.motion;
      game.advance(dt);draw();
      if(s.phase==='end'){finish();return}
      if(s.motion!==motion)save();
    }else if(active()){
      if(now<slowUntil&&s.phase==='play')dt*=.42;
      const vector=stick(),phase=s.phase,bounces=s.bounces,pivot=s.pickedUp;
      // Integrate in small steps so contacts are consistent on slower tablets.
      while(dt>.00001){
        const step=Math.min(dt,1/90);game.step(step,vector);dt-=step;
      }
      draw();
      if(s.phase==='end'){finish();return}
      if(phase!==s.phase||bounces!==s.bounces||pivot!==s.pickedUp||performance.now()-checkpoint>1650)save();
    }
    raf=requestAnimationFrame(tick);
  }
  function decide(action,x,y){
    if(!active()||!s.steps||s.motion)return;
    game.choose(action,x,y);draw();
    if(s.phase==='end'){cancelAnimationFrame(raf);finish();return}
    save();
  }
  function down(id){
    if(!active()||pressed)return;
    if(s.phase==='aim'&&!s.tapAim)return;
    pressed={id,time:performance.now()};
    if(!s.red)sfx.hush();
    game.startAction();draw();
  }
  function up(id){
    if(!active()||!pressed||pressed.id!==id)return;
    game.letGo(performance.now()-pressed.time<185);
    pressed=null;draw();
  }
  function cancel(id){
    if(!s||!pressed||pressed.id!==id)return;
    pressed=null;game.release();draw();
  }
  function pass(id=-1){
    if(!active())return;
    game.teammate(id,stick());draw();
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!active()||e.button!==0)return;
    e.preventDefault();
    if(s.steps&&s.phase==='coin'){
      const face=view.hitCoin?.(e.clientX,e.clientY);
      if(face)decide(face==='Heads'?'primary':'secondary');
      return;
    }
    if(s.locked&&s.owner!==s.user)return;
    const opponent=view.hitOpponent(e.clientX,e.clientY);
    const i=opponent>=0?opponent:view.hitKid(e.clientX,e.clientY);
    if(i<0||i===s.user)return;
    if(s.red){
      if(s.locked||i>=s.n)return;
      if(s.steps)decide('switch',i);
      else{pass(i);save()}
    }else if(s.steps)decide('pass',i);
    else pass(i);
  });
  function read(){
    if(s)speak(s.phase==='aim'?$('liveTiming').textContent:s.message,true);
  }
  function hint(){
    if(!active())return;
    slowUntil=performance.now()+5200;
    game.hint();lastTip=s.message;lastTalk=performance.now();draw();read();
  }
  function book(){
    if(!active())return;
    if(s.steps){save();showRulebook(ui,s.n,resume);return}
    plays();
  }
  function plays(){
    const n=s.n;
    reset();save();
    showPlaybook(ui,n,bookItems(n),resume,id=>{stop();practice(n,id,()=>start(n))});
  }
  function stats(){
    const count=(num,label)=>'<div><b>'+num+'</b>'+label+'</div>';
    if(s.locked)return '<div class="matchStats">'+count(s.personal.points,'Your points')+
      count(s.personal.assists,'Your assists')+count(s.personal.opens,'Got open')+count(s.personal.stops,'Stops')+'</div>';
    if(s.steps)return '<div class="matchStats">'+count(s.passes,'Passes')+count(s.assists,'Assists')+count(s.boards,'Rebounds')+'</div>';
    return '<div class="matchStats">'+count(s.assists,'Assists')+count(s.boards,'Rebounds')+count(s.learned.length,'Plays learnt')+'</div>';
  }
  function finish(){
    const key=storage(s.n,s.player,s.steps,s.short);
    delete memory[key];try{localStorage.removeItem(key)}catch{}
    results(true);
  }
  function results(announce=false){
    const n=s.n,won=s.us>s.them;
    const lesson=won?'High five your teammates. Say “Good game!”':'Say “Good game!” Every pass helps your team learn.';
    dialog(won?'White wins!':'Good game!',para('White '+s.us+' · Red '+s.them)+stats()+para(lesson)+
      btn('again','Play again','primary')+btn('pickPlayer','Player or team')+row(btn('other',s.full?'Play 3v3':'Play 5v5')+btn('menu','Home')),home);
    button('pickPlayer',()=>pick(n));
    button('again',()=>pickRestart(results));button('other',()=>start(n===3?5:3,s.steps));button('menu',home);
    if(announce){sfx.play(won?'win':'star');speak(lesson)}
  }
  function pause(){
    if(!active())return;
    reset();save();
    const n=s.n;
    dialog('Time out',para(n+'v'+n+' · White '+s.us+' · Red '+s.them)+stats()+
      (s.steps?'<p class="fine">'+(s.short?'Practice · ':'')+game.period()+' · '+game.clockLabel()+' · Fouls '+s.teamFouls.join(' – ')+
        (s.full?' · Next turn '+(s.ap===null?'?':s.ap?'Red':'White'):'')+'</p>':
        '<p class="fine">House rules · First to '+s.goal+' · '+(s.full?'Attack right.':'Scorers restart outside the arc.')+'</p>')+
      row(btn('resume',icon('play')+' Resume'+(s.locked?' as '+s.names[s.user]:''),'primary')+
        (s.steps?arrowSwitch('advancedToggle'):''))+
      row(btn('pickPlayer','Player or team')+btn('howLive','Controls')+btn('guardDrill','Defence drill'))+
      (s.steps?row(btn('rules','Rules')+btn('stepPlays','Playbook')+btn('guided','Guided')):btn('guided','Guided game'))+
      row(btn('menu','Home')+btn('restart','Restart')),resume);
    button('resume',resume);button('menu',home);
    button('restart',()=>pickRestart(()=>{hideDialog();pause()}));
    button('pickPlayer',()=>pick(n));
    button('guided',()=>{stop();guided(n)});
    button('howLive',help);
    button('guardDrill',()=>{
      const drills=bookItems(n).filter(item=>item.side==='defence');
      const drill=drills.find(item=>!item.done)||drills[Math.floor(Math.random()*drills.length)];
      stop();practice(n,drill.id,()=>start(n));
    });
    if(s.steps){
      switchArrows('advancedToggle');
      button('rules',()=>showRulebook(ui,n,()=>{hideDialog();pause()}));
      button('stepPlays',plays);
    }
  }
  function help(){
    const back=()=>{hideDialog();pause()};
    const teamTip=para('<b>Team mode.</b> You control whoever has the ball on White. On defence, tap a white shirt or name to switch.');
    if(s.steps){
      dialog('Step by step',
        para(advanced?'<b>Advanced arrows</b> let you choose where to move. Orange warns of backcourt. Tap Stop to end your dribble.':
          '<b>Choose one action.</b> The star shows a good choice. Tap Dribble to go around Red. Everyone moves once, then waits for you.')+
        para('<b>Pass</b> to the teammate in the green ring or tap a white shirt. Tap Shoot when you’re close.')+
        (s.locked?para('<b>Call</b> asks for a pass to you. Green means call now. Cut to get open or Stay to give a teammate room.'):teamTip)+
        para('<b>Blocked?</b> Pass to the green ring or dribble past the blue ring. Your teammate stands still to slow Red down.')+
        para('<b>Guard</b> the shield. Deny covers the dotted pass. If they run behind you, tap Match up. Protect the hoop, Help on a drive or Box out for a rebound. Steal risks a foul.')+
        row(btn('liveVoice','Voice '+(ui.voice()?'on':'off'))+btn('liveBack','Got it!','primary')),back);
      button('liveBack',back);button('liveVoice',()=>{ui.toggleVoice();help()});return;
    }
    dialog('Play live',
      (s.locked?para('<b>Follow YOU.</b> Move with the stick or tap Cut. Tap Call to ask for a pass. Green means the lane is clear.'):teamTip)+
      para('<b>Blocked?</b> Pass to the green ring or dribble past the teammate standing still in the blue ring.')+
      para('<b>Two-dribble challenge</b> · Take up to two bounces. Then pivot on one foot.')+
      para('<b>Pass</b> or tap a white shirt. Red can catch it! Hold Shoot and release in green.')+
      para((s.locked?'<b>Match up</b> follows the gold shield. Green means you’re in position.':'<b>Switch</b> defenders.')+' Hold Guard to cover a passing lane.')+
      '<p class="fine">Hint slows play. Use arrows to move, X for the small button and Space for the big one.</p>'+
      row(btn('liveVoice','Voice '+(ui.voice()?'on':'off'))+btn('liveBack','Got it!','primary')),back);
    button('liveBack',back);button('liveVoice',()=>{ui.toggleVoice();help()});
  }
  function resume(){hideDialog();last=performance.now();if(s)draw()}
  document.addEventListener('keydown',e=>{
    if(!active()||e.altKey||e.ctrlKey||e.metaKey)return;
    const code=e.code;
    if(!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyX','Space','Escape','KeyH'].includes(code))return;
    e.preventDefault();if(e.repeat)return;
    if(s.steps){
      if(code==='Escape')pause();
      else if(code==='KeyH')hint();
      else if(code==='Space'||code==='KeyX')decide(code==='KeyX'||!game.choices().primary?'secondary':'primary');
      else if(!advanced){if(game.choices().dribble)decide('dribble')}
      else decide('move',/Right|KeyD/.test(code)?1:/Left|KeyA/.test(code)?-1:0,
        /Down|KeyS/.test(code)?1:/Up|KeyW/.test(code)?-1:0);
      return;
    }
    keys.add(code);
    if(code==='Escape')pause();
    if(code==='Space')down('key');
    if(code==='KeyX')pass();
    if(code==='KeyH')hint();
  });
  document.addEventListener('keyup',e=>{
    keys.delete(e.code);
    if(e.code==='Space')up('key');
  });
  window.addEventListener('blur',()=>{if(s)reset()});
  window.addEventListener('resize',()=>{if(s){reset();view.resize(s);draw()}});
  window.addEventListener('pagehide',()=>{if(s)save()});
  return {start,stop,pause,hint,book,read,saved:(n,steps)=>saved(n,choice(n,steps)),active:()=>!!s};
};
