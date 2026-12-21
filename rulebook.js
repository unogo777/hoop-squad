// Each rule pairs a courtside example with a question the child can try again.
// Sources: FIBA Official Basketball Rules 2026, arts. 8–12, 16–17, 23–30,
// 33–34, 41–44 and 50. FIBA 3x3 short rules 4–9 and interpretations 17, 26–30.
(() => {
  'use strict';
  const css = `
    #popup {width:min(94vw,42rem); max-height:94vh; max-height:94dvh}
    #popup #card {gap:.82rem; padding:1.1rem 1.3rem 1.3rem}
    #popup #card .close {min-width:44px;min-height:44px}
    #rulesTopics {display:grid;width:100%;grid-template-columns:repeat(4,minmax(0,1fr));gap:.52rem}
    #rulesTopics .btn {font-size:1rem;min-height:max(44px,2.6em);padding:.38em .12em .5em}
    #rulesTopics [aria-pressed=true] {
      color:var(--ink);background:linear-gradient(#fff470,#ffd026);
      text-shadow:0 1px #fff;box-shadow:inset 0 -.16em #f68c16,0 .17em var(--ink)
    }
    #rulesPage {width:100%;display:flex;flex-direction:column;gap:.78rem}
    #rulesPlay {display:flex;gap:1rem;align-items:center;justify-content:center;
      min-height:9.1rem;border-radius:.92rem;background:#12164fde;padding:.65rem .96rem}
    #rulesPlay svg {width:32%;flex:none;border-radius:.68rem;background:#0b6e69}
    #rulesPlay div {flex:1;text-align:left}
    #rulesPlay h3 {font:1.38rem/1.08 Lilita,sans-serif;color:#70ffce;margin:0 0 .33rem}
    #popup #rulesPlay p {font:1.04rem/1.25 Nunito,sans-serif;text-wrap:pretty}
    #rulesQuiz {min-height:1.3em;font:1.18rem/1.16 Lilita,sans-serif;color:#fff7a5;text-wrap:balance}
    #rulesPage .row .btn {min-height:48px;padding-inline:.3rem}
    #rulesPage .correct {background:#0b785d;box-shadow:inset 0 .14em #62f4cb,0 .17em var(--ink)}
    #rulesPage .miss {background:#302866;box-shadow:inset 0 .14em #655ab1,0 .17em var(--ink)}
    #ruleActions {display:flex;gap:.78rem;margin-top:.12rem;width:100%}
    #ruleActions .btn {min-height:46px;flex:1;font-size:1.04rem;padding-inline:.35rem}
    #ruleActions .primary {font-size:1.42rem}
    @media (max-width:600px){
      #popup #card {padding:1rem .6rem;gap:.7rem}
      #popup #card h2 {font-size:1.8rem;padding:.17em 1.5em}
      #popup #rulesPlay {flex-direction:column;gap:.45rem;padding:.72rem}
      #rulesPlay div {text-align:center}
      #rulesPlay svg {width:min(40%,140px)}
      #rulesTopics .btn {font-size:.88rem}
    }
    @media (max-height:600px) and (orientation:landscape){
      #popup #card {padding:.65rem 1rem .85rem;gap:.5rem}
      #popup #card h2 {font-size:1.92rem}
      #rulesPlay {min-height:7.25rem;padding:.35rem .7rem}
      #rulesPlay svg {width:22%}
      #rulesPage {gap:.5rem}
    }
  `;

  function lessons(full) {
    const inside=full?2:1, outside=inside+1;
    return [
      full ?
      ['Start','Jump ball','The referee tosses the ball up at centre court. Wait for it to start coming down. Tap it to a teammate.',
        'What do you do on the jump ball?', ['Catch it','Tip it'], 1, 'Tap it to your team.'] :
      ['Start','Check the ball','The coin toss winner picks first ball now or in overtime. A defender passes the ball to an attacker just outside the arc. That’s a check.',
        'Who passes first at a check?', ['The defender','The attacker'], 0, 'The defender gives the ball to the attacker.'],
      ['Points','Watch your feet','Inside the curved line, a basket is worth '+inside+(full?' points.':' point.')+' From behind the line it’s worth '+outside+'. A free throw is worth 1.',
        'Your toe is on the line. How many points?', [inside+(full?' points':' point'),outside+' points'], 0, 'On the line counts as inside.'],
      full ?
      ['Restart','Throw it in','After a basket, the other team throws in from behind the end line. Pass onto the court within 5 seconds. Stay out until you let go.',
        'White scores. Whose ball is it?', ['White’s','Red’s'], 1, 'Red throws in behind the end line.'] :
      ['Restart','Make it, take it','In our 3v3 game, the team that scores keeps the ball. Go outside the curved line. Tap Check to get the ball from a defender.',
        'White scores. Where does White start again?', ['Outside the arc','Under the hoop'], 0, 'White gets the check outside the arc.'],
      full ?
      ['Lines','Backcourt','Get the ball and both feet across halfway in 8 seconds. Once your team controls it there, keep it on that side. The middle line counts as backcourt.',
        'You’ve crossed. Where can you dribble?', ['Back over the line','Towards the hoop'], 1, 'Keep the ball in the front half.'] :
      ['Lines','Clear the ball','When you steal it or rebound a shot by Red, pass or dribble beyond the arc. Get both feet clear. If White rebounds its own miss, shoot again!',
        'You rebound a miss by Red. What next?', ['Shoot now','Clear it first'], 1, 'Take the ball past the arc first.'],
      ['Clock','Beat the buzzer','You start with '+(full?'24':'12')+' seconds to shoot. Let go before the buzzer. The shot must hit the rim or go in. '+(full?'Get your own rebound off the rim and you have 14 seconds.':'A rebound off the rim gives your team 12 more seconds.'),
        'Is hitting just the backboard enough?', ['Yes','No'], 1, 'Hit the rim or put it through the hoop.'],
      ['Moves','Dribble and stop','Bounce the ball as you go. Once you hold it with both hands, keep one foot still and turn. Starting another dribble is a double dribble.',
        'You stop dribbling and hold the ball. Now what?', ['Pass or shoot','Dribble again'], 0, 'Find a teammate or take a shot.'],
      ['Fouls','Guard the shot','Stay in front with arms wide. Hands up when they start to shoot! Hitting their arm can give them free throws worth 1 point each.',
        'They’re about to shoot. What do you do?', ['Push their arm','Hands straight up'], 1, 'Stand tall and give them room to land.'],
      full ?
      ['Win','Play to the buzzer','There are four 10-minute quarters. Switch hoops at half-time. If the scores are tied at the end, play 5 more minutes. Still tied? Play another 5.',
        'When do you switch hoops?', ['At half-time','After every basket'], 0, 'Switch after the second quarter.'] :
      ['Win','Race to 21','The first team to reach 21 or more wins. After 10 minutes, the team ahead wins. If it’s a tie, play until one team adds 2 points.',
        'How many new points win overtime?', ['2 points','1 point'], 0, 'Score two singles or one long shot.']
    ];
  }

  function picture(page,full) {
    // Match the court's left-to-right attack. Gold dashes are passes.
    const ball=(x,y,r=9)=>`<use href="#i-ball" x="${x-r}" y="${y-r}" width="${2*r}" height="${2*r}"/>`;
    const player=(x,y,red=false)=>`<circle cx="${x}" cy="${y}" r="8" fill="${red?'#ff565a':'#fff'}" stroke="#111341" stroke-width="2.4"/>`;
    const arrow=(d,x,y,left=false)=>`<path d="${d}" stroke="#ffdd31" stroke-width="3.5" stroke-dasharray="4 5"/><path d="M-6 -5L0 0L-6 5" transform="translate(${x} ${y}) scale(${left?-1:1} 1)" stroke="#ffdd31" stroke-width="3.5"/>`;
    const num=(x,y,txt,size=26)=>`<text x="${x}" y="${y}" text-anchor="middle" font-family="Bangers, sans-serif" font-size="${size}" stroke="#151749" stroke-width="5" paint-order="stroke" fill="#ffef73">${txt}</text>`;
    const court=`<path d="M8 7H126V93H8Z M126 34H88V66H126 M126 13H115A40 40 0 0 0 115 87H126 M122 39H115A11 11 0 0 0 115 61H122" stroke="#b2fff9" stroke-opacity=".63" stroke-width="1.8"/>
      <path d="M121 42V58" stroke="#fff" stroke-width="2.8"/><circle cx="115" cy="50" r="5" stroke="#ffa646" stroke-width="2.5"/>`;
    const drawings=[
      full?'<path d="M70 0V100" stroke="#c6fcff" stroke-width="2"/><circle cx="70" cy="50" r="34" stroke="#b2fff9" stroke-width="2"/>'+player(53,56)+player(87,56,true)+ball(70,30,12):
        court+player(39,50)+player(87,50,true)+arrow('M76 50H51',51,50,true)+ball(73,40),
      court+num(49,73,full?3:2)+num(96,60,full?2:1),
      full?court+player(135,71,true)+player(76,74,true)+arrow('M125 71L88 74',88,74,true)+ball(115,68):
        court+'<path d="M115 13A40 40 0 0 0 115 87" stroke="#59ffb7" stroke-width="3"/>'+player(47,50)+player(90,50,true)+arrow('M79 50H59',59,50,true)+ball(53,36),
      full?'<path d="M61 0V100" stroke="#fff" stroke-width="3"/><circle cx="61" cy="50" r="22" stroke="#fff" stroke-opacity=".5" stroke-width="1.8"/>'+
        player(82,50)+ball(89,38)+arrow('M95 50H125',125,50)+'<path d="M24 40L44 60M24 60L44 40" stroke="#ff7a6e" stroke-width="6"/>':
        court+player(97,55)+player(35,50)+arrow('M84 55L48 50',48,50,true)+ball(49,39),
      '<circle cx="70" cy="51" r="36" fill="#13235d" stroke="#89ffdf" stroke-width="4"/><path d="M70 14V9M59 7H81M40 18L45 23" stroke="#fff" stroke-width="5"/>'+num(70,65,full?24:12,41),
      '<path d="M14 82H126M20 28L45 79L68 28" stroke="#b2fff9" stroke-width="3" stroke-dasharray="3 6"/>'+ball(20,25)+ball(45,72)+ball(68,25)+arrow('M81 25H114',114,25)+player(126,25),
      '<path d="M49 87V60L29 47V19M91 87V60L111 47V19M49 60Q70 51 91 60" stroke="#131449" stroke-width="13"/><path d="M49 87V60L29 47V19M91 87V60L111 47V19M49 60Q70 51 91 60" stroke="#fff" stroke-width="8"/><circle cx="70" cy="34" r="14" fill="#fff" stroke="#131449" stroke-width="3"/>',
      '<use href="#i-cup" x="33" y="12" width="74" height="74"/>'
    ];
    return '<svg aria-hidden="true" viewBox="0 0 144 100" fill="none" stroke-linecap="round" stroke-linejoin="round">'+drawings[page]+'</svg>';
  }

  window.showRulebook = function(ui,n,back) {
    const pages=lessons(n===5);
    const $=id=>document.getElementById(id);
    const tabs=pages.map(([name],i)=>ui.btn('rule-'+i,name)).join('');
    ui.dialog(n+'v'+n+' Rules',
      '<div id="rulesTopics" role="group" aria-label="Choose a rule">'+tabs+'</div>'+
      '<div id="rulesPage"></div><div id="ruleActions">'+
      ui.btn('ruleRead',ui.icon('sound')+' Read aloud')+ui.btn('ruleBack','Back','primary')+'</div>',back);
    const style=document.createElement('style');
    style.textContent=css;
    $('card').appendChild(style);
    ui.button('ruleBack',back);
    function show(page) {
      const [,title,body,question,answers,correct,reason]=pages[page];
      pages.forEach((_,i)=>$('rule-'+i).setAttribute('aria-pressed',i===page));
      $('rulesPage').innerHTML='<div id="rulesPlay">'+picture(page,n===5)+
        '<div><h3>'+title+'</h3>'+ui.para(body)+'</div></div>'+
        '<div id="rulesQuiz" role="status">'+question+'</div>'+
        ui.row(answers.map((a,i)=>ui.btn('ruleAnswer'+i,a)).join(''));
      const words=title+'. '+body+' '+question+' '+answers.join(' or ')+'?';
      ui.button('ruleRead',()=>{
        if($('sound')?.getAttribute('aria-pressed')==='false')$('sound').click();
        ui.speak(words,true);
      });
      answers.forEach((_,i)=>ui.button('ruleAnswer'+i,()=>{
        const ok=correct===i;
        const response=ok?'Right! '+reason:'Try again. '+question;
        $('rulesQuiz').textContent=response;
        $('ruleAnswer'+i).classList.add(ok?'correct':'miss');
        if(ok)answers.forEach((_,j)=>$('ruleAnswer'+j).disabled=true);
        ui.speak(response);
      }));
    }
    pages.forEach((_,i)=>ui.button('rule-'+i,()=>show(i)));
    show(0);
  };
})();
