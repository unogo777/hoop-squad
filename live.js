// Match controller. Practice, guided games and live games keep separate saves.
window.createLiveMatches=function(ui,view,guided,practice,awardFor,bookItems){
  'use strict';
  const {home,dialog,hideDialog,btn,row,para,button,icon,speak}=ui;
  const $=id=>document.getElementById(id),match=$('match'),canvas=$('arena');
  const storage=n=>'hoop-live-v1-'+n;
  const memory={},keys=new Set();
  const pad=createLivePad(match,{down,up,cancel,pass:()=>pass(),read:()=>$('read').click()});
  let s,game,raf,last,pressed,checkpoint,lastTip,lastTalk,slowUntil,recorded;
  function saved(n){
    if(memory[n])return memory[n];
    try{
      const a=JSON.parse(localStorage.getItem(storage(n)));
      if(a?.n===n&&a.live&&a.version===1&&a.p?.length===n*2&&a.phase!=='end')return a;
    }catch{}
    return null;
  }
  function save(){
    if(!s||s.phase==='end')return;
    const state={...s,hands:0,held:false,guard:false,guide:null,hintKid:-1,guideTime:0};
    if(state.phase==='aim')Object.assign(state,{phase:'play',age:0,tapAim:false});
    const json=JSON.stringify(state);
    memory[s.n]=JSON.parse(json);
    try{localStorage.setItem(storage(s.n),json)}catch{}
    checkpoint=performance.now();
  }
  function reset(){
    keys.clear();pressed=null;pad.reset();
    if(game)game.release();
  }
  function stop(){
    if(!s)return;
    reset();save();cancelAnimationFrame(raf);s=null;game=null;
    match.classList.remove('live','duel');
    for(const k of ['step','owner','user','x','y','red','green','guard','clear','bounces','pivot'])delete match.dataset[k];
    $('banner').hidden=true;
  }
  function start(n,fresh=false){
    stop();hideDialog();
    $('titleScreen').hidden=true;match.hidden=$('pause').hidden=false;
    match.classList.add('duel','live');
    game=createPossession(n,!fresh&&saved(n),name=>sfx.play(name));
    s=game.state;recorded=s.learned.length;
    reset();last=performance.now();slowUntil=0;lastTalk=last-6000;lastTip='';
    $('goal').textContent=n+'v'+n+'  ·  First to '+s.goal;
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
    data('guard',+s.guard);data('clear',+s.clearing);
    data('bounces',s.bounces);data('pivot',+s.pickedUp);
    data('green',+(s.phase==='aim'&&Math.abs(s.value-.5)<=s.band));
    text($('us'),s.us);text($('them'),s.them);
    const banner=$('banner');
    if(banner.hidden===!!s.banner)banner.hidden=!s.banner;
    if(s.banner)text(banner,s.banner);
    const allowHelp=['ready','play','pass'].includes(s.phase);
    $('showHint').disabled=!allowHelp;
    $('playbook').disabled=s.phase==='end';
    pad.show(s);view.draw(s);
    if(lastTip!==s.message&&s.phase!=='aim'&&s.phase!=='shot'){
      lastTip=s.message;
      if(performance.now()-lastTalk>4800||s.phase==='basket'||s.mode==='Red ball!'||s.mode==='Blue interception!'){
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
    if(active()){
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
    const opponent=!s.red?view.hitOpponent(e.clientX,e.clientY):-1;
    const i=opponent>=0?opponent:view.hitKid(e.clientX,e.clientY);
    if(i>=0)pass(i);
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
    const n=s.n;
    reset();save();
    showPlaybook(ui,n,bookItems(n),resume,id=>{stop();practice(n,id,()=>start(n))});
  }
  function stats(){
    const count=(num,label)=>'<div><b>'+num+'</b>'+label+'</div>';
    return '<div class="matchStats">'+count(s.assists,'Assists')+count(s.boards,'Rebounds')+count(s.learned.length,'Plays learnt')+'</div>';
  }
  function finish(){
    const n=s.n,won=s.us>s.them;
    delete memory[n];try{localStorage.removeItem(storage(n))}catch{}
    const lesson=won?'High five your teammates. Say “Good game!”':'Say “Good game!” Every pass helps your team learn.';
    dialog(won?'Blue wins!':'Good game!',para('Blue '+s.us+' · Red '+s.them)+stats()+para(lesson)+
      btn('again','Play again','primary')+row(btn('other',s.full?'Play 3v3':'Play 5v5')+btn('menu','Home')),home);
    button('again',()=>start(n,true));button('other',()=>start(n===3?5:3));button('menu',home);
    sfx.play(won?'win':'star');speak(lesson);
  }
  function pause(){
    if(!active())return;
    reset();save();
    const n=s.n;
    dialog('Time out',para(n+'v'+n+' · Blue '+s.us+' · Red '+s.them)+stats()+
      '<p class="fine">'+(s.full?'Attack right. Protect the left hoop.':'Make it, take it! The team that scores keeps the ball.')+'</p>'+
      btn('resume',icon('play')+' Resume','primary')+
      row(btn('howLive','Controls')+btn('guided','Guided game'))+
      row(btn('menu','Home')+btn('restart','Restart')),resume);
    button('resume',resume);button('menu',home);
    button('restart',()=>start(n,true));
    button('guided',()=>{stop();guided(n)});
    button('howLive',help);
  }
  function help(){
    const back=()=>{hideDialog();pause()};
    dialog('Play live',
      para('<b>Two-dribble challenge</b> · Move for one or two bounces. Stop and pivot on one foot. You can pass right away too!')+
      para('<b>Pass</b> or tap a blue shirt. Red can catch it! Hold Shoot and release in green.')+
      para('<b>Switch</b> defenders. Hold Guard in a passing lane to steal. Run after a loose ball!')+
      '<p class="fine">Hint slows play. On a keyboard use arrows, X to pass and Space to shoot.</p>'+
      row(btn('liveVoice','Voice '+(ui.voice()?'on':'off'))+btn('liveBack','Got it!','primary')),back);
    button('liveBack',back);button('liveVoice',()=>{ui.toggleVoice();help()});
  }
  function resume(){hideDialog();last=performance.now();if(s)draw()}
  document.addEventListener('keydown',e=>{
    if(!active()||e.altKey||e.ctrlKey||e.metaKey)return;
    const code=e.code;
    if(!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyX','Space','Escape','KeyH'].includes(code))return;
    e.preventDefault();if(e.repeat)return;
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
  return {start,stop,pause,hint,book,read,saved,active:()=>!!s};
};
