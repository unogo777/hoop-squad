// One step-by-step White team per court, with separate short and full games.
window.createLiveMatches=function(ui,view,practice,awardFor,bookItems){
  'use strict';
  const {home,dialog,hideDialog,btn,row,para,button,icon,speak}=ui;
  const $=id=>document.getElementById(id),match=$('match'),canvas=$('arena');
  const memory={},lengths={};
  // Keep the old team save keys. Solo and real-time saves are left alone.
  const storage=(n,short)=>'hoop-steps-v1-'+n+'--1'+(short?'-short':'');
  const lengthKey=n=>'hoop-team-length-v1-'+n;
  let preview=null,held=null;
  const stepPad=createStepPad(match,{
    project:q=>view.project(q.x,q.y),
    preview:route=>{held=route},
    defencePreview:key=>active()&&game.defencePreview(key),
    read:()=>$('read').click(),dribble:(x,y)=>decide('dribble',x,y),
    primary:()=>decide('primary'),secondary:()=>decide('secondary'),centre:()=>decide('centre')
  });
  const bookLabel=$('playbook').lastChild;
  let s,game,raf,last,lastTip,recorded;

  function saved(n,short=length(n)){
    const key=storage(n,short);
    try{
      const a=JSON.parse(memory[key]??localStorage.getItem(key));
      if(a?.n===n&&a.steps&&!!a.short===short&&a.player===-1&&!a.locked&&
        a.live&&a.version===1&&a.p?.length===n*2&&a.phase!=='end')return a;
    }catch{}
    return null;
  }
  function length(n){
    if(n in lengths)return lengths[n];
    try{
      const choice=localStorage.getItem(lengthKey(n));
      if(choice!==null)return choice==='short';
      const old=JSON.parse(localStorage.getItem('hoop-choice-v2-'+n));
      const team=old?.steps?old:old?.other;
      if(team?.steps&&team.id===-1&&saved(n,!!team.short))return !!team.short;
    }catch{}
    return !!saved(n,true)||!saved(n,false);
  }
  function save(){
    if(!s||s.phase==='end')return;
    const key=storage(s.n,s.short);
    memory[key]=JSON.stringify(s);
    try{localStorage.setItem(key,memory[key])}catch{}
  }
  function stop(){
    preview=held=null;
    if(!s)return;
    save();cancelAnimationFrame(raf);s=null;game=null;
    match.classList.remove('live','duel','stepping');
    bookLabel.textContent='Playbook';
    for(const k of ['step','owner','user','x','y','red','guard','clear','bounces','pivot','locked','assignment','busy','front'])delete match.dataset[k];
    $('banner').hidden=true;
  }
  function start(n,short=length(n),fresh=false){
    stop();hideDialog();
    lengths[n]=short;
    try{localStorage.setItem(lengthKey(n),short?'short':'full')}catch{}
    $('titleScreen').hidden=true;match.hidden=$('pause').hidden=false;
    match.classList.add('duel','live','stepping');
    bookLabel.textContent='Rules';
    game=createStepGame(n,-1,fresh?null:saved(n,short),name=>sfx.play(name),null,short);
    s=game.state;recorded=s.learned.length;
    game.setAdvanced(false);game.setTiming(true);
    last=performance.now();lastTip='';
    data('locked',0);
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
    data('busy',+!!s.motion);data('front',+s.front);
    text($('us'),s.us);text($('them'),s.them);
    text($('goal'),game.period()+' · '+game.clockLabel()+(s.full?(s.right?' →':' ←'):''));
    const banner=$('banner');
    if(banner.hidden===!!s.banner)banner.hidden=!s.banner;
    if(s.banner)text(banner,s.banner);
    $('showHint').disabled=!!s.motion;
    $('playbook').disabled=s.phase==='end';
    stepPad.show(s,game.choices());view.draw(s,held||preview);
    if(!s.motion&&lastTip!==s.message){lastTip=s.message;speak(s.message)}
  }
  function active(){return !!s&&!$('popup').open&&s.phase!=='end'}
  function tick(now){
    if(!s)return;
    const dt=Math.min(.092,Math.max(0,(now-last)/1000));last=now;
    if(active()){
      const motion=s.motion;
      game.advance(dt);
      // The idle animation needs repainting, but decisions only change on input
      // or at the end of an animation.
      if(s.motion!==motion){
        draw();
        if(s.phase==='end'){finish();return}
        save();
      }else{
        if(s.aim)stepPad.sweep(s.aim);
        view.draw(s,held||preview);
      }
    }
    raf=requestAnimationFrame(tick);
  }
  function decide(action,x,y){
    if(!active()||s.motion)return;
    // A quick double tap on Shoot should leave time to see the meter.
    if(s.aim&&s.age<.15&&Math.abs(s.aim.value-.5)>s.aim.width/2)return;
    preview=held=null;
    game.choose(action,x,y);draw();
    if(s.phase==='end'){cancelAnimationFrame(raf);finish();return}
    save();
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!active()||s.motion||!e.isPrimary||e.button!==0)return;
    e.preventDefault();
    if(s.aim){decide('primary');return}
    if(s.phase==='coin'){
      const face=view.hitCoin(e.clientX,e.clientY);
      if(face)decide(face==='Heads'?'primary':'secondary');
      return;
    }
    const opponent=view.hitOpponent(e.clientX,e.clientY);
    const i=opponent>=0?opponent:view.hitKid(e.clientX,e.clientY);
    if(i<0||i===s.user||s.red&&i>=s.n)return;
    decide(s.red?'switch':'pass',i);
  });
  function read(){if(s)speak(s.message,true)}
  function hint(){
    if(!active()||s.motion)return;
    game.hint();
    const choices=game.choices();
    preview=s.red?game.defencePreview(s.suggestion):
      choices.dribbleHint?choices.lanes[0]:choices.secondaryHint&&s.passTarget>=0?{pass:true}:null;
    lastTip=s.message;draw();read();
  }
  function book(){if(active()){save();showRulebook(ui,s.n,resume)}}
  function plays(){
    const n=s.n;
    save();
    showPlaybook(ui,n,bookItems(n),resume,id=>{stop();practice(n,id,()=>start(n))});
  }
  function stats(){
    const count=(num,label)=>'<div><b>'+num+'</b>'+label+'</div>';
    return '<div class="matchStats">'+count(s.passes,'Passes')+count(s.assists,'Assists')+count(s.boards,'Rebounds')+'</div>';
  }
  function finish(){
    const n=s.n,won=s.us>s.them;
    const key=storage(n,s.short);
    delete memory[key];try{localStorage.removeItem(key)}catch{}
    const lesson=won?'High five your teammates. Say “Good game!”':'Say “Good game!” Every pass helps your team learn.';
    dialog(won?'White wins!':'Good game!',para('White '+s.us+' · Red '+s.them)+stats()+para(lesson)+
      btn('again','Play again','primary')+row(btn('other',s.full?'Play 3v3':'Play 5v5')+btn('menu','Home')),home);
    button('again',()=>start(n,s.short,true));button('other',()=>start(n===3?5:3));button('menu',home);
    sfx.play(won?'win':'star');speak(lesson);
  }
  function back(){hideDialog();pause()}
  function restart(){
    dialog('Start over?',para('Start a new '+s.n+'v'+s.n+' game at 0–0? This replaces the current game.')+
      row(btn('keep','Go back')+btn('restartConfirm','Start over','primary')),back);
    button('keep',back);button('restartConfirm',()=>start(s.n,s.short,true));
  }
  function gameLength(){
    const n=s.n,other=saved(n,!s.short);
    const option=short=>{
      const label=short?(s.full?'Short · 4 × 1 min':'Short · 2 min'):(s.full?'Full · 4 × 10 min':'Full · 10 min');
      const game=short===s.short?s:other;
      return btn(short?'shortGame':'regulation',label+(game?' · '+game.us+'–'+game.them:''),short===s.short?'primary':'');
    };
    dialog('Game length',para('Short and full games save separately.')+option(true)+option(false)+btn('back','Back'),back);
    button('shortGame',()=>s.short?resume():start(n,true));
    button('regulation',()=>s.short?start(n,false):resume());button('back',back);
  }
  function pause(){
    if(!active())return;
    save();
    const n=s.n;
    preview=held=null;
    dialog('Time out',para(n+'v'+n+' · White '+s.us+' · Red '+s.them)+stats()+
      '<p class="fine">'+(s.short?'Short':'Full')+' · '+game.period()+' · '+game.clockLabel()+' · Fouls '+s.teamFouls.join(' – ')+
        (s.full?' · Next turn '+(s.ap===null?'?':s.ap?'Red':'White'):'')+'</p>'+
      btn('resume',icon('play')+' Resume','primary')+
      row(btn('howLive','Controls')+btn('rules','Rules')+btn('stepPlays','Playbook'))+
      row(btn('changeClock','Game length')+btn('restart','Restart')+btn('menu','Home')),resume);
    button('resume',resume);button('menu',home);button('restart',restart);button('changeClock',gameLength);
    button('howLive',help);button('rules',()=>showRulebook(ui,n,back));button('stepPlays',plays);
  }
  function help(){
    dialog('Team controls',
      para('<b>Gold is you.</b> The star shows a good move.')+
      para('<b>Dribble.</b> Tap an arrow for one bounce. Hold to see the path. Slide off to cancel.')+
      para('<b>Pass</b> to the green teammate or tap a white shirt. If Red can steal, tap the same teammate again to risk it.')+
      para('<b>Tap Shoot or Layup</b> to start the bar. When the line reaches green, tap the bar or court. Close, open shots give you more green.')+
      para('<b>Defend.</b> Tap a white shirt to switch. Hold a button to see where to go and who to guard. Slide off to cancel. Tap in green for hands up.')+
      row(btn('liveVoice','Voice '+(ui.voice()?'on':'off'))+btn('liveBack','Got it!','primary')),back);
    button('liveBack',back);button('liveVoice',()=>{ui.toggleVoice();help()});
  }
  function resume(){hideDialog();last=performance.now();if(s)draw()}
  document.addEventListener('keydown',e=>{
    if(!active()||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
    const code=e.code;
    if(!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyX','Space','Escape','KeyH'].includes(code))return;
    if(code==='Space'&&document.activeElement.tagName==='BUTTON')return;
    e.preventDefault();
    if(code==='Escape')pause();
    else if(code==='KeyH')hint();
    else if(code==='Space'||code==='KeyX')decide(code==='KeyX'||!game.choices().primary?'secondary':'primary');
    else{
      const x=/Right|KeyD/.test(code)?1:/Left|KeyA/.test(code)?-1:0;
      const y=/Down|KeyS/.test(code)?1:/Up|KeyW/.test(code)?-1:0;
      const lane=game.choices().lanes.find(d=>x?d.dx===x:d.dy===y);
      if(lane)decide('dribble',lane.dx,lane.dy);
    }
  });
  window.addEventListener('resize',()=>{if(s){view.resize(s);draw()}});
  window.addEventListener('pagehide',save);
  return {start,stop,pause,hint,book,read,saved,active:()=>!!s};
};
