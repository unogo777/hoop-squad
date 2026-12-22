// Each button sends one decision. The game controls when another can be made.
window.createStepPad = function(match, actions) {
  'use strict';
  const pad = document.createElement('div');
  pad.id = 'stepPad';
  pad.innerHTML = `
    <div id="stepCoach">
      <button id="stepRead" aria-label="Read the tip aloud">
        <svg class="icon" aria-hidden="true"><use href="#i-sound"/></svg>
      </button>
      <strong id="stepMode"></strong>
      <div id="stepShotClock" role="timer">
        <svg viewBox="0 0 24 26" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
          <circle cx="12" cy="15" r="9.4"/><path d="M12 10v5l3 2M12 2v3M9 1.8h6M20 4l1.5 1.5"/>
        </svg>
        <span>Shot</span><b></b>
      </div>
      <div id="stepMessage" aria-live="polite"></div>
      <div id="defenceLook" hidden role="status">
        <svg viewBox="0 0 44 32" aria-hidden="true"></svg>
        <strong></strong><span></span>
      </div>
    </div>
    <div id="stepButtons" role="group" aria-label="Choose an action">
      <div id="stepDribble" role="group" aria-label="Choose a dribble direction" hidden>
        <div class="laneTitle"><svg viewBox="0 0 44 32" aria-hidden="true"></svg>Dribble</div>
        <div id="dribbleLanes"></div>
      </div>
      <button id="stepPass"><svg viewBox="0 0 44 32" aria-hidden="true"></svg><span></span></button>
      <button id="stepCentre" hidden><svg viewBox="0 0 44 32" aria-hidden="true"></svg><span></span></button>
      <button id="stepAction"><svg viewBox="0 0 44 32" aria-hidden="true"></svg><span></span></button>
    </div>
    <button id="stepMeter" hidden>
      <span class="meterMain">
        <span id="meterCue"></span>
        <span class="meterTrack" aria-hidden="true">
          <span id="meterGreen"></span><span id="meterLine"></span>
        </span>
      </span>
      <span class="meterAction"><svg viewBox="0 0 44 32" aria-hidden="true"></svg><span></span><small></small></span>
    </button>`;
  match.appendChild(pad);
  const get = id => pad.querySelector('#' + id);
  const buttons=get('stepButtons'), dribble=get('stepDribble');
  const primary = get('stepAction'), secondary = get('stepPass'), centre = get('stepCentre');
  const mode = get('stepMode'), message = get('stepMessage');
  const clock = get('stepShotClock'), number = clock.querySelector('b');
  const meter=get('stepMeter'),zone=get('meterGreen'),needle=get('meterLine'),cue=get('meterCue');

  // Keep the pass, call and guard symbols consistent with the free-moving game.
  const ball = '<use href="#i-ball" x="11" width="30" height="30" y="1"/>';
  const line = d => '<path d="'+d+'" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>';
  const coin = '<circle cx="22" cy="16" r="14" fill="#ffce36" stroke="currentColor" stroke-width="2.5"/><circle cx="22" cy="16" r="10.6" fill="none" stroke="#b76905" stroke-width="1.2"/>';
  const art = {
    dribble: '<path d="M4 4L18 1.6Q23 1 27 3L36 7Q38 10 34 10L23 7L16 9L21 12Q22 15 18 15L8 10L4 11Z" fill="white" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/>'+
      '<use href="#i-ball" x="22" y="10" width="19" height="19"/>'+line('M14 19V23M7 15V20M19 30H42'),
    shoot: '<use href="#i-ball" x="3" y="1" width="21" height="21"/>'+
      '<path d="M22 15H39L36 30H26Z" fill="white" stroke="currentColor" stroke-width="2.3"/>'+
      line('M19 15H42M27 9H38V3')+'<path d="M24 16L36 27M38 16L26 27" stroke="currentColor" stroke-width="1.8"/>',
    pass: line('M4 10H12M7 16H10M2 22H12') + '<use href="#i-ball" x="14" y="1.5" width="29" height="29"/>',
    guard: '<path d="M22 1 36 6V15Q36 24 22 31Q8 24 8 15V6Z" fill="#2e6be5" stroke="currentColor" stroke-width="2.5"/><path d="M12 9 22 5V26Q12 20 12 15Z" fill="#73e9ff"/>',
    call: `<g stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
      <path fill="white" d="M16 26C12 24 11 20 8 17Q7 13 11 14L15 17V7Q15 3 19 5L20 12V4C20 .7 25 .7 25 4V12L26 6Q27 3 30 5V14L32 10Q35 8 35 12C35 20 33 23 30 26Z"/>
      <path fill="#4aa4ff" d="M16 25H30V30H16Z"/>
      <path fill="none" d="M17 19Q20 16 24 17M9 9 6 6M34 5 37 2M39 10 42 9"/></g>`,
    cut: line('M7 26 26 18 15 9 37 5M29 2 39 5 32 13') +
      '<g stroke="currentColor" stroke-width="2.5"><circle cx="7" cy="26" r="4.5" fill="white"/><circle cx="35" cy="23" r="4.8" fill="#ff515c"/></g>',
    match: `<g stroke="currentColor" stroke-linejoin="round" stroke-width="2.6">
      <path fill="#f64b57" d="M23 5 28 3Q31 11 35 3L40 5Q38 11 42 13V28H22V13Q26 11 23 5Z"/>
      <path fill="white" d="M4 5 9 3Q13 11 17 3L22 5Q20 11 24 13V29H2V13Q6 11 4 5Z"/>
      <path fill="none" d="M10 14H16L12 24" stroke-width="3.4"/>
      <path d="M29 14H35V23H29M29 18.5H35" fill="none" stroke="white" stroke-width="2.2"/></g>`,
    jump: line('M10 26V7M4 13L10 7L16 13M23 25V30M31 24V27') +
      '<use href="#i-ball" x="18" y="1" width="21" height="21"/>',
    inbound: line('M16 3V29M22 16H40M33 9L40 16L33 23') +
      '<use href="#i-ball" x="0" y="9" width="14" height="14"/>',
    check: line('M2 9H17M8 3L2 9L8 15M2 23H17M11 17L17 23L11 29') +
      '<use href="#i-ball" x="20" y="5" width="23" height="23"/>',
    stop: '<path d="M16 2H28L36 10V22L28 30H16L8 22V10Z" fill="#ff584c" stroke="currentColor" stroke-width="3"/>'+line('M16 16H28'),
    stay: '<g fill="#fff" stroke="currentColor" stroke-width="2.8"><rect x="9" y="2" width="10" height="19" rx="5"/><rect x="25" y="2" width="10" height="19" rx="5"/></g>'+line('M13 26V28M30 26V28M6 31H38'),
    deny: '<use href="#i-ball" x="10" width="24" height="24" y="4"/><circle cx="22" cy="16" r="14.4" fill="none" stroke="currentColor" stroke-width="3"/>'+line('M12 6L32 26'),
    protect: `<g stroke="currentColor" stroke-width="2.5" stroke-linejoin="round">
      <path d="M5 8H29L24 26H10Z" fill="white"/>
      <path d="M7 9L23 25M26 9L10 25" stroke-width="2"/>
      <rect x="2" y="2" width="30" height="6" rx="2" fill="#ff7540"/>
      <path d="M30 6L42 10V17Q42 25 30 30Q18 25 18 17V10Z" fill="#2e6be5"/>
      <path d="M22 13L30 10V26Q22 22 22 17Z" fill="#73e9ff" stroke="none"/></g>`,
    box: '<use href="#i-ball" x="11" y="0" width="22" height="22"/>' +
      `<g stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" fill="white">
      <path d="M10 30V26L3 19V7Q7 4 8 10L9 16L12 18Q16 16 18 21L19 30Z"/>
      <path d="M34 30V26L41 19V7Q37 4 36 10L35 16L32 18Q28 16 26 21L25 30Z"/>
      <path d="M9 16L15 21M35 16L29 21" stroke-linecap="round"/></g>`,
    help: '<path d="M22 1L36 6V15Q36 24 22 31Q8 24 8 15V6Z" fill="#f7feff" stroke="currentColor" stroke-width="2.5"/>'+line('M16 15H28M22 9V21'),
    close: line('M3 15H14M8 9L14 15L8 21M41 15H30M36 9L30 15L36 21')+
      '<path d="M22 4L30 7V16Q30 24 22 28Q14 24 14 16V7Z" fill="#4480ff" stroke="currentColor" stroke-width="2.5"/>',
    heads: coin + '<use href="#i-star" x="14" y="8" width="16" height="16"/>',
    tails: coin + '<use href="#i-ball" x="14" y="8" width="16" height="16"/>',
    first: coin + line('M18 13L23 10V22'),
    overtime: line('M9 5A13 13 0 1 0 29 7M18 10V17L24 21M28 3H41M34.5 0V11'),
    watch: '<path d="M3 16Q22 -8 41 16Q22 40 3 16Z" fill="white" stroke="currentColor" stroke-width="3"/><circle cx="22" cy="16" r="6" fill="currentColor"/>',
    rebound: line('M3 16H16L14 29H7L5 16M28 29L36 22M31 22L36 22L37 28') +
      '<use href="#i-ball" x="16" y="1" width="20" height="20"/>',
    next: line('M3 16H38M26 4L38 16L26 28'),
    start: '<use href="#i-play" x="7" width="30" height="30"/>',
    wait: '<use href="#i-pause" x="7" width="30" height="30"/>'
  };
  const symbols = {get:'cut',layup:'shoot',throw:'inbound',free:'shoot',tip:'jump',play:'start',go:'start',hold:'wait',steal:'call'};
  let lastButton, release;
  function bind(button, run) {
    button.addEventListener('click', () => {
      if (button.disabled || button.hidden) return;
      clearTimeout(release);
      lastButton?.classList.remove('chosen');
      lastButton = button;
      button.classList.add('chosen');
      release = setTimeout(() => button.classList.remove('chosen'), 260);
      run();
    });
  }
  bind(primary, () => actions.primary());
  bind(secondary, () => actions.secondary());
  bind(centre, () => actions.centre());
  // The ordinary action click opens the meter, even after a slow tap.
  // Only a new press stops it. Time that press at contact, before lift-off.
  const preview=document.createElement('i');
  preview.className='shotPreview';preview.setAttribute('aria-hidden','true');
  preview.hidden=true;primary.append(preview);
  meter.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||meter.disabled)return;
    e.preventDefault();
    actions.primary();
  });
  meter.addEventListener('click',e=>{
    if(!e.detail&&!meter.disabled&&!meter.hidden)actions.primary();
  });
  function sweep(timing){
    const {value,width}=timing;
    const hit=Math.abs(value-.5)<=width/2;
    needle.style.left=(value*100)+'%';
    const green=hit?'1':'0';
    if(meter.dataset.green!==green)meter.dataset.green=green;
    text(cue,meter.disabled?(hit?'Great timing!':timing.early?'Too early!':'Too late!'):
      hit?'Tap now!':'Wait for green');
  }
  function showMeter(s){
    const timing=s.aim||(s.phase==='shot'&&s.shot?.timing);
    meter.hidden=!timing;buttons.hidden=!!timing;
    if(!timing)return;
    const name=s.red?'Hands up':s.shot.layup?'Layup':'Shoot';
    meter.disabled=!s.aim;
    if(meter.dataset.action!==name){
      meter.dataset.action=name;
      meter.setAttribute('aria-label',name+' when the line is in green');
      meter.querySelector('svg').innerHTML=s.red?art.call:art.shoot;
      text(meter.querySelector('.meterAction span'),name);
    }
    const points=meter.querySelector('small');
    points.hidden=s.red;
    text(points,s.shot.value+(s.shot.value===1?' point':' points'));
    zone.style.width=(timing.width*100)+'%';
    sweep(timing);
  }
  get('stepRead').addEventListener('click', () => actions.read());
  dribble.querySelector('svg').innerHTML=art.dribble;
  let options=[];
  const lanes=Array.from({length:3},(_,i)=>{
    const btn=document.createElement('button');
    btn.id='lane'+i;
    btn.innerHTML='<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 2 33 17H24V32H12V17H3Z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg><span></span>';
    bind(btn,()=>actions.dribble(+btn.dataset.dx,+btn.dataset.dy));
    get('dribbleLanes').appendChild(btn);
    return btn;
  });
  // A quick tap still plays immediately. Holding one button reveals only
  // that path. Dragging away before lift-off cancels without spending a turn.
  const look=get('defenceLook');
  look.querySelector('svg').innerHTML=art.guard;
  let frame;
  function showMatchup(route){
    look.hidden=!route?.job;
    if(look.hidden)return;
    const {job,opponent,assignment,b}=route;
    const mark=frame.names[opponent],assigned=frame.names[assignment];
    const here=Math.hypot((frame.p[frame.user].x-b.x)*(frame.full?28:11),(frame.p[frame.user].y-b.y)*15)<.28;
    const other=opponent!==assignment;
    const title={
      'Match up':'Match up with '+mark,Guard:'Guard '+mark,Close:'Close on '+mark,
      'Box out':'Box out '+mark,Deny:'Deny '+mark,Help:'Help stop '+mark,
      Steal:'Steal from '+mark,Protect:'Watch '+mark
    };
    const tip={
      'Match up':'Get between '+mark+' and the hoop.',
      Guard:here?'Stay with '+mark+'. Keep your arms wide.':'Slide in front. Keep your arms wide.',
      Close:here?'Stay close with your arms wide.':'Move closer with your arms wide.',
      'Box out':'Keep '+mark+' behind you for the rebound.',
      Deny:route.follow?'Follow '+mark+' to stop the pass.':'Block the pass to '+mark+'.',
      Protect:'Protect the hoop. Watch the ball too.',
      Help:other?'You guard '+assigned+'. Help on the ball.':'Get between the ball and the hoop.',
      Steal:other?'Reach here. You still guard '+assigned+'.':'Reach from here. You might foul.'
    };
    text(look.querySelector('strong'),title[job]);
    text(look.querySelector('span'),tip[job]);
  }
  // Resolve once per press. Re-entering the button shows the same route.
  function previewOnPress(btn,route){
    let pointer=null,canceled=false,path=null;
    function inside(e){
      const r=btn.getBoundingClientRect();
      return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
    }
    function show(active){
      btn.classList.toggle('looking',active);
      if(path.job){
        showMatchup(active?path:null);
        detail(btn,active?'Slide off to cancel':btn.classList.contains('suggested')?'Hold to see':'');
      }
      actions.preview?.(active?path:null);
    }
    btn.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||btn.disabled)return;
      canceled=false;
      path=route();
      if(!path)return;
      pointer=e.pointerId;
      btn.setPointerCapture(pointer);
      show(true);
    });
    btn.addEventListener('pointermove',e=>{
      if(e.pointerId===pointer&&inside(e)!==btn.classList.contains('looking'))show(inside(e));
    });
    function end(e){
      if(e.pointerId!==pointer)return;
      pointer=null;
      canceled=e.type!=='pointerup'||!inside(e);
      show(false);
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(type,end);
    btn.addEventListener('click',e=>{
      if(canceled&&e.detail)e.stopImmediatePropagation();
      canceled=false;
    },true);
  }
  lanes.forEach((btn,i)=>previewOnPress(btn,()=>options[i]));
  for(const [btn,key] of [[primary,'primary'],[secondary,'secondary'],[centre,'centre']]){
    previewOnPress(btn,()=>btn.classList.contains('defence')?actions.defencePreview?.(key):
      btn===secondary&&btn.classList.contains('receiver')?{pass:true}:null);
  }
  function showLanes(s,choices){
    const best=choices.lanes[0];
    // Put left-going choices on the left. For a fan of three drives
    // in one direction, keep up, straight and down in that order.
    options=choices.lanes.slice().sort((a,b)=>a.dx-b.dx||a.dy-b.dy);
    dribble.hidden=!best;
    lanes.forEach((btn,i)=>{
      const lane=options[i];
      btn.hidden=!lane;
      if(!lane){btn.disabled=true;btn.classList.remove('suggested');return}
      const {dx,dy,label}=lane;
      btn.dataset.dx=dx;btn.dataset.dy=dy;
      const start=actions.project?.(s.p[s.user]),end=actions.project?.(lane.b);
      const angle=start?Math.atan2(end.x-start.x,start.y-end.y):Math.atan2(dx,-dy);
      btn.querySelector('path').setAttribute('transform','rotate('+angle*180/Math.PI+' 18 18)');
      const direction=lane.direction.replace(/^./,c=>c.toUpperCase());
      text(btn.querySelector('span'),direction);
      btn.classList.toggle('diagonal',!!(dx&&dy));
      update(btn,'Dribble '+direction+', '+label,choices.enabled,lane===best&&choices.dribbleHint);
    });
  }
  function detail(btn,word){
    let sub=btn.querySelector('small');
    if(!sub){sub=document.createElement('small');btn.appendChild(sub)}
    sub.hidden=!word;
    text(sub,word);
  }

  function text(node, value) {
    if (node.textContent !== value) node.textContent = value;
  }
  function update(button, name, enabled, hint) {
    if (button.disabled !== !enabled) button.disabled = !enabled;
    button.classList.toggle('suggested', !!(enabled && hint));
    const description = (name==='Call'?'Call for the ball':name) + (enabled && hint ? ', coach’s pick' : '');
    if (button.getAttribute('aria-label') !== description) button.setAttribute('aria-label', description);
  }
  function command(button, name, enabled, hint) {
    if (button.hidden !== !name) button.hidden = !name;
    if (!name) {button.disabled=true;button.classList.remove('suggested');return}
    if (button.dataset.command !== name) {
      button.dataset.command = name;
      const word = name.toLowerCase().split(/[^a-z]+/)[0];
      button.querySelector('svg').innerHTML = art[symbols[word] || word] || art.next;
      text(button.querySelector('span'), name);
      button.classList.toggle('wide', name.length > 6);
    }
    update(button, name, enabled, hint);
  }
  function show(s, choices) {
    frame=s;
    const {primaryHint,secondaryHint,enabled}=choices;
    showMeter(s);
    // Do not change the action layout while the players are moving.
    if(!buttons.hidden&&(!s.motion||!buttons.dataset.count)){
      showLanes(s,choices);
      command(primary, choices.primary, enabled, primaryHint);
      command(secondary, choices.secondary, enabled, secondaryHint);
      command(centre, choices.centre, enabled, choices.centreHint);
      preview.hidden=!choices.shotWidth;
      if(choices.shotWidth){
        preview.style.setProperty('--zone',(choices.shotWidth*100)+'%');
        primary.setAttribute('aria-label',primary.getAttribute('aria-label')+', tap to aim');
      }
      detail(primary,choices.shotWidth?'Tap to aim':'');
      const pass=choices.secondary==='Pass';
      secondary.classList.toggle('covered',pass&&s.passTarget<0);
      secondary.classList.toggle('receiver',pass&&s.passTarget>=0);
      const label=pass?(s.passTarget>=0?'to '+s.names[s.passTarget]:'Covered'):'';
      detail(secondary,label);
      if(pass)secondary.setAttribute('aria-label',secondary.getAttribute('aria-label')+' '+label);
      const defence=s.red&&(s.phase==='play'||s.phase==='inbound');
      for(const btn of [primary,secondary,centre]){
        btn.classList.toggle('defence',defence&&!btn.hidden);
        if(defence&&!btn.hidden){
          detail(btn,btn.classList.contains('suggested')?'Hold to see':'');
          btn.setAttribute('aria-label',btn.getAttribute('aria-label')+', hold to preview');
        }else if(btn===centre)detail(btn,'');
      }
      buttons.dataset.count=[choices.dribble,choices.primary,choices.secondary,choices.centre].filter(Boolean).length;
    }else{
      for(const key of [...lanes,primary,secondary,centre]){
        key.disabled=true;key.classList.remove('suggested');
      }
    }
    text(mode, s.mode || 'Coach');
    text(message, s.message || '');
    const seconds = s.shotClock;
    if (clock.hidden !== !Number.isFinite(seconds)) clock.hidden = !Number.isFinite(seconds);
    if (!clock.hidden) {
      const t = Math.max(0,seconds);
      const remaining = t < 5 ? (Math.ceil(t*10)/10).toFixed(1) : String(Math.ceil(t));
      if (number.textContent !== remaining) {
        text(number, remaining);
        clock.setAttribute('aria-label','Shot clock, '+remaining+' seconds');
      }
      clock.classList.toggle('hurry', t <= 5);
    }
  }
  return {show,sweep};
};
