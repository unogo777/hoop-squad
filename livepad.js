// Independent captures let one thumb steer while the other passes or shoots.
window.createLivePad = function(match, actions) {
  'use strict';
  const pad = document.createElement('div');
  pad.id = 'livePad';
  pad.innerHTML = `
    <div id="liveStick" role="group" aria-label="Drag the stick to move your player">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="31" stroke="#6270c2" stroke-width="1.4" fill="none"/>
        <path d="M42 13 50 6 58 13 55 15 50 13 45 15Z M42 87 50 94 58 87 55 85 50 87 45 85Z
                 M13 42 6 50 13 58 15 55 13 50 15 45Z M87 42 94 50 87 58 85 55 87 50 85 45Z"
              fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
      </svg>
      <span id="liveThumb"></span>
    </div>
    <div id="liveCoach">
      <button id="liveRead" aria-label="Read the coach's tip aloud">
        <svg class="icon" aria-hidden="true"><use href="#i-sound"/></svg>
      </button>
      <div id="liveTip">
        <div id="liveHeading">
          <strong id="liveMode"></strong>
          <div id="liveDribbles" role="img" hidden>
            <span id="liveDribbleLabel"></span>
            <span id="liveDribbleCount"></span>
            <svg viewBox="0 0 32 32" aria-hidden="true"><use href="#i-ball"/></svg>
            <svg viewBox="0 0 32 32" aria-hidden="true"><use href="#i-ball"/></svg>
          </div>
        </div>
        <div id="liveMessage" aria-live="polite"></div>
      </div>
      <div id="liveMeter" hidden>
        <strong id="liveTiming"></strong>
        <div id="liveTrack"><span id="liveGreen"></span><span id="liveNeedle"></span></div>
      </div>
    </div>
    <div id="liveButtons">
      <button id="livePass">
        <svg viewBox="0 0 44 32" aria-hidden="true">
          <g data-icon="pass">
            <path d="M3 10H13M6 16H11M1 22H13" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>
            <use href="#i-ball" x="14" width="29" height="29" y="1.5"/>
          </g>
          <path data-icon="switch" d="M6 12A15 15 0 0 1 32 7L36 12M36 3V12H27M38 20A15 15 0 0 1 12 25L8 20M8 29V20H17"
            fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          <g data-icon="cut" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
            <path d="M7 26 26 18 15 9 37 5M29 1.8 39 5 32 13" stroke-width="3.6"/>
            <circle cx="7" cy="26" r="4.5" fill="white" stroke-width="2.5"/>
            <circle cx="35" cy="23" r="4.8" fill="#ff515c" stroke-width="2.5"/>
          </g>
          <g data-icon="match" stroke="currentColor" stroke-linejoin="round" stroke-width="2.6">
            <path fill="#f64b57" d="M23 5 28 3Q31 11 35 3L40 5Q38 11 42 13V28H22V13Q26 11 23 5Z"/>
            <path fill="white" d="M4 5 9 3Q13 11 17 3L22 5Q20 11 24 13V29H2V13Q6 11 4 5Z"/>
            <path fill="none" d="M10 14H16L12 24" stroke-width="3.4"/>
            <path d="M29 14H35V23H29M29 18.5H35" fill="none" stroke="white" stroke-width="2.2"/>
          </g>
        </svg>
        <span>Pass</span>
      </button>
      <button id="liveAction">
        <svg viewBox="0 0 44 32" aria-hidden="true">
          <g data-icon="shoot">
            <path d="M4 17 9 12M5 26 10 21M10 31 16 25" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>
            <use href="#i-ball" x="11" width="30" height="30" y="1"/>
          </g>
          <g data-icon="guard" stroke-linejoin="round">
            <path d="M22 1 36 6V15Q36 24 22 31Q8 24 8 15V6Z" fill="#2e6be5" stroke="currentColor" stroke-width="2.5"/>
            <path d="M12 9 22 5V26Q12 20 12 15Z" fill="#73e9ff"/>
          </g>
          <g data-icon="call" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
            <path fill="white" d="M16 26C12 24 11 20 8 17Q7 13 11 14L15 17V7Q15 3 19 5L20 12V4C20 .7 25 .7 25 4V12L26 6Q27 3 30 5V14L32 10Q35 8 35 12C35 20 33 23 30 26Z"/>
            <path fill="#4aa4ff" d="M16 25H30V30H16Z"/>
            <path fill="none" d="M17 19Q20 16 24 17M9 9 6 6M34 5 37 2M39 10 42 9"/>
          </g>
        </svg>
        <span>Shoot</span>
      </button>
    </div>`;
  match.appendChild(pad);
  const el = id => pad.querySelector('#' + id);
  const stick = el('liveStick'), thumb = el('liveThumb');
  const coach = el('liveCoach'), mode = el('liveMode'), message = el('liveMessage');
  const dribbles = el('liveDribbles'), dribbleCount = el('liveDribbleCount'), dribbleLabel = el('liveDribbleLabel');
  const balls = dribbles.querySelectorAll('svg');
  const meter = el('liveMeter'), timing = el('liveTiming'), green = el('liveGreen'), needle = el('liveNeedle');
  const pass = el('livePass'), action = el('liveAction');
  const passLabel = pass.querySelector('span'), actionLabel = action.querySelector('span');
  let x = 0, y = 0, origin, canAct, canPass;
  const releases = [];
  function bind(node, enabled, start, move, finish) {
    let pointer = null;
    node.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (pointer !== null || e.button !== 0 || !enabled()) return;
      pointer = e.pointerId;
      node.setPointerCapture(pointer);
      node.classList.add('pressed');
      start(e);
    });
    if (move) node.addEventListener('pointermove', e => {
      if (e.pointerId === pointer) move(e);
    });
    function release(e) {
      if (pointer === null || (e?.pointerId != null && e.pointerId !== pointer)) return;
      const id = pointer;
      pointer = null;
      node.classList.remove('pressed');
      if (node.hasPointerCapture(id)) node.releasePointerCapture(id);
      if (e && finish) finish(id, e.type !== 'pointerup');
    }
    for (const type of ['pointerup','pointercancel','lostpointercapture'])
      node.addEventListener(type, release);
    releases.push(release);
  }
  function steer(e) {
    const dx = e.clientX - origin.x, dy = e.clientY - origin.y;
    const dist = Math.hypot(dx,dy);
    // Allow a little resting drift. Clamp along a circle for equal diagonal speed.
    const strength = Math.min(1, Math.max(0, (dist / origin.size - .045) / .28));
    x = dist ? dx / dist * strength : 0;
    y = dist ? dy / dist * strength : 0;
    thumb.style.transform = 'translate(' + (x*49) + '%, ' + (y*49) + '%)';
  }
  function centre() {
    x = y = 0;
    thumb.style.transform = '';
  }
  bind(stick, () => true, e => {
    const box = stick.getBoundingClientRect();
    origin = {x:box.left+box.width/2, y:box.top+box.height/2, size:box.width};
    steer(e);
  }, steer, centre);
  bind(action, () => canAct, e => actions.down(e.pointerId), null,
    (id,cancelled) => cancelled ? actions.cancel(id) : actions.up(id));
  bind(pass, () => canPass, () => actions.pass());
  // Assistive technologies and keyboard activation can send clicks without pointers.
  pass.addEventListener('click', e => { if (!e.detail && canPass) actions.pass(); });
  action.addEventListener('click', e => {
    if (!e.detail && canAct) { actions.down(null); actions.up(null); }
  });
  el('liveRead').addEventListener('click', () => actions.read());
  pad.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('blur', e => releases.forEach(release => release(e)));

  let lastGuard, lastAim, lastBand, lastBounces, lastPickup, lastHolder;
  function text(node, value) {
    if (node.textContent !== value) node.textContent = value;
  }
  function command(button,name) {
    if (button.dataset.command === name) return;
    button.dataset.command = name;
    for (const icon of button.querySelectorAll('[data-icon]'))
      icon.style.display = icon.dataset.icon === name ? '' : 'none';
  }
  function showDribbles(s,playing) {
    if (dribbles.hidden === playing) dribbles.hidden = !playing;
    if (!playing) return;
    const count = s.bounces || 0, pivot = !!s.pickedUp;
    const own = s.owner === s.user && !s.red;
    const holder = own ? 'You' : s.names?.[s.owner] || (s.red ? 'Red' : 'White');
    if (lastBounces === count && lastPickup === pivot && lastHolder === holder) return;
    lastBounces = count;
    lastPickup = pivot;
    lastHolder = holder;
    text(dribbleLabel,pivot ? holder+' · Pivot' : (own ? 'Your' : holder+'’s') + ' dribbles');
    text(dribbleCount,count + ' / 2');
    balls.forEach((ball,i) => ball.classList.toggle('used',i < count));
    dribbles.classList.toggle('pickedUp',pivot);
    dribbles.setAttribute('aria-label',holder + ' used ' + count +
      ' of 2 dribbles.' + (pivot ? ' ' + holder + ' can pivot, pass or shoot.' : ''));
  }
  function show(s) {
    const aiming = s.phase === 'aim', defence = !!s.red;
    const playing = s.phase === 'ready' || s.phase === 'play';
    const locked = s.locked === true;
    // The simulation retains the passer as owner until the catch. Preview the
    // off-ball controls during that flight, then enable them on the catch.
    const offBall = locked && !defence && !aiming && (s.owner !== s.user ||
      (s.phase === 'pass' && s.motion?.receiver !== s.user));
    showDribbles(s,playing);
    const active = playing || aiming || (defence && (s.phase === 'pass' || s.phase === 'shot'));
    const canSwitch = defence && !locked && active;
    if (canAct !== active || canPass !== (playing || canSwitch)) {
      canAct = active;
      canPass = playing || canSwitch;
      action.setAttribute('aria-disabled', !canAct);
      pass.setAttribute('aria-disabled', !canPass);
    }
    const guarding = defence && !!s.guard;
    if (guarding !== lastGuard) {
      action.classList.toggle('guarding',guarding);
      lastGuard = guarding;
    }
    if (aiming !== lastAim) {
      coach.classList.toggle('aiming',aiming);
      meter.hidden = !aiming;
      lastAim = aiming;
    }
    const side = defence ? 'defence' : 'attack';
    if (pad.dataset.side !== side) pad.dataset.side = side;
    command(pass,defence ? (locked ? 'match' : 'switch') : offBall ? 'cut' : 'pass');
    command(action,defence ? 'guard' : offBall ? 'call' : 'shoot');
    text(passLabel,defence ? (locked ? 'Match up' : 'Switch') : offBall ? 'Cut' : 'Pass');
    text(actionLabel,aiming ? (s.tapAim ? 'Tap!' : 'Release') : defence ? 'Guard' : offBall ? 'Call' : 'Shoot');
    if(offBall&&!action.hasAttribute('aria-label'))action.setAttribute('aria-label','Call for the ball');
    else if(!offBall&&action.hasAttribute('aria-label'))action.removeAttribute('aria-label');
    action.classList.toggle('calling',offBall && s.callTime > 0);
    action.classList.toggle('openLane',offBall && playing && s.passReady);
    pass.classList.toggle('running',locked && (offBall || defence) && s.runTime > 0);
    pass.classList.toggle('matched',locked && defence && playing && !!s.inPosition);
    action.classList.toggle('inPosition',guarding && (!locked || playing && s.inPosition));
    if (!aiming) {
      text(mode,s.mode || (defence ? 'Defence' : 'Offence'));
      text(message,s.message || '');
      return;
    }
    if (lastBand !== s.band) {
      lastBand = s.band;
      green.style.left = (50-100*s.band) + '%';
      green.style.width = (200*s.band) + '%';
    }
    const hit = Math.abs(s.value-.5) <= s.band;
    const prompt = s.tapAim ? 'Tap again' : 'Let go';
    text(timing, prompt + (hit ? ' now!' : ' in green!'));
    timing.classList.toggle('onTarget',hit);
    needle.style.left = (100*s.value) + '%';
  }
  function reset() {
    for (const release of releases) release();
    centre();
  }
  return { show, reset, stick: () => ({x,y}) };
};
