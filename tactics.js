// Positions are expressed towards the basket. A possession can be mirrored
// across the lane, assigned to a new group of players, and played at either end.
(() => {
  'use strict';
  const plays = [
    ['drive','Take the lane','Beat your defender. Finish if nobody steps across.'],
    ['kick','Drive and kick','Draw a second defender and find the free wing.'],
    ['give','Give and go','Pass, cut into space and get the ball back.'],
    ['swing','Switch sides','Use the middle to get past a blocked passing lane.'],
    ['cut','Backdoor cut','Slip behind a defender who is watching the ball.'],
    ['pivot','Protect the ball','Keep one foot still and turn to find a safe pass.'],
    ['extra','One more pass','Watch where the next defender comes from.'],
    ['break','Two on one','Run wide. Read the last defender on the break.'],
    ['wall','Stop the drive','Slide with a change of direction. Stay in front.'],
    ['help','Help and recover','Cover a teammate, then get back to your player.'],
    ['home','Stay with yours','Trust a teammate who is already in front.'],
    ['deny','Read the pass','Watch the receiver. Step into the passing lane.'],
    ['close','Close out','Find the new shooter. Stop short with hands up.'],
    ['track','Follow the cut','See the ball and follow the runner to the hoop.'],
    ['box','Box out','Find a player, get inside and grab the rebound.'],
    ['safety','Last defender','Protect the basket until your team gets back.']
  ].map(([id,title,tip],i)=>({id,title,tip,side:i<8?'attack':'defence',full:['break','safety'].includes(id)}));
  window.matchPlays=plays;
  window.situation=function(s,step=0){
    const {n,full,red,play:id,flip,cast}=s,desc=plays.find(p=>p.id===id);
    const a=i=>cast[i]+(red?n:0),d=i=>cast[i]+(red?0:n);
    const name=i=>s.names[i],A=i=>name(a(i)),D=i=>name(d(i));
    const wing=full?.57:.48,edge=full?.79:.70;
    const pos=(x,y)=>{
      const u=full?.5+.46*x:.104+.86*x;
      return {x:red&&full?1-u:u,y:flip?1-y:y};
    };
    const p=[],roles={},routes=[],options=[];
    let owner=a(0),mark=-1,mode=desc.title,message,tip,button=null,finish=false;
    const put=(i,x,y)=>{p[i]=pos(x,y)};
    const atk=(i,x,y)=>put(a(i),x,y),def=(i,x,y)=>put(d(i),x,y);
    const route=(i,x,y,type='run')=>routes.push({from:i,...pos(x,y),type});
    function floor(x,y,label,next,why='',kind=red?'shield':'run'){
      options.push({...pos(x,y),label,next,why,kind,best:next!=null});
    }
    function kid(i,label,next,why=''){
      options.push({kid:i,label,next,why,best:next!=null&&next!=='reset'});
    }
    function act(label,next,why=''){button={label,next,why,best:next!=null&&next!=='tough'}}
    function cue(m,h){message=m;tip=h}
    function pass(to,next,reason){
      for(let i=0;i<n;i++)if(a(i)!==owner)
        kid(a(i),'Pass to '+A(i),i===to?next:null,i===to?'':reason||'That player is guarded. Look for daylight between the white and red shirts.');
      act('Shoot','tough');
    }
    function pick(indices,correct,next,verb,why){
      indices.forEach(i=>kid(i,verb+' '+name(i),i===correct?next:null,why));
    }
    function shot(m){
      finish=true;mode='Take the shot';
      cue(m,'Hold Shoot. Let go in green. Or tap twice.');
      act('Shoot','shoot');
      for(let i=0;i<n;i++)if(a(i)!==owner)kid(a(i),'Pass to '+A(i),'reset');
    }
    function contest(i,m){
      mark=d(i);finish=true;mode='Hands up';
      cue(m,'Hold Hands up. Let go in green. Keep your hands straight up.');
      act('Hands up','contest');
    }
    // Five-a-side ball reversals use the extra guards as passing options.
    atk(0,.12,.492);def(0,.36,.487);
    atk(1,wing,.145);def(1,edge,.168);
    atk(2,wing,.835);def(2,edge,.81);
    if(full){
      atk(3,.104,.145);def(3,.327,.148);
      atk(4,.104,.835);def(4,.327,.82);
    }
    if(id==='drive'||id==='kick'){
      def(0,.025,.705);
      if(step===0){
        cue('Tap a target to drive or a teammate to pass. Where is the space?','The middle is clear. Tap the round target straight ahead.');
        floor(.33,.495,'Drive down the middle',1,'','run');
        floor(full?.46:.28,full?.385:.245,'Drive towards the wing',null,'Your teammate needs that space. Use the empty middle.','run');
        pass(-1,null,'Both wings are guarded. Look at the gap in the middle.');
      }else{
        atk(0,.552,.49);def(0,.304,.484);
        if(id==='kick'){
          def(1,.764,.472);
          if(step===1){
            cue('A defender came across. Shoot or pass to the player they left?',
              A(1)+' has space. Pass out before the defender gets back.');
            pass(1,2,'That side is still guarded. Who did the helper leave?');
          }else{
            owner=a(1);shot('You drew two defenders! '+A(1)+' can shoot now.');
          }
        }else{
          cue('The wings are covered. Who has the clear shot?','Nobody is in front of '+A(0)+'. Shoot now.');
          pass(-1,null,'That pass gives up an open shot. Your teammates made space for you.');
          act('Shoot','shoot');
        }
      }
    }else if(id==='give'){
      def(1,.792,.465);
      if(step===0){
        cue('Your path is blocked. Who can start a give and go?','Find '+A(1)+' on the free wing. Pass, then run.');
        pass(1,1);
      }else{
        owner=a(1);mark=a(0);
        def(0,.276,.65);def(1,edge,.166);
        if(step===1){
          cue('You passed! Tap where '+A(0)+' should run next.','Cut through the empty middle towards the basket.');
          floor(.625,.494,'Cut to the basket',2);
          floor(.425,.277,'Move beside the ball',null,'That crowds the ball. Run into space to get a pass back.');
          act('Stay',null,'Standing still lets your defender catch up. Try a cut!');
        }else{
          atk(0,.648,.493);def(0,.33,.49);
          if(step===2){
            cue('Your passer made a cut. Can you complete the give and go?','Pass back to '+A(0)+' as they run towards the hoop.');
            pass(0,3);
          }else{owner=a(0);mark=-1;shot('Great return pass! Finish close to the hoop.')}
        }
      }
    }else if(id==='swing'){
      // A direct cross-court pass is denied. A safety pass changes the angle.
      atk(0,wing,.145);atk(1,.12,.49);def(0,edge,.169);def(1,.548,.494);def(2,.811,.486);
      roles[d(1)]='deny';
      if(step===0){
        cue('Red is in the long passing lane. Who can safely move the ball?','Go through '+A(1)+' in the middle. Avoid the long pass.');
        pass(1,1,'Red can reach that long pass. Use a short pass to change the angle.');
      }else if(step===1){
        owner=a(1);def(1,.363,.49);def(2,.638,.494);
        cue('Red followed the ball. Can you switch to the far side?','Pass to '+A(2)+' on the other wing.');
        pass(2,2,'That side is crowded. Look across to the other side.');
      }else{
        owner=a(2);def(1,.36,.49);atk(2,.724,.81);
        shot('The extra pass beat the defence. Take your shot!');
      }
    }else if(id==='cut'){
      def(1,wing-.13,.306);roles[d(1)]='deny';
      // Keep the spare guard away from the cutting lane.
      if(full)def(3,.286,.136);
      if(!step){
        mark=a(1);
        cue(A(1)+' is being denied the ball. Tap a way past Red.','Run behind the defender, towards the basket. Then look for the pass.');
        floor(.782,.49,'Cut behind the defender',1);
        floor(.17,.308,'Run closer to the passer',null,'That brings a defender to the ball. Find space behind Red.');
        act('Pass now',null,'A defender is in the way. Let the runner move first.');
      }else{
        atk(1,.787,.501);def(1,.539,.14);def(0,.274,.327);
        if(step===1){
          cue('The runner slipped behind Red! Which pass leads to the hoop?','Pass to '+A(1)+' under the basket.');
          pass(1,2);
        }else{owner=a(1);shot('You spotted the cut. Finish at the rim!')}
      }
    }else if(id==='pivot'){
      def(0,.322,.45);def(1,wing,.51);
      if(step===0){
        cue('You stopped dribbling. Turn on one foot or bounce again?','Tap Pivot. Keep one foot in place after you finish your dribble.');
        act('Pivot',1);
        floor(.755,.488,'Dribble again',null,'That’s a double dribble. Keep one foot still and turn.','run');
      }else if(step===1){
        roles[owner]='pivot';def(1,.803,.465);
        cue('Keep the ball away from Red. Tap a safe outlet.','Pass to '+A(1)+'. Their defender is far away.');
        pass(1,2);
      }else{owner=a(1);shot('You protected the ball and found room for a shot!')}
    }else if(id==='extra'){
      // The next defender might leave the original passer or the other wing.
      const helper=s.variant?0:full?3:2;
      def(1,.792,.492);
      if(!step){
        cue('Look for a gap on the wing. Watch what Red does after your pass.','Pass to '+A(1)+' first. Watch the next defender.');
        pass(1,1);
      }else{
        owner=a(1);
        def(helper,full?.759:.693,.17);
        def(1,.766,.489);
        if(step===1){
          cue('Red rushed the catch. Shoot or make one more pass?','Look for '+A(helper)+'. Their defender ran to the ball.');
          pass(helper,2,'Red is still there. Who lost their defender?');
        }else{
          owner=a(helper);
          if(helper===0)atk(0,.43,.49);
          else if(full)atk(helper,.32,.148);
          shot('That quick extra pass created a free shot!');
        }
      }
    }else if(id==='break'){
      // Two White runners against one Red defender. Other players trail the break.
      atk(0,.349,.5);atk(1,.545,.145);def(0,.793,.494);
      atk(2,.093,.835);def(2,.321,.835);def(1,.09,.49);
      atk(3,-.135,.143);def(3,.102,.145);atk(4,-.136,.836);def(4,-.14,.492);
      if(!step){
        mark=a(1);
        cue('Two against one! Tap where '+A(1)+' should run.','Run wide. Make the last defender choose who to guard.');
        floor(.755,.153,'Fill the wide lane',1);
        floor(.546,.51,'Run beside the ball',null,'One defender can stop both of you there. Run wider.');
      }else{
        atk(0,.562,.502);atk(1,.75,.15);
        if(s.variant)def(0,.8,.502);else def(0,.906,.227);
        if(step===1){
          cue('Read the last defender. Should you pass or shoot?',
            s.variant?'The defender stopped the ball. Pass to '+A(1)+'.':'Red covered the runner. Take the shot yourself.');
          pass(s.variant?1:-1,2,s.variant?'Try the other runner. Look ahead of the ball.':'The last defender went wide. The middle is yours.');
          if(!s.variant)act('Shoot','shoot');
        }else{owner=a(1);shot('You made one defender choose. Now finish!')}
      }
    }else if(id==='wall'){
      mark=d(0);roles[owner]='dribble';
      if(!step){
        def(0,.268,.731);
        route(owner,.643,.49,'drive');
        cue('Red is driving. Tap a shield to stay in front.','Get between the dribbler and the hoop.');
        floor(.427,.489,'Guard the path to the hoop',1);
        floor(.03,.495,'Chase from behind',null,'That leaves a path to the hoop. Stay in front.');
      }else if(step===1){
        atk(0,.353,.495);def(0,.621,.492);
        route(owner,.612,s.variant?.686:.314,'drive');
        cue('Red changes direction! Which shield cuts off the new path?','Watch the orange path. Slide across it without reaching.');
        floor(.775,s.variant?.675:.312,'Slide towards the drive',2);
        floor(.775,s.variant?.312:.675,'Slide away from the drive',null,'Red is going the other way. Follow the orange path.');
      }else{
        atk(0,.509,s.variant?.64:.36);def(0,.736,s.variant?.558:.442);
        contest(0,'You stayed in front! Time Hands up in green.');
      }
    }else if(id==='help'||id==='home'){
      atk(0,.39,.49);def(0,id==='help'?.143:.604,.491);def(1,edge,.164);
      if(!step){
        mark=d(1);roles[owner]='dribble';route(owner,.825,.496,'drive');
        cue('Can '+D(0)+' stop the drive? Help or stay with '+A(1)+'?',
          id==='help'?D(0)+' is behind. Step across and protect the hoop.':D(0)+' is in front. Stay with '+A(1)+'.');
        floor(.77,.49,'Help stop the drive',id==='help'?1:null,'Two defenders on the ball leave your player free. Trust your teammate.');
        act('Stay',id==='home'?1:null,'The dribbler got past your teammate. Help protect the hoop.');
      }else if(id==='help'&&step===1){
        atk(0,.404,.49);def(0,.62,.49);def(1,.804,.49);
        mark=d(1);roles[a(1)]='call';route(owner,wing,.145,'pass');
        cue(D(0)+' is back! Who does '+D(1)+' need to guard again?','Get back to '+A(1)+' before the pass arrives.');
        pick([a(0),a(1),a(2)],a(1),2,'Recover to','Your teammate has the ball covered. Find the player who is calling.');
      }else{
        owner=a(1);def(0,.631,.49);
        contest(1,id==='home'?'You were ready for the pass. Hands up in green!':'You helped and got back. Hands up in green!');
      }
    }else if(id==='deny'){
      def(1,.793,.492);def(0,.302,.648);roles[a(1)]='call';mark=d(1);
      route(owner,wing,.145,'pass');
      cue('Red is about to pass. Tap the shield in the passing lane.','Step across the dotted line. Take the pass without grabbing a player.');
      floor(.34,.316,'Step into the passing lane','steal');
      floor(.77,.288,'Wait behind the receiver',null,'Red can catch it there. Step into the path of the pass.');
    }else if(id==='close'){
      def(1,.778,.482);
      if(!step){
        roles[a(1)]='call';route(owner,wing,.145,'pass');
        cue('A pass is coming. Who can move over without leaving a player free?',
          D(1)+' is free to help. Tap '+D(1)+' to guard the shooter.');
        pick([d(0),d(1),d(2)],d(1),1,'Close out with','That leaves another player free. Find the helper near the hoop.');
      }else if(step===1){
        owner=a(1);mark=d(1);
        cue('Close the gap. Where can you stop without flying past the shooter?',
          'Stop a step in front of the shooter, on the side of the hoop.');
        floor(.762,.269,'Stop short in front',2);
        floor(.339,.304,'Run past the shooter',null,'You went past the shooter. Stop on the basket side.');
      }else{
        owner=a(1);def(1,.764,.268);
        if(s.variant&&step===2){
          mark=d(1);roles[owner]='pivot';
          cue('Red fakes a shot! Rush closer or stay on your feet?',
            'Tap Stay. Keep your balance and wait for the real shot.');
          floor(.448,.369,'Rush at the ball',null,'Red can go right past you. Stay balanced when they fake a shot.');
          act('Stay',3);
        }else contest(1,s.variant?'You stayed down! Now time Hands up in green.':'Feet under you. Hands straight up in green!');
      }
    }else if(id==='track'){
      def(0,.245,.673);def(1,.396,.323);mark=d(1);
      if(!step){
        route(a(1),.792,.492,'drive');
        cue('Your player cuts behind you. Watch the ball or follow the runner?',
          'Move with the runner. Keep yourself between them and the hoop.');
        floor(.796,.493,'Follow the cutter',1);
        floor(.35,.495,'Chase the ball',null,'The ball already has a defender. Stay with the runner.');
      }else{
        atk(1,.69,.488);def(1,.819,.489);
        route(owner,.69,.488,'pass');
        cue('You caught up. Can you step in front of the pass?','Tap the shield on the ball side of '+A(1)+'.');
        floor(.501,.49,'Move in front of the receiver','steal');
        floor(.794,.307,'Move outside the lane',null,'The pass will reach the runner. Get on the ball side.');
      }
    }else if(id==='box'){
      atk(0,.212,.49);def(0,.405,.49);atk(1,.572,.38);def(1,edge,.155);
      if(!step){
        route(a(1),.826,.55,'drive');
        cue('A shot is coming. Tap the red runner going for the rebound.',
          'Follow the orange path. '+A(1)+' is running to the rim.');
        pick([a(0),a(1),a(2)],a(1),1,'Find','Look for the runner heading to the basket, away from the ball.');
      }else if(step===1){
        mark=d(1);
        cue('Where should '+D(1)+' stand to box out the runner?','Get between the runner and the hoop. Hold your space without pushing.');
        floor(.765,.508,'Get inside position',2);
        floor(.369,.715,'Watch the shooter',null,'The runner has a clear path. Get inside before the ball drops.');
      }else{
        def(1,.768,.49);roles[d(1)]='boxout';contest(0,'Keep your spot! Help '+D(0)+' contest in green.');
      }
    }else if(id==='safety'){
      atk(0,.185,.532);atk(1,.35,.147);def(0,.532,.5);
      atk(2,-.16,.493);def(2,-.16,.8);def(1,.087,.145);
      atk(3,-.334,.174);def(3,-.14,.144);atk(4,-.375,.82);def(4,.132,.83);
      if(!step){
        mark=d(0);roles[owner]='dribble';route(owner,.795,.49,'drive');
        cue('Two red runners! Where can the last defender slow them down?',
          'Protect the middle. Give your teammates time to run back.');
        floor(.778,.488,'Protect the basket',1);
        floor(.505,.233,'Chase the wide runner',null,'That opens a path straight to the basket. Protect the middle.');
      }else if(step===1){
        atk(0,.414,.499);atk(1,.555,.16);def(0,.738,.49);def(1,.294,.153);
        mark=d(1);roles[a(1)]='call';route(owner,.555,.16,'pass');
        cue('Help has arrived! Which red player can catch a free pass?','Cover the wide runner while '+D(0)+' stops the ball.');
        pick([a(0),a(1)],a(1),2,'Match up with','Your teammate is already guarding the dribbler. Find the free runner.');
      }else{
        owner=a(1);atk(0,.403,.491);atk(1,.547,.16);def(0,.67,.49);def(1,.763,.217);
        contest(1,'You stopped the break! Hands up in green.');
      }
    }
    return {p,owner,mark,roles,routes,options,button,finish,mode,message,tip,step};
  };
})();
