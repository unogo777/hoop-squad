// Short practice sessions use the same plays and progress as the match.
(() => {
  'use strict';
  const lastSide = {};
  const css = `
    #popup { width:min(94vw,57rem,1250px); max-height:94vh; max-height:94dvh; }
    #popup #card {
      --space:clamp(8px,1.62vmin,20px);
      padding:calc(1.15 * var(--space)) calc(1.55 * var(--space)) calc(1.65 * var(--space));
      gap:var(--space);
    }
    #popup #card h2 {font-size:clamp(31px,5.8vmin,62px);line-height:1.14}
    #popup #card .close {top:var(--space);right:var(--space);min-height:44px;min-width:44px}
    #pbPrompt {font:1rem Lilita,sans-serif;margin-top:calc(-.7 * var(--space));color:#d4e8ff}
    #pbTabs {display:flex;gap:var(--space);width:min(100%,36rem)}
    #pbTabs .btn {
      flex:1;min-width:0;font:1.14rem/1 Lilita,sans-serif;min-height:44px;
      padding:.38em .3em .49em;gap:.39em;
    }
    #pbTabs .btn[aria-pressed=true] {
      background:linear-gradient(#fff582,#ffe13c 46%,#ffba18);
      box-shadow:inset 0 .1em #fffed0,inset 0 -.15em #ff8725,0 .15em var(--ink);
      color:var(--ink);text-shadow:0 .06em #fff584;
    }
    #pbTabs .icon {height:1.17em;width:1.17em;filter:drop-shadow(0 .06em 0 #10113a44)}
    #pbTabs small {
      font:.76em/1 Lilita,sans-serif;border-radius:1em;
      background:#0b104571;color:#fff;text-shadow:none;padding:.22em .5em;
    }
    #pbTabs [aria-pressed=true] small {color:#3d240e;background:#ba6c1533}
    #pbList {
      width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
      gap:var(--space);margin-top:.2rem;
    }
    #pbList button {
      position:relative;min-width:0;display:flex;justify-content:flex-start;
      text-align:left;gap:.72em;padding:.38em .55em .38em .38em;
      font-size:clamp(15px,2.25vmin,23px);
      background:linear-gradient(155deg,#425dbb,#314095 80%);
      border:.15em solid var(--ink);border-radius:1em;
      box-shadow:inset 0 .12em #708de2,inset 0 -.15em #212860,0 .14em var(--ink);
    }
    #pbList button:active {transform:translateY(.13em);box-shadow:inset 0 .14em #222866}
    #pbList button:last-child:nth-child(odd) {grid-column:1/-1;justify-self:center;width:calc((100% - var(--space))/2)}
    #pbList .pbMap {
      flex:none;width:min(27%,15.5vmin);height:auto;
      border:.15em solid #131a50;border-radius:.68em;background:linear-gradient(125deg,#166775,#0c444e);
    }
    #pbList[data-side=defence] .pbMap {background:linear-gradient(125deg,#473889,#282864)}
    #pbList .pbText {display:flex;flex-direction:column;gap:.24em;flex:1;min-width:0}
    #pbList strong {font:1.36em/1.02 Lilita,sans-serif;text-shadow:0 .087em #18246a}
    #pbList .pbHint {line-height:1.16;color:#f3f6ff;text-wrap:balance}
    #pbList .pbCue {flex:none;width:1.33em;height:1.33em;color:#bfe0ff;filter:drop-shadow(0 .12em #15236e)}
    #pbList .pbWon {color:#ffdf32;filter:drop-shadow(0 .12em #ec731d);transform:scale(1.16)}
    @media (hover:hover) {#pbList button:hover {background:linear-gradient(155deg,#516fda,#3f4ca6)}}
    @media (max-aspect-ratio:1/1) {
      #popup #card {padding-block:calc(1.85 * var(--space));gap:calc(1.35 * var(--space))}
      #pbList button {padding:.73em .52em .73em .44em;gap:.54em;font-size:clamp(14px,2.1vw,22px)}
      #pbList .pbMap {width:27%}
      #pbList .pbText {gap:.35em}
    }
    @media (max-height:625px) and (orientation:landscape) {
      #pbPrompt {display:none}
      #popup #card {--space:8px;padding:8px 14px 12px}
      #pbList button {font-size:14px;gap:.48em}
      #pbList .pbMap {width:min(25%,14vh)}
    }
    @media (orientation:landscape) {
      #pbList.pbMany .pbMap {width:min(22%,11vmin)}
      #pbList.pbMany button {font-size:clamp(14px,2vmin,21px)}
    }
    @media (max-width:625px) {
      #pbList {grid-template-columns:1fr}
      #pbList .pbMap {width:min(23%,86px)}
      #pbList button:last-child:nth-child(odd) {width:100%}
      #pbTabs .btn {font-size:1rem;gap:.22em}
      #popup #card h2 {font-size:26px;line-height:1.6}
    }
  `;

  // The white circles move as a team. A broken yellow path is a pass.
  const ball = (x,y) => `<use href="#i-ball" x="${x-1}" y="${y-10}" width="12" height="12"/>`;
  const white = (x,y,has) => `<circle cx="${x}" cy="${y}" r="6.6" fill="#fffeff" stroke="#141b4c" stroke-width="2.2"/>` +
    (has ? ball(x,y) : '');
  const red = (x,y,has) => `<path transform="translate(${x} ${y})" d="M-4.5-4.5 4.5 4.5M-4.5 4.5 4.5-4.5" stroke="#ff8073" stroke-width="4.5"/>` +
    (has ? ball(x,y) : '');
  function route(pass, x,y, a,b, cx=(x+a)/2, cy=(y+b)/2) {
    const angle=Math.atan2(b-cy,a-cx)*180/Math.PI;
    const color=pass?'#ffda3f':'#8bfff0';
    return `<path d="M${x} ${y} Q${cx} ${cy} ${a} ${b}" stroke="${color}" stroke-width="2.8" ${pass?'stroke-dasharray="3 5"':''}/>
      <path transform="translate(${a} ${b}) rotate(${angle})" d="M-6-4 0 0-6 4" stroke="${color}" stroke-width="3"/>`;
  }
  const run = (...args) => route(false,...args);
  const pass = (...args) => route(true,...args);
  const routes = {
    drive: run(35,53,48,21,29,37)+white(35,62,true)+red(64,38),
    kick: run(23,56,36,41)+pass(41,40,74,28)+white(18,63,true)+white(83,25)+red(48,23),
    give: pass(30,60,71,52)+run(26,52,43,25,25,31)+pass(73,45,51,25)+white(21,60,true)+white(80,50),
    swing: pass(18,36,38,56)+pass(57,56,76,36)+white(12,29,true)+white(48,62)+white(83,29)+red(48,32),
    cut: run(76,24,53,24,67,40)+pass(25,55,45,26)+white(84,20)+white(19,62,true)+red(67,51),
    pivot: run(30,32,21,51,7,20)+pass(47,43,74,27)+white(38,46,true)+red(39,23)+white(83,23),
    extra: pass(37,56,16,31)+pass(23,24,73,24)+white(45,62,true)+white(13,22)+white(82,24)+red(48,41),
    break: run(16,52,25,21)+pass(75,57,33,25)+white(15,61)+white(82,63,true)+red(51,54),
    wall: run(75,47,48,30)+red(48,60,true)+white(83,53),
    help: run(77,30,51,33)+red(42,49,true)+white(18,55)+white(85,26),
    home: run(56,38,77,31)+white(47,39)+red(81,17)+white(23,49)+red(26,65,true),
    deny: pass(27,58,69,26)+run(38,22,48,36)+red(19,64,true)+red(77,20)+white(34,15),
    close: run(43,29,69,45)+red(80,54,true)+white(35,24),
    track: run(30,36,65,29,50,40)+run(29,58,74,44,55,63)+white(21,32)+red(20,57,true),
    box: run(40,37,41,22)+run(57,41,61,24)+white(36,45)+white(59,50)+red(31,61)+red(66,64),
    safety: run(20,53,40,23)+run(78,52,57,24)+white(15,61)+white(82,60)+red(46,49,true)
  };
  function diagram(id) {
    return `<svg class="pbMap" viewBox="0 0 96 76" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <g stroke="#d4ebff" stroke-width="1.5" opacity=".38">
        <path d="M0 3H96M32 3V33H64V3M6 3V11A42 42 0 0 0 90 11V3"/>
        <circle cx="48" cy="33" r="11"/>
      </g>
      <path d="M38 6H58" stroke="#fffde3" stroke-width="2.5"/>
      <circle cx="48" cy="11" r="4" stroke="#ffb344" stroke-width="2.2"/>
      ${routes[id] || routes.drive}
    </svg>`;
  }

  window.showPlaybook = function(ui,n,items,back,select) {
    const $ = id => document.getElementById(id);
    const style = document.createElement('style');
    style.textContent = css;
    const exit = fn => { style.remove(); fn(); };
    const tabs = {attack:'Offence',defence:'Defence'};
    const buttons = Object.keys(tabs).map(side => {
      const plays=items.filter(p=>p.side===side);
      const icon=side==='attack'?'<use href="#i-ball"/>':
        '<path d="M16 2 29 7V15Q29 24 16 31Q3 24 3 15V7Z" fill="#35dcc1" stroke="#15215a" stroke-width="2"/><path d="M7 10 16 6V26Q7 20 7 15Z" fill="#b9fff2"/>';
      return `<button id="pb-${side}" class="btn" aria-controls="pbList">
        <svg class="icon" viewBox="0 0 32 32" aria-hidden="true">${icon}</svg>
        ${tabs[side]}<small>${plays.filter(p=>p.done).length}/${plays.length}</small>
      </button>`;
    }).join('');
    ui.dialog(n+'v'+n+' Playbook',
      '<span id="pbPrompt">Tap a play to practise</span>'+
      '<div id="pbTabs" role="group" aria-label="Choose a side">'+buttons+'</div>'+
      '<div id="pbList" role="group" aria-label="Pick a play to practise"></div>',
      ()=>exit(back));
    // Mount the styles in this card so replacing it also restores dialog sizing.
    $('card').appendChild(style);
    function show(side) {
      lastSide[n]=side;
      for(const key of Object.keys(tabs)) $('pb-'+key).setAttribute('aria-pressed',key===side);
      const list=$('pbList');
      const plays=items.filter(p=>p.side===side);
      list.dataset.side=side;
      list.classList.toggle('pbMany',plays.length>8);
      list.replaceChildren();
      for(const {id,title,tip,done} of plays) {
        const button=document.createElement('button');
        button.id='pb-play-'+id;
        button.innerHTML=diagram(id)+'<span class="pbText"><strong></strong><span class="pbHint"></span></span>'+
          '<svg class="pbCue '+(done?'pbWon':'')+'" viewBox="0 0 32 32" aria-hidden="true"><use href="#i-'+(done?'star':'play')+'"/></svg>';
        button.querySelector('strong').textContent=title;
        button.querySelector('.pbHint').textContent=tip;
        button.setAttribute('aria-label','Practise '+title+'. '+tip+(done?' Star earned.':''));
        list.appendChild(button);
        ui.button(button.id,()=>exit(()=>select(id)));
      }
    }
    for(const side of Object.keys(tabs)) ui.button('pb-'+side,()=>show(side));
    show(lastSide[n]||'attack');
  };
})();
