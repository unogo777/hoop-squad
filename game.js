(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#i-'+id+'"/></svg>';
  const names=hoopRoster.white.slice(0,3);
  const rounds=[
    {name:'First baskets',badge:'Sharp shooter',plays:['warm','open','open'],cards:[0,2]},
    {name:'Share the ball',badge:'Pass master',plays:['open','all','return'],cards:[7,4]},
    {name:'Play fair',badge:'Fair player',plays:['in','return','all'],cards:[6,3]},
    {name:'Team cup',badge:'Team captain',plays:['open','return','all'],cards:[5,1]}
  ];
  // Progress belongs to this browser only. No names, sign-ins, trackers or server state.
  const saveKey='hoop-squad-v1';
  let save={sound:true,voice:true,best:[0,0,0,0],streak:0,teamBest:0,checkpoint:null};
  try{Object.assign(save,JSON.parse(localStorage.getItem(saveKey)||'{}'))}catch{}
  function persist(){try{localStorage.setItem(saveKey,JSON.stringify(save))}catch{}}
  const pop=$('popup'),card=$('card'),shoot=$('shoot');
  const court=createCourt($('court'),$('park'),$('hits'));
  let s=null,raf=0,last=0,closeAction=null,aimPointer=null;
  const free=()=>s.round===-1;
  const pickup=()=>s.round===-2;
  const practice=()=>s.round<0;
  const round=()=>rounds[s.round];
  const play=()=>free()?'free':pickup()?'open':round().plays[s.stars];
  const phase=p=>{s.phase=p;s.age=0};
  const speak=(msg,force=false)=>{
    if(save.voice||force)sfx.speak(msg);
  };
  const wake=()=>sfx.unlock();
  document.addEventListener('pointerdown',wake,{capture:true});
  document.addEventListener('keydown',wake,{capture:true});
  function button(id,fn){
    $(id).onclick=()=>{sfx.play('tap');fn()};
  }
  function setSound(on){
    save.sound=on;sfx.enable(on);
    $('sound').innerHTML=icon(on?'sound':'muted');
    $('sound').setAttribute('aria-pressed',on);
    $('sound').setAttribute('aria-label',on?'Mute sound':'Turn on sound');
    $('read').innerHTML=icon(on?'sound':'muted');
    $('read').setAttribute('aria-label',on?'Read the hint aloud':'Unmute and read the hint');
  }
  setSound(save.sound);
  button('sound',()=>{
    setSound(!save.sound);persist();
    if(save.sound){wake();sfx.play('star')}
  });
  // Keep the court and its dialogs together, even during a match.
  const screenButton=$('fullscreen'),root=document.documentElement;
  const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
  function syncScreen(){
    const full=isFull(),label=full?'Exit full screen':'Enter full screen';
    screenButton.innerHTML=icon(full?'shrink':'expand');
    screenButton.title=label;
    screenButton.setAttribute('aria-label',label);
    screenButton.setAttribute('aria-pressed',full);
  }
  function screenHelp(){
    if(pop.open||isFull())return;
    const appleTouch=/iPad|iPhone|iPod/.test(navigator.userAgent)||
      (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    const installed=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
    const message=installed?para('Hoop Squad is already using the whole app window.'):
      appleTouch?para('In Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>. Look under <b>More</b> if needed.')+
        para('Turn on <b>Open as Web App</b> if shown. Tap <b>Add</b>, then open Hoop Squad from your Home Screen.'):
      para('Full screen is unavailable here. Try opening Hoop Squad directly in your browser.');
    dialog('Full screen',message+btn('ok','Got it!','primary'),hideDialog);
    button('ok',hideDialog);
  }
  async function toggleScreen(){
    const leaving=isFull();
    const change=leaving?document.exitFullscreen||document.webkitExitFullscreen:
      root.requestFullscreen||root.webkitRequestFullscreen;
    if(!change){screenHelp();return}
    try{await change.call(leaving?document:root)}
    catch{if(!leaving)screenHelp()}
    syncScreen();
  }
  button('fullscreen',toggleScreen);
  document.addEventListener('fullscreenchange',syncScreen);
  document.addEventListener('webkitfullscreenchange',syncScreen);
  document.addEventListener('webkitfullscreenerror',screenHelp);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&isFull()&&!pop.open){
      e.stopImmediatePropagation();
      if(!e.repeat)toggleScreen();
    }
  },true);
  syncScreen();
  button('read',()=>{
    if(!save.sound){setSound(true);persist();wake()}
    if(matches.active()){matches.read();return}
    if(s.phase==='ready')speak($('hint').textContent,true);
    else if(s.phase==='aim')speak($('timing').textContent,true);
  });
  function hideDialog(){
    sfx.hush();closeAction=null;
    if(pop.open)pop.close();
    last=performance.now();
  }
  function dialog(title,body,onClose){
    sfx.hush();closeAction=onClose;
    card.innerHTML=(onClose?'<button class="round close" id="close" aria-label="Close">'+icon('close')+'</button>':'')+
      '<h2 id="headline">'+title+'</h2>'+body;
    if(onClose)button('close',onClose);
    if(!pop.open)pop.showModal();
    pop.scrollTop=0;
  }
  pop.oncancel=e=>{e.preventDefault();if(closeAction)closeAction()};
  const btn=(id,label,style='')=>'<button class="btn '+style+'" id="'+id+'">'+label+'</button>';
  const row=html=>'<div class="row">'+html+'</div>';
  const para=msg=>'<p>'+msg+'</p>';
  const matches=createMatches({home,dialog,hideDialog,btn,row,para,button,icon,speak,
    voice:()=>save.voice,toggleVoice:()=>{
      save.voice=!save.voice;if(save.voice){setSound(true);wake()}persist();
    }});
  const prize=n=>Array.from({length:3},(_,i)=>icon('star').replace('class="icon','class="icon'+(i<n?' earned':''))).join('');
  function showHelp(back){
    const tip=(i,text)=>'<div class="tip">'+icon(i)+'<div>'+text+'</div></div>';
    dialog('How to play',
      tip('ball','<b>Play as White.</b> Tap a Dribble arrow to move. Tap Pass for the green ring, or tap a white shirt.')+
      tip('star','<b>Tap Shoot or Layup.</b> When the white line reaches green, tap the bar or the court. Open shots near the hoop give you more green.')+
      tip('play','<b>On defence,</b> tap a white shirt to switch. Stay between Red and the hoop. Tap in green to put your hands up!')+
      tip('cup','<b>After a basket,</b> the team that scores starts again outside the arc in 3v3. In 5v5 the other team throws in.')+
      tip('ball','<b>Play drills.</b> Hold Shoot and let go in green. Earn stars and find more challenges in Badges.')+
      btn('voice',icon(save.voice?'sound':'muted')+' Coach voice '+(save.voice?'on':'off'))+
      btn('gotIt','Got it!','primary'),back);
    button('voice',()=>{
      save.voice=!save.voice;if(save.voice){setSound(true);wake()}
      persist();showHelp(back);if(save.voice)speak('Let’s play together!');
    });
    button('gotIt',back);
  }
  function badges(){
    dialog('Team badges','<p class="fine">Tap a round to play. Earn three stars to unlock the next one.</p>'+
      rounds.map((r,i)=>{
        const n=save.best[i],locked=i>0&&save.best[i-1]<3;
        return '<button id="round'+i+'" class="btn badge" '+(locked?'disabled':'')+'>'+
          (n===3?icon('cup')+' '+r.badge:(i+1)+'. '+r.name)+
          '<span class="prizes" aria-label="'+n+' of 3 stars">'+prize(n)+'</span></button>'
      }).join('')+row(btn('free',icon('ball')+' Shootaround')+btn('team','Team streak'))+
      '<p class="fine">Best streaks &nbsp; · &nbsp; Shooting '+save.streak+' &nbsp; · &nbsp; Team '+save.teamBest+'</p>',hideDialog);
    rounds.forEach((_,i)=>button('round'+i,()=>start(i,save.checkpoint?.round===i?save.checkpoint:null)));
    button('free',()=>start(-1));
    button('team',()=>start(-2));
  }
  function home(){
    matches.stop();
    hideDialog();cancelAnimationFrame(raf);s=null;aimPointer=null;
    $('titleScreen').hidden=false;$('match').hidden=$('pause').hidden=true;
    $('play').querySelector('span').textContent=save.checkpoint?'Resume drills':'Play drills';
    for(const [id,n] of matchButtons){
      const resume=!!matches.saved(n);
      $(id).classList.toggle('hasSave',resume);
      $(id).setAttribute('aria-label',(resume?'Resume ':'')+n+'v'+n+' '+$(id).querySelector('span').textContent);
    }
  }
  function pause(){
    if(matches.active()){matches.pause();return}
    if(!s||pop.open)return;
    if(s.phase==='aim')cancelAim();
    dialog('Time out',para(free()?'Shootaround':pickup()?'Team streak':round().name+' · '+s.stars+' of 3 stars')+
      btn('resume',icon('play')+' Resume','primary')+
      row(btn('tips','How to play')+btn('menu','Home'))+
      btn('switch',practice()?'Play drills':icon('ball')+' Shootaround'),resume);
    button('tips',()=>showHelp(()=>{hideDialog();pause()}));
    button('menu',home);button('resume',resume);
    button('switch',()=>practice()?continueGame():start(-1));
  }
  function resume(){hideDialog();if(s.phase==='ready')speak($('hint').textContent)}
  function continueGame(){
    const cp=save.checkpoint;
    const next=save.best.findIndex(n=>n<3);
    start(cp?.round??Math.max(0,next),cp);
  }
  button('play',continueGame);
  const matchButtons=[['three',3],['five',5]];
  for(const [id,n] of matchButtons)button(id,()=>matches.start(n));
  button('help',()=>showHelp(hideDialog));button('locker',badges);button('pause',pause);
  function checkpoint(cardIndex=null){
    if(practice())return;
    const {round,stars,points,assists}=s;
    save.checkpoint={round,stars,points,assists,cardIndex};
    save.best[round]=Math.max(save.best[round],stars);persist();
  }
  function start(index,cp=null){
    hideDialog();cancelAnimationFrame(raf);aimPointer=null;
    $('titleScreen').hidden=true;$('match').hidden=$('pause').hidden=false;
    s={round:index,time:0,stars:cp?.stars||0,points:cp?.points||0,assists:cp?.assists||0,streak:0};
    court.resize();setup(cp?.cardIndex!=null);
    court.draw(s);
    if(cp?.cardIndex!=null)huddle(cp.cardIndex);
    last=performance.now();raf=requestAnimationFrame(tick);
  }
  function setup(quiet=false){
    const task=play();
    let owner=0;
    if(task==='in')owner=1;
    if(task==='return')owner=s.round%2?2:1;
    if(free())owner=(s.points/2)%3;
    if(pickup())owner=Math.floor(Math.random()*3);
    let firstTarget=owner;
    if(task==='in')firstTarget=2;
    if(task==='return')firstTarget=0;
    if(task==='all'||task==='open')firstTarget=(s.round+s.stars)%2?1:2;
    if(pickup())firstTarget=(owner+1+Math.floor(Math.random()*2))%3;
    Object.assign(s,{owner,first:owner,open:firstTarget,defenders:[],prevDef:[],cut:-1,sinceCut:1,
      inbound:task==='in',justIn:false,passes:0,touched:new Set([owner]),misses:0,earned:false,made:false,
      showOpen:!pickup()&&s.round<2,passer:null,bounce:task!=='in'&&!(s.round===1&&s.stars===0)});
    phase('ready');defend(firstTarget);s.prevDef=s.defenders;
    $('banner').hidden=true;hud();hint(!quiet);if(!quiet)checkpoint();
  }
  function defend(open){
    s.prevDef=s.defenders;s.open=open;
    s.defenders=free()||play()==='warm'?[]:[0,1,2].filter(i=>i!==open);
  }
  function hud(){
    $('score').textContent=s.points;
    const record=pickup()?save.teamBest:save.streak;
    $('stars').innerHTML=practice()?'Best '+record:prize(s.stars);
    $('stars').setAttribute('aria-label',practice()?'Best streak '+record:s.stars+' of 3 team stars');
    const aiming=s.phase==='aim';
    $('gauge').hidden=!aiming;$('instruction').hidden=aiming;
    shoot.disabled=!aiming&&s.phase!=='ready';
    shoot.textContent=aiming?(aimPointer===null?'Tap!':'Release'):'Shoot';
    $('label').textContent=practice()?(pickup()?'Team streak':'Shootaround')+'  ·  '+s.streak+' in a row':(s.round+1)+'  /  '+round().name;
  }
  function goalReady(){
    if(free()||play()==='warm')return true;
    return !s.inbound&&s.owner===s.open&&s.passes>0&&
      (play()!=='all'||s.touched.size===3)&&(play()!=='return'||s.owner===s.first&&s.passes>=2);
  }
  function instruction(){
    if(free())return 'Hold Shoot. Let go in green. Tap a teammate to pass.';
    if(play()==='warm')return 'Hold Shoot. Let go when the marker is in green!';
    const target=names[s.open],player=names[s.owner];
    if(s.inbound)return 'Throw-in! Tap '+target+' to pass from outside the line.';
    if(goalReady()){
      if(play()==='return')return 'Great pass back! Shoot with '+player+'.';
      if(play()==='all')return 'All three shared it! Hold Shoot. Let go in green.';
      return player+' is open! Hold Shoot. Let go in green.';
    }
    if(play()==='return')return s.passes?'Pass back to '+target+' in the open spot.':'Give and go! Tap '+target+' to pass. Watch '+names[s.first]+' move.';
    if(play()==='all')return s.touched.size<3?'Let everyone touch the ball. Pass to '+target+'!':'Find space! Tap '+target+' to pass.';
    if(s.round===1&&!s.passes)return 'Your dribble is over. Tap '+target+' to pass.';
    if(!s.showOpen&&!s.passes)return 'Who has room to shoot? Tap the open teammate.';
    return 'Tap '+target+' to pass. '+target+' has space to shoot!';
  }
  function hint(voice=true,text=instruction()){
    $('hint').textContent=text;if(voice)speak(text);
  }
  function pass(to){
    if(!s||s.phase!=='ready'||to===s.owner||pop.open)return;
    sfx.hush();s.to=to;phase('pass');hud();sfx.play('pass');
  }
  function receive(){
    sfx.play('catch');
    const from=s.owner,wasOpen=s.to===s.open;
    s.passer=from;s.owner=s.to;s.touched.add(s.owner);s.passes++;
    s.bounce=false;s.justIn=s.inbound;s.inbound=false;s.sinceCut=0;
    if(play()==='return'){
      s.cut=s.first;defend(s.first);
    }else if(play()==='all'){
      const next=[0,1,2].find(i=>!s.touched.has(i));
      defend(next??s.owner);
    }else if(free()||play()==='warm')defend(s.owner);
    if(!wasOpen||s.passes>2)s.showOpen=true;
    phase('ready');hud();hint();
    if(goalReady()&&!free())sfx.play('assist');
  }
  function cancelAim(){
    aimPointer=null;phase('ready');hud();hint(false);
  }
  function aim(pointer){
    if(!s||pop.open||s.phase!=='ready')return;
    if(s.inbound){hint(true,'Pass from outside the line first. Tap '+names[s.open]+'.');sfx.play('retry');return}
    sfx.hush();aimPointer=pointer;phase('aim');
    const easy=goalReady();
    const width=pickup()?Math.max(.135,.22-s.streak*.01):s.round<=0?.235:.185;
    s.band=Math.min(.43,(easy?width:.072)+s.misses*(easy?.063:.022));
    s.speed=(s.round<=0?1.82:1.53)+Math.min(s.misses,3)*.16;
    $('sweet').style.left=(.5-s.band)*100+'%';$('sweet').style.width=200*s.band+'%';
    meter();hud();
  }
  function meter(){
    const t=(s.age/s.speed)%2;s.value=t>1?2-t:t;
    $('needle').style.left=s.value*100+'%';
    const good=Math.abs(s.value-.5)<=s.band;
    $('timing').textContent=(aimPointer===null?(good?'Tap Shoot now!':'Tap Shoot again in green!'):(good?'Let go now!':'Let go in green!'));
  }
  function fire(){
    if(!s||s.phase!=='aim')return;
    aimPointer=null;s.made=Math.abs(s.value-.5)<=s.band;s.short=s.value<.5;
    s.earned=s.made&&goalReady();phase('shot');hud();sfx.play('shoot');
    hint(false,s.made?'Up it goes!':'Watch the ball…');
  }
  function press(e){
    if(!s||pop.open||!e.isPrimary||e.button!==0)return;
    e.preventDefault();
    if(s.phase==='aim'&&aimPointer===null){fire();return}
    if(s.phase!=='ready')return;
    e.currentTarget.setPointerCapture(e.pointerId);aim(e.pointerId);
  }
  function release(e){
    if(!s||s.phase!=='aim'||aimPointer!==e.pointerId)return;
    if(s.age<.16){aimPointer=null;hud();meter();return}
    fire();
  }
  function attachShot(b){
    b.addEventListener('pointerdown',press);b.addEventListener('pointerup',release);
    b.addEventListener('pointercancel',e=>{if(s&&aimPointer===e.pointerId)cancelAim()});
    b.addEventListener('click',e=>{if(!e.detail&&s&&aimPointer===null){
      if(s.phase==='ready')aim(null);else if(s.phase==='aim')fire();
    }});
  }
  attachShot(shoot);
  for(const b of $('hits').children)b.onclick=()=>{
    const i=Number(b.dataset.kid);
    if(!s)return;
    if(i===s.owner)aim(null);else pass(i);
  };
  function land(){
    phase('result');
    let title,msg;
    if(s.made){
      sfx.play('swish');s.points+=2;
      if(s.passes&&s.earned)s.assists++;
      if(free()){
        s.streak++;save.streak=Math.max(save.streak,s.streak);persist();
        title=s.streak>1?s.streak+' in a row!':'Swish! +2';msg='Keep it going!';
      }else if(pickup()&&s.earned){
        s.streak++;save.teamBest=Math.max(save.teamBest,s.streak);persist();
        title=s.streak>1?s.streak+' in a row! +2':'Team basket! +2';
        msg=names[s.passer]+' found '+names[s.owner]+'! Switch roles for the next play.';
      }else if(s.earned){
        s.stars++;
        title=s.passes?names[s.passer]+'’s assist! +2':'Swish! +2';
        msg=s.passes?names[s.passer]+' helped '+names[s.owner]+' score. That’s an assist!':'First star! Now let’s pass.';
      }else{
        s.streak=0;
        title='Basket! +2';msg=pickup()?'Pass to an open teammate to start a streak!':'For the star, pass to '+names[s.open]+' first.';s.showOpen=true;
      }
      sfx.play(s.earned&&!free()?'star':'score');
    }else{
      sfx.play('rim');s.streak=0;s.misses++;
      title='So close!';
      msg=goalReady()?(s.short?'A little more power. Try again!':'A little less power. Try again!'):'A defender is close! Pass to '+names[s.open]+' for more space.';
      s.showOpen=true;
    }
    $('banner').textContent=title;$('banner').hidden=false;
    hud();hint(false,msg);
    speak(s.passes&&s.made&&s.earned&&!free()?'Great assist, '+names[s.passer]+'!':msg);
  }
  function finishShot(){
    $('banner').hidden=true;
    if(s.made&&!s.earned){
      setup(true);s.showOpen=true;hint();checkpoint();return;
    }
    if(!s.made){
      phase('ready');s.bounce=false;hud();hint(false);checkpoint();return;
    }
    if(practice()){setup(true);return}
    if(s.stars>=3){won();return}
    const q=round().cards[s.stars-1];
    checkpoint(q);setup(true);huddle(q);
  }
  function huddle(index){
    const item=coachPlays[index],order=Math.random()<.5?[0,1]:[1,0];
    const prompt=item.question+' '+item.choices[order[0]]+' ... or ... '+item.choices[order[1]]+'?';
    dialog(item.title,para(item.question)+order.map(i=>btn('answer'+i,item.choices[i],'choice')).join('')+
      '<p id="feedback" role="status" class="fine" hidden></p>'+
      btn('next','Back to court','primary')+row(btn('repeat',icon('sound')+' Listen','readPrompt')+btn('leave','Home','readPrompt')));
    $('next').hidden=true;
    speak(prompt);
    button('repeat',()=>{
      if(!save.sound){setSound(true);wake();persist()}
      speak($('next').hidden?prompt:item.good,true);
    });
    button('answer1',()=>{
      sfx.play('retry');$('answer1').classList.add('wrong');
      $('feedback').hidden=false;$('feedback').textContent=item.retry;speak(item.retry);
    });
    button('answer0',()=>{
      $('answer0').classList.add('selected');$('answer0').disabled=$('answer1').disabled=true;
      $('next').hidden=false;$('feedback').hidden=false;$('feedback').textContent=item.good;
      sfx.play('star');speak(item.good);
    });
    button('next',()=>{hideDialog();checkpoint();hint()});
    button('leave',home);
  }
  function won(){
    const final=s.round===rounds.length-1;
    save.best[s.round]=3;save.checkpoint=null;persist();
    sfx.play('win');
    const text=final?'You helped the whole team win!':'You earned the '+round().badge+' badge!';
    const practise=[
      'When a friend misses, try saying “Good try! Let’s go again.”',
      'After a tough call, take a breath. Ask your coach about it at the break.',
      'Call “I’m open!” when you move into space. Say “Nice pass!” when you catch it.',
      'Ready for a team streak? Take turns with a friend. One passes, one shoots, then swap!'
    ][s.round];
    dialog(final?'Team champions!':round().badge+'!','<div class="feature">'+icon('cup')+'</div>'+
      '<div class="prizes">'+prize(3)+'</div>'+para(text)+
      '<p class="fine">'+s.points+' points &nbsp; · &nbsp; '+s.assists+' assists</p>'+
      para(practise)+btn('next',final?'Team streak':'Next round','primary')+
      row(btn('menu','Home')+btn('badges','Badges')),home);
    button('next',()=>start(final?-2:s.round+1));
    button('menu',home);button('badges',()=>{home();badges()});speak(text+' '+practise);
  }
  function tick(now){
    if(!s)return;
    const dt=Math.min(.06,Math.max(0,(now-last)/1000));last=now;
    if(!pop.open){
      s.age+=dt;s.time+=dt;s.sinceCut+=dt;
      if(s.phase==='aim')meter();
      if(s.phase==='pass'&&s.age>=.58)receive();
      if(s.phase==='shot'&&s.age>=1.216)land();
      if(s.phase==='result'&&s.age>=(s.made?1.65:1.38))finishShot();
      court.draw(s);
    }
    raf=requestAnimationFrame(tick);
  }
  window.addEventListener('resize',()=>{if(s){court.resize();court.draw(s)}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){sfx.hush();pause()}});
  document.addEventListener('keydown',e=>{
    if(!s||pop.open||e.repeat)return;
    if(e.key==='Escape')pause();
    else if(e.code==='Space'&&document.activeElement.tagName!=='BUTTON'){
      e.preventDefault();if(s.phase==='aim')fire();else aim(null);
    }
    if(['1','2','3'].includes(e.key))pass(Number(e.key)-1);
  });
  home();
  if(document.querySelector('link[rel="manifest"]')&&'serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){
    // Home Screen apps may resume the previous bundle for days. Pick up
    // an installed update on the title screen, never in a drill or match.
    const worker=navigator.serviceWorker;
    let controller=worker.controller;
    worker.addEventListener('controllerchange',()=>{
      const previous=controller;
      controller=worker.controller;
      if(previous&&controller&&previous!==controller&&!$('titleScreen').hidden&&!pop.open)location.reload();
    });
    worker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
      document.addEventListener('visibilitychange',()=>{
        if(!document.hidden&&navigator.onLine)reg.update().catch(()=>{});
      });
    }).catch(()=>{});
  }
})();
