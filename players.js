// HOOP SQUAD • The ten players share one articulated, 200-unit rig.
// Coordinates in this file face right. Jersey numbers stay readable either way.
(() => {
  "use strict";
  const ink = "#191637", white = "#fffdf1", gold = "#ffcd28", sun = "#ffef93";
  const navy = "#182052";
  const home = { shirt:"#ffffff", shade:"#ced6ed", hi:"#fffdf1", trim:gold, boot:"#ffac14",
    number:navy, numberEdge:"#ffffff", stripe:navy, accent:navy, piping:navy };
  const red = { shirt:"#fc494c", shade:"#ad2046", hi:"#ff9363", trim:white, boot:"#ff544a",
    number:white, numberEdge:"#ad2046", stripe:white, accent:"#fc494c" };
  // Artwork IDs are independent of the order in the player picker.
  // Nate, Sarah, Lucas, Sam, Ivy, Olivia, Nico, Jay, Mia and Noah.
  const team = [
    { ...home, n:7, skin:"#ffb66d", shadow:"#dc6340", light:"#ffdc91", cheek:"#fa7959", hair:"#201d3d", glint:"#343f89" },
    { ...home, n:4, skin:"#ae5136", shadow:"#713049", light:"#ea8449", cheek:"#e4514b", hair:"#35203d", glint:"#6b3552" },
    { ...home, n:11, skin:"#e98a4e", shadow:"#af4340", light:"#ffc26a", cheek:"#e85545", hair:"#723038", glint:"#c05932" },
    { ...red, n:3, skin:"#85412f", shadow:"#532541", light:"#c36e45", cheek:"#b64344", hair:"#231b35", glint:"#52304b" },
    { ...red, n:8, skin:"#ffcf98", shadow:"#eb8566", light:"#fff3b2", cheek:"#ff866d", hair:"#e96b22", glint:"#ffa827" },
    { ...home, n:5, skin:"#ffc188", shadow:"#e77a54", light:"#ffebbc", cheek:"#ff8161", hair:"#ffb520", glint:"#ffed76" },
    { ...home, n:6, skin:"#c66b3e", shadow:"#84344a", light:"#ff9954", cheek:"#dc5a43", hair:"#302444", glint:"#674465" },
    { ...red, n:9, skin:"#ab5635", shadow:"#733047", light:"#f4904e", cheek:"#df584b", hair:"#4d2330", glint:"#b64f28" },
    { ...red, n:2, skin:"#ffae78", shadow:"#dc5e49", light:"#ffdb9f", cheek:"#ff775d", hair:"#2c1b43", glint:"#684287" },
    { ...red, n:1, skin:"#713535", shadow:"#43203b", light:"#ac5641", cheek:"#a2373a", hair:"#21182e", glint:"#4a2946" }
  ];
  const numbers = {
    0:"M-5 -10H5L8 -7V8L5 11H-5L-8 8V-7ZM-2 -5V6H2V-5Z",
    7:"M-8 -10H8V-5L-1 11H-8L1 -5H-8Z",
    4:"M-7 -10H-1L-5 1H0V-7H6V1H9V6H6V11H0V6H-10V0Z",
    11:"M-11 -7L-6 -10H-2V11H-8V-4L-11 -2ZM1 -7L6 -10H10V11H4V-4L1 -2Z",
    3:"M-8 -10H5L8 -7V-2L5 0L8 3V8L5 11H-8V6H2V3H-5V-2H2V-5H-8Z",
    8:"M-5 -10H5L8 -7V-2L6 0L8 3V8L5 11H-5L-8 8V3L-6 0L-8 -2V-7ZM-2 -6V-2H2V-6ZM-2 2V6H2V2Z",
    5:"M8 -10V-5H-2V-2H5L8 1V8L5 11H-8V6H2V3H-8V-10Z",
    6:"M-5 -10H7V-5H-2V-2H5L8 1V8L5 11H-5L-8 8V-7ZM-2 2V6H2V2Z",
    9:"M-5 -10H5L8 -7V8L5 11H-7V6H2V3H-5L-8 0V-7ZM-2 -5V-1H2V-5Z",
    2:"M-8 -10H5L8 -7V0L-2 5V6H8V11H-8V2L2 -3V-5H-8Z",
    1:"M-7 -7L-1 -10H4V6H8V11H-7V6H-2V-4L-7 -2Z"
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
    path("M-12 -17L0 -16L-2 -10L4 -13L13 -11L6 -5H-13Z",s.accent);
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
    line(s.accent,2.5,kneeX-7,kneeY+6,kneeX+6,kneeY+6);
    shoe(x,y,s,roll,rear);
  }
  // Feet travel back while planted, then swing underneath the raised knee.
  // A running foot points ahead throughout, including on the recovery step.
  function runningLeg(s,hipX,hipY,stride,recovery) {
    const up=Math.max(0,recovery);
    const ankleX=hipX+33*stride-12*up;
    const ankleY=184-10*up-7*Math.abs(stride)-6*Math.max(0,-stride);
    const kneeX=hipX+17*stride+8*up+8;
    const kneeY=hipY+21-6*up;
    const roll=.78*Math.max(0,-stride)-.18*Math.max(0,stride)+up*.18;
    bentLeg(s,hipX,hipY,kneeX,kneeY,ankleX,ankleY,roll);
  }
  function bentLeg(s,hipX,hipY,kneeX,kneeY,ankleX,ankleY,roll) {
    line(ink,22,hipX,hipY,kneeX,kneeY,ankleX,ankleY);
    line(s.shadow,15,hipX,hipY,kneeX,kneeY,ankleX,ankleY);
    line(s.skin,11,hipX-1,hipY,kneeX-1,kneeY-1,ankleX,ankleY);
    const sockX=mix(kneeX,ankleX,.37), sockY=mix(kneeY,ankleY,.37);
    line(white,15,sockX,sockY,ankleX,ankleY);
    c.save();c.translate(sockX,sockY);c.rotate(Math.atan2(kneeX-ankleX,ankleY-kneeY));
    line(s.accent,2.5,-6,0,6,0);c.restore();
    shoe(ankleX-Math.sin(roll)*13,ankleY+Math.cos(roll)*13,s,roll,false);
  }
  // The far leg drives up with the shooting arm. Its opposite foot
  // swings through, plants at .19 and pushes off before trailing the hip.
  function layupLegs(s,bx,by,p,lift,reduced) {
    const plant=ease(0,.19,p), push=ease(.19,.31,p);
    const stepUp=reduced?0:4*plant*(1-plant);
    const trail=ease(.27,.51,p)-ease(.65,.90,p);
    const knee=ease(.22,.48,p)-ease(.61,.82,p);
    const load=ease(.05,.22,p)-ease(.22,.43,p);
    const land=ease(.70,.90,p);
    bentLeg(s,bx-12,by+143,
      -15+37*plant-24*push-18*trail-20*land+7*stepUp,by+162-9*stepUp,
      -23+46*plant-23*push-39*trail-29*land,185-lift-20*stepUp-17*trail,.66*trail);
    bentLeg(s,bx+12,by+143,
      23-16*load+28*knee+5*land,by+163-34*knee,
      24-37*load+11*knee+6*land,185-lift-26*knee-7*load,.34*knee+.22*load);
  }
  function jersey(s,face,number) {
    // Shorts
    path("M-24 129Q-32 139 -34 157L-7 163L1 152L6 162L34 156L26 130Z",s.shirt,4);
    path("M-27 133L-30 151L-20 151L-6 143L-9 157L4 146L9 154L26 152L24 132Z",s.shade);
    path("M-24 135L-28 155L-9 159M8 158L31 153",null,3,s.trim);
    path("M-24 151L-9 154M10 153L28 149",null,s.piping?2.5:2,s.stripe);
    // Singlet. The near armhole and side stripe follow the turned shoulder.
    path("M-22 91L-8 88H13L23 92Q21 107 28 113L26 122L30 134Q1 142 -29 135L-25 124L-27 110Z",s.shirt,4);
    path("M-18 92L-7 91L15 91L21 95L1 101L-12 128L-21 131L-16 119Z",s.hi);
    path("M-22 99L-10 110L-12 124L-3 120L-20 133L14 131L4 136L-25 134L-22 121Z",s.shade);
    path("M-21 95Q-11 107 -23 114L-22 123L-25 134",null,4,s.trim);
    path("M22 94Q17 106 26 113",null,3,s.trim);
    if(s.piping)path("M-19 95Q-8 108 -19 115L-19 125L-21 134M19 94Q14 107 23 115",null,2.5,s.piping);
    path("M-9 82H13L16 93Q7 106 -6 95Z",s.shadow,3);
    path("M-8 93L5 101L17 94",null,4,s.trim);
    path("M-9 97L5 106L18 98",null,s.piping?2.5:2,s.stripe);
    c.save(); c.translate(6,118); c.transform(face,.015*face,-.07,1,0,0);
    // Substitutes may take the court in a different numbered jersey.
    const n=Number.isInteger(number)&&number>=0&&number<100?number:s.n;
    const digit=d=>{
      path(numbers[d],s.number,2.5,s.numberEdge);
      path(numbers[d],s.number);
    };
    if(numbers[n])digit(n);
    else{
      c.scale(.76,1);c.translate(-10,0);
      digit(Math.floor(n/10));c.translate(20,0);digit(n%10);
    }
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
    } else if (i===5) {
      // Olivia's high ponytail.
      path("M-29 26C-48 26 -35 75 -74 73Q-65 64 -67 52Q-78 4 -43 5Q-27 4 -23 20Z",s.hair,4);
      path("M-34 13Q-62 2 -61 44Q-55 17 -34 13M-44 23Q-52 27 -56 49Q-49 33 -44 38Z",s.glint);
      oval(-33,19,7,13,s.accent,3,.44);
    } else if (i===8) {
      for(const side of [-1,1]) {
        c.save();c.scale(side,1);
        oval(36,13,18,18,s.hair,4);
        path("M23 13Q31 -13 48 9Q31 5 28 18Z",s.glint);
        path("M26 4Q37 -9 47 4",null,2.5,"#ff9363");
        line(s.shirt,7,27,12,39,25);
        c.restore();
      }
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
    } else if (i===4) {
      path("M-32 55Q-51 47 -43 30C-38 5 -10 -8 14 5Q43 -1 45 35Q28 33 20 19Q13 37 -14 39L-26 55Z",s.hair,4);
      path("M-38 35Q-32 5 3 6L-4 13Q11 7 14 12Q2 29 -20 32L-8 21Q-30 24 -38 35M24 9Q36 9 40 26Z",s.glint);
      path("M-39 26Q-28 4 1 5",null,3,sun);
    } else if (i===5) {
      path("M-36 50Q-51 24 -27 10Q-12 -1 2 4Q21 -3 35 11Q45 21 43 35Q29 34 15 19Q11 35 -10 38L-6 29Q-20 42 -26 56Z",s.hair,4);
      path("M-40 32Q-30 8 -6 9L-21 19Q0 11 13 11Q2 23 -16 24L-12 18ZM17 9Q30 10 39 27Z",s.glint);
      path("M-35 21Q-24 5 -6 7",null,3,white);
      line(s.accent,4,-26,25,-19,34);
      line(s.accent,4,-21,21,-14,30);
    } else if (i===6) {
      // Nico's swept quiff and cropped sides.
      path("M-32 48Q-47 30 -38 17Q-29 2 -11 6Q3 -7 31 0L26 5L45 4Q42 19 34 22L42 29Q28 30 12 22Q-13 18 -21 39L-25 52Z",s.hair,4);
      path("M-36 32Q-34 11 -8 11Q4 2 25 3L17 10L32 10Q20 17 0 16Q-22 16 -36 32Z",s.glint);
      path("M-36 22Q-26 5 -11 9Q-1 1 11 1",null,3,"#ffab60");
      line(s.light,3,-39,37,-31,32);
    } else if (i===7) {
      // Jay's two-tone twists.
      path("M-39 47Q-58 23 -32 11Q-24 -2 1 6Q23 0 37 14L40 31Q0 21 -20 36L-25 53Z",s.hair,4);
      for(let j=-2;j<=2;j++){
        c.save();c.translate(j*16,Math.abs(j)*4+4);c.rotate(-j*.25);
        path("M-8 18V-1Q0 -12 8 -2L10 19Q10 30 1 30Q-8 30 -8 18Z",s.hair,3.5);
        line(s.glint,5,-3,0,-2,13);line("#f4a246",8,0,21,1,24);
        c.restore();
      }
    } else if (i===8) {
      path("M-37 49Q-49 14 -18 7Q18 -4 35 15Q44 23 43 37L22 34L18 25L16 35L-9 36L-13 28Q-18 51 -24 68L-31 44Z",s.hair,4);
      path("M-37 37Q-37 17 -19 11L-25 24L-30 21ZM-15 26Q-9 11 7 8L1 24L-4 18ZM13 10L21 23L19 15L33 25Q32 14 13 10Z",s.glint);
      path("M-34 20Q-22 7 -8 8",null,3,"#ff9871");
      line(s.shirt,4,-30,28,-18,33);
    } else {
      // Noah's flat top, headband and shaved lightning stripe.
      path("M-34 51Q-46 28 -37 4Q1 -4 35 4Q41 14 39 32L-17 35L-25 50Z",s.hair,4);
      path("M-35 22L-32 8Q0 0 32 7L34 13Q6 9 -20 18L-15 12Z",s.glint);
      path("M-37 10L-35 5L-7 2",null,3,"#ffad51");
      path("M-41 25Q-7 13 40 20L41 31Q0 26 -41 37Z",s.shirt,3.5);
      line(white,2.5,-38,28,-7,22,23,21);
      path("M-39 42L-24 35L-29 41L-23 40L-35 48L-32 42Z",s.light);
    }
  }
  function eye(x,y,far,shut,happy,up,lash,mood) {
    c.save(); c.translate(x,y); c.scale(far?.78:1,1);
    if (mood==="sad") {
      // Raised inner brows, looking down. Keep the highlights visible
      // even at the smallest full-court player size.
      if (shut) {
        path("M-8 0Q0 7 8 0",null,4);
      } else {
        oval(0,1,9,9.5,white,2.7);
        oval(1,4,6.6,7.5,ink);
        oval(-1,1,2.65,2.65,white);
        path(far?"M-8 -6Q-3 -10 9 -4":"M-9 -4Q3 -10 8 -6",null,3);
        if (lash) line(ink,3,far?7:-7,-5,far?11:-11,-8);
      }
      path(far?"M-8 -18Q-3 -12 8 -11":"M-9 -11Q2 -11 8 -18",null,4.4);
      c.restore();
      return;
    }
    if (shut) {
      if (mood==="cheer") path("M-9 2Q0 -10 9 2",null,4.9);
      else path("M-8 1Q1 -8 8 0",null,4);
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
  function head(i,s,shut,happy,up,mood) {
    if (i===1) { c.translate(1,9); c.scale(.92,.91); }
    behindHair(i,s);
    path("M-30 45Q-31 15 1 17Q41 12 40 49Q40 57 42 62C46 77 29 88 10 89Q-22 90 -28 68Q-47 69 -44 53Q-42 45 -30 50Z",s.skin,4);
    path("M-27 52Q-17 79 7 81Q27 83 40 69Q36 86 9 87Q-20 88 -27 65Q-43 67 -42 54Q-39 50 -34 53Z",s.shadow);
    path("M-39 58Q-36 52 -31 60",null,3,s.shadow);
    path("M-26 43L-24 61Q-22 78 -7 81Q-21 70 -17 47Z",s.light);
    oval(-10,67,7,3.7,s.cheek,0,.1);
    oval(36,64,4.2,3,s.cheek);
    if (i===2||i===4||i===5) {
      for(const [x,y] of [[-14,65],[-8,66],[-11,69],[35,65],[39,62]]) oval(x,y,1.1,1,s.hair);
    }
    hair(i,s);
    const lashes=i===1||i===4||i===5||i===8;
    eye(0,55,false,shut,happy,up,lashes,mood);
    eye(28,53,true,shut,happy,up,lashes,mood);
    if (i===6) {
      path("M-27 45L-13 48M12 49L18 48M-13 44L12 43L11 57Q11 67 0 67Q-13 68 -13 55ZM18 43L39 42L39 54Q39 65 28 65Q18 65 18 55Z",null,4.6);
      path("M-27 45L-13 48M12 49L18 48M-12 44L11 43M19 43L38 42",null,2.2,s.hi);
    }
    path("M16 59Q21 61 17 63",null,2.5,s.shadow);
    if (mood==="sad") {
      path("M3 77Q13 66 25 75",null,4.5);
    } else if (mood==="cheer") {
      path("M-3 68Q13 71 29 65Q27 83 14 83Q2 84 -3 68Z",ink,2.8);
      path("M0 69Q14 72 27 67L25 72Q14 76 2 73Z",white);
      path("M5 79Q14 73 23 78Q14 86 5 79Z","#ff7270");
    } else if (happy) {
      path("M1 69Q16 70 26 66Q24 82 13 82Q5 82 1 69Z",ink,2.5);
      path("M3 69Q15 71 24 67L22 72Q15 74 6 73Z",white);
      path("M8 78Q15 74 20 78Q15 83 8 78Z","#ff6d72");
    } else {
      path("M5 70Q15 73 24 68Q20 77 13 76Q9 76 5 70Z",white,2.5);
    }
  }

  // A fist pump, open palms, bent elbows, a wave or both fists overhead.
  // Each three- or five-player lineup has a mix of celebrations.
  const celebrations=[0,1,2,1,2,3,4,0,4,3];
  function cheerArms(style,beat) {
    switch(style){
      case 0:return [[46,71,55,37-12*beat,false,.2],[-55,96,-56,69-8*beat,false,-.18]];
      case 1:return [[49,77,63,45-7*beat,true,.48],[-48,76,-61,45+7*beat,true,-.54]];
      case 2:return [[52,99,61,66-10*beat,false,.28],[-53,99,-57,66-10*beat,false,-.22]];
      case 3:return [[50,83,64,52,false,.33],[-46,73,-59+7*beat,37,true,-.22+.35*beat]];
      default:return [[45,68,53,32-7*beat,false,.16],[-45,68,-53,32-7*beat,false,-.18]];
    }
  }

  // Returns the ball centre at the hand, in the caller's coordinate system.
  // Shooting and passing wind up through 0.23, then release at 0.55.
  // A contest or rebound peaks at progress 0.5. Drive and dribble return
  // the top of the bounce so the court can draw the ball's flight.
  // Call, deny and slide reach toward face. Pivot faces the defender while
  // keeping the ball behind the opposite hip and the lead foot on the floor.
  window.drawKid = function(ctx,{id=0,x,y,h,face=1,pose="idle",t=0,progress=0,reduced=false,still=false,guarding=false,number}) {
    c=ctx;
    const screen=pose==="screen";
    const s=team[id], phase=t*4.5+id*1.79, wave=reduced||screen?0:Math.sin(phase);
    const p=Math.max(0,Math.min(1,progress));
    const layup=pose==="layup";
    const shot=pose==="shoot", pass=pose==="pass", defend=pose==="defend", ready=pose==="ready";
    const cheer=pose==="cheer", sad=pose==="sad", dribble=pose==="dribble", catching=pose==="catch";
    const style=celebrations[id];
    const call=pose==="call", deny=pose==="deny", boxout=pose==="boxout";
    const pivot=pose==="pivot", slide=pose==="slide";
    const drive=pose==="drive", recover=pose==="recover", running=drive||recover||pose==="run"||(call&&!still);
    const contest=pose==="contest", tip=pose==="tip", rebound=pose==="rebound";
    const raise=tip?1:contest?(reduced?Number(p>.1&&p<.85):ease(0,.39,p)-ease(.59,1,p)):0;
    const stance=defend?1:contest?1-raise:0;
    const runPhase=t*13+id*1.79;
    const cycle=running?(reduced?.5:Math.sin(runPhase)):0;
    const swing=running&&!reduced?Math.cos(runPhase):0;
    const high=rebound?1-ease(.54,1,p):0;
    const reach=catching?1-ease(0,.86,p):0;
    const go=ease(.23,.55,p), wind=ease(0,.23,p)-go;
    const follow=ease(.55,.75,p);
    const hop=cheer&&!reduced?Math.max(0,Math.min(1,(p-.03*style)/.81)):0;
    const jump=layup?ease(.27,.55,p)-ease(.55,.82,p):cheer?4*hop*(1-hop):shot?ease(.25,.57,p)-ease(.57,.95,p):contest||tip||rebound?Math.sin(p*Math.PI):0;
    const lift=(reduced?5:layup?36:shot?21:cheer&&style===2?17:28)*jump;
    const sway=stance?wave*mix(1.8,7,stance):ready?wave*4:wave*1.8;
    const dip=stance?stance*(guarding?11:8):dribble?5:shot||pass?8*wind:ready?3:0;
    let bx=sway+(shot?-5*go:pass?6*go:dribble?5:running?4:7*reach);
    let by=wave*1.8+dip-lift+(running?5-7*cycle*cycle:0);
    let tilt=shot?-.24*go:rebound?-.22*high:contest||tip?mix(.055,-.11,raise):running?.14:cheer?-.11:defend?.055:dribble?.07:-.035;
    let stride=stance?stance*(guarding?16:12)-4*jump:ready?6:dribble?7:-4*jump;
    const step=stance*wave*5;
    const shuffle=slide&&!reduced?Math.sin(t*10+id*1.79):0;
    // Keep both feet planted as the shoulders drop and the chin follows.
    // Reduced motion holds a complete, still reaction for either team.
    const slump=sad?(reduced?1:.48+.52*ease(.02,.41,p)-.27*ease(.68,1,p)):0;
    if (layup) {
      const absorb=ease(.78,.86,p)-ease(.86,1,p);
      bx=4*jump+(reduced?0:6*wind);
      by=(reduced?0:9*wind+8*absorb)-lift+3*ease(.86,1,p);
      tilt=-.035+.15*wind-.19*jump;
    } else if (sad) {
      by+=9*slump;bx+=3*slump;tilt=.09+.14*slump;stride=3;
    } else if (cheer) {
      tilt=(style===3?.06:-.10)-jump*.054;
      stride+=3;
    } else if (call) {
      tilt=-.075;
    } else if (deny) {
      bx+=9+wave*3;by+=6;tilt=.12;stride=14;
    } else if (boxout) {
      by+=11;tilt=-.12;stride=17;
    } else if (screen) {
      // Plant both feet under the shoulders and soften the knees.
      by=5;tilt=0;stride=2;
    } else if (pivot) {
      bx-=4;by+=6;tilt=.04;
    } else if (slide) {
      bx+=shuffle*8;by+=9-3*Math.abs(shuffle);tilt=.07;
    }
    c.save(); c.translate(x,y); c.scale(face*h/200,h/200); c.translate(0,-200);
    c.lineJoin="round"; c.lineCap="round";
    if (layup) {
      layupLegs(s,bx,by,p,lift,reduced);
    } else if (running) {
      runningLeg(s,bx+7,by+141,cycle,swing);
      runningLeg(s,bx-7,by+141,-cycle,-swing);
    } else if (pivot) {
      leg(s,bx+15,by+143,24,198,0,false);
      leg(s,bx-15,by+143,-34+wave*7,194+wave*4,.14*wave,true);
    } else if (slide) {
      // Lead on the outside foot, then bring the trailing foot in.
      const lead=Math.max(0,shuffle), trail=Math.max(0,-shuffle);
      leg(s,bx+15,by+143,31+13*lead,198-6*lead,-.065*lead,false);
      leg(s,bx-15,by+143,-31+11*trail,198-6*trail,.07*trail,true);
    } else {
      leg(s,bx+15,by+143,24+stride+step,198-lift+Math.min(0,step),-.025*jump,false);
      leg(s,bx-15,by+143,-23-stride+step,198-lift+Math.min(0,-step)-jump*4,-.16*jump,true);
    }
    c.translate(bx,by);

    let ballX=51, ballY=114, turnShoulder=0;
    let far=[38,119,34,133,false,.3], near=[-42,117,-28,130,false,-.3];
    // Press down early, then bring the hand back to meet the rising ball.
    // Free play provides one bounce per cycle. Drills leave progress at zero.
    const pushDown=(drive||dribble)&&!reduced?ease(0,.21,p)-ease(.23,.79,p):0;
    if (defend||slide||recover||deny||contest||tip) {
      // Stay low with open palms. The hands travel outside the face on
      // the way up to a shot and come back out as the defender lands.
      const spread=guarding?78:recover?62:72;
      const shift=slide?shuffle*6:recover?cycle*8:wave*3;
      const level=recover?108:96;
      const arc=4*raise*(1-raise);
      far=[mix(50,39,raise)+5*arc,mix(104-shift,66,raise),
        mix(deny?84:spread,47,raise)+15*arc,mix(level-shift,24,raise),true,mix(1.16,.04,raise)];
      near=[mix(-50,-45,raise)-5*arc,mix(104+shift,65,raise),
        mix(deny?-62:-spread,-51,raise)-15*arc,mix(level+shift,24,raise),true,mix(-1.16,-.05,raise)];
    } else if (running||call) {
      const pump=(cycle+1)/2;
      if(running)near=[-49+38*pump,109+20*pump,-52+64*pump,138-31*pump,false,.9];
      if (drive) {
        ballX=63+4*pump;ballY=122+4*wave+11*pushDown;
        far=[42,108+6*pushDown,ballX-3,ballY-16,true,1.88+.27*pushDown];
      } else if (call) {
        const hail=reduced?0:Math.sin(2*phase);
        far=[49,73+cycle*3,61+hail*10,32+cycle*3,true,.19+.4*hail];
      } else {
        far=[46-34*pump,113+14*pump,58-21*pump,89+48*pump,false,.8];
      }
    } else if (boxout) {
      far=[32,124,41,100,true,.28];
      near=[-32,124,-36,101,true,-.12];
    } else if (screen) {
      // Elbows stay tucked and both hands meet just below the number.
      far=[25,125,10,139,false,-.52];
      near=[-25,125,-2,138,false,.48];
    } else if (pivot) {
      ballX=45+wave*4;ballY=112+wave*3;
      far=[39,104,ballX+6,ballY-17,true,1.86];
      near=[-17,130,ballX-13,ballY+15,true,1.02];
    } else if (rebound) {
      ballX=51+4*high+12*Math.sin(Math.PI*high);
      ballY=114-94*high;
      turnShoulder=12*high;
      far=[43+11*high,125-60*high,ballX+1+13*high,ballY+10,true,-.4*high];
      near=[-21+53*high,135-49*high,ballX-17+5*high,ballY+8+6*high,true,.97-.48*high];
    } else if (dribble) {
      ballX=60; ballY=124+wave*3+12*pushDown;
      far=[42,105+6*pushDown,ballX-2,ballY-16,true,1.88+.27*pushDown];
      near=[-45,116,-31,130,false,-.35];
    } else if (cheer) {
      [far,near]=cheerArms(style,reduced?.44:Math.sin(phase*2.3));
    } else if (sad) {
      far=style===2?[45,118,29,138,false,-.3]:[33,121,39,139+3*slump,true,2.89];
      near=style===1||style===4?[-44,121,-29,137,false,.55]:[-34,122,-39,140+2*slump,true,-2.98];
    } else if (ready) {
      far=[45,111,56,86+wave*4,true,.4];
      near=[-42,117,-51,99-wave*4,true,-.35];
    } else if (layup) {
      // Gather with both hands, then scoop outside the cheek. The palm
      // follows through under the ball as the other arm balances the jump.
      const extend=go-ease(.62,.94,p), settle=ease(.68,1,p);
      const balance=ease(.18,.46,p);
      const scoop=4*extend*(1-extend);
      ballX=51+17*extend+12*scoop;
      ballY=114-108*extend+5*wind;
      far=[43+8*extend+6*scoop+2*settle,125-59*extend-14*settle,
        ballX+1-6*extend+4*settle,ballY+10+20*extend-38*settle,true,
        (1.5-.68*ease(.55,.69,p))*extend+.4*settle];
      near=[-21-28*balance+7*settle,135-19*balance+settle,
        34-100*balance+15*settle,122+3*balance-26*settle,true,
        .97-2.54*balance+1.22*settle];
    } else if (shot || pass || catching || pose==="hold") {
      const throwUp=shot?go:0, push=pass?go:reach;
      ballX=51+20*push+6*throwUp+12*Math.sin(throwUp*Math.PI)-wind*5;
      ballY=114-15*push-97*throwUp+wind*5;
      turnShoulder=12*throwUp+6*push;
      far=[43+12*push+7*throwUp,125-17*push-67*throwUp,ballX+1+9*throwUp,ballY+10+12*throwUp+8*follow,true,throwUp*(.45+1.1*follow)];
      near=[-21+41*push+52*throwUp,135-24*push-48*throwUp,ballX-17+6*throwUp,ballY+8+7*throwUp,true,.97+throwUp*(.45+.58*follow)];
    }
    // Turn the body away on a pivot. Eyes stay up to find the next pass.
    if (pivot) c.scale(-1,1);
    if(!screen)arm(s,20,99+slump*4,...far,false);
    jersey(s,pivot?-face:face,number);
    if(screen)arm(s,22,99,...far,false);
    c.save();
    if (pivot) c.scale(-1,1);
    c.translate(shot?-4*go:-4*high,78+slump*5); c.rotate(tilt+wave*.022); c.translate(0,-78);
    const blink=!reduced&&!screen && (t+id*1.427)%3.81<.10;
    const squeezed=cheer?(style===0||style===2||style===3):sad&&style===2;
    head(id,s,blink||squeezed,cheer||ready||call||pose==="idle",shot||layup?2*go:boxout?2:2*(raise||high),pose);
    c.restore();
    arm(s,-21+turnShoulder,99+slump*4,...near,true);
    c.restore();
    return {x:x+face*(bx+(pivot?-ballX:ballX))*h/200,y:y+(by+ballY-200)*h/200,lift:lift*h/200};
  };
  window.drawKid.jerseyNumber=id=>team[id].n;
})();
