// The fighting prints include the fingers curled around the haft. For a salute,
// uncover the wood or wrapped hilt, and give the departing hand its own artwork.
const VictoryGrip = (() => {
  const cuts = {
    '6c': {start:[51,46.9],end:[98.3,61.1],width:2.8,gap:[72,86],hip:[81,64],
      fist:'74,53 76,52 79,51 82,51 85,53 85,56 83,59 78,59 74,57',skin:'leather',haft:'ash'},
    '8c': {hip:[80,59],skin:'bark'},
    tc: {start:[49,48.2],end:[97.4,60.4],width:3.3,gap:[79,89],hip:[83,61],
      fist:'80,53 83,51 86,51 88,52 88,57 86,60 82,60 79,58',skin:'leather',haft:'oak'},
    ac: {start:[53,44.5],end:[96.5,66.4],width:2.5,gap:[70,82],hip:[78,62],
      fist:'71,54 73,52 75,51 79,53 80,56 78,59 75,60 71,58',skin:'bark',haft:'ash'},
    '6s': {start:[30.2,37.3],end:[70.5,98.2],width:1.15,gap:[32,54],hip:[68,62],
      fist:'37,50 40,48 44,47 47,47 49,50 48,52 44,55 40,56 37,54',skin:'iron',haft:'oak'},
    ts: {start:[45,40.7],end:[92.2,68.4],width:2.65,gap:[63,73],hip:[79,57],
      fist:'63,52 65,50 68,49 71,51 72,53 70,56 67,58 64,56',skin:'steel',haft:'iron'},
    ks: {start:[48.6,47.8],end:[66.7,56.9],width:3.5,gap:[48,61.6],hip:[72,57],
      fist:'50.5,51.9 51.7,49.7 53.3,48 55.6,46.4 57.1,46.7 59.3,48.2 59.1,50.8 57.8,52.9 56.7,54.8 55.6,55.1 54.7,54.7 53.7,55 52.5,54.5 51.8,54.6 50.3,53.2',skin:'steel',haft:'grip'},
    as: {start:[45,44.6],end:[79.3,56.1],width:3,gap:[61,70],hip:[80,60],
      fist:'61,51 63,49 66,48 69,50 70,52 68,55.5 64.5,56 61,54.5',skin:'iron',haft:'oak'}
  };
  const shafts = {
    ash:['#352c20','#dbc7a5','#9b8162','#54432f'],oak:['#30251c','#c89568','#94643e','#4c3529'],
    iron:['#231e1c','#a59f90','#686459','#44362b'],grip:['#221d19','#a08b71','#705b47','#39312c']
  };
  const hands = {
    leather:['#362a21','#9b7655','#e1c298'],bark:['#302d21','#877759','#c5bb99'],
    iron:['#242829','#686b68','#bbc1b7'],steel:['#322f2b','#918b7c','#d7cdbb']
  };

  // Each sleeve sample runs down an unobstructed arm on the original card.
  // The chest shapes expose the engraving hidden by the old fighting pose.
  // Mends copy adjacent cloth into the narrow areas originally under the steel.
  const prints = {
    '6c': {sleeve:[[82,35],[90,40],[83,51]],
      trim:'M28 38L43 42L49 46L52 50L43 56H26Z',
      chest:'M44 30L62 25L77 33L76 47L74 55L59 56L49 53L47 46L40 44Z',
      mends:[['M38 40L76 50L78 56L39 45Z',0,5]]},
    '8c': {sleeve:[[75,30],[78,39],[66.6,50.2]]},
    tc: {sleeve:[[83,33],[85,41],[84,51.8]],
      trim:'M29 34L41 36L42 47L47 51L43 54H29Z',
      chest:'M44 25L69 24L77 29L76 51L72 57L49 55L42 50L38 43L38 34Z',
      mends:[['M35 39L44 40L47 48L43 51L36 47Z',-8,0],['M39 43L77 52L78 57L40 48Z',0,5]]},
    ac: {sleeve:[[75,37],[75.8,44],[76.4,53]],
      trim:'M33 36L43 36L50 41L46 48L39 50L34 46Z',
      chest:'M45 28L62 27L74 30L76 49L77 61L61 59L44 50L40 43Z',
      mends:[['M39 36L48 36L50 43L46 48L39 47Z',-8,1],['M40 38L78 54L79 60L42 45Z',1,6]]},
    '6s': {sleeve:[[69,30],[71,40],[49,48.5]],
      trim:'M26 27L39 25L36 32L38 43L35 49L28 50Z',
      chest:'M40 25L58 24L66 30L66 44L58 49L51 55L39 54L37 43L35 32Z',
      mends:[['M35 35L46 47L61 44L67 40L70 45L56 53L42 57L35 51Z',0,9]]},
    ts: {sleeve:[[79,31],[84,38],[70.4,49.4]],
      trim:'M27 30L40 28L43 40L48 44L46 48L28 46Z',
      chest:'M47 23L67 22L74 29L72 42L70 54L62 57L48 54L43 46L39 35Z',
      mends:[['M38 35L73 54L72 59L38 40Z',0,5]]},
    ks: {sleeve:[[66.7,30],[68,37],[57.5,47.4]],
      lead:'M0 29L11 32L38 41.1L46 43.8L47.7 44.1L50.1 41L51.1 40L52.2 40.3L52.1 42L50.5 47.2L49.1 51.2L46.7 57.6L45.6 59L43.2 59.3L42 58.1L44.6 55.7L46 51.7L42 52.2L18 44.6L0 39.1Z'},
    as: {sleeve:[[75,30],[74,38],[66.5,48.6]],
      chest:'M43 24L63 24L73 29L70 40L66 51L63 58L45 53L42 43L39 33Z',
      mends:[['M38 37L68 48L68 54L39 43Z',1,5]]}
  };

  function sleeve(bone,joints,portrait) {
    function cut(segment,from,to) {
      const skin=segment.skin.cloneNode(false),brush=skin.getContext('2d');
      brush.drawImage(segment.skin,0,0);brush.globalCompositeOperation='source-atop';
      const dx=to[0]-from[0],dy=to[1]-from[1];
      brush.translate(segment.pad,segment.pad);
      brush.scale(segment.length/Math.hypot(dx,dy),1);
      brush.rotate(-Math.atan2(dy,dx));brush.drawImage(portrait,-from[0],-from[1]);
      return {...segment,skin};
    }
    return {upper:cut(bone.upper,joints[0],joints[1]),lower:cut(bone.lower,joints[1],joints[2])};
  }

  function uncover(parts,figure,print) {
    if (!print.chest && parts.id!=='ks') return figure.body;
    const body=figure.body.cloneNode(false),c=body.getContext('2d'),{w,h,portrait}=parts;
    c.drawImage(figure.body,0,0);c.scale(w/100,h/100);
    if (print.trim) {
      c.globalCompositeOperation='destination-out';c.fill(new Path2D(print.trim));c.globalCompositeOperation='source-over';
    }
    if (parts.id==='ks') {
      // Widen the exposed centre of the cuirass behind the raised arms. Keep
      // one crest, a single belt and the vertical fall of the red tabard.
      const bands=[[24,46,66,46,66],[30,42.6,67,44,65],[34,41.8,67.2,47,63.2],
        [38,41.5,67,49,61.4],[41.3,41.9,66.8,50,60.1]];
      c.setTransform(1,0,0,1,0,0);
      for (let y=Math.ceil(h*.24),i=0;y<h*.413;y++) {
        const v=(y+.5)*100/h;
        while (i<bands.length-2 && v>bands[i+1][0]) i++;
        const a=bands[i],b=bands[i+1],t=(v-a[0])/(b[0]-a[0]);
        const at=k=>a[k]+t*(b[k]-a[k]);
        const strip=(left,right,dest,end)=>c.drawImage(portrait,left*w/100,y,(right-left)*w/100,1,
          dest*w/100,y,(end-dest)*w/100,1);
        strip(at(3),51.5,at(1),51.5);strip(51.5,58.5,51.5,58.5);strip(58.5,at(4),58.5,at(2));
      }
      c.scale(w/100,h/100);
      c.save();c.clip(new Path2D('M42 41L66.8 40.2L67.5 46L69 52L64 57L62.8 60.5L45.1 62L40.5 58L38 54L40 48Z'));
      // Hang the pleats vertically. Use the clear fabric below the scabbard.
      c.drawImage(portrait,w*.43,h*.626,w*.254,h*.17,38,41,31,22);
      c.restore();
      const belt=new Path2D('M41.5 39.2Q53.4 42.5 67.3 38.6L66.9 42.5Q53 46.2 41.5 43Z');
      c.fillStyle='#483a2c';c.strokeStyle='#2d2620';c.lineWidth=.4;c.fill(belt);c.stroke(belt);
      c.strokeStyle='#b09c7c';c.lineWidth=.22;c.stroke(new Path2D('M42.1 39.9Q53.7 43 66.7 39.4M42.1 42.3Q53 45.3 66.4 41.9'));
      c.drawImage(portrait,w*.532,h*.404,w*.047,h*.037,52.3,40.5,4.8,3.8);
      return body;
    }
    c.clip(new Path2D(print.chest));c.drawImage(portrait,0,0,100,100);
    for (const [path,dx,dy] of print.mends) {
      c.save();c.clip(new Path2D(path));c.drawImage(portrait,dx,dy,100,100);c.restore();
    }
    return body;
  }

  function prepare(parts,figure) {
    const {w,h,id}=parts,cut=cuts[id],print=prints[id],pos=([x,y])=>[w*x/100,h*y/100];
    const {supportArm,weapon,gloves}=figure;
    const solo=weapon.cloneNode(false),c=solo.getContext('2d');
    c.drawImage(weapon,0,0);
    if (print.lead) {
      c.save();c.scale(w/100,h/100);c.globalCompositeOperation='destination-in';
      c.fill(new Path2D(print.lead));c.restore();
    }
    if (gloves) c.drawImage(gloves[0],0,0);
    else {
      // Preserve the blade and lead fist. Keep the original engraving on the
      // exposed shaft and cap, with a matching strip underneath the old fist.
      const start=pos(cut.start),end=pos(cut.end);
      const dx=end[0]-start[0],dy=end[1]-start[1],len=Math.hypot(dx,dy);
      const angle=Math.atan2(dy,dx),r=h*cut.width/200,extent=w+h;
      const along=x=>(w*x/100-start[0])*len/dx;
      c.save();c.translate(...start);c.rotate(angle);
      c.clearRect(0,-extent,extent,2*extent);
      c.beginPath();c.moveTo(0,-r);c.lineTo(len-r,-r);
      c.arc(len-r,0,r,-Math.PI/2,Math.PI/2);c.lineTo(0,r);c.closePath();c.clip();
      const [edge,light,mid,shadow]=shafts[cut.haft];
      const shade=c.createLinearGradient(0,-r,0,r);
      for (const [stop,color] of [[0,edge],[.18,light],[.49,mid],[.82,shadow],[1,edge]]) shade.addColorStop(stop,color);
      c.fillStyle=shade;c.fillRect(0,-r,len,2*r);
      c.strokeStyle=shadow;c.lineWidth=Math.max(.5,r*.15);
      if (cut.haft==='grip') {
        for (let x=-r;x<len;x+=r*.8) {
          c.beginPath();c.moveTo(x,-r);c.lineTo(x+r*.8,r);c.stroke();
        }
      } else {
        for (const stripe of [-.38,.17,.46]) {
          c.beginPath();c.moveTo(0,stripe*r);c.quadraticCurveTo(len*.62,(stripe+.32)*r,len,stripe*r);c.stroke();
        }
      }
      const [from,to]=cut.gap.map(along);
      c.beginPath();c.rect(0,-r,Math.max(0,from),2*r);c.rect(to,-r,len-to,2*r);c.clip();
      c.rotate(-angle);c.drawImage(weapon,-start[0],-start[1]);c.restore();
    }
    let closed=gloves?.[1];
    if (!closed) {
      closed=weapon.cloneNode(false);
      const ink=closed.getContext('2d');
      ink.beginPath();
      for (const [i,pair] of cut.fist.split(' ').entries()) {
        const p=pos(pair.split(',').map(Number));
        if (i) ink.lineTo(...p);else ink.moveTo(...p);
      }
      ink.closePath();ink.clip();ink.drawImage(parts.portrait,0,0);
    }
    if (id==='ks') {
      // His printed near fist is almost entirely hidden by the crossguard.
      // Mirror the visible steel gauntlet onto the grip just behind the guard.
      // Its cuff now meets the lead wrist at (48,45).
      c.save();c.translate(w*1.075,-h*.019);c.scale(-1,1);
      c.drawImage(closed,0,0);c.restore();
      // Draw the guard last where it overlaps the side of the index finger.
      c.save();c.scale(w/100,h/100);
      c.clip(new Path2D('M42 58.1L44.6 55.7L46 51.4L46.6 47.5L48.3 44.2L50.3 40.7L51.4 40.1L52.05 41.2L51.3 43.7L49.3 50.7L46.7 57.3L45.8 58.8L43.7 59.3Z'));
      c.drawImage(parts.portrait,0,0,100,100);c.restore();
    }
    const palm=supportArm.palm || pos(parts.rig.other.grip),wrist=supportArm.wrist;
    const joints=print.sleeve.map(pos);
    return {weapon:solo,closed,wrist,hip:pos(cut.hip),skin:cut.skin,body:uncover(parts,figure,print),
      leadSleeve:sleeve(figure.arm,joints,parts.portrait),rearSleeve:sleeve(supportArm,joints,parts.portrait),
      bearing:Math.atan2(palm[1]-wrist[1],palm[0]-wrist[0])-Math.PI/2,
      size:Math.min(h*.0105,Math.max(h*.0078,Math.hypot(palm[0]-wrist[0],palm[1]-wrist[1])/5.4))};
  }

  function hand(c,art,pose,open) {
    const [x,y]=pose.wrist,[ex,ey]=pose.elbow;
    const slope=Math.atan2(ex-x,y-ey);
    const turn=(1-open)*art.bearing+open*Math.max(-.33,Math.min(.42,slope));
    const [ink,mid,light]=hands[art.skin];
    c.save();c.translate(x,y);
    if (open<1) {
      c.save();c.globalAlpha*=1-open;c.rotate(turn-art.bearing);
      c.drawImage(art.closed,-art.wrist[0],-art.wrist[1]);c.restore();
    }
    if (open>0) {
      c.globalAlpha*=open;c.rotate(turn);c.scale(art.size,art.size);
      c.strokeStyle=ink;c.lineJoin='round';c.lineCap='round';c.lineWidth=.45;
      const shade=c.createLinearGradient(-2.8,0,2.5,1);
      shade.addColorStop(0,ink);shade.addColorStop(.45,light);shade.addColorStop(.78,mid);shade.addColorStop(1,ink);
      c.fillStyle=shade;
      // Hang each finger from its knuckle. The little finger stays curled
      // while the index opens furthest, with a separate thumb on the palm.
      for (let i=3;i>=0;i--) {
        const finger=-1.55+i*.96,tip=[7.1,7.65,7.1,6.1][i]-(1-open)*1.8;
        c.beginPath();c.moveTo(finger-.56,2.2);
        c.quadraticCurveTo(finger-.73,4.9,finger-.65,tip-.4);
        c.quadraticCurveTo(finger-.27,tip+.68,finger+.33,tip-.14);
        c.lineTo(finger+.61,tip-2);c.lineTo(finger+.59,2.2);c.fill();c.stroke();
      }
      c.beginPath();c.moveTo(-1.8,-1);c.quadraticCurveTo(-2.65,.3,-2.45,2.15);
      c.quadraticCurveTo(-3.7,4,-3.03,5.05);c.quadraticCurveTo(-2.4,5.45,-1.45,3.25);
      c.quadraticCurveTo(.66,4.35,2.05,3.18);c.quadraticCurveTo(2.52,1.42,1.6,-.8);
      c.closePath();c.fill();c.stroke();
      c.lineWidth=.28;
      for (const k of [-1,0,1]) {
        c.beginPath();c.moveTo(k-.3,.5);c.quadraticCurveTo(k+.45,1.28,k+.2,2.55);c.stroke();
      }
      if (art.skin==='iron' || art.skin==='steel') {
        c.strokeStyle=light;c.beginPath();c.moveTo(-1.7,.26);c.lineTo(-.1,.7);c.lineTo(1.56,.22);c.stroke();
      }
    }
    c.restore();
  }
  return {prepare,hand};
})();
