// HOOP SQUAD • The five players share one articulated, 200-unit rig.
// Coordinates in this file face right. Jersey numbers stay readable either way.
(() => {
  "use strict";
  const ink = "#191637", white = "#fffdf1", gold = "#ffcd28", sun = "#ffef93";
  const blue = { shirt:"#2664fa", shade:"#23349b", hi:"#68c9ff", trim:gold, boot:"#ffa91e" };
  const red = { shirt:"#fc494c", shade:"#ad2046", hi:"#ff9363", trim:white, boot:"#ff544a" };
  const team = [
    { ...blue, n:7, skin:"#ffb66d", shadow:"#dc6340", light:"#ffdc91", cheek:"#fa7959", hair:"#201d3d", glint:"#343f89" },
    { ...blue, n:4, skin:"#ae5136", shadow:"#713049", light:"#ea8449", cheek:"#e4514b", hair:"#35203d", glint:"#6b3552" },
    { ...blue, n:11, skin:"#e98a4e", shadow:"#af4340", light:"#ffc26a", cheek:"#e85545", hair:"#723038", glint:"#c05932" },
    { ...red, n:3, skin:"#85412f", shadow:"#532541", light:"#c36e45", cheek:"#b64344", hair:"#231b35", glint:"#52304b" },
    { ...red, n:8, skin:"#ffcf98", shadow:"#eb8566", light:"#fff3b2", cheek:"#ff866d", hair:"#e96b22", glint:"#ffa827" }
  ];
  const numbers = {
    7:"M-8 -10H8V-5L-1 11H-8L1 -5H-8Z",
    4:"M-7 -10H-1L-5 1H0V-7H6V1H9V6H6V11H0V6H-10V0Z",
    11:"M-11 -7L-6 -10H-2V11H-8V-4L-11 -2ZM1 -7L6 -10H10V11H4V-4L1 -2Z",
    3:"M-8 -10H5L8 -7V-2L5 0L8 3V8L5 11H-8V6H2V3H-5V-2H2V-5H-8Z",
    8:"M-5 -10H5L8 -7V-2L6 0L8 3V8L5 11H-5L-8 8V3L-6 0L-8 -2V-7ZM-2 -6V-2H2V-6ZM-2 2V6H2V2Z"
  };
  const paths = new Map();
  const mix = (a,b,s) => a+(b-a)*s;
  const ease = (a,b,t) => {
    const s = Math.max(0,Math.min(1,(t-a)/(b-a)));
    return s*s*(3-2*s);
  };
  // Stroke and fill helpers. Cache the fixed outlines, never the animated limbs.
  let c;
  function path(d,fill,width=0,stroke=ink) {
    let p = paths.get(d);
    if (!p) paths.set(d,p = new Path2D(d));
    if (fill) {c.fillStyle=fill; c.fill(p);}
    if (width) {c.strokeStyle=stroke; c.lineWidth=width; c.stroke(p);}
  }
  function oval(x,y,rx,ry,color,w=0,tilt=0) {
    c.beginPath(); c.ellipse(x,y,rx,ry,tilt,0,Math.PI*2);
    c.fillStyle=color; c.fill();
    if (w) {c.strokeStyle=ink; c.lineWidth=w; c.stroke();}
  }
  function line(color,width,...xy) {
    c.beginPath(); c.strokeStyle=color; c.lineWidth=width;
    c.moveTo(xy[0],xy[1]);
    for (let i=2;i<xy.length;i+=2) c.lineTo(xy[i],xy[i+1]);
    c.stroke();
  }
  function shoe(x,y,s,roll,rear) {
    c.save();
    c.translate(x,y); c.rotate(roll);
    if (rear) c.scale(-.92,.97);
    path("M-12 -18Q-11 -22 -5 -19L6 -19L9 -14L22 -10Q28 -8 27 -2L24 0L-13 0Q-17 -5 -12 -18Z",white,4);
    path("M-12 -17L0 -16L-2 -10L4 -13L13 -11L6 -5H-13Z",s.shirt);
    path("M-12 -9L-7 -13L-3 -7L15 -12L24 -9L12 -5H-13Z",s.boot);
    path("M-13 -4H15L26 -7L25 -3L16 -1H-13Z","#b8d7ff");
    line(ink,2.6,-13,-5,10,-5,26,-8);
    line(white,2.4,3,-14,7,-16);
    line(white,2.4,8,-12,12,-14);
    c.restore();
  }
  function leg(s,hipX,hipY,x,y,roll,rear) {
    const kneeX=mix(hipX,x,.8)+(rear?-2:4), kneeY=mix(hipY,y,.47);
    line(ink,22,hipX,hipY,kneeX,kneeY,x,y-13);
    line(s.shadow,15,hipX,hipY,kneeX,kneeY,x,y-13);
    line(s.skin,11,kneeX-2,kneeY-3,x-1,y-13);
    line(white,15,kneeX,kneeY+5,x,y-14);
    line(s.shirt,2.5,kneeX-7,kneeY+6,kneeX+6,kneeY+6);
    shoe(x,y,s,roll,rear);
  }
  function jersey(s,face) {
    // Shorts
    path("M-24 129Q-32 139 -34 157L-7 163L1 152L6 162L34 156L26 130Z",s.shirt,4);
    path("M-27 133L-30 151L-20 151L-6 143L-9 157L4 146L9 154L26 152L24 132Z",s.shade);
    path("M-24 135L-28 155L-9 159M8 158L31 153",null,3,s.trim);
    path("M-24 151L-9 154M10 153L28 149",null,2,white);
    // Singlet. The near armhole and side stripe follow the turned shoulder.
    path("M-22 91L-8 88H13L23 92Q21 107 28 113L26 122L30 134Q1 142 -29 135L-25 124L-27 110Z",s.shirt,4);
    path("M-18 92L-7 91L15 91L21 95L1 101L-12 128L-21 131L-16 119Z",s.hi);
    path("M-22 99L-10 110L-12 124L-3 120L-20 133L14 131L4 136L-25 134L-22 121Z",s.shade);
    path("M-21 95Q-11 107 -23 114L-22 123L-25 134",null,4,s.trim);
    path("M22 94Q17 106 26 113",null,3,s.trim);
    path("M-9 82H13L16 93Q7 106 -6 95Z",s.shadow,3);
    path("M-8 93L5 101L17 94",null,4,s.trim);
    path("M-9 97L5 106L18 98",null,2,white);
    c.save(); c.translate(6,118); c.transform(face,.015*face,-.07,1,0,0);
    path(numbers[s.n],white,2.5,s.shade);
    path(numbers[s.n],white);
    c.restore();
  }
  function glove(s,x,y,angle,open,mirror) {
    c.save(); c.translate(x,y); c.rotate(angle);
    if (mirror) c.scale(-1,1);
    if (open) {
      path("M-7 5Q-10 0 -13 -5Q-13 -10 -9 -8L-6 -5L-7 -14Q-6 -19 -3 -16L-2 -9L0 -18Q4 -20 4 -15L3 -8L7 -14Q11 -15 10 -10L7 0L5 6Z",s.skin,3.5);
      path("M-5 -1L-4 3H4L7 -6L3 -1Z",s.shadow);
    } else {
      oval(0,0,10,9,s.skin,3.5);
      path("M-8 -4Q-5 -13 3 -9L7 -5",s.light,2.5);
      path("M-6 4Q1 5 8 0Q5 11 -6 4",s.shadow);
    }
    c.restore();
  }
  function arm(s,sx,sy,ex,ey,hx,hy,open,turn,near) {
    line(ink,21,sx,sy,ex,ey,hx,hy);
    line(s.shadow,14,sx,sy,ex,ey,hx,hy);
    line(s.skin,11,sx-1,sy-2,ex-1,ey-1,hx-1,hy-2);
    line(s.light,3,sx-4,sy-3,mix(sx,ex,.8)-4,mix(sy,ey,.8)-3);
    if (near) {
      const angle=Math.atan2(hy-ey,hx-ex);
      c.save(); c.translate(hx,hy); c.rotate(angle);
      path("M-19 -8H-9V8H-19Z",s.trim,2.6);
      line(white,2,-17,-6,-17,2); c.restore();
    }
    glove(s,hx,hy,turn,open,near);
  }

  function behindHair(i,s) {
    if (i===0) {
      path("M-30 31L-53 21L-50 32L-63 40L-33 40M-30 35L-57 42L-50 47L-56 55L-27 42",gold,3.5);
    } else if (i===1) {
      path("M-4 14C12 -8 -13 -24 -24 -18C-34 -25 -47 -22 -48 -14Q-64 -14 -63 1Q-72 13 -58 19Q-55 30 -40 25Q-25 35 -19 22Z",s.hair,4);
      path("M-60 4Q-62 -9 -46 -11Q-40 -23 -26 -15Q-17 -20 -11 -11Q-20 -13 -22 -6Q-32 -10 -37 -3Q-51 -9 -52 3Z",s.glint);
      path("M-59 -3Q-57 -12 -46 -11Q-40 -22 -30 -16",null,3,"#ffad51");
      oval(-26,14,18,9,gold,3,-.62);
    } else if (i===4) {
      path("M-34 46Q-54 39 -53 57Q-66 58 -63 71Q-70 82 -54 83Q-41 86 -42 71Q-29 64 -34 46M33 49Q46 50 46 60Q60 64 53 77Q54 90 39 83Q32 81 33 76Q20 61 33 49",s.hair,4);
      line(s.glint,6,-43,50,-49,59); line(s.glint,5,-57,65,-61,74);
      line(s.shirt,6,-53,56,-43,65); line(s.shirt,6,39,68,47,60);
    }
    oval(-1,43,42,36,s.hair,4);
  }
  function hair(i,s) {
    if (i===0) {
      path("M-37 34Q-48 30 -52 17L-39 17Q-47 11 -45 2Q-35 10 -24 8L-28 -3Q-13 7 -4 2Q13 -7 28 2L21 5Q40 5 49 16L39 16Q47 24 44 33Z",s.hair,4);
      path("M-44 20L-26 20L-39 10L-17 13L-20 4L-8 10L9 2L3 10L25 6L12 14L-14 15L-8 18L-27 24Z",s.glint);
      path("M-48 20L-34 18Q-43 11 -43 6Q-36 12 -21 10L-25 1M-4 5L8 1",null,2.6,"#ffae50");
      path("M-42 28Q-10 17 40 24L43 38Q11 31 -39 44Z",gold,3.5);
      path("M-39 31Q-4 21 37 26L36 29Q-2 27 -38 37Z",sun);
      path("M-40 43L-22 39L-26 57L-31 50L-39 55M2 16Q-13 21 -16 38L-4 27L-6 39Q14 23 13 14M24 14L33 31L35 20",s.hair,3);
      path("M-13 32Q-8 21 2 19L-7 26M-1 33L8 20L7 26",s.glint);
    } else if (i===1 || i===3) {
      path("M-35 56Q-55 39 -43 27Q-45 12 -30 13Q-25 1 -14 6Q-7 -3 6 3Q21 -3 26 7Q39 5 41 18Q53 26 39 39Q37 35 34 30Q24 37 15 31Q7 38 0 32Q-8 41 -15 37Q-16 47 -24 48L-26 57Z",s.hair,4);
      path("M-41 29Q-42 16 -28 16Q-27 6 -13 9Q-5 1 5 6Q19 0 22 13Q15 9 10 17Q0 11 -6 21Q-18 15 -22 25Q-30 21 -32 33Z",s.glint);
      path("M-41 26Q-41 15 -29 16Q-23 4 -14 9Q-7 2 2 5",null,2.6,"#ffb264");
      path("M-43 28Q-5 18 41 24L42 34Q11 28 -42 40Z",s.trim,3);
      line(i===3?"#acc9ee":sun,2,-41,37,-15,33,10,31);
    } else if (i===2) {
      path("M-35 56Q-51 47 -42 38Q-54 25 -40 19Q-43 2 -26 7Q-13 -6 -4 3Q10 -5 19 4Q39 -1 38 12Q57 16 44 31L35 28Q29 38 16 31Q7 42 -4 33Q-8 43 -17 41L-23 56L-29 48Z",s.hair,4);
      path("M-43 29Q-42 21 -34 23Q-41 8 -23 11Q-14 -2 -5 7Q7 -1 17 7Q29 0 34 11Q20 7 20 19Q6 11 0 22Q-12 15 -18 28Q-31 20 -36 33Z",s.glint);
      path("M-38 20Q-39 7 -26 10Q-15 -2 -5 6Q4 0 12 4",null,3,"#ffbf61");
      path("M-14 26Q-10 32 -1 27M19 20Q24 26 31 20",null,3,s.glint);
    } else {
      path("M-32 55Q-51 47 -43 30C-38 5 -10 -8 14 5Q43 -1 45 35Q28 33 20 19Q13 37 -14 39L-26 55Z",s.hair,4);
      path("M-38 35Q-32 5 3 6L-4 13Q11 7 14 12Q2 29 -20 32L-8 21Q-30 24 -38 35M24 9Q36 9 40 26Z",s.glint);
      path("M-39 26Q-28 4 1 5",null,3,sun);
    }
  }
  function eye(x,y,far,shut,happy,up,lash) {
    c.save(); c.translate(x,y); c.scale(far?.78:1,1);
    if (shut) {
      path("M-8 1Q1 -8 8 0",null,4);
    } else {
      oval(0,0,9,11,white,2.6);
      oval(2.7,-up,6.3,9,ink);
      oval(2.6,3-up,4.3,4.5,"#8d4931");
      oval(3,-1-up,4.8,5.5,ink);
      oval(1,-4-up,2.5,2.5,white);
      oval(5,4-up,1,1,"#e2b7a8");
      path("M-9 -4Q-3 -14 6 -9",null,3);
      if (lash) line(ink,3,far?6:-6,-8,far?11:-11,-11);
    }
    path(happy?"M-8 -15Q-2 -19 6 -16":far?"M-7 -14L6 -17":"M-9 -17L6 -14",null,3.8);
    c.restore();
  }
  function head(i,s,shut,happy,up) {
    if (i===1) { c.translate(1,9); c.scale(.92,.91); }
    behindHair(i,s);
    path("M-30 45Q-31 15 1 17Q41 12 40 49Q40 57 42 62C46 77 29 88 10 89Q-22 90 -28 68Q-47 69 -44 53Q-42 45 -30 50Z",s.skin,4);
    path("M-27 52Q-17 79 7 81Q27 83 40 69Q36 86 9 87Q-20 88 -27 65Q-43 67 -42 54Q-39 50 -34 53Z",s.shadow);
    path("M-39 58Q-36 52 -31 60",null,3,s.shadow);
    path("M-26 43L-24 61Q-22 78 -7 81Q-21 70 -17 47Z",s.light);
    oval(-10,67,7,3.7,s.cheek,0,.1);
    oval(36,64,4.2,3,s.cheek);
    if (i===2||i===4) {
      for(const [x,y] of [[-14,65],[-8,66],[-11,69],[35,65],[39,62]]) oval(x,y,1.1,1,s.hair);
    }
    hair(i,s);
    eye(0,55,false,shut,happy,up,i===1||i===4);
    eye(28,53,true,shut,happy,up,i===1||i===4);
    path("M16 59Q21 61 17 63",null,2.5,s.shadow);
    if (happy) {
      path("M1 69Q16 70 26 66Q24 82 13 82Q5 82 1 69Z",ink,2.5);
      path("M3 69Q15 71 24 67L22 72Q15 74 6 73Z",white);
      path("M8 78Q15 74 20 78Q15 83 8 78Z","#ff6d72");
    } else {
      path("M5 70Q15 73 24 68Q20 77 13 76Q9 76 5 70Z",white,2.5);
    }
  }

  // Returns the ball centre at the hand, in the caller's coordinate system.
  // Shooting and passing wind up through 0.23, then release at 0.55.
  window.drawKid = function(ctx,{id=0,x,y,h,face=1,pose="idle",t=0,progress=0,reduced=false}) {
    c=ctx;
    const s=team[id], phase=t*4.5+id*1.79, wave=reduced?0:Math.sin(phase);
    const p=Math.max(0,Math.min(1,progress));
    const shot=pose==="shoot", pass=pose==="pass", defend=pose==="defend", ready=pose==="ready";
    const cheer=pose==="cheer", dribble=pose==="dribble", catching=pose==="catch";
    const reach=catching?1-ease(0,.86,p):0;
    const go=ease(.23,.55,p), wind=ease(0,.23,p)-go;
    const follow=ease(.55,.75,p);
    const jump=shot?ease(.25,.57,p)-ease(.57,.95,p):cheer?Math.sin(p*Math.PI):0;
    const lift=(reduced?5:shot?21:28)*jump;
    const sway=defend?wave*9:ready?wave*4:wave*1.8;
    const dip=defend?8:dribble?5:shot||pass?8*wind:ready?3:0;
    const bx=sway+(shot?-5*go:pass?6*go:dribble?5:7*reach);
    const by=wave*1.8+dip-lift;
    const tilt=shot?-.24*go:cheer?-.11:defend?.055:dribble?.07:-.035;
    const stride=defend?12:ready?6:dribble?7:-4*jump;
    const step=defend?wave*6:0;
    c.save(); c.translate(x,y); c.scale(face*h/200,h/200); c.translate(0,-200);
    c.lineJoin="round"; c.lineCap="round";
    leg(s,bx+15,by+143,24+stride+step,198-lift+Math.min(0,step),-.025*jump,false);
    leg(s,bx-15,by+143,-23-stride+step,198-lift+Math.min(0,-step)-jump*4,-.16*jump,true);
    c.translate(bx,by);

    let ballX=51, ballY=114, turnShoulder=0;
    let far=[38,119,34,133,false,.3], near=[-42,117,-28,130,false,-.3];
    if (dribble) {
      ballX=60; ballY=124+wave*3;
      far=[42,105,ballX-2,ballY-16,true,1.88];
      near=[-45,116,-31,130,false,-.35];
    } else if (defend || ready || cheer) {
      if (defend) {
        far=[51,91+wave*5,65,69+wave*9,true,.45];
        near=[-51,91-wave*5,-64,67-wave*9,true,-.55];
      } else if (ready) {
        far=[45,111,56,86+wave*4,true,.4];
        near=[-42,117,-51,99-wave*4,true,-.35];
      } else {
        far=[50,76,56,47+wave*6,false,.3];
        near=[-48,80,-55,50-wave*6,false,-.4];
      }
    } else if (shot || pass || catching || pose==="hold") {
      const throwUp=shot?go:0, push=pass?go:reach;
      ballX=51+20*push+6*throwUp+12*Math.sin(throwUp*Math.PI)-wind*5;
      ballY=114-15*push-97*throwUp+wind*5;
      turnShoulder=12*throwUp+6*push;
      far=[43+12*push+7*throwUp,125-17*push-67*throwUp,ballX+1+9*throwUp,ballY+10+12*throwUp+8*follow,true,throwUp*(.45+1.1*follow)];
      near=[-21+41*push+52*throwUp,135-24*push-48*throwUp,ballX-17+6*throwUp,ballY+8+7*throwUp,true,.97+throwUp*(.45+.58*follow)];
    }
    arm(s,20,99,...far,false);
    jersey(s,face);
    c.save();
    c.translate(shot?-4*go:0,78); c.rotate(tilt+wave*.022); c.translate(0,-78);
    const blink=!reduced && (t+id*1.427)%3.81<.10;
    head(id,s,blink||cheer,cheer||ready||pose==="idle",shot?2*go:0);
    c.restore();
    arm(s,-21+turnShoulder,99,...near,true);
    c.restore();
    return {x:x+face*(bx+ballX)*h/200,y:y+(by+ballY-200)*h/200};
  };
})();
